import {
  DEFAULT_TONE,
  RAMPS,
  SCRAMBLE_GLYPHS,
  coverRect,
  hash01,
  mapToRamp,
  sampleLuminance,
  type Rect,
  type ToneOptions,
} from "./engine";

export type DrawSource = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

/**
 * Pointer modes:
 *  - "repel": characters near the pointer are pushed outward, tinted with the
 *    accent and flicker through random glyphs, then settle back.
 *  - "image": the source photo shows through a circular lens.
 */
export type LensMode = "repel" | "image" | false;

export type RendererOptions = {
  ramp: string;
  cellSize: number; // font size in CSS px
  lineHeight: number; // cell height as a multiple of cellSize
  tone: ToneOptions;
  color: string;
  accent: string;
  paper: string;
  /** Glyph drawn in otherwise blank cells (e.g. "."), or "" for none. */
  fill: string;
  fillColor: string;
  focus: [number, number];
  /** Crop into the source around the focus point (1 = cover fit). */
  zoom: number;
  /** Optional zoom chosen from the frame aspect ratio (overrides `zoom`). */
  fitZoom: ((aspect: number) => number) | null;
  /** Placement when the frame is larger than the image (0..1 per axis). */
  anchor: [number, number];
  lens: LensMode;
  lensRadius: number;
  fontFamily: string;
  /** Glyph opacity follows ramp position (extra tonal range). */
  tonal: boolean;
};

export type AsciiStats = { cols: number; rows: number; glyphs: number };

type Atlas = { canvas: HTMLCanvasElement; gw: number; gh: number };

const INTRO_SPAN = 0.55; // portion of the intro each cell takes to settle

export const DEFAULT_OPTIONS: RendererOptions = {
  ramp: RAMPS.portrait,
  cellSize: 9,
  lineHeight: 1.1,
  tone: DEFAULT_TONE,
  color: "#171717",
  accent: "#3266B5",
  paper: "#F3F1EB",
  fill: "",
  fillColor: "#B7B5AE",
  focus: [0.5, 0.4],
  zoom: 1,
  fitZoom: null,
  anchor: [0.5, 0.5],
  lens: false,
  lensRadius: 90,
  fontFamily: "monospace",
  tonal: true,
};

/**
 * Renders a luminance-mapped character grid onto a canvas.
 * Drawing is demand-driven: frames are only requested while something changes.
 */
