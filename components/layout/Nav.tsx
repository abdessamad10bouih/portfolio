"use client";

import { useEffect, useRef, useState } from "react";
import { sections, person } from "@/content/cv";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/components/animations/gsap";
import { onAppReady } from "@/components/animations/ready";

const pad = (n: number) => String(n).padStart(2, "0");

export function Nav() {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const barRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const menuLocked = useRef(false);

  // Active section tracking
  useGSAP(() => {
    sections.forEach((s, i) => {
      const el = document.getElementById(s.id);
      if (!el) return;
      ScrollTrigger.create({
        trigger: el,
        start: "top 45%",
        end: "bottom 45%",
        onToggle: (self) => self.isActive && setActive(i),
      });
    });

    // Retreat while reading downward, return on any upward scroll.
    const hide = gsap.quickTo(barRef.current, "yPercent", { duration: 0.5, ease: "power3.out" });
    ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => hide(self.direction === 1 && self.scroll() > window.innerHeight * 0.6 ? -110 : 0),
    });
  });

  // Bar entrance (runs with the hero choreography)
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const t = gsap.from("[data-nav-item]", { autoAlpha: 0, y: -10, duration: 0.9, stagger: 0.05, delay: 0.5, paused: true });
        return onAppReady(() => t.play());
      });
    },
    { scope: barRef },
  );

  // Mobile menu timeline
  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      tlRef.current = gsap
        .timeline({ paused: true })
        .set(menuRef.current, { visibility: "visible" })
        .fromTo(
          menuRef.current,
          { clipPath: "inset(0% 0% 100% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: reduced ? 0 : 0.8, ease: "expo.inOut" },
        )
        .from(
          "[data-menu-link]",
          { yPercent: 110, duration: reduced ? 0 : 0.9, stagger: 0.05, ease: "expo.out" },
          reduced ? 0 : 0.35,
        );
    },
    { scope: menuRef },
  );

  useEffect(() => {
    const tl = tlRef.current;
    if (!tl) return;
    if (open) {
      gsap.to(barRef.current, { yPercent: 0, duration: 0.3, overwrite: true });
      tl.timeScale(1).play();
    } else tl.timeScale(1.6).reverse();
    // only release a scroll lock this menu set (the loader holds its own)
    if (open) {
      document.documentElement.style.overflow = "hidden";
      menuLocked.current = true;
    } else if (menuLocked.current) {
      document.documentElement.style.overflow = "";
      menuLocked.current = false;
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header
        ref={barRef}
        className="pointer-events-none fixed inset-x-0 top-0 z-50 text-paper mix-blend-difference"
      >
        <nav
          aria-label="Primary"
          className="px-gutter grid h-[var(--nav-h)] grid-cols-4 items-center gap-x-4 md:grid-cols-6 lg:grid-cols-12"
        >
          <a
            href="#index"
            data-nav-item
            className="meta pointer-events-auto col-span-2 md:col-span-2 lg:col-span-3"
          >
            A.Bouih <span className="opacity-60">/ Archive</span>
          </a>

          <ul className="meta pointer-events-auto hidden gap-x-5 lg:col-span-7 lg:flex">
            {sections.map((s, i) => (
              <li key={s.id} data-nav-item>
                <a
                  href={`#${s.id}`}
                  aria-current={active === i ? "true" : undefined}
                  className={`group inline-flex items-center gap-1.5 transition-opacity duration-300 ${
                    active === i ? "opacity-100" : "opacity-45 hover:opacity-100"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`inline-block size-[5px] bg-current transition-transform duration-500 ease-out-expo ${
                      active === i ? "scale-100" : "scale-0 group-hover:scale-100"
                    }`}
                  />
                  <span className="opacity-60">{pad(i + 1)}</span>
                  {s.label}
                </a>
              </li>
            ))}
          </ul>

          <div
            data-nav-item
            className="meta col-span-2 flex justify-end gap-4 md:col-start-5 lg:col-span-2 lg:col-start-11"
          >
            <span aria-hidden className="hidden tabular-nums sm:inline">
              §{pad(active + 1)}/{pad(sections.length)}
            </span>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-index"
              className="pointer-events-auto lg:hidden"
            >
              {open ? "Close [×]" : "Index [+]"}
            </button>
          </div>
        </nav>
      </header>

      <div
        id="mobile-index"
        ref={menuRef}
        className="invisible fixed inset-0 z-40 flex flex-col justify-between bg-ink px-gutter pb-8 pt-[calc(var(--nav-h)+2rem)] text-paper lg:hidden"
        aria-hidden={!open}
      >
        <ol className="flex flex-col">
          {sections.map((s, i) => (
            <li key={s.id} className="overflow-hidden border-b border-paper/15">
              <a
                href={`#${s.id}`}
                data-menu-link
                tabIndex={open ? 0 : -1}
                onClick={() => setOpen(false)}
                className="flex items-baseline gap-4 py-2"
              >
                <span className="meta w-6 text-stone">{pad(i + 1)}</span>
                <span className="display text-[13vw] leading-[0.95] sm:text-[9vw]">{s.label}</span>
                {active === i ? <span className="meta ml-auto text-cobalt">● Here</span> : null}
              </a>
            </li>
          ))}
        </ol>
        <p className="meta text-stone">
          {person.name} — {person.baseShort}
        </p>
      </div>
    </>
  );
}
