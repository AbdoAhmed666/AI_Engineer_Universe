import { SectionContainer, SectionHeading } from "@/components/common";
import { Reveal } from "@/components/motion";

interface Experience {
  readonly role: string;
  readonly company: string;
  readonly period: string;
  readonly bullets: readonly string[];
  readonly tech: readonly string[];
}

/** Newest first, matching the CV. Clients are described, never named. */
const experiences: readonly Experience[] = [
  {
    role: "Forward Deployed AI Engineer (Freelance)",
    company: "Healthcare marketing company, Saudi Arabia",
    period: "Nov 2026 – Present",
    bullets: [
      "Engineered an AI sales assistant that drafts customer replies from the client’s files and a ~1,000-page catalog",
      "Rolled out Phase 1 in 3 stages: locked, a 1-week trial beside the sales team, then go-live on written approval",
      "Capped cost at 10–13 US cents per drafted reply and flagged every unsourced figure for human review",
      "Wrote ~1,400 automated tests and a 30-question evaluation set; shipped 6 releases with daily backups",
    ],
    tech: ["LLMs", "AI Agents", "LLM Evaluation"],
  },
  {
    role: "AI Operations, Management Team",
    company: "SkillsDynamix",
    period: "Oct 2026 – Present",
    bullets: [
      "Lead AI adoption across departments and coach staff to use AI in daily work",
      "Co-deliver AI training programs for client companies",
    ],
    tech: ["AI Adoption", "Training"],
  },
  {
    role: "Freelance AI Engineer",
    company: "Wholesale auto-parts distributor, Egypt",
    period: "Sep 2026 – Present",
    bullets: [
      "Shipped an Arabic Telegram assistant, in use by the owner since September 2026",
      "Benchmarked demand forecasts on 68 weeks of sales across ~1,100 items, re-run daily to promote the better model",
      "Synced a legacy SQL Server 2008 database every 30 minutes at 0 EGP per month hosting",
    ],
    tech: ["Python", "SQL Server", "scikit-learn", "Flask"],
  },
  {
    role: "Mentor (Independent Contractor)",
    company: "Udacity, via eTeam / Accenture",
    period: "Nov 2026 – Present",
    bullets: [
      "Mentor for learners in AI and machine learning programs, after passing Udacity’s technical interview",
    ],
    tech: ["Machine Learning", "AI"],
  },
  {
    role: "AI & Machine Learning Coach",
    company: "Elharefa, Digital Egypt Pioneers Initiative (DEPI)",
    period: "Oct 2024 – Present",
    bullets: [
      "Coached 200+ trainees across several rounds toward freelance-ready AI projects",
      "Completed Round 5 in December 2026",
    ],
    tech: ["Machine Learning", "AI Engineering", "Python"],
  },
  {
    role: "AI Instructor",
    company: "Eyouth, Arabian Academy and iSchool Egypt",
    period: "Mar 2025 – Oct 2026",
    bullets: [
      "Supervised 10+ AI projects, 5 of them published prototypes, and trained 50+ students at Arabian Academy",
      "Led 20+ hands-on AI and Python workshops for 100+ students at iSchool Egypt",
    ],
    tech: ["Python", "Computer Vision", "NLP", "LLMs"],
  },
];

export default function Experience() {
  return (
    <SectionContainer id="experience">
      <SectionHeading section="experience" title="Experience" />

      <ol>
        {experiences.map((exp) => (
          <li key={exp.role} className="border-t border-line py-8 last:border-b">
            {/* One reveal per entry: the period moves with its own row. */}
            <Reveal className="grid gap-x-12 gap-y-2 md:grid-cols-[3fr_7fr]">
              <p className="font-mono text-small text-muted-foreground tabular-nums">{exp.period}</p>
              <div>
                <h3 className="text-h3 text-foreground">{exp.role}</h3>
                <p className="mt-1 text-small text-accent">{exp.company}</p>
                <ul className="mt-4 space-y-2">
                  {exp.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-3 text-small text-muted-foreground">
                      <span className="font-mono text-faint" aria-hidden="true">
                        —
                      </span>
                      {bullet}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 font-mono text-label text-faint">
                  {exp.tech.map((tech) => (
                    <span key={tech}>{tech}</span>
                  ))}
                </p>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </SectionContainer>
  );
}
