"use client";

import { Fragment, useRef, type ReactNode } from "react";
import { languages, person, projects, skills, timeline } from "@/content/cv";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { AsciiCanvas } from "@/components/ascii/AsciiCanvas";
import { RAMPS } from "@/components/ascii/engine";
import { gsap, MOTION_OK, useGSAP } from "@/components/animations/gsap";

const pad = (n: number) => String(n).padStart(2, "0");

const facts = [
  {
    n: timeline.filter((t) => t.kind === "work").length,
    label: "Internships",
    note: "IMFA Solutions · Algorium Academy · OFPPT",
  },
  { n: projects.length, label: "Projects", note: "From certificate tools to e-commerce" },
  {
    n: skills.reduce((sum, c) => sum + c.items.length, 0),
    label: "Tools on the CV",
    note: "React, Next.js … through Supabase",
  },
  { n: languages.length, label: "Languages", note: languages.map((l) => l.name).join(" · ") },
];

const now: [string, string][] = [
  ["Focus", "Front end — React, Next.js, TypeScript"],
  ["Based", person.base],
  ["Interests", "AI · vibe coding · learning new tech"],
  ["Training", "OFPPT technician diploma · JobInTech React bootcamp"],
];

/** Splits text into word spans (data-w) so they can light up one by one. */
function words(text: string) {
  return text.split(/(\s+)/).map((part, i) =>
    /^\s+$/.test(part) || part === "" ? (
      <Fragment key={i}>{part}</Fragment>
    ) : (
      <span key={i} data-w>
        {part}
      </span>
    ),
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span
      data-w
      className="mx-[0.06em] inline-block -translate-y-[0.12em] rounded-full border border-current px-[0.5em] py-[0.1em] align-middle font-mono text-[0.42em] font-normal uppercase leading-[1.3] tracking-normal"
    >
      {children}
    </span>
  );
}

/** Tiny ASCII face woven into the sentence; hovering it shows the photo. */
function Avatar() {
  return (
    <span
      data-w
      className="relative mx-[0.06em] inline-block h-[0.9em] w-[2.1em] -translate-y-[0.06em] overflow-hidden rounded-full border border-ink/40 bg-paper align-middle"
    >
      <AsciiCanvas
        src="/images/pfp-ascii.jpg"
        label={`ASCII thumbnail of ${person.name}`}
        ramp={RAMPS.portrait}
        cellSize={3.2}
        cellSizeCompact={3}
        lineHeight={1.1}
        tone={{ autoLevels: true, contrast: 1.15, detail: 1.4, detailRadius: 2, gamma: 0.9, knockout: 0.05 }}
        focus={[0.58, 0.33]}
        zoom={3.1}
        lens="image"
        lensRadius={80}
        className="absolute inset-0"
      />
    </span>
  );
}

export function About() {
  const scope = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  // The statement lights up word by word as it scrolls through the viewport.
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(
          "[data-w]",
          { opacity: 0.14 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.06,
            scrollTrigger: { trigger: textRef.current, start: "top 82%", end: "bottom 52%", scrub: 0.4 },
          },
        );
      });
    },
    { scope },
  );

  return (
    <section ref={scope} id="about" aria-labelledby="about-title" className="relative px-gutter py-20 md:py-24">
      <SectionHeader index="02" label="About" note="Profile" />
      <h2 id="about-title" className="sr-only">
        About
      </h2>

      <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 md:mt-12 lg:grid-cols-12 lg:items-end">
      {/* Statement */}
      <div
        ref={textRef}
        className="text-[clamp(1.55rem,3.1vw,3.1rem)] font-medium leading-[1.14] tracking-[-0.028em] lg:col-span-9"
      >
        {words("I’m Abdessamad")} <Avatar />
        {words(" — a front-end developer from Morocco. I build interfaces in ")}
        <Chip>React</Chip>
        {words(" and ")}
        <Chip>Next.js</Chip>
        {words(
          " — dashboards, forms, booking flows and conversation screens — simple on the surface, careful underneath. Trained full-stack, so I can follow a feature from the form all the way to the ",
        )}
        <Chip>database</Chip>
        {words(".")}
      </div>

      <dl className="meta lg:col-span-3" data-reveal="stagger">
        {now.map(([k, v]) => (
          <div key={k} className="border-b border-ink/15 py-2.5 first:border-t first:border-t-ink">
            <dt className="text-graphite">{k}</dt>
            <dd className="mt-0.5 normal-case">{v}</dd>
          </div>
        ))}
      </dl>
      </div>

      {/* Facts, counted straight from the CV */}
      <dl className="mt-14 grid grid-cols-2 gap-x-6 gap-y-8 md:mt-16 lg:grid-cols-4" data-reveal="stagger">
        {facts.map((f) => (
          <div key={f.label} className="border-t border-ink pt-3">
            <dt className="meta text-graphite">{f.label}</dt>
            <dd className="mt-2">
              <span className="display block text-[clamp(2.4rem,4.2vw,4rem)]" data-reveal="scramble">
                {pad(f.n)}
              </span>
              <span className="meta mt-2 block text-graphite">{f.note}</span>
            </dd>
          </div>
        ))}
      </dl>

    </section>
  );
}
