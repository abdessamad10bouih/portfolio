"use client";

import { useEffect, useState } from "react";

export function CopyEmail({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const id = window.setTimeout(() => setState("idle"), 2200);
    return () => window.clearTimeout(id);
  }, [state]);

  return (
    <button
      type="button"
      className="meta inline-flex items-center gap-2 border border-ink px-3 py-1.5 transition-colors duration-300 hover:bg-ink hover:text-paper"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          setState("copied");
        } catch {
          setState("failed");
        }
      }}
    >
      <span aria-hidden>{state === "copied" ? "[✓]" : "[ ]"}</span>
      <span aria-live="polite">
        {state === "copied" ? "Copied to clipboard" : state === "failed" ? "Copy failed — select it above" : "Copy address"}
      </span>
    </button>
  );
}
