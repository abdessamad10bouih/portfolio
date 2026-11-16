"use client";

import { useRef, useState } from "react";
import { certifications, timeline, type TimelineEntry } from "@/content/cv";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { gsap, MOTION_OK, useGSAP } from "@/components/animations/gsap";

/* ------------------------------------------------------------- time scale */

const month = (mmYYYY: string) => {
  const [mm, yy] = mmYYYY.split("/").map(Number);
  return yy * 12 + (mm - 1);
};
const AXIS_START = month("01/2023");
const AXIS_END = month("01/2027"); // exclusive
const SPAN = AXIS_END - AXIS_START;
const pct = (m: number) => ((m - AXIS_START) / SPAN) * 100;
const YEARS = [2023, 2024, 2025, 2026];
const OPEN_TAIL = 3; // months drawn (fading) for an entry without an end date

const pad = (n: number) => String(n).padStart(2, "0");

/** Oldest first reads naturally on a time axis. */
const rows = [...timeline].sort((a, b) => month(a.start) - month(b.start));
const CERT = rows.length; // index of the certifications lane
const certMonths = Object.entries(
  certifications.reduce<Record<string, string[]>>((acc, c) => {
    (acc[c.date] ??= []).push(c.title);
    return acc;
  }, {}),
).sort(([a], [b]) => month(a) - month(b));

function duration(t: TimelineEntry) {
  if (!t.end) return null;
  const n = month(t.end) - month(t.start) + 1;
  if (n < 12) return `${n} mo`;
  return `${Math.floor(n / 12)} yr${n % 12 ? ` ${n % 12} mo` : ""}`;
}

// Shared track background: year lines + quarter ticks, so every lane lines up.
const TRACK =
  "relative block h-9 bg-[linear-gradient(to_right,rgba(23,23,23,0.16)_1px,transparent_1px),linear-gradient(to_right,rgba(23,23,23,0.06)_1px,transparent_1px)] bg-[length:25%_100%,6.25%_100%]";
const HATCH_INK = "bg-[repeating-linear-gradient(-45deg,#171717_0_1px,transparent_1px_4px)]";
const HATCH_COBALT = "bg-[repeating-linear-gradient(-45deg,#3266b5_0_1px,transparent_1px_4px)]";

/* --------------------------------------------------------------- component */

