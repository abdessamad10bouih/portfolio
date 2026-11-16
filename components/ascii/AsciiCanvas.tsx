"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { AsciiRenderer, type AsciiStats, type DrawSource, type LensMode } from "./renderer";
import { RAMPS, type ToneOptions } from "./engine";
import { onAppReady } from "@/components/animations/ready";

export type AsciiCanvasProps = {
  /** Image URL. Takes precedence over `draw`. */
  src?: string;
  /** Procedural source, drawn black-on-white into an offscreen canvas. */
  draw?: DrawSource;
  /** Change to morph from the previous `draw` to the new one. */
  drawKey?: string;
  /** Used when `src` fails to load. */
  fallbackDraw?: DrawSource;
  ramp?: string;
  cellSize?: number;
  /** Cell size on touch devices / narrow viewports (lower density = cheaper). */
  cellSizeCompact?: number;
  /** Pointer field radius on touch / narrow viewports. */
  lensRadiusCompact?: number;
  /** Cell size while `active` is true (density transition). */
  activeCellSize?: number;
  active?: boolean;
  lineHeight?: number;
  tone?: Partial<ToneOptions>;
  color?: string;
  accent?: string;
  paper?: string;
  /** Glyph for blank cells (a background dot field), e.g. ".". */
  fill?: string;
  fillColor?: string;
  focus?: [number, number];
  zoom?: number;
  /** Zoom as a function of the frame aspect ratio (keep the function stable). */
  fitZoom?: (aspect: number) => number;
  /** Where the image sits when the frame is larger than it (0..1 per axis). */
  anchor?: [number, number];
  lens?: LensMode;
  lensRadius?: number;
  /** Assemble from scattered characters. */
  intro?: boolean;
  introDelay?: number;
  introDuration?: number;
  /** "mount": start after load. "inview": start when scrolled into view. */
  introTrigger?: "mount" | "inview";
  morphDuration?: number;
  label: string;
  className?: string;
  onStats?: (stats: AsciiStats) => void;
  onReady?: () => void;
};

