"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { projects } from "@/content/cv";
import { AsciiCanvas } from "@/components/ascii/AsciiCanvas";
import { RAMPS } from "@/components/ascii/engine";
import { techMark } from "@/components/ascii/sources";
import { gsap, SCRAMBLE_CHARS, useGSAP } from "@/components/animations/gsap";

const N = projects.length;
const TILT = (-12 * Math.PI) / 180; // orbit plane tilt
const SPEED = 0.18; // rad/s while idle
const SLOW = 0.03; // while the pointer is over the stage
const pad = (n: number) => String(n).padStart(2, "0");

/** "github.com/user/repo" style label from a URL. */
function prettyUrl(url: string) {
  try {
    const u = new URL(url);
    return (u.host.replace(/^www\./, "") + u.pathname).replace(/\/$/, "");
  } catch {
    return url;
  }
}

/**
 * Link tile: ink fills up from the bottom on hover. Without a URL it renders as
 * a dashed "coming soon" placeholder (not focusable, not a link).
 */
function ProjectLink({
  index,
  label,
  href,
  project,
}: {
  index: string;
  label: string;
  href: string;
  project: string;
}) {
  const head = (
    <span className="relative flex items-center justify-between gap-2">
      <span>
        <span className="opacity-60">({index})</span> {label}
      </span>
      <span
        aria-hidden
        className="inline-block transition-transform duration-500 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
      >
        {href ? "↗" : "—"}
      </span>
    </span>
  );

  if (!href) {
    return (
      <div
        aria-disabled
        className="meta flex min-h-[4.25rem] flex-col justify-between border border-dashed border-ink/30 p-3 text-graphite"
      >
        {head}
        <span className="relative normal-case">Coming soon</span>
      </div>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`${label} for ${project} (opens in a new tab)`}
      className="meta group relative flex min-h-[4.25rem] flex-col justify-between overflow-hidden border border-ink p-3 transition-colors duration-500 hover:text-paper focus-visible:text-paper"
    >
      <span
        aria-hidden
        className="absolute inset-0 origin-bottom scale-y-0 bg-ink transition-transform duration-500 ease-out-expo group-hover:scale-y-100 group-focus-visible:scale-y-100"
      />
      {head}
      <span className="relative truncate normal-case">{prettyUrl(href)}</span>
    </a>
  );
}

/** Full figure, centred on the body, raised fingertips on the circle edge — as in the drawing. */
const vitruvianZoom = () => 0.93;

