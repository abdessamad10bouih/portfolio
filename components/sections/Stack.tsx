"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { skills } from "@/content/cv";
import { AsciiCanvas } from "@/components/ascii/AsciiCanvas";
import { techMark } from "@/components/ascii/sources";
import { RAMPS } from "@/components/ascii/engine";
import { SectionHeader } from "@/components/ui/SectionHeader";

type Pick = { c: number; i: number };

const flat = skills.flatMap((cat, c) => cat.items.map((item, i) => ({ ...item, c, i })));
const total = flat.length;

export function Stack() {
  const [category, setCategory] = useState(0);
  const [hover, setHover] = useState<Pick | null>(null);
  const [idle, setIdle] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);

  // Slow idle cycle through the selected category while the panel is in view.
  useEffect(() => {
    if (hover || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (panelRef.current) io.observe(panelRef.current);
    const id = window.setInterval(() => visible && setIdle((n) => n + 1), 2800);
    return () => {
      io.disconnect();
      window.clearInterval(id);
    };
  }, [hover]);

  const current: Pick = hover ?? { c: category, i: idle % skills[category].items.length };
  const item = skills[current.c].items[current.i];
  const variant = flat.findIndex((f) => f.c === current.c && f.i === current.i);
  const draw = useMemo(() => techMark(item.mark, variant), [item.mark, variant]);

  const select = (c: number) => {
    setCategory(c);
    setIdle(0);
  };

  return (
    <section id="stack" aria-labelledby="stack-title" className="relative px-gutter py-20 md:py-24">
      <SectionHeader index="05" label="Stack & capabilities" note={`${total} entries, as listed on the CV`} />

      <h2
        id="stack-title"
        className="display mt-8 text-[clamp(2.2rem,5.6vw,5.75rem)]"
        data-reveal="lines"
      >
        Tools of the trade
      </h2>

      <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 md:mt-12 md:grid-cols-12">
        {/* Panel */}
        <div ref={panelRef} className="md:sticky md:top-[calc(var(--nav-h)+1.5rem)] md:order-2 md:col-span-4 md:col-start-9 md:self-start">
          <div className="relative aspect-[5/4] border border-ink md:aspect-square">
            <AsciiCanvas
              draw={draw}
              drawKey={`${current.c}-${current.i}`}
              label={`Character mark for ${item.name}`}
              ramp={RAMPS.coarse}
              cellSize={10}
              cellSizeCompact={8}
              lineHeight={1.15}
              tone={{ contrast: 1.2, threshold: 0.97, edges: 0 }}
              morphDuration={0.65}
              intro
              introTrigger="inview"
              introDuration={1.6}
              className="absolute inset-4"
            />
            <span className="meta absolute left-3 top-2 text-graphite">Fig. 05</span>
            <span className="meta absolute bottom-2 right-3 text-graphite">{item.mark}</span>
          </div>
          <dl className="meta mt-4 grid grid-cols-[7rem_1fr] gap-y-1">
            <dt className="text-graphite">Selected</dt>
            <dd aria-live="polite">{item.name}</dd>
            <dt className="text-graphite">Category</dt>
            <dd>{skills[current.c].label}</dd>
            <dt className="text-graphite">Index</dt>
            <dd>
              {String(variant + 1).padStart(2, "0")} / {total}
            </dd>
          </dl>
        </div>

        {/* Categories + type wall */}
        <div className="md:order-1 md:col-span-7">
          <div
            role="tablist"
            aria-label="Skill categories"
            className="meta -mx-[var(--gutter)] flex gap-2 overflow-x-auto px-[var(--gutter)] pb-2 md:mx-0 md:flex-wrap md:px-0"
          >
            {skills.map((cat, c) => (
              <button
                key={cat.id}
                role="tab"
                type="button"
                aria-selected={category === c}
                onClick={() => select(c)}
                className={`shrink-0 border px-3 py-1.5 transition-colors duration-300 ${
                  category === c
                    ? "border-ink bg-ink text-paper"
                    : "border-ink/25 text-graphite hover:border-ink hover:text-ink"
                }`}
              >
                {String(c + 1).padStart(2, "0")} {cat.label}{" "}
                <span className="opacity-60">({cat.items.length})</span>
              </button>
            ))}
          </div>

          <ul className="mt-8 flex flex-wrap items-baseline gap-x-[0.35em] gap-y-1 text-[clamp(1.35rem,2.5vw,2.6rem)] leading-[1.05]">
            {flat.map((f, idx) => {
              const inCat = f.c === category;
              const isHover = hover?.c === f.c && hover?.i === f.i;
              const isCurrent = current.c === f.c && current.i === f.i;
              return (
                <li key={f.name} className="flex items-baseline">
                  <button
                    type="button"
                    onMouseEnter={() => setHover({ c: f.c, i: f.i })}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover({ c: f.c, i: f.i })}
                    onBlur={() => setHover(null)}
                    onClick={() => {
                      select(f.c);
                      setIdle(f.i);
                    }}
                    className={`display text-left transition-colors duration-300 [font-stretch:92%] ${
                      isHover
                        ? "text-cobalt"
                        : inCat
                          ? isCurrent
                            ? "text-ink underline decoration-1 underline-offset-[0.12em]"
                            : "text-ink"
                          : "text-stone hover:text-ink"
                    }`}
                  >
                    {f.name}
                  </button>
                  {idx < flat.length - 1 ? (
                    <span aria-hidden className="ml-[0.2em] font-mono text-[0.4em] text-stone">
                      /
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>

          <p className="meta mt-8 max-w-[52ch] text-graphite">
            Listed exactly as on my CV — no ratings or percentages. Hover or tap any name to see
            its mark; ask me about any of them.
          </p>
        </div>
      </div>
    </section>
  );
}
