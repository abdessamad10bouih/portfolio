/** Fine editorial column lines (4 / 6 / 12 columns). Purely decorative. */
export function GridLines({
  tone = "light",
  className = "",
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const line = tone === "light" ? "border-ink/[0.07]" : "border-paper/[0.08]";
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 px-gutter ${className}`}>
      <div className={`grid h-full grid-cols-4 border-r md:grid-cols-6 lg:grid-cols-12 ${line}`}>
        {Array.from({ length: 12 }, (_, i) => (
          <div
            key={i}
            data-gridline
            className={`h-full origin-top border-l ${line} ${
              i >= 6 ? "hidden lg:block" : i >= 4 ? "hidden md:block" : ""
            }`}
          />
        ))}
      </div>
    </div>
  );
}