export function ProjectOrbit() {
  const [sel, setSel] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const circleRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const orbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const motion = useRef({ angle: Math.PI / 2, speed: SPEED, target: SPEED });

  // Preview frame in the detail panel: ASCII at rest, decoded to the image on hover.
  const [preview, setPreview] = useState(false);
  const imgRef = useRef<HTMLDivElement>(null);
  const scanRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  const show = (i?: number) => {
    window.clearTimeout(hideTimer.current);
    if (i !== undefined) setSel(i);
    setPreview(true);
  };
  // small delay so moving between neighbouring orbs doesn't flicker
  const hide = () => {
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setPreview(false), 160);
  };

  /* ------------------------------------------------------------ orbit loop */
  useGSAP(
    () => {
      const stage = stageRef.current!;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const st = motion.current;
      let rx = 0;
      let ry = 0;
      let visible = false;
      const cos = Math.cos(TILT);
      const sin = Math.sin(TILT);

      const place = () => {
        for (let i = 0; i < N; i++) {
          const el = orbRefs.current[i];
          if (!el) continue;
          const a = st.angle + (i / N) * Math.PI * 2;
          const x = Math.cos(a) * rx;
          const y = Math.sin(a) * ry;
          const depth = (Math.sin(a) + 1) / 2; // 0 = far side, 1 = near side
          const s = 0.64 + depth * 0.44;
          el.style.transform = `translate(-50%, -50%) translate3d(${(x * cos - y * sin).toFixed(1)}px, ${(x * sin + y * cos).toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
          el.style.zIndex = depth > 0.5 ? "30" : "10";
          el.style.opacity = (0.45 + depth * 0.55).toFixed(3);
        }
      };

      const layout = () => {
        const { width: w, height: h } = stage.getBoundingClientRect();
        const narrow = w < 640;
        const d = Math.min(w * (narrow ? 0.64 : 0.5), h * (narrow ? 0.64 : 0.8));
        rx = w * (narrow ? 0.43 : 0.46);
        ry = Math.min(h * 0.17, d * 0.36);
        const c = circleRef.current!;
        c.style.width = c.style.height = `${d}px`;
        const r = ringRef.current!;
        r.style.width = `${rx * 2}px`;
        r.style.height = `${ry * 2}px`;
        place();
      };

      layout();
      const ro = new ResizeObserver(layout);
      ro.observe(stage);
      const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
      io.observe(stage);

      const tick = (_t: number, dt: number) => {
        if (!visible) return;
        const sec = Math.min(dt, 64) / 1000;
        st.speed += (st.target - st.speed) * Math.min(1, sec * 4);
        st.angle += st.speed * sec;
        place();
      };
      if (!reduced) gsap.ticker.add(tick);

      return () => {
        gsap.ticker.remove(tick);
        ro.disconnect();
        io.disconnect();
      };
    },
    { scope: stageRef },
  );

  /* ------------------------------------------------- detail panel transition */
  const first = useRef(true);
  useGSAP(
    () => {
      if (first.current) {
        first.current = false;
        return;
      }
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(
        "[data-panel-item]",
        { autoAlpha: 0, y: 10 },
        { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.05, ease: "expo.out", overwrite: true },
      );
      if (nameRef.current) {
        gsap.to(nameRef.current, {
          duration: 0.7,
          ease: "none",
          overwrite: true,
          scrambleText: { text: projects[sel].name, chars: SCRAMBLE_CHARS, speed: 0.8 },
        });
      }
    },
    { dependencies: [sel], scope: panelRef },
  );

  /* ------------------------------------------ preview frame: decode on hover */
  useGSAP(
    () => {
      const img = imgRef.current;
      const scan = scanRef.current;
      if (!img) return;
      const d = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1;

      if (!preview) {
        gsap.to(img, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.45 * d, ease: "power2.inOut", overwrite: true });
        if (scan) gsap.set(scan, { autoAlpha: 0 });
        return;
      }
      const tl = gsap.timeline();
      tl.fromTo(
        img,
        { clipPath: "inset(0% 0% 100% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 0.9 * d, ease: "power2.inOut", overwrite: true },
        0.3 * d,
      );
      if (scan) {
        tl.fromTo(
          scan,
          { yPercent: 0, autoAlpha: 1 },
          { yPercent: 100, duration: 0.9 * d, ease: "power2.inOut" },
          0.3 * d,
        ).set(scan, { autoAlpha: 0 });
      }
    },
    { dependencies: [preview, sel] },
  );

  const steer = (target: number) => (motion.current.target = target);
  const p = projects[sel];
  const placeholder = useMemo(() => techMark(pad(sel + 1), sel), [sel]);

  return (
    <div className="mt-6 grid grid-cols-1 items-center gap-x-6 gap-y-8 lg:grid-cols-12">
      {/* Stage */}
      <div
        ref={stageRef}
        className="relative aspect-square w-full sm:aspect-[5/4] lg:order-2 lg:col-span-8 lg:aspect-auto lg:h-[min(72vh,600px)]"
        onPointerEnter={(e) => e.pointerType === "mouse" && steer(SLOW)}
        onPointerLeave={() => steer(SPEED)}
      >
        {/* orbit path */}
        <div
          ref={ringRef}
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 rounded-[50%] border border-dashed border-ink/25"
          style={{ transform: `translate(-50%, -50%) rotate(${TILT}rad)` }}
        />

        {/* centre: Vitruvian study */}
        <div
          ref={circleRef}
          className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border border-ink bg-paper"
        >
          <AsciiCanvas
            src="/images/davinci-ascii.jpg"
            label="ASCII render of Abdessamad Bouih standing with arms outstretched, in the Vitruvian pose"
            ramp={RAMPS.portrait}
            cellSize={4.8}
            cellSizeCompact={4}
            lineHeight={1.12}
            tone={{
              autoLevels: true,
              contrast: 1.1,
              edges: 0.2,
              gamma: 0.9,
              detail: 1.6,
              detailRadius: 3,
              knockout: 0.05,
              threshold: 0.95,
            }}
            focus={[0.5, 0.54]}
            fitZoom={vitruvianZoom}
            anchor={[0.5, 0]}
            fill="."
            fillColor="#D3D0C7"
            lens="repel"
            lensRadius={70}
            lensRadiusCompact={56}
            intro
            introTrigger="inview"
            introDuration={2}
            className="absolute inset-0"
          />
          {/* Vitruvian square */}
          <svg
            aria-hidden
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 h-full w-full"
            fill="none"
          >
            <rect x="15" y="21" width="70" height="70" stroke="#171717" strokeOpacity="0.28" strokeWidth="0.25" vectorEffect="non-scaling-stroke" />
            <line x1="50" y1="0" x2="50" y2="4" stroke="#171717" strokeWidth="0.25" vectorEffect="non-scaling-stroke" />
            <line x1="50" y1="96" x2="50" y2="100" stroke="#171717" strokeWidth="0.25" vectorEffect="non-scaling-stroke" />
            <line x1="0" y1="50" x2="4" y2="50" stroke="#171717" strokeWidth="0.25" vectorEffect="non-scaling-stroke" />
            <line x1="96" y1="50" x2="100" y2="50" stroke="#171717" strokeWidth="0.25" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>

        {/* orbs */}
        {projects.map((proj, i) => {
          const active = i === sel;
          return (
            <button
              key={proj.id}
              ref={(el) => {
                orbRefs.current[i] = el;
              }}
              type="button"
              aria-pressed={active}
              aria-label={`${pad(i + 1)} — ${proj.name}`}
              onPointerEnter={(e) => {
                if (e.pointerType !== "mouse") return;
                show(i);
                steer(0);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== "mouse") return;
                steer(SLOW);
                hide();
              }}
              onFocus={() => {
                show(i);
                steer(0);
              }}
              onBlur={() => {
                steer(SPEED);
                hide();
              }}
              onClick={() => show(i)}
              className={`group absolute left-1/2 top-1/2 flex size-[clamp(3.3rem,6.2vw,6rem)] flex-col items-center justify-center gap-0.5 overflow-hidden rounded-full border transition-[background,color,border-color] duration-300 will-change-transform ${
                active
                  ? "border-cobalt bg-[radial-gradient(circle_at_34%_28%,#7c9fd8_0%,#3266b5_48%,#1d4280_100%)] text-paper"
                  : "border-ink/70 bg-[radial-gradient(circle_at_34%_28%,#fdfcf8_0%,#f3f1eb_40%,#d6d3c8_100%)] text-ink hover:border-cobalt"
              }`}
            >
              {/* halftone shading on the dark side of the sphere */}
              <span
                aria-hidden
                className={`halftone pointer-events-none absolute inset-0 rounded-full opacity-25 [mask-image:radial-gradient(circle_at_72%_78%,#000_0%,transparent_62%)] ${
                  active ? "text-paper" : "text-ink"
                }`}
              />
              <span className="relative font-mono text-[clamp(0.5rem,0.7vw,0.66rem)] opacity-70">{pad(i + 1)}</span>
              <span className="relative px-1 text-center font-display text-[clamp(0.5rem,0.82vw,0.78rem)] font-bold uppercase leading-none tracking-[-0.01em]">
                {proj.short}
              </span>
            </button>
          );
        })}

        <p className="meta absolute bottom-0 left-0 text-graphite">
          Fig. 03 — Vitruvian study, {N} projects in orbit
        </p>
      </div>

      {/* Detail panel */}
      <div
        ref={panelRef}
        className="lg:order-1 lg:col-span-4"
        aria-live="polite"
        onPointerEnter={(e) => e.pointerType === "mouse" && show()}
        onPointerLeave={(e) => e.pointerType === "mouse" && hide()}
      >
        <figure
          className="relative mb-7"
          onPointerUp={(e) => e.pointerType === "touch" && setPreview((v) => !v)}
        >
          
          {/* crop marks */}
          <span aria-hidden className="absolute -left-1.5 -top-1.5 size-2.5 border-l border-t border-ink" />
          <span aria-hidden className="absolute -right-1.5 -top-1.5 size-2.5 border-r border-t border-ink" />
          <span aria-hidden className="absolute -bottom-1.5 -left-1.5 size-2.5 border-b border-l border-ink" />
          <span aria-hidden className="absolute -bottom-1.5 -right-1.5 size-2.5 border-b border-r border-ink" />
        </figure>

        <p data-panel-item className="meta flex items-center gap-3 text-graphite">
          <span className="text-ink">
            {pad(sel + 1)} / {pad(N)}
          </span>
          <span className="h-px flex-1 bg-ink/20" />
          <span>{p.role}</span>
        </p>
        <h3
          ref={nameRef}
          className="display mt-4 min-h-[1.8em] text-[clamp(1.8rem,2.7vw,2.7rem)] leading-[0.9]"
        >
          {p.name}
        </h3>
        <p data-panel-item className="mt-3 max-w-[46ch] text-[0.95rem] leading-[1.6] text-ink/80">
          {p.summary}
        </p>
        <dl data-panel-item className="meta mt-6 grid grid-cols-[5.5rem_1fr] gap-y-1.5 border-t border-ink/15 pt-4">
          <dt className="text-graphite">Role</dt>
          <dd>{p.role}</dd>
          {p.stack ? (
            <>
              <dt className="text-graphite">Stack</dt>
              <dd>{p.stack.join(" · ")}</dd>
            </>
          ) : null}
          {p.context ? (
            <>
              <dt className="text-graphite">Context</dt>
              <dd>{p.context}</dd>
            </>
          ) : null}
        </dl>

        <div data-panel-item className="mt-5 grid grid-cols-2 gap-2">
          <ProjectLink index="A" label="Live site" href={p.links.live} project={p.name} />
          <ProjectLink index="B" label="Source code" href={p.links.code} project={p.name} />
        </div>

        <div className="meta mt-8 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSel((sel - 1 + N) % N)}
            className="border border-ink/25 px-3 py-1.5 transition-colors hover:border-ink"
            aria-label="Previous project"
          >
            ← Prev
          </button>
          <button
            type="button"
            onClick={() => setSel((sel + 1) % N)}
            className="border border-ink/25 px-3 py-1.5 transition-colors hover:border-ink"
            aria-label="Next project"
          >
            Next →
          </button>
          <span className="ml-2 text-graphite">or hover an orb</span>
        </div>
      </div>
    </div>
  );
}
