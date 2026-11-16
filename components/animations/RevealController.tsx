"use client";

import { gsap, MOTION_OK, ScrollTrigger, SplitText, SCRAMBLE_CHARS, useGSAP } from "./gsap";

/**
 * Declarative scroll reveals. Markup opts in with `data-reveal="<kind>"`:
 *
 *   lines     – text lines rise out of a mask
 *   chars     – characters rise out of a mask
 *   fade      – soft rise + fade
 *   stagger   – direct children fade in sequence
 *   rule      – horizontal rule draws left → right
 *   rule-y    – vertical rule draws top → bottom (scrubbed with scroll)
 *   clip      – block is unmasked from the bottom up
 *   scramble  – text decodes from random glyphs
 *   parallax  – drifts against scroll by data-speed (default 0.15)
 *   node      – toggles `.is-active` once the element passes the reading line
 *
 * Optional: data-delay="0.2". With reduced motion nothing is hidden or moved.
 */
export function RevealController() {
  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add(MOTION_OK, () => {
      const els = gsap.utils.toArray<HTMLElement>("[data-reveal]");
      const splits: SplitText[] = [];

      els.forEach((el) => {
        if (el.closest("[data-hero-scope]")) return;
        const kind = el.dataset.reveal;
        const delay = Number(el.dataset.delay ?? 0);
        const trigger = { trigger: el, start: "top 88%", once: true };

        switch (kind) {
          case "lines":
          case "chars": {
            const type = kind === "lines" ? "lines" : "chars";
            const split = SplitText.create(el, {
              type: kind === "lines" ? "lines" : "words,chars",
              mask: type,
              maskClass: "split-mask",
              charsClass: "split-char",
              autoSplit: true,
              onSplit(self) {
                // index var lets CSS stagger hover effects per character
                self.chars.forEach((c, i) => (c as HTMLElement).style.setProperty("--ci", String(i)));
                return gsap.from(kind === "lines" ? self.lines : self.chars, {
                  yPercent: 105,
                  duration: kind === "lines" ? 1.1 : 1,
                  stagger: kind === "lines" ? 0.08 : 0.022,
                  delay,
                  scrollTrigger: trigger,
                });
              },
            });
            splits.push(split);
            break;
          }
          case "fade":
            gsap.from(el, { autoAlpha: 0, y: 28, duration: 1.1, delay, scrollTrigger: trigger });
            break;
          case "stagger":
            gsap.from(el.children, {
              autoAlpha: 0,
              y: 18,
              duration: 0.9,
              stagger: 0.06,
              delay,
              scrollTrigger: trigger,
            });
            break;
          case "rule":
            gsap.from(el, {
              scaleX: 0,
              transformOrigin: "left center",
              duration: 1.4,
              ease: "expo.inOut",
              delay,
              scrollTrigger: trigger,
            });
            break;
          case "rule-y":
            gsap.fromTo(
              el,
              { scaleY: 0 },
              {
                scaleY: 1,
                ease: "none",
                transformOrigin: "top center",
                scrollTrigger: { trigger: el, start: "top 75%", end: "bottom 60%", scrub: 0.6 },
              },
            );
            break;
          case "clip":
            gsap.fromTo(
              el,
              { clipPath: "inset(100% 0% 0% 0%)" },
              {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 1.4,
                ease: "expo.inOut",
                delay,
                scrollTrigger: { ...trigger, start: "top 85%" },
              },
            );
            break;
          case "scramble": {
            const text = el.textContent ?? "";
            gsap.to(el, {
              duration: Math.min(1.2, 0.35 + text.length * 0.025),
              delay,
              ease: "none",
              scrambleText: { text, chars: SCRAMBLE_CHARS, speed: 0.8 },
              scrollTrigger: trigger,
            });
            break;
          }
          case "node":
            ScrollTrigger.create({
              trigger: el,
              start: "top 62%",
              onEnter: () => el.classList.add("is-active"),
              onLeaveBack: () => el.classList.remove("is-active"),
            });
            break;
          case "parallax": {
            const speed = Number(el.dataset.speed ?? 0.15);
            gsap.fromTo(
              el,
              { yPercent: speed * 50 },
              {
                yPercent: -speed * 50,
                ease: "none",
                scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
              },
            );
            break;
          }
        }
      });

      // Canvases and fonts settle after first paint; re-measure once they have.
      const refresh = () => ScrollTrigger.refresh();
      document.fonts?.ready.then(refresh);
      window.addEventListener("load", refresh);

      return () => {
        window.removeEventListener("load", refresh);
        splits.forEach((s) => s.revert());
      };
    });

    return () => mm.revert();
  });

  return null;
}
