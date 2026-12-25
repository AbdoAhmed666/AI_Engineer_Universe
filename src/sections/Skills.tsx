import { SectionContainer, SectionHeading } from "@/components/common";
import { Reveal } from "@/components/motion";

const skillGroups = [
  {
    category: "LLM / Generative AI",
    skills: ["LLMs", "AI Agents", "RAG", "Embeddings", "FAISS", "BM25", "LangChain", "Tool Calling", "LLM Evaluation", "Quantization"],
  },
  {
    category: "Machine Learning",
    skills: ["PyTorch", "TensorFlow", "Keras", "Scikit-learn", "NLP", "Computer Vision", "Forecasting", "BiLSTM"],
  },
  {
    category: "Backend / Systems",
    skills: ["Python", "FastAPI", "Flask", "REST APIs", "SQLAlchemy", "Pydantic", "JWT Auth"],
  },
  {
    category: "Databases",
    skills: ["PostgreSQL", "SQL Server", "SQLite"],
  },
  {
    category: "Frontend",
    skills: ["Next.js", "React", "TypeScript"],
  },
  {
    category: "Deployment / Tools",
    skills: ["Docker", "AWS", "Azure", "Railway", "GitHub Actions", "Git"],
  },
];

export default function Skills() {
  return (
    <SectionContainer id="skills">
      <SectionHeading section="skills" title="Tools I Build With" />

      <Reveal>
        <dl>
          {skillGroups.map((group) => (
            <div
              key={group.category}
              className="grid gap-x-12 gap-y-2 border-t border-line py-6 last:border-b md:grid-cols-[3fr_7fr]"
            >
              <dt className="text-small font-medium text-foreground">{group.category}</dt>
              <dd className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-small text-muted-foreground">
                {group.skills.map((skill) => (
                  <span key={skill} className="whitespace-nowrap">
                    {skill}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </SectionContainer>
  );
}
