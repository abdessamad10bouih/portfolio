/**
 * Pure ASCII engine: sampling, tonal correction and character mapping.
 * No DOM side effects beyond an offscreen sampling canvas.
 */

/** Light → dense. Index 0 must be a space (blank). */
export const RAMPS = {
  portrait: " .,:;-=+*oxX#%@",
  fine: " .'`^,:;-~=+*<>i!lI?/|()1{}[]rcvunxzjftLCJUYXZO0Qoahkbdpqwm#MW&8%B@",
  coarse: " .:-=+*#%@",
  binary: " .:+#",
  blocks: " .-=xX#",
} as const;

export const SCRAMBLE_GLYPHS = "!<>-_\\/[]{}=+*^?#01x%";

export type ToneOptions = {
  contrast: number; // 1 = neutral
  brightness: number; // -1..1, 0 = neutral
  gamma: number; // 1 = neutral
  edges: number; // 0..1 Sobel edge emphasis
  threshold: number; // 0..1, lighter than this → blank
  knockout: number; // 0 = off; tolerance for border-connected background removal
  invert: boolean;
  autoLevels: boolean; // stretch the subject's tonal range (2nd–98th percentile)
  detail: number; // 0 = off; local-contrast boost (unsharp mask against a cell-radius blur)
  detailRadius: number; // blur radius in cells for `detail`
};

export const DEFAULT_TONE: ToneOptions = {
  contrast: 1.15,
  brightness: 0,
  gamma: 1,
  edges: 0.3,
  threshold: 0.96,
  knockout: 0,
  invert: false,
  autoLevels: false,
  detail: 0,
  detailRadius: 5,
};

export type Rect = { sx: number; sy: number; sw: number; sh: number };

/**
 * Source rect that covers a target aspect ratio, honoring a focal point.
 * zoom > 1 crops in around the focus; zoom < 1 pulls out past the image edges
 * (the overflow samples as blank paper) and the image is placed by `anchor`
 * (0 = start, 0.5 = centred, 1 = end) on that axis.
 */
export function coverRect(
  srcW: number,
  srcH: number,
  targetAspect: number,
  focusX = 0.5,
  focusY = 0.5,
  zoom = 1,
  anchorX = 0.5,
  anchorY = 0.5,
): Rect {
  const srcAspect = srcW / srcH;
  let sw = srcW;
  let sh = srcH;
  if (srcAspect > targetAspect) sw = srcH * targetAspect;
  else sh = srcW / targetAspect;
  const z = Math.max(0.2, zoom);
  sw /= z;
  sh /= z;
  const place = (size: number, win: number, focus: number, anchor: number) =>
    win > size
      ? (size - win) * anchor
      : Math.min(Math.max(0, size * focus - win / 2), size - win);
  return { sx: place(srcW, sw, focusX, anchorX), sy: place(srcH, sh, focusY, anchorY), sw, sh };
}

let sampleCanvas: HTMLCanvasElement | null = null;
let sampleCtx: CanvasRenderingContext2D | null = null;

function getSampler(w: number, h: number) {
  if (!sampleCanvas) {
    sampleCanvas = document.createElement("canvas");
    sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  }
  if (sampleCanvas.width !== w) sampleCanvas.width = w;
  if (sampleCanvas.height !== h) sampleCanvas.height = h;
  return sampleCtx!;
}

/**
 * Average luminance per cell (0 = black, 1 = white) using 3× supersampling.
 * Transparent pixels count as white (paper).
 */
export function sampleLuminance(
  source: CanvasImageSource,
  rect: Rect,
  cols: number,
  rows: number,
): Float32Array {
  const S = 3;
  const w = cols * S;
  const h = rows * S;
  const ctx = getSampler(w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const out = new Float32Array(cols * rows);
  const inv = 1 / (S * S * 255);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      for (let y = 0; y < S; y++) {
        let p = ((r * S + y) * w + c * S) * 4;
        for (let x = 0; x < S; x++, p += 4) {
          const a = data[p + 3] / 255;
          const l = 0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2];
          sum += l * a + 255 * (1 - a);
        }
      }
      out[r * cols + c] = sum * inv;
    }
  }
  return out;
}

