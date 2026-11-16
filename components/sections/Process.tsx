import { SectionHeader } from "@/components/ui/SectionHeader";
import { GridLines } from "@/components/ui/GridLines";

const steps = [
  {
    title: "Understand",
    text: "Start from the people using it. Who fills in this form, what does this dashboard need to answer, what slows them down today?",
    diagram: String.raw`  [ user ]
     |
     v
  need? ----> brief`,
  },
  {
    title: "Structure",
    text: "Break screens into reusable components and shared styles before the details — the design-system habit.",
    diagram: String.raw`  page
   +-- layout
   |    +-- <Header />
   |    +-- <Form />
   +-- tokens`,
  },
  {
    title: "Build",
    text: "React and Next.js with TypeScript, forms with React Hook Form, data over REST — Express, Laravel or Supabase behind it.",
    diagram: String.raw`  ui <---> api <---> db
  tsx      rest      sql`,
  },
  {
    title: "Refine",
    text: "Performance, edge cases, readability. Code that is easy to change later is part of the feature, not an extra.",
    diagram: String.raw`  - edge cases ... ok
  - perf ......... ok
  - readable ..... ok`,
  },
  {
    title: "Ship",
    text: "Commit, review, push — alongside designers and developers — then iterate on what users actually run into.",
    diagram: String.raw`  $ git commit -m "ship"
  $ git push
  > deployed`,
  },
];

export function Process() {
  return (
    <section
      id="process"
      aria-labelledby="process-title"
      className="relative overflow-hidden bg-ink px-gutter py-20 text-paper md:py-24"
    >
      <GridLines tone="dark" />
      <div className="relative">
        <SectionHeader
          index="06"
          label="Process"
          note="A general outline — not a formal methodology"
          tone="dark"
        />

        <div className="mt-8 grid grid-cols-1 items-end gap-4 md:grid-cols-12">
          <h2
            id="process-title"
            className="display text-[clamp(2.2rem,5.6vw,5.75rem)] md:col-span-9"
            data-reveal="lines"
          >
            How a project
            <br />
            <span className="text-stone">usually</span> moves
          </h2>
          <p className="meta max-w-[34ch] text-stone md:col-span-3" data-reveal="fade">
            Five steps I tend to follow. Real projects loop back between them more often than this
            page suggests.
          </p>
        </div>

        <ol className="relative mt-12 grid grid-cols-1 gap-x-6 md:mt-14 lg:grid-cols-5">
          {/* connector: horizontal on desktop, vertical on mobile */}
          <span
            aria-hidden
            data-reveal="rule"
            className="absolute left-0 right-0 top-[1.5rem] hidden h-px origin-left bg-paper/50 lg:block"
          />
          <span
            aria-hidden
            data-reveal="rule-y"
            className="absolute bottom-0 left-[0.45rem] top-0 w-px origin-top bg-paper/40 lg:hidden"
          />

          {steps.map((s, i) => (
            <li key={s.title} className="relative pb-10 pl-8 lg:pb-0 lg:pl-0 lg:pr-4">
              <div className="flex items-center gap-0 lg:h-[3rem]">
                <span
                  aria-hidden
                  className="absolute left-0 top-[0.4rem] size-[0.95rem] border border-paper bg-ink lg:relative lg:top-0 lg:mr-3 lg:size-3"
                />
                <span className="meta relative bg-ink pr-3 text-stone">
                  Step {String(i + 1).padStart(2, "0")}
                  {i < steps.length - 1 ? <span className="hidden lg:inline"> ——&gt;</span> : null}
                </span>
              </div>
              <span
                aria-hidden
                className="display outline-text block text-[clamp(2.6rem,4vw,4rem)] text-paper"
                data-reveal="fade"
                data-delay={String(i * 0.08)}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="display-wide mt-2 text-[clamp(1.05rem,1.35vw,1.3rem)]" data-reveal="lines">
                {s.title}
              </h3>
              <pre
                aria-hidden
                className="mt-4 overflow-x-auto border-y border-dashed border-paper/25 py-4 font-mono text-[0.78rem] leading-[1.45] text-stone"
                data-reveal="fade"
              >
                {s.diagram}
                {i === steps.length - 1 ? <span className="caret"> _</span> : null}
              </pre>
              <p className="mt-4 max-w-[40ch] text-[0.92rem] leading-[1.6] text-paper/80">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
