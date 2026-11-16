import { contact, languages, person } from "@/content/cv";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ScrambleLink } from "@/components/ui/ScrambleLink";
import { CopyEmail } from "@/components/ui/CopyEmail";

const links = [
  { label: "LinkedIn", value: contact.linkedin.label, href: contact.linkedin.href, external: true },
  { label: "GitHub", value: contact.github.label, href: contact.github.href, external: true },
  { label: "CV", value: "Download PDF", href: person.cv, external: false },
];

export function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative px-gutter pb-12 pt-20 md:pt-24">
      <SectionHeader index="07" label="Contact" note={`${person.baseShort} — ${person.coordinates.lat} ${person.coordinates.lon}`} />

      <h2
        id="contact-title"
        className="display mt-8 text-[clamp(2.6rem,8vw,8.5rem)]"
        data-reveal="lines"
      >
        Start a
        <br />
        <span className="text-cobalt">conversation</span>
      </h2>

      <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 md:mt-14 md:grid-cols-12">
        <div className="md:col-span-7">
          <p className="meta text-graphite">Write to</p>
          <a
            href={`mailto:${contact.email}`}
            className="link-line mt-3 inline-block break-all font-display text-[clamp(1.3rem,2.4vw,2.4rem)] font-semibold leading-[1.05] tracking-[-0.025em] [font-stretch:90%]"
          >
            {contact.email}
          </a>
          <div className="mt-5">
            <CopyEmail email={contact.email} />
          </div>
          <p className="mt-8 max-w-[44ch] text-ink/80">
            Projects, internships, questions about something on this page — all welcome.
          </p>
          <p className="meta mt-4 text-graphite">
            Languages — {languages.map((l) => `${l.name} (${l.level.toLowerCase()})`).join(" · ")}
          </p>
        </div>

        <ul className="md:col-span-4 md:col-start-9" data-reveal="stagger">
          {links.map((l) => (
            <li key={l.label} className="border-t border-ink first:border-t-ink last:border-b">
              <div className="flex items-baseline justify-between gap-4 py-4">
                <span className="meta text-graphite">{l.label}</span>
                <ScrambleLink
                  href={l.href}
                  text={l.value}
                  arrow={l.external ? "↗" : "↓"}
                  className="meta text-right"
                  {...(l.external
                    ? { target: "_blank", rel: "noreferrer" }
                    : { download: "" })}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
