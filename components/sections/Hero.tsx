"use client";

import { useRef } from "react";
import { person } from "@/content/cv";
import { AsciiCanvas } from "@/components/ascii/AsciiCanvas";
import { monogram } from "@/components/ascii/sources";
import { RAMPS } from "@/components/ascii/engine";
import { gsap, MOTION_OK, MOTION_REDUCED, SplitText, useGSAP } from "@/components/animations/gsap";
import { onAppReady } from "@/components/animations/ready";

const fallbackPortrait = monogram("AB");

/**
 * Portrait tuning. The source is a 1600px copy of /public/images/pfp.jpg
 * (regenerate it if the photo changes). Tone values feed the ASCII engine.
 */
const PORTRAIT = {
  src: "/images/pfp-ascii.jpg",
  focus: [0.56, 0.3] as [number, number],
  // Landscape screens crop in on the face; tall screens pull out so head and
  // shoulders sit mid-frame with clean dot-field space for the type.
  fitZoom: (aspect: number) => Math.min(1.3, Math.max(0.5, aspect * 1.3)),
  tone: {
    autoLevels: true,
    contrast: 1.1,
    edges: 0.2,
    gamma: 0.85,
    detail: 2.2,
    detailRadius: 3,
    knockout: 0.05,
    threshold: 0.95,
  },
};

export function Hero() {
  const scope = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(MOTION_REDUCED, () => {
        gsap.set("[data-hero]", { autoAlpha: 1 });
      });

      mm.add(MOTION_OK, () => {
        gsap.set("[data-hero]", { autoAlpha: 1 });
        const name = SplitText.create("[data-hero-line]", {
          type: "chars",
          mask: "chars",
          maskClass: "split-mask",
        });

        // built paused so the from-states apply now; plays as the loader lifts
        const intro = gsap
          .timeline({ paused: true, defaults: { ease: "expo.out" } })
          .from(name.chars, { yPercent: 108, duration: 1.3, stagger: 0.035 }, 0.2)
          .from("[data-hero-fade]", { autoAlpha: 0, duration: 1, stagger: 0.1, ease: "power2.out" }, 0.9);
        const off = onAppReady(() => intro.play());

        // Leaving the hero: the two halves of the name drift apart.
        const out = { trigger: scope.current, start: "top top", end: "bottom top", scrub: true };
        gsap.to("[data-hero-first]", { yPercent: -60, ease: "none", scrollTrigger: out });
        gsap.to("[data-hero-last]", { yPercent: 60, ease: "none", scrollTrigger: out });
        gsap.to("[data-hero-field]", { yPercent: 12, ease: "none", scrollTrigger: out });

        return () => {
          off();
          name.revert();
        };
      });

      return () => mm.revert();
    },
    { scope },
  );

  return (
    <section
      ref={scope}
      id="index"
      data-hero-scope
      aria-label="Introduction"
      className="relative isolate h-[100svh] min-h-[560px] overflow-hidden bg-paper"
    >
      {/* Full-bleed character field */}
      <div data-hero-field className="absolute inset-0">
        <AsciiCanvas
          src={PORTRAIT.src}
          fallbackDraw={fallbackPortrait}
          label={`ASCII portrait of ${person.name}`}
          ramp={RAMPS.portrait}
          cellSize={8}
          cellSizeCompact={5.5}
          lineHeight={1.12}
          tone={PORTRAIT.tone}
          focus={PORTRAIT.focus}
          fitZoom={PORTRAIT.fitZoom}
          fill="."
          fillColor="#B7B5AE"
          lens="repel"
          lensRadius={150}
          lensRadiusCompact={100}
          intro
          introDelay={0.1}
          introDuration={2.4}
          className="absolute inset-0"
        />
      </div>

      {/* Name — difference blend keeps it legible over paper and over the dark sweater */}
      <h1
        aria-label={person.name}
        className="display pointer-events-none absolute inset-0 text-paper mix-blend-difference"
      >
        <span
          data-hero
          data-hero-first
          className="absolute left-[var(--gutter)] top-[calc(var(--nav-h)+0.25rem)] block text-[15.2vw] md:text-[11vw]"
        >
          <span data-hero-line className="block whitespace-nowrap" aria-hidden>
            {person.firstName}
          </span>
        </span>
        <span
          data-hero
          data-hero-last
          className="absolute bottom-[calc(var(--gutter)*0.6)] right-[var(--gutter)] block text-[15.2vw] md:text-[11vw]"
        >
          <span data-hero-line className="block whitespace-nowrap" aria-hidden>
            {person.lastName}
          </span>
        </span>
      </h1>

      {/* Two lines of context */}
      <div
        data-hero
        data-hero-fade
        className="pointer-events-none absolute left-[var(--gutter)] top-[calc(var(--nav-h)+15.2vw*0.84+1.25rem)] text-[0.95rem] leading-snug text-paper mix-blend-difference md:top-[calc(var(--nav-h)+11vw*0.84+1.5rem)] lg:left-auto lg:right-[var(--gutter)] lg:top-[calc(var(--nav-h)+1rem)] lg:text-right"
      >
        <p>Front-end developer — React &amp; Next.js</p>
        <p className="opacity-70">Based in {person.base}</p>
      </div>

      {/* Scroll cue */}
      <a
        data-hero
        data-hero-fade
        href="#about"
        aria-label="Scroll to About"
        className="absolute bottom-[calc(var(--gutter)*0.9)] left-[var(--gutter)] text-paper mix-blend-difference"
      >
        <span className="relative block h-8 w-[18px] rounded-full border-[1.5px] border-current">
          <span className="absolute left-[calc(50%-1px)] top-1.5 block h-1.5 w-[2px] rounded-full bg-current motion-safe:animate-[scroll-dot_1.8s_var(--ease-in-out-quart)_infinite]" />
        </span>
      </a>
    </section>
  );
}
