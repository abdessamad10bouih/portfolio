"use client";

import { useEffect, useRef } from "react";
import { DEFAULT_TONE, RAMPS, coverRect, mapToRamp, sampleLuminance, type ToneOptions } from "./engine";

type Props = {
  src: string;
  label: string;
  /** Font size of a cell in CSS px. */
  cellSize?: number;
  color?: string;
  tone?: Partial<ToneOptions>;
  className?: string;
};

/**
 * Plays a (muted, hidden) video and redraws every decoded frame as ASCII.
 * Uses requestVideoFrameCallback where available so it only draws new frames.
 * With reduced motion the first frame is drawn and the video stays paused.
 */
export function AsciiVideo({ src, label, cellSize = 6, color = "#171717", tone, className }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const toneRef = useRef(tone);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const video = videoRef.current!;
    const ctx = canvas.getContext("2d")!;
    const ramp = RAMPS.portrait;
    const t: ToneOptions = { ...DEFAULT_TONE, ...toneRef.current };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const family =
      getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains").trim() ||
      "ui-monospace, monospace";
    // glyph strength follows its place on the ramp (same tonal look as the portraits)
    const alpha = Array.from({ length: ramp.length }, (_, k) =>
      k ? 0.38 + 0.62 * Math.pow(k / (ramp.length - 1), 0.85) : 0,
    );

    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let cw = 0;
    let ch = 0;
    let disposed = false;
    let raf = 0;
    let vfc = 0;

    const draw = () => {
      if (!video.videoWidth || !cols) return;
      const rect = coverRect(video.videoWidth, video.videoHeight, (cols * cw) / (rows * ch), 0.5, 1);
      const lum = sampleLuminance(video, rect, cols, rows);
      const idx = mapToRamp(lum, cols, rows, ramp.length, t);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      const ox = (w - cols * cw) / 2;
      const oy = h - rows * ch; // feet sit on the bottom edge
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const k = idx[r * cols + c];
          if (!k) continue;
          ctx.globalAlpha = alpha[k];
          ctx.fillText(ramp[k], ox + c * cw + cw / 2, oy + r * ch + ch / 2);
        }
      }
      ctx.globalAlpha = 1;
    };

    const layout = () => {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `${cellSize}px ${family}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      cw = ctx.measureText("M").width || cellSize * 0.6;
      ch = cellSize * 1.1;
      cols = Math.max(1, Math.floor(w / cw));
      rows = Math.max(1, Math.floor(h / ch));
      draw();
    };

    const schedule = () => {
      if (disposed || reduced) return;
      if ("requestVideoFrameCallback" in video) vfc = video.requestVideoFrameCallback(loop);
      else raf = requestAnimationFrame(loop);
    };
    function loop() {
      draw();
      schedule();
    }

    const ro = new ResizeObserver(layout);
    const start = async () => {
      if (disposed) return;
      await document.fonts.load(`${cellSize}px ${family}`).catch(() => {});
      layout();
      ro.observe(wrap);
      if (!reduced) {
        await video.play().catch(() => {});
        schedule();
      }
    };
    if (video.readyState >= 2) start();
    else video.addEventListener("loadeddata", start, { once: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (vfc && "cancelVideoFrameCallback" in video) video.cancelVideoFrameCallback(vfc);
      video.removeEventListener("loadeddata", start);
      ro.disconnect();
      video.pause();
    };
  }, [src, cellSize, color]);

  return (
    <div ref={wrapRef} className={className}>
      <video
        ref={videoRef}
        src={src}
        muted
        playsInline
        loop
        preload="auto"
        aria-hidden
        className="pointer-events-none absolute size-px opacity-0"
      />
      <canvas ref={canvasRef} role="img" aria-label={label} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
