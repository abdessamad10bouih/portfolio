"use client";

import { contact, person } from "@/content/cv";
import { ScrambleLink } from "@/components/ui/ScrambleLink";
import { useYear } from "@/hooks/useYear";

const MARK = String.raw`    _    ____
   / \  | __ )
  / _ \ |  _ \
 / ___ \| |_) |
/_/   \_\____/`;

export function Footer() {
  const year = useYear(2026);

  const toTop = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <footer className="relative px-gutter pb-8 pt-10">
      <div className="grid grid-cols-1 gap-x-6 gap-y-10 border-t border-ink pt-8 md:grid-cols-12">
        <pre
          aria-hidden
          className="w-fit font-mono text-[0.95rem] leading-[1.15] text-ink md:col-span-3"
        >
          {MARK}
        </pre>

        <p className="meta max-w-[40ch] text-graphite md:col-span-4">
          Set in Archivo, Instrument Sans and JetBrains Mono. Built with Next.js and GSAP. The
          portraits are drawn live in your browser, one character at a time.
        </p>

        <ul className="meta flex flex-col gap-1.5 md:col-span-3">
          <li>
            <ScrambleLink href={`mailto:${contact.email}`} text="Email" arrow="→" />
          </li>
          <li>
            <ScrambleLink href={contact.linkedin.href} target="_blank" rel="noreferrer" text="LinkedIn" arrow="↗" />
          </li>
          <li>
            <ScrambleLink href={contact.github.href} target="_blank" rel="noreferrer" text="GitHub" arrow="↗" />
          </li>
        </ul>

        <div className="meta flex flex-col justify-between gap-6 md:col-span-2 md:items-end">
          <button type="button" onClick={toTop} className="group inline-flex items-center gap-2">
            <span className="link-line">Back to top</span>
            <span
              aria-hidden
              className="inline-block transition-transform duration-500 ease-out-expo group-hover:-translate-y-1"
            >
              ↑
            </span>
          </button>
          <p className="text-graphite" suppressHydrationWarning>
            © {year} {person.name}
          </p>
        </div>
      </div>
    </footer>
  );
}
