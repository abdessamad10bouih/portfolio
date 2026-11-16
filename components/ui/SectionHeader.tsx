type Props = {
  index: string;
  label: string;
  note?: string;
  tone?: "light" | "dark";
};

/** Running header, like the top of a printed page: number, title, rule, folio. */
export function SectionHeader({ index, label, note, tone = "light" }: Props) {
  const muted = tone === "light" ? "text-graphite" : "text-stone";
  const rule = tone === "light" ? "bg-ink" : "bg-paper";
  return (
    <div className="relative">
      <div className="meta flex items-baseline gap-4 pb-2">
        <span data-reveal="scramble">({index})</span>
        <span data-reveal="scramble">{label}</span>
        {note ? (
          <span className={`ml-auto hidden text-right sm:block ${muted}`} data-reveal="scramble">
            {note}
          </span>
        ) : null}
      </div>
      <div className={`h-px w-full origin-left ${rule}`} data-reveal="rule" />
    </div>
  );
}
