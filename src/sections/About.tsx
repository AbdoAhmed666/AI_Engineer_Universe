import { Brain, Database, Bot, Layers } from "lucide-react";
import { SectionContainer, SectionHeading } from "@/components/common";
import { Reveal } from "@/components/motion";
import { motionSeconds } from "@/lib/animations";

const highlights = [
  { icon: Bot, title: "LLMs and agents", desc: "Tool calling, evaluation, cost control" },
  { icon: Database, title: "RAG systems", desc: "Embeddings, FAISS, BM25" },
  { icon: Brain, title: "Machine learning", desc: "Forecasting, NLP, computer vision" },
  { icon: Layers, title: "Full stack", desc: "FastAPI, Next.js, SQL, Docker" },
];

/** Listed the way each one is titled on the CV. */
const credentials = [
  { title: "AWS Certified AI Practitioner", from: "Amazon Web Services", year: "2026" },
  { title: "B.Sc. Computing and Data Science", from: "Faculty of Computing and Data Science, Alexandria", year: "2025" },
  { title: "HCIA-AI Certification Program", from: "NTI and Huawei", year: "2024" },
  { title: "AI and ML Internship", from: "Sprints", year: "2023" },
];

export default function About() {
  return (
    <SectionContainer id="about">
      <SectionHeading
        section="about"
        title="I Build AI Where the Work Happens"
      />

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-24">
        <Reveal>
          <p className="mb-4 text-body text-muted-foreground">
            I’m a Forward Deployed AI Engineer. I work inside a company, find where AI
            can take real work off its people, build the system on their own data, and
            roll it out in stages they can check.
          </p>
          <p className="mb-4 text-body text-muted-foreground">
            That means the parts around the model matter as much as the model: grounded
            answers, tests that run on every change, a ceiling on cost, and a person who
            approves before anything goes out.
          </p>
          <p className="mb-4 text-body text-muted-foreground">
            I also teach. I’ve trained 350+ students and professionals in applied AI.
          </p>
        </Reveal>

        <Reveal
          delay={motionSeconds.stagger}
          className="grid grid-cols-1 content-start gap-3 sm:grid-cols-2"
        >
          {highlights.map((item) => (
            <div
              key={item.title}
              className="rounded-lg border border-line bg-surface p-5 transition-colors duration-200 hover:border-line-strong"
            >
              <item.icon size={18} className="mb-4 text-accent" aria-hidden="true" />
              <h3 className="mb-1 text-small font-medium text-foreground">{item.title}</h3>
              <p className="text-small text-muted-foreground">{item.desc}</p>
            </div>
          ))}
        </Reveal>
      </div>

      <Reveal className="mt-16">
        <h3 className="text-lead text-foreground">Certifications and education</h3>
        <ul className="mt-6 grid gap-x-12 sm:grid-cols-2">
          {credentials.map((item) => (
            <li
              key={item.title}
              className="flex items-baseline justify-between gap-6 border-t border-line py-4"
            >
              <span>
                <span className="block text-body text-foreground">{item.title}</span>
                <span className="block text-small text-muted-foreground">{item.from}</span>
              </span>
              <span className="font-mono text-small text-muted-foreground tabular-nums">
                {item.year}
              </span>
            </li>
          ))}
        </ul>
      </Reveal>
    </SectionContainer>
  );
}