/** Local contrast: lum + amount × (lum − box blur). Brings out detail in shadows. */
function localContrast(lum: Float32Array, cols: number, rows: number, amount: number, radius: number) {
  // summed-area table for O(1) box means
  const W = cols + 1;
  const sat = new Float64Array(W * (rows + 1));
  for (let r = 0; r < rows; r++) {
    let rowSum = 0;
    for (let c = 0; c < cols; c++) {
      rowSum += lum[r * cols + c];
      sat[(r + 1) * W + c + 1] = sat[r * W + c + 1] + rowSum;
    }
  }
  const out = new Float32Array(lum.length);
  const rad = Math.max(1, Math.round(radius));
  // cells are ~2x taller than wide, so the horizontal radius is doubled
  const rx = rad * 2;
  for (let r = 0; r < rows; r++) {
    const y0 = Math.max(0, r - rad);
    const y1 = Math.min(rows, r + rad + 1);
    for (let c = 0; c < cols; c++) {
      const x0 = Math.max(0, c - rx);
      const x1 = Math.min(cols, c + rx + 1);
      const sum = sat[y1 * W + x1] - sat[y0 * W + x1] - sat[y1 * W + x0] + sat[y0 * W + x0];
      const mean = sum / ((y1 - y0) * (x1 - x0));
      const i = r * cols + c;
      out[i] = lum[i] + amount * (lum[i] - mean);
    }
  }
  return out;
}

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Marks cells connected to the border whose luminance matches the border's median. */
function backgroundMask(lum: Float32Array, cols: number, rows: number, tol: number) {
  const border: number[] = [];
  for (let c = 0; c < cols; c++) border.push(lum[c], lum[(rows - 1) * cols + c]);
  for (let r = 0; r < rows; r++) border.push(lum[r * cols], lum[r * cols + cols - 1]);
  border.sort((a, b) => a - b);
  const bg = border[border.length >> 1];

  const mask = new Uint8Array(cols * rows);
  const stack: number[] = [];
  const push = (i: number) => {
    if (!mask[i] && Math.abs(lum[i] - bg) <= tol) {
      mask[i] = 1;
      stack.push(i);
    }
  };
  for (let c = 0; c < cols; c++) {
    push(c);
    push((rows - 1) * cols + c);
  }
  for (let r = 0; r < rows; r++) {
    push(r * cols);
    push(r * cols + cols - 1);
  }
  while (stack.length) {
    const i = stack.pop()!;
    const c = i % cols;
    const r = (i - c) / cols;
    if (c > 0) push(i - 1);
    if (c < cols - 1) push(i + 1);
    if (r > 0) push(i - cols);
    if (r < rows - 1) push(i + cols);
  }
  return mask;
}

/**
 * Applies tonal correction and maps luminance to ramp indices.
 * Returns ramp indices (0 = blank) per cell.
 */
export function mapToRamp(
  lum: Float32Array,
  cols: number,
  rows: number,
  rampLength: number,
  tone: ToneOptions,
): Uint8Array {
  const n = cols * rows;
  const out = new Uint8Array(n);
  const mask = tone.knockout > 0 ? backgroundMask(lum, cols, rows, tone.knockout) : null;
  if (tone.detail > 0) lum = localContrast(lum, cols, rows, tone.detail, tone.detailRadius);

  let lo = 0;
  let span = 1;
  if (tone.autoLevels) {
    const hist = new Uint32Array(256);
    let total = 0;
    for (let i = 0; i < n; i++) {
      if (mask && mask[i]) continue;
      hist[Math.min(255, (lum[i] * 255) | 0)]++;
      total++;
    }
    if (total > 16) {
      const pick = (q: number) => {
        let acc = 0;
        for (let b = 0; b < 256; b++) if ((acc += hist[b]) >= total * q) return b / 255;
        return 1;
      };
      lo = pick(0.02);
      span = Math.max(0.08, pick(0.98) - lo);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (mask && mask[i]) continue;
      let l = (lum[i] - lo) / span;

      if (tone.edges > 0 && c > 0 && r > 0 && c < cols - 1 && r < rows - 1) {
        const tl = lum[i - cols - 1], t = lum[i - cols], tr = lum[i - cols + 1];
        const ml = lum[i - 1], mr = lum[i + 1];
        const bl = lum[i + cols - 1], b = lum[i + cols], br = lum[i + cols + 1];
        const gx = -tl - 2 * ml - bl + tr + 2 * mr + br;
        const gy = -tl - 2 * t - tr + bl + 2 * b + br;
        l -= tone.edges * Math.min(1, (Math.sqrt(gx * gx + gy * gy) * 0.5) / span);
      }

      if (tone.invert) l = 1 - l;
      l = (l - 0.5) * tone.contrast + 0.5 + tone.brightness;
      l = clamp01(l);
      if (tone.gamma !== 1) l = Math.pow(l, tone.gamma);
      if (l >= tone.threshold) continue;

      out[i] = Math.min(rampLength - 1, Math.max(1, Math.round((1 - l) * (rampLength - 1))));
    }
  }
  return out;
}

/** Cheap deterministic hash → [0, 1). */
export function hash01(n: number) {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