const COMPACT_QUERY = "(pointer: coarse), (max-width: 767px)";
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function monoFamily() {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains").trim();
  return v || "ui-monospace, monospace";
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function AsciiCanvas({
  src,
  draw,
  drawKey,
  fallbackDraw,
  ramp = RAMPS.portrait,
  cellSize = 9,
  cellSizeCompact,
  activeCellSize,
  active = false,
  lineHeight = 1.1,
  tone,
  color = "#171717",
  accent = "#3266B5",
  paper = "#F3F1EB",
  fill = "",
  fillColor = "#B7B5AE",
  focus = [0.5, 0.4],
  zoom = 1,
  fitZoom,
  anchor = [0.5, 0.5],
  lens = false,
  lensRadius = 90,
  lensRadiusCompact,
  intro = false,
  introDelay = 0,
  introDuration = 2.4,
  introTrigger = "mount",
  morphDuration = 0.7,
  label,
  className,
  onStats,
  onReady,
}: AsciiCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<AsciiRenderer | null>(null);
  const envRef = useRef({ compact: false, reduced: false });
  const sizeRef = useRef({ value: cellSize });
  const [ready, setReady] = useState(false);

  // Keep latest props reachable from long-lived effects without re-running them.
  const latest = useRef({ draw, fallbackDraw, onStats, onReady, morphDuration });
  useEffect(() => {
    latest.current = { draw, fallbackDraw, onStats, onReady, morphDuration };
  });

  const baseSize = () =>
    envRef.current.compact && cellSizeCompact ? cellSizeCompact : cellSize;

  /* ---------------------------------------------------------- mount / source */
  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const mqCompact = window.matchMedia(COMPACT_QUERY);
    const mqReduced = window.matchMedia(REDUCED_QUERY);
    envRef.current = { compact: mqCompact.matches, reduced: mqReduced.matches };
    sizeRef.current.value = baseSize();

    let disposed = false;
    let introTween: gsap.core.Tween | null = null;
    const family = monoFamily();
    const renderer = new AsciiRenderer(canvas, {
      ramp,
      cellSize: sizeRef.current.value,
      lineHeight,
      tone: tone as ToneOptions,
      color,
      accent,
      paper,
      fill,
      fillColor,
      focus,
      zoom,
      fitZoom: fitZoom ?? null,
      anchor,
      lens,
      lensRadius: envRef.current.compact && lensRadiusCompact ? lensRadiusCompact : lensRadius,
      fontFamily: family,
    });
    renderer.onStats = (s) => latest.current.onStats?.(s);
    rendererRef.current = renderer;
    if (intro && !envRef.current.reduced) renderer.setIntro(0);

    const measure = () => {
      const r = wrap.getBoundingClientRect();
      renderer.setSize(r.width, r.height, Math.min(window.devicePixelRatio || 1, 2));
    };

    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(measure);
    });

    const io = new IntersectionObserver(
      ([entry]) => {
        renderer.setVisible(entry.isIntersecting);
        if (entry.isIntersecting && introTrigger === "inview") startIntro();
      },
      { rootMargin: "120px 0px", threshold: 0 },
    );

    let introStarted = false;
    let offReady = () => {};
    let loaded = false;
    function startIntro() {
      if (introStarted || !loaded || !intro || envRef.current.reduced) return;
      introStarted = true;
      const state = { p: 0 };
      introTween = gsap.to(state, {
        p: 1,
        duration: introDuration,
        delay: introDelay,
        ease: "power1.inOut",
        onUpdate: () => renderer.setIntro(state.p),
      });
    }

    const onCompact = () => {
      envRef.current.compact = mqCompact.matches;
      sizeRef.current.value = baseSize();
      renderer.setOptions({
        cellSize: sizeRef.current.value,
        lensRadius: mqCompact.matches && lensRadiusCompact ? lensRadiusCompact : lensRadius,
      });
    };
    const onReduced = () => {
      envRef.current.reduced = mqReduced.matches;
      if (mqReduced.matches) {
        introTween?.progress(1);
        renderer.setIntro(1);
      }
    };
    mqCompact.addEventListener("change", onCompact);
    mqReduced.addEventListener("change", onReduced);

    (async () => {
      try {
        await document.fonts.load(`${sizeRef.current.value}px ${family}`);
      } catch {
        /* fall back to whatever is available */
      }
      if (disposed) return;
      measure();
      ro.observe(wrap);

      let source: HTMLImageElement | null = null;
      if (src) {
        try {
          source = await loadImage(src);
        } catch {
          source = null;
        }
      }
      if (disposed) return;
      if (source) renderer.setImage(source);
      else {
        const d = latest.current.draw ?? latest.current.fallbackDraw;
        if (d) renderer.setDraw(d);
      }
      loaded = true;
      setReady(true);
      latest.current.onReady?.();
      if (introTrigger === "mount") offReady = onAppReady(startIntro);
      io.observe(wrap);
    })();

    return () => {
      disposed = true;
      offReady();
      introTween?.kill();
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(resizeRaf);
      mqCompact.removeEventListener("change", onCompact);
      mqReduced.removeEventListener("change", onReduced);
      renderer.destroy();
      rendererRef.current = null;
    };
    // Source identity and structural options are fixed for a mounted canvas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  /* --------------------------------------------------------- morph on drawKey */
  const firstKey = useRef(true);
  useEffect(() => {
    if (firstKey.current) {
      firstKey.current = false;
      return;
    }
    const r = rendererRef.current;
    const d = latest.current.draw;
    if (!r || !d || src) return;
    r.setDraw(d, envRef.current.reduced ? 0 : latest.current.morphDuration);
  }, [drawKey, src]);

  /* ------------------------------------------------- density on active state */
  useEffect(() => {
    const r = rendererRef.current;
    if (!r || !activeCellSize || envRef.current.compact) return;
    const target = active ? activeCellSize : cellSize;
    const state = sizeRef.current;
    if (envRef.current.reduced) {
      state.value = target;
      r.setOptions({ cellSize: target });
      return;
    }
    const tween = gsap.to(state, {
      value: target,
      duration: 0.55,
      ease: "steps(5)",
      onUpdate: () => r.setOptions({ cellSize: state.value }),
    });
    return () => {
      tween.kill();
    };
  }, [active, activeCellSize, cellSize]);

  /* ------------------------------------------------------------ live colors */
  useEffect(() => {
    rendererRef.current?.setOptions({ color, accent });
  }, [color, accent]);

  /* ---------------------------------------------------------------- pointer */
  const pulseRef = useRef(0);
  useEffect(() => () => window.clearTimeout(pulseRef.current), []);

  const local = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top] as const;
  };
  // Mouse and pen: the field follows the pointer.
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || envRef.current.reduced) return;
    rendererRef.current?.pointerMove(...local(e));
  };
  const onPointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "touch") rendererRef.current?.pointerLeave();
  };
  // Touch: a tap sends a short pulse through the field, scrolling stays native.
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "touch" || envRef.current.reduced) return;
    rendererRef.current?.pointerMove(...local(e));
    window.clearTimeout(pulseRef.current);
    pulseRef.current = window.setTimeout(() => rendererRef.current?.pointerLeave(), 700);
  };

  return (
    <div
      ref={wrapRef}
      className={className}
      data-ready={ready || undefined}
      onPointerMove={lens ? onPointerMove : undefined}
      onPointerLeave={lens ? onPointerLeave : undefined}
      onPointerDown={lens ? onPointerDown : undefined}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        className="absolute inset-0 h-full w-full"
      />
    </div>
  );
}
