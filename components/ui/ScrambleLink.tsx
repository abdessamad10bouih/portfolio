"use client";

import { useRef, type ComponentProps } from "react";
import { gsap, SCRAMBLE_CHARS } from "@/components/animations/gsap";

type Props = Omit<ComponentProps<"a">, "children"> & {
  text: string;
  /** Optional trailing glyph that shifts on hover. */
  arrow?: string;
};

/** Anchor whose label scrambles back into place on hover/focus. */
export function ScrambleLink({ text, arrow, className = "", onMouseEnter, onFocus, ...rest }: Props) {
  const labelRef = useRef<HTMLSpanElement>(null);

  const run = () => {
    const el = labelRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.to(el, {
      duration: 0.6,
      ease: "none",
      overwrite: true,
      scrambleText: { text, chars: SCRAMBLE_CHARS, speed: 0.9, revealDelay: 0.05 },
    });
  };

  return (
    <a
      {...rest}
      className={`group inline-flex items-baseline gap-2 ${className}`}
      onMouseEnter={(e) => {
        run();
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        run();
        onFocus?.(e);
      }}
    >
      <span ref={labelRef} className="link-line" aria-label={text}>
        {text}
      </span>
      {arrow ? (
        <span
          aria-hidden
          className="inline-block transition-transform duration-500 ease-out-expo group-hover:translate-x-1 group-hover:-translate-y-0.5"
        >
          {arrow}
        </span>
      ) : null}
    </a>
  );
}
