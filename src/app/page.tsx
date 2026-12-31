import Hero from "@/sections/Hero";
import Projects from "@/sections/Projects";
import Experience from "@/sections/Experience";
import System from "@/sections/System";
import Ask from "@/sections/Ask";
import About from "@/sections/About";
import Skills from "@/sections/Skills";
import Contact from "@/sections/Contact";
import { CityButton } from "@/components/system";

/**
 * The work comes first. A visitor who leaves after one screen has seen who
 * this is and what clients pay for; the diagram and the ask box explain how
 * that work is built, so they follow it rather than stand in front of it.
 */
export default function Home() {
  return (
    <div className="min-h-screen">
      <Hero />
      <Projects />
      <Experience />
      <System />
      <Ask />
      <About />
      <Skills />
      <Contact />
      <CityButton />
    </div>
  );
}
