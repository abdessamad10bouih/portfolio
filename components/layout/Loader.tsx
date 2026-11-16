"use client";

import { useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/components/animations/gsap";
import { markAppReady } from "@/components/animations/ready";
import { AsciiVideo } from "@/components/ascii/AsciiVideo";

/** Assets the first screen needs; progress is the share of them that have arrived. */
const CRITICAL_IMAGES = ["/images/pfp-ascii.jpg", "/images/davinci-ascii.jpg"];
const MIN_MS = 2600; // long enough to see the walk
const MIN_MS_REDUCED = 500;
const MAX_MS = 9000; // never hold the site hostage on a slow asset

const pad3 = (n: number) => String(n).padStart(3, "0");

function loadImage(src: string) {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = img.onerror = () => resolve();
    img.src = src;
  });
}

/**
 * Loading screen: a line fills 0 → 100% while an ASCII render of the walking
 * video travels along its leading edge. When done, the screen wipes up and the
 * app is marked ready so the hero entrance plays.
 */
export function Loader() {
  const [gone, setGone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const walkerRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const html = document.documentElement;
      html.style.overflow = "hidden";
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const minMs = reduced ? MIN_MS_REDUCED : MIN_MS;

      const tasks = [
        document.fonts.ready.then(() => undefined),
        ...CRITICAL_IMAGES.map(loadImage),
        new Promise<void>((resolve) => {
          if (document.readyState === "complete") resolve();
          else window.addEventListener("load", () => resolve(), { once: true });
        }),
      ];
      let done = 0;
      tasks.forEach((p) => p.then(() => done++));

      const t0 = performance.now();
      let shown = 0;
      let finished = false;
      let lineW = lineRef.current!.getBoundingClientRect().width;
      const onResize = () => (lineW = lineRef.current!.getBoundingClientRect().width);
      window.addEventListener("resize", onResize);

      const render = (p: number) => {
        fillRef.current!.style.transform = `scaleX(${p})`;
        const walker = walkerRef.current!;
        walker.style.transform = `translateX(${p * lineW - walker.offsetWidth / 2}px)`;
        countRef.current!.textContent = pad3(Math.round(p * 100));
      };

      const finish = () => {
        finished = true;
        gsap
          .timeline({
            onComplete: () => {
              html.style.overflow = "";
              window.removeEventListener("resize", onResize);
              setGone(true);
              ScrollTrigger.refresh();
            },
          })
          .to({}, { duration: reduced ? 0 : 0.35 })
          .add(() => markAppReady())
          .to(rootRef.current, {
            clipPath: "inset(0% 0% 100% 0%)",
            duration: reduced ? 0.01 : 1,
            ease: "expo.inOut",
          });
      };

      const tick = () => {
        if (finished) return;
        const elapsed = performance.now() - t0;
        const real = elapsed > MAX_MS ? 1 : done / tasks.length;
        const target = Math.min(real, Math.min(1, elapsed / minMs));
        shown += (target - shown) * 0.1;
        if (target === 1 && shown > 0.996) shown = 1;
        render(shown);
        if (shown >= 1) finish();
      };
      gsap.ticker.add(tick);

      return () => {
        gsap.ticker.remove(tick);
        window.removeEventListener("resize", onResize);
        html.style.overflow = "";
      };
    },
    { scope: rootRef },
  );

  if (gone) return null;

  return (
    <div
      ref={rootRef}
      role="progressbar"
      aria-label="Loading the portfolio"
      aria-valuemin={0}
      aria-valuemax={100}
      className="loader fixed inset-0 z-[200] flex-col justify-between bg-paper px-gutter py-5 text-ink"
    >
      <div className="meta flex justify-between">
        <span>
          A.Bouih <span className="text-graphite">/ Archive</span>
        </span>
        <span className="text-graphite">Loading</span>
      </div>

      <div className="mx-auto w-full max-w-[1100px] pt-[clamp(140px,30vh,280px)]">
        <div ref={lineRef} className="relative h-px w-full bg-ink/15">
          {/* walker rides the leading edge, feet on the line */}
          <div
            ref={walkerRef}
            className="absolute bottom-full left-0 aspect-[276/406] h-[clamp(140px,30vh,280px)] will-change-transform"
          >
            <AsciiVideo
              src="/videos/walk-ascii.mp4"
              label="ASCII animation of Abdessamad walking"
              cellSize={5}
              tone={{ autoLevels: true, contrast: 1.1, detail: 0.8, detailRadius: 3, knockout: 0.07, threshold: 0.94 }}
              className="absolute inset-0"
            />
          </div>
          <div
            ref={fillRef}
            className="absolute inset-x-0 -top-px h-[3px] origin-left bg-ink"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
        <div className="meta mt-3 flex justify-between text-graphite">
          <span>000</span>
          <span>100</span>
        </div>
      </div>

      <div className="flex items-end justify-between gap-6">
        <span className="meta text-graphite">Ouarzazate, MA</span>
        <span className="display flex items-start text-[clamp(3rem,10vw,9rem)] leading-[0.8]">
          <span ref={countRef} className="tabular-nums">
            000
          </span>
          <span className="meta ml-1 mt-1 text-[0.7rem] font-normal">%</span>
        </span>
      </div>
    </div>
  );
}
