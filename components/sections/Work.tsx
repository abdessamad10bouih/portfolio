import { contact, projects } from "@/content/cv";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ScrambleLink } from "@/components/ui/ScrambleLink";
import { ProjectOrbit } from "./ProjectOrbit";

export function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="relative px-gutter py-20 md:py-24">
      <SectionHeader index="03" label="Selected work" note={`${projects.length} projects`} />

      <div className="mt-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h2 id="work-title" className="display text-[clamp(2.2rem,5.2vw,5rem)]" data-reveal="lines">
          Selected work
        </h2>
        <p className="meta max-w-[42ch] text-graphite" data-reveal="fade">
          Interfaces, internal tools and a few experiments, orbiting their author. Hover or tap
          an orb to read about it.
        </p>
      </div>

      <ProjectOrbit />

      <div className="meta mt-8 flex justify-end">
        <ScrambleLink href={contact.github.href} target="_blank" rel="noreferrer" text="More on GitHub" arrow="↗" />
      </div>
    </section>
  );
}
