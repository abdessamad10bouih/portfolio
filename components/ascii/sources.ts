import type { DrawSource } from "./renderer";

/**
 * Procedural, black-on-white source drawings that the ASCII engine samples.
 */

const k = (a: number) => `rgba(0,0,0,${a})`;

function displayFamily() {
  if (typeof document === "undefined") return "sans-serif";
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo").trim();
  return v || "Arial, sans-serif";
}

/* ---------------------------------------------------------------- monogram */

export const monogram =
  (text = "AB"): DrawSource =>
  (x, w, h) => {
    const cx = w / 2;
    const cy = h * 0.46;
    const R = Math.min(w, h) * 0.46;
    const g = x.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.05, cx, cy, R);
    g.addColorStop(0, k(0.08));
    g.addColorStop(0.7, k(0.4));
    g.addColorStop(1, k(0.75));
    x.fillStyle = g;
    x.beginPath();
    x.arc(cx, cy, R, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#fff";
    x.font = `900 ${R * 0.95}px ${displayFamily()}`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(text, cx, cy + R * 0.06);
  };

/* ------------------------------------------------------------- tech marks */

const patterns: DrawSource[] = [
  // concentric rings
  (x, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const max = Math.hypot(w, h) / 2;
    x.lineWidth = Math.max(4, max / 26);
    for (let r = max; r > 0; r -= max / 11) {
      x.strokeStyle = k(0.12 + 0.3 * (1 - r / max));
      x.beginPath();
      x.arc(cx, cy, r, 0, Math.PI * 2);
      x.stroke();
    }
  },
  // diagonal hatch
  (x, w, h) => {
    x.lineWidth = Math.max(3, w / 90);
    const step = w / 16;
    for (let d = -h; d < w + h; d += step) {
      x.strokeStyle = k(0.15 + 0.25 * (d / (w + h)));
      x.beginPath();
      x.moveTo(d, h);
      x.lineTo(d + h, 0);
      x.stroke();
    }
  },
  // halftone dots
  (x, w, h) => {
    const step = w / 22;
    for (let y = step / 2; y < h; y += step) {
      for (let xx = step / 2; xx < w; xx += step) {
        const d = Math.hypot(xx - w / 2, y - h / 2) / (Math.hypot(w, h) / 2);
        x.fillStyle = k(0.6);
        x.beginPath();
        x.arc(xx, y, step * 0.42 * d, 0, Math.PI * 2);
        x.fill();
      }
    }
  },
  // waves
  (x, w, h) => {
    x.lineWidth = Math.max(3, h / 60);
    for (let i = 0; i < 14; i++) {
      const y0 = (h / 14) * (i + 0.5);
      x.strokeStyle = k(0.12 + (i % 3) * 0.1);
      x.beginPath();
      for (let xx = 0; xx <= w; xx += 6) x.lineTo(xx, y0 + Math.sin(xx / (w / 6) + i * 0.6) * h * 0.03);
      x.stroke();
    }
  },
];

export const techMark =
  (mark: string, variant: number): DrawSource =>
  (x, w, h) => {
    patterns[variant % patterns.length](x, w, h);
    const family = displayFamily();
    let size = Math.min(h * 0.62, w * 0.7);
    x.font = `900 ${size}px ${family}`;
    const mw = x.measureText(mark).width;
    if (mw > w * 0.8) size *= (w * 0.8) / mw;
    x.font = `900 ${size}px ${family}`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.lineJoin = "round";
    x.lineWidth = size * 0.14;
    x.strokeStyle = "#fff";
    x.strokeText(mark, w / 2, h / 2 + size * 0.04);
    x.fillStyle = "#000";
    x.fillText(mark, w / 2, h / 2 + size * 0.04);
  };