export function Experience() {
  const scope = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(rows.length - 1); // newest entry

  // Bars draw in from the left when the chart scrolls into view.
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const st = { trigger: "[data-chart]", start: "top 78%", once: true };
        gsap.from("[data-bar]", {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 1.2,
          ease: "expo.out",
          stagger: 0.09,
          scrollTrigger: st,
        });
        gsap.from("[data-cert]", {
          scale: 0,
          duration: 0.6,
          ease: "back.out(2)",
          stagger: 0.08,
          delay: 0.5,
          scrollTrigger: st,
        });
      });
    },
    { scope },
  );

  // Detail panel swap
  const first = useRef(true);
  useGSAP(
    () => {
      if (first.current) {
        first.current = false;
        return;
      }
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(
          "[data-detail]",
          { autoAlpha: 0, y: 8 },
          { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.04, ease: "expo.out", overwrite: true },
        );
      });
    },
    { dependencies: [active], scope: panelRef },
  );

  const t = active < CERT ? rows[active] : null;
  const rowProps = (i: number) => ({
    type: "button" as const,
    "aria-pressed": active === i,
    onPointerEnter: (ev: React.PointerEvent) => ev.pointerType === "mouse" && setActive(i),
    onFocus: () => setActive(i),
    onClick: () => setActive(i),
    className:
      "group grid w-full grid-cols-1 items-center gap-x-3 py-2 text-left md:grid-cols-[11rem_1fr] md:py-1",
  });

  return (
    <section
      ref={scope}
      id="experience"
      aria-labelledby="experience-title"
      className="relative bg-paper-deep/50 px-gutter py-20 md:py-24"
    >
      <SectionHeader index="04" label="Experience & training" note="2023 — 2026" />

      <div className="mt-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h2 id="experience-title" className="display text-[clamp(2.2rem,5.2vw,5rem)]" data-reveal="lines">
          Experience
        </h2>
        <p className="meta max-w-[40ch] text-graphite" data-reveal="fade">
          Internships, training and certifications on one time axis. Hover or tap a bar for the
          details.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-10 md:mt-12 lg:grid-cols-12">
        {/* Chart */}
        <div data-chart className="lg:col-span-8">
          <div className="meta mb-4 flex flex-wrap gap-x-5 gap-y-1 text-graphite">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-4 bg-ink" /> Work
            </span>
            <span className="flex items-center gap-1.5">
              <span className={`inline-block h-2.5 w-4 border border-ink ${HATCH_INK}`} /> Training
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block size-2 rotate-45 bg-cobalt" /> Certification
            </span>
          </div>

          {/* year axis */}
          <div className="grid grid-cols-1 md:grid-cols-[11rem_1fr] md:gap-x-3">
            <div className="hidden md:block" />
            <div className="meta relative h-6 border-b border-ink">
              {YEARS.map((y) => (
                <span key={y} className="absolute bottom-1 pl-1.5" style={{ left: `${pct(y * 12)}%` }}>
                  {y}
                </span>
              ))}
            </div>
          </div>

          <ol>
            {rows.map((r, i) => {
              const s = month(r.start);
              const e = r.end ? month(r.end) + 1 : s + OPEN_TAIL;
              const left = pct(s);
              const width = pct(e) - left;
              const on = active === i;
              const work = r.kind === "work";
              const dates = r.end ? `${r.start} — ${r.end}` : `${r.start} —`;
              const labelLeftOfBar = left + width > 70;
              return (
                <li key={`${r.org}-${r.start}`} className="border-b border-ink/10">
                  <button {...rowProps(i)}>
                    <span className="flex items-baseline gap-2 pb-1 md:pb-0">
                      <span className={`meta ${on ? "text-cobalt" : "text-graphite"}`}>{pad(i + 1)}</span>
                      <span
                        className={`truncate text-[0.9rem] font-medium transition-colors ${
                          on ? "text-ink" : "text-ink/65 group-hover:text-ink"
                        }`}
                      >
                        {r.org}
                      </span>
                    </span>
                    <span className={TRACK}>
                      <span
                        data-bar
                        className={`absolute top-1/2 h-4 -translate-y-1/2 transition-colors duration-300 ${
                          work
                            ? on
                              ? "bg-cobalt"
                              : "bg-ink"
                            : `border ${on ? `border-cobalt ${HATCH_COBALT}` : `border-ink ${HATCH_INK}`}`
                        } ${r.end ? "" : "[mask-image:linear-gradient(to_right,#000_35%,transparent)]"}`}
                        style={{ left: `${left}%`, width: `${width}%` }}
                      />
                      <span
                        className={`meta absolute top-1/2 -translate-y-1/2 whitespace-nowrap ${
                          on ? "text-cobalt" : "text-graphite"
                        }`}
                        style={
                          labelLeftOfBar
                            ? { right: `${100 - left}%`, paddingRight: "0.5rem" }
                            : { left: `${left + width}%`, paddingLeft: "0.5rem" }
                        }
                      >
                        {dates}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}

            {/* certifications lane */}
            <li>
              <button {...rowProps(CERT)}>
                <span className="flex items-baseline gap-2 pb-1 md:pb-0">
                  <span className={`meta ${active === CERT ? "text-cobalt" : "text-graphite"}`}>◆</span>
                  <span
                    className={`text-[0.9rem] font-medium transition-colors ${
                      active === CERT ? "text-ink" : "text-ink/65 group-hover:text-ink"
                    }`}
                  >
                    Certifications
                  </span>
                </span>
                <span className={TRACK}>
                  {certMonths.map(([date, titles]) => (
                    <span
                      key={date}
                      data-cert
                      title={`${date}: ${titles.join(", ")}`}
                      className="absolute top-1/2 block size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-cobalt"
                      style={{ left: `${pct(month(date) + 0.5)}%` }}
                    />
                  ))}
                  <span
                    className="meta absolute top-1/2 -translate-y-1/2 whitespace-nowrap pl-3 text-cobalt"
                    style={{ left: `${pct(month(certMonths[certMonths.length - 1][0]) + 0.5)}%` }}
                  >
                    ×{certifications.length} courses
                  </span>
                </span>
              </button>
            </li>
          </ol>
        </div>

        {/* Detail panel */}
        <div ref={panelRef} className="lg:col-span-4" aria-live="polite">
          <div className="border-t border-ink pt-4 lg:sticky lg:top-[calc(var(--nav-h)+1rem)]">
            {t ? (
              <>
                <p data-detail className="meta flex flex-wrap gap-x-3 text-graphite">
                  <span className="text-ink">
                    {pad(active + 1)} / {pad(rows.length)}
                  </span>
                  <span>[{t.kind === "work" ? "Work" : "Training"}]</span>
                  {t.location ? <span>{t.location}</span> : null}
                </p>
                <h3
                  data-detail
                  className="mt-4 text-[clamp(1.3rem,1.8vw,1.75rem)] font-semibold leading-[1.15] tracking-[-0.02em]"
                >
                  {t.title}
                </h3>
                <p data-detail className="mt-1.5 font-mono text-[0.8rem]">
                  {t.org}
                </p>
                <p data-detail className="meta mt-4 text-graphite">
                  {t.end ? `${t.start} — ${t.end}` : `From ${t.start}`}
                  {duration(t) ? ` · ${duration(t)}` : ""}
                </p>
                <p data-detail className="mt-4 text-[0.95rem] leading-[1.6] text-ink/80">
                  {t.summary}
                </p>
              </>
            ) : (
              <>
                <p data-detail className="meta text-graphite">
                  ◆ {certifications.length} courses · Codecademy
                </p>
                <h3
                  data-detail
                  className="mt-4 text-[clamp(1.3rem,1.8vw,1.75rem)] font-semibold leading-[1.15] tracking-[-0.02em]"
                >
                  Certifications
                </h3>
                <ul data-detail className="meta mt-4">
                  {certifications.map((c) => (
                    <li key={c.title} className="flex justify-between gap-4 border-b border-ink/15 py-2">
                      <span>{c.title}</span>
                      <span className="text-graphite">{c.date}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
