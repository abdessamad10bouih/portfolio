import { Nav } from "@/components/layout/Nav";
import { Loader } from "@/components/layout/Loader";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/sections/Hero";
import { About } from "@/components/sections/About";
import { Work } from "@/components/sections/Work";
import { Experience } from "@/components/sections/Experience";
import { Stack } from "@/components/sections/Stack";
import { Process } from "@/components/sections/Process";
import { Contact } from "@/components/sections/Contact";
import { RevealController } from "@/components/animations/RevealController";

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="meta sr-only z-[100] bg-ink px-3 py-2 text-paper focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <Loader />
      <Nav />
      <main id="main">
        <Hero />
        <About />
        <Work />
        <Experience />
        <Stack />
        <Process />
        <Contact />
      </main>
      <Footer />
      <RevealController />
    </>
  );
}