export class AsciiRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private opts: RendererOptions;

  private w = 0;
  private h = 0;
  private dpr = 1;
  private cols = 0;
  private rows = 0;
  private cw = 0;
  private ch = 0;
  private ox = 0;
  private oy = 0;

  private glyphs = " ";
  private rampToGlyph = new Uint8Array(1);
  private scramblePool = new Uint8Array(1);
  private fillGlyph = 0;
  private atlas: Atlas | null = null;
  private accentAtlas: Atlas | null = null;
  private fillAtlas: Atlas | null = null;

  private cells = new Uint8Array(0);
  private prevCells: Uint8Array | null = null;
  private switchAt: Float32Array | null = null;
  private transitionEnd = 0;
  private scatter = new Float32Array(0);

  private staticLayer: HTMLCanvasElement;
  private fillLayer: HTMLCanvasElement | null = null;

  private image: HTMLImageElement | null = null;
  private imageRect: Rect | null = null;
  private draw: DrawSource | null = null;
  private drawCanvas: HTMLCanvasElement | null = null;

  private intro = 1;
  private raf = 0;
  private visible = true;
  private destroyed = false;
  private pointer = { x: 0, y: 0, tx: 0, ty: 0, r: 0, tr: 0 };

  onStats?: (stats: AsciiStats) => void;

  constructor(canvas: HTMLCanvasElement, opts: Partial<RendererOptions> = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.opts = { ...DEFAULT_OPTIONS, ...opts, tone: { ...DEFAULT_TONE, ...opts.tone } };
    this.staticLayer = document.createElement("canvas");
    this.buildGlyphs();
  }

  /* ------------------------------------------------------------------ public */

  get hasSource() {
    return !!(this.image || this.draw);
  }

  setSize(w: number, h: number, dpr: number) {
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    this.w = Math.max(1, Math.round(w));
    this.h = Math.max(1, Math.round(h));
    this.dpr = dpr;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.staticLayer.width = this.canvas.width;
    this.staticLayer.height = this.canvas.height;
    this.rebuild();
  }

  setImage(img: HTMLImageElement) {
    this.image = img;
    this.draw = null;
    this.rebuild();
  }

  /** Swap the procedural source; with `transition` the characters morph cell by cell. */
  setDraw(draw: DrawSource, transition = 0) {
    const canMorph = transition > 0 && this.draw && this.cells.length && this.intro >= 1;
    const before = canMorph ? this.cells.slice() : null;
    this.draw = draw;
    this.image = null;
    if (!this.cols) return;
    this.resample();

    if (before && before.length === this.cells.length) {
      const now = performance.now() / 1000;
      const n = this.cells.length;
      this.prevCells = before;
      this.switchAt = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const c = i % this.cols;
        this.switchAt[i] = now + transition * (0.35 * (c / this.cols) + 0.65 * hash01(i * 7 + 3));
      }
      this.transitionEnd = now + transition + 0.12;
    }
    this.renderStatic();
    this.request();
  }

  setOptions(next: Partial<RendererOptions>) {
    const prev = this.opts;
    this.opts = { ...prev, ...next, tone: { ...prev.tone, ...next.tone } };
    const glyphsChanged =
      (next.ramp !== undefined && next.ramp !== prev.ramp) ||
      (next.fill !== undefined && next.fill !== prev.fill);
    if (glyphsChanged) this.buildGlyphs();
    const relayout =
      glyphsChanged ||
      (next.cellSize !== undefined && next.cellSize !== prev.cellSize) ||
      (next.lineHeight !== undefined && next.lineHeight !== prev.lineHeight) ||
      (next.fontFamily !== undefined && next.fontFamily !== prev.fontFamily);
    const recolor =
      next.color !== undefined || next.accent !== undefined || next.fillColor !== undefined;
    if (relayout) this.rebuild();
    else if (next.tone || next.focus || next.zoom !== undefined) {
      this.resample();
      this.renderStatic();
      this.request();
    } else if (recolor) {
      this.buildAtlases();
      this.renderStatic();
      this.request();
    } else this.request();
  }

  /** 0 → scattered, 1 → assembled. Driven externally (GSAP). */
  setIntro(p: number) {
    this.intro = p;
    this.request();
  }

  setVisible(v: boolean) {
    this.visible = v;
    if (v) this.request();
  }

  pointerMove(x: number, y: number) {
    const p = this.pointer;
    if (p.tr === 0 && p.r < 1) {
      p.x = x;
      p.y = y;
    }
    p.tx = x;
    p.ty = y;
    p.tr = this.opts.lensRadius;
    this.request();
  }

  pointerLeave() {
    this.pointer.tr = 0;
    this.request();
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.onStats = undefined;
  }

  /* ----------------------------------------------------------------- layout */

  private buildGlyphs() {
    const set = new Set<string>([" ", ...this.opts.ramp, ...SCRAMBLE_GLYPHS]);
    if (this.opts.fill) set.add(this.opts.fill);
    this.glyphs = [...set].join("");
    this.rampToGlyph = Uint8Array.from([...this.opts.ramp], (ch) => this.glyphs.indexOf(ch));
    this.scramblePool = Uint8Array.from(
      [...this.glyphs].map((_, i) => i).filter((i) => this.glyphs[i] !== " "),
    );
    this.fillGlyph = this.opts.fill ? this.glyphs.indexOf(this.opts.fill) : 0;
  }

  private measure(size: number) {
    this.ctx.font = `${size}px ${this.opts.fontFamily}`;
    return { cw: this.ctx.measureText("M").width || size * 0.6, ch: size * this.opts.lineHeight };
  }

  private rebuild() {
    if (!this.w || !this.h) return;
    const { cw, ch } = this.measure(this.opts.cellSize);
    this.cw = cw;
    this.ch = ch;
    this.cols = Math.max(1, Math.floor(this.w / cw));
    this.rows = Math.max(1, Math.floor(this.h / ch));
    this.ox = (this.w - this.cols * cw) / 2;
    this.oy = (this.h - this.rows * ch) / 2;
    this.buildAtlases();
    this.prevCells = null;
    this.switchAt = null;
    if (!this.hasSource) return;
    this.resample();
    this.renderStatic();
    this.request();
  }

  private buildAtlases() {
    const size = this.opts.cellSize;
    this.atlas = this.buildAtlas(size, this.opts.color, this.opts.tonal);
    this.accentAtlas = this.opts.lens === "repel" ? this.buildAtlas(size, this.opts.accent, false) : null;
    this.fillAtlas = this.opts.fill ? this.buildAtlas(size, this.opts.fillColor, false) : null;
  }

  private buildAtlas(size: number, color: string, tonal: boolean): Atlas {
    const { cw, ch } = this.measure(size);
    const dpr = this.dpr;
    const gw = Math.ceil(cw * dpr) + 2;
    const gh = Math.ceil(ch * dpr) + 2;
    const canvas = document.createElement("canvas");
    canvas.width = gw * this.glyphs.length;
    canvas.height = gh;
    const x = canvas.getContext("2d")!;
    x.font = `${size * dpr}px ${this.opts.fontFamily}`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = color;
    const ramp = this.opts.ramp;
    for (let i = 1; i < this.glyphs.length; i++) {
      // Tonal mode: a glyph's ink strength follows its place on the ramp,
      // so lightness is carried by both glyph shape and glyph tone.
      const ri = ramp.indexOf(this.glyphs[i]);
      x.globalAlpha = tonal && ri > 0 ? 0.38 + 0.62 * Math.pow(ri / (ramp.length - 1), 0.85) : 1;
      x.fillText(this.glyphs[i], i * gw + gw / 2, gh / 2 + size * dpr * 0.06);
    }
    return { canvas, gw, gh };
  }

  /* --------------------------------------------------------------- sampling */

  private sourceFor(cols: number, rows: number, cw: number, ch: number) {
    const aspect = (cols * cw) / (rows * ch);
    if (this.image) {
      const rect = coverRect(
        this.image.naturalWidth,
        this.image.naturalHeight,
        aspect,
        this.opts.focus[0],
        this.opts.focus[1],
        this.opts.fitZoom ? this.opts.fitZoom(aspect) : this.opts.zoom,
        this.opts.anchor[0],
        this.opts.anchor[1],
      );
      return { src: this.image as CanvasImageSource, rect };
    }
    if (this.draw) {
      if (!this.drawCanvas) this.drawCanvas = document.createElement("canvas");
      const W = Math.max(1, Math.round(cols * cw));
      const H = Math.max(1, Math.round(rows * ch));
      const c = this.drawCanvas;
      if (c.width !== W) c.width = W;
      if (c.height !== H) c.height = H;
      const x = c.getContext("2d")!;
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, W, H);
      x.fillStyle = "#fff";
      x.fillRect(0, 0, W, H);
      this.draw(x, W, H);
      return { src: c as CanvasImageSource, rect: { sx: 0, sy: 0, sw: W, sh: H } };
    }
    return null;
  }

  private resample() {
    const s = this.sourceFor(this.cols, this.rows, this.cw, this.ch);
    if (!s) return;
    const lum = sampleLuminance(s.src, s.rect, this.cols, this.rows);
    const ramp = mapToRamp(lum, this.cols, this.rows, this.opts.ramp.length, this.opts.tone);
    const n = ramp.length;
    this.cells = new Uint8Array(n);
    for (let i = 0; i < n; i++) this.cells[i] = this.rampToGlyph[ramp[i]];
    this.imageRect = this.image ? s.rect : null;

    // Scatter field for the assembly intro: vertical sweep with noise.
    this.scatter = new Float32Array(n * 3);
    const maxR = Math.max(this.w, this.h) * 0.42;
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / this.cols);
      const a = hash01(i * 13 + 1) * Math.PI * 2;
      const d = Math.pow(hash01(i * 17 + 5), 1.6) * maxR;
      this.scatter[i * 3] = Math.cos(a) * d;
      this.scatter[i * 3 + 1] = Math.sin(a) * d * 0.7;
      this.scatter[i * 3 + 2] = 0.3 * (r / this.rows) + 0.15 * hash01(i * 29 + 11);
    }

    let count = 0;
    for (let i = 0; i < n; i++) if (this.cells[i]) count++;
    this.onStats?.({ cols: this.cols, rows: this.rows, glyphs: count });
  }

  /* -------------------------------------------------------------- rendering */

  private blit(target: CanvasRenderingContext2D, atlas: Atlas, glyph: number, cx: number, cy: number) {
    target.drawImage(
      atlas.canvas,
      glyph * atlas.gw,
      0,
      atlas.gw,
      atlas.gh,
      Math.round(cx * this.dpr - atlas.gw / 2),
      Math.round(cy * this.dpr - atlas.gh / 2),
      atlas.gw,
      atlas.gh,
    );
  }

  private cellX(c: number) {
    return this.ox + c * this.cw + this.cw / 2;
  }

  private cellY(r: number) {
    return this.oy + r * this.ch + this.ch / 2;
  }

  private renderStatic() {
    const atlas = this.atlas;
    if (!atlas) return;
    const { cols, cells } = this;

    // Background dot field (blank cells only), kept separately for the intro.
    if (this.fillAtlas && this.fillGlyph) {
      if (!this.fillLayer) this.fillLayer = document.createElement("canvas");
      const F = this.fillLayer;
      F.width = this.canvas.width;
      F.height = this.canvas.height;
      const f = F.getContext("2d")!;
      for (let i = 0; i < cells.length; i++) {
        if (cells[i]) continue;
        const c = i % cols;
        this.blit(f, this.fillAtlas, this.fillGlyph, this.cellX(c), this.cellY((i - c) / cols));
      }
    } else this.fillLayer = null;

    const t = this.staticLayer.getContext("2d")!;
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.clearRect(0, 0, this.staticLayer.width, this.staticLayer.height);
    if (this.fillLayer) t.drawImage(this.fillLayer, 0, 0);
    for (let i = 0; i < cells.length; i++) {
      const g = cells[i];
      if (!g) continue;
      const c = i % cols;
      this.blit(t, atlas, g, this.cellX(c), this.cellY((i - c) / cols));
    }
  }

  private request() {
    if (this.destroyed || this.raf || !this.visible) return;
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = () => {
    this.raf = 0;
    if (this.destroyed || !this.atlas) return;
    const ctx = this.ctx;
    const now = performance.now() / 1000;
    let again = false;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    if (this.intro < 1) this.drawIntro(now);
    else if (this.prevCells && this.switchAt && now < this.transitionEnd) {
      this.drawTransition(now);
      again = true;
    } else {
      this.prevCells = null;
      this.switchAt = null;
      ctx.drawImage(this.staticLayer, 0, 0);
    }

    if (this.intro >= 1) {
      if (this.opts.lens === "repel") again = this.drawRepel(now) || again;
      else if (this.opts.lens === "image") again = this.drawImageLens() || again;
    }
    if (again) this.request();
  };

  private drawIntro(now: number) {
    const ctx = this.ctx;
    const atlas = this.atlas!;
    const { cols, cells, scatter, scramblePool } = this;
    const step = Math.floor(now * 16);
    const P = this.intro;

    if (this.fillLayer) {
      ctx.globalAlpha = Math.min(1, P * 1.8);
      ctx.drawImage(this.fillLayer, 0, 0);
    }
    for (let i = 0; i < cells.length; i++) {
      const g = cells[i];
      if (!g) continue;
      const p = (P - scatter[i * 3 + 2]) / INTRO_SPAN;
      if (p <= 0) continue;
      const k = p >= 1 ? 1 : p;
      const e = 1 - (1 - k) * (1 - k) * (1 - k);
      const c = i % cols;
      const glyph =
        k < 0.78 ? scramblePool[Math.floor(hash01(i * 31 + step) * scramblePool.length)] : g;
      ctx.globalAlpha = k * 2 > 1 ? 1 : k * 2;
      this.blit(
        ctx,
        atlas,
        glyph,
        this.cellX(c) + scatter[i * 3] * (1 - e),
        this.cellY((i - c) / cols) + scatter[i * 3 + 1] * (1 - e),
      );
    }
    ctx.globalAlpha = 1;
  }

  private drawTransition(now: number) {
    const ctx = this.ctx;
    const atlas = this.atlas!;
    const prev = this.prevCells!;
    const sw = this.switchAt!;
    const { cols, cells, scramblePool } = this;
    const step = Math.floor(now * 20);
    if (this.fillLayer) ctx.drawImage(this.fillLayer, 0, 0);
    for (let i = 0; i < cells.length; i++) {
      const a = prev[i];
      const b = cells[i];
      if (!a && !b) continue;
      const s = sw[i];
      let g: number;
      if (now < s - 0.14) g = a;
      else if (now < s) g = scramblePool[Math.floor(hash01(i * 37 + step) * scramblePool.length)];
      else g = b;
      if (!g) continue;
      const c = i % cols;
      this.blit(ctx, atlas, g, this.cellX(c), this.cellY((i - c) / cols));
    }
  }

  /** Eases the pointer toward its target. Returns true while still moving. */
  private stepPointer(follow: number, grow: number) {
    const p = this.pointer;
    p.x += (p.tx - p.x) * follow;
    p.y += (p.ty - p.y) * follow;
    p.r += (p.tr - p.r) * grow;
    if (p.tr === 0 && p.r < 0.5) p.r = 0;
    return Math.abs(p.tx - p.x) > 0.2 || Math.abs(p.ty - p.y) > 0.2 || Math.abs(p.tr - p.r) > 0.2;
  }

  /**
   * Magnetic field around the pointer: only the cells inside the field are
   * cleared and redrawn, so the cost is independent of the grid size.
   */
  private drawRepel(now: number): boolean {
    const moving = this.stepPointer(0.16, 0.12);
    const p = this.pointer;
    if (p.r < 0.5) return moving;

    const ctx = this.ctx;
    const dpr = this.dpr;
    const R = p.r;
    const RC = R * 1.12;
    const { cols, rows, cw, ch, ox, oy, cells, scramblePool, fillGlyph } = this;
    const atlas = this.atlas!;
    const accent = this.accentAtlas ?? atlas;
    const fill = this.fillAtlas;
    const step = Math.floor(now * 14);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath();
    ctx.arc(p.x, p.y, RC + Math.max(cw, ch), 0, Math.PI * 2);
    ctx.fillStyle = this.opts.paper;
    ctx.fill();
    ctx.restore();

    const c0 = Math.max(0, Math.floor((p.x - RC - ox) / cw) - 1);
    const c1 = Math.min(cols - 1, Math.ceil((p.x + RC - ox) / cw) + 1);
    const r0 = Math.max(0, Math.floor((p.y - RC - oy) / ch) - 1);
    const r1 = Math.min(rows - 1, Math.ceil((p.y + RC - oy) / ch) + 1);
    const reach = RC + Math.max(cw, ch) * 1.5;

    for (let r = r0; r <= r1; r++) {
      const cy = this.cellY(r);
      for (let c = c0; c <= c1; c++) {
        const cx = this.cellX(c);
        const dx = cx - p.x;
        const dy = cy - p.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > reach) continue;
        const i = r * cols + c;
        let g = cells[i];
        let a = g ? atlas : fill;
        let x = cx;
        let y = cy;

        if (d < R) {
          const s = 1 - d / R;
          const s2 = s * s;
          // bulge: zero at the centre and the rim, strongest in between
          const push = (4 * s * (1 - s) * R * 0.16) / (d || 1);
          x += dx * push;
          y += dy * push;
          const flicker = hash01(i * 13 + step);
          const tint = hash01(i * 5 + 17) < s * 1.25;
          if (!g) {
            // background dots wake up as random glyphs toward the centre
            if (flicker < s2 * 0.7) {
              g = scramblePool[Math.floor(hash01(i * 7 + step) * scramblePool.length)];
              a = accent;
            } else g = fillGlyph;
          } else {
            if (flicker < s2 * 0.35) g = scramblePool[Math.floor(hash01(i * 7 + step) * scramblePool.length)];
            if (tint) a = accent;
          }
        } else if (!g) g = fillGlyph;

        if (!g || !a) continue;
        this.blit(ctx, a, g, x, y);
      }
    }
    // keep flickering while the field is visible
    return true;
  }

  private drawImageLens(): boolean {
    const moving = this.stepPointer(0.22, 0.16);
    const p = this.pointer;
    if (p.r < 0.5 || !this.image || !this.imageRect) return moving;
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = this.opts.paper;
    ctx.fill();
    const r = this.imageRect;
    ctx.filter = "grayscale(1) contrast(1.05)";
    ctx.drawImage(this.image, r.sx, r.sy, r.sw, r.sh, this.ox, this.oy, this.cols * this.cw, this.rows * this.ch);
    ctx.filter = "none";
    ctx.restore();
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.strokeStyle = this.opts.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return moving;
  }
}
