import { SectionContainer, SectionHeading, WorkMedia } from "@/components/common";
import { Reveal } from "@/components/motion";
import {
  projectDetails,
  projectNames,
  type ProjectDetail,
  type ProjectKind,
} from "@/lib/projects";

/** The two groups, in reading order. Client work leads. */
const groups: readonly { kind: ProjectKind; label: string }[] = [
  { kind: "client", label: "Client work" },
  { kind: "project", label: "Projects" },
];

/** One project, in full. */
function ProjectCard({ project }: { project: ProjectDetail }): React.ReactElement {
  return (
    <article
      id={project.id}
      // Focusable from script only: the 3D harbour lands here.
      tabIndex={-1}
      className="scroll-mt-24 overflow-hidden outline-none rounded-xl border border-line bg-surface p-6 sm:p-10"
    >
      <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
        <div>
          <p className="eyebrow mb-3">{project.tag}</p>
          <h4 className="text-h3 text-foreground">{projectNames[project.id]}</h4>
          {project.client && (
            <p className="mt-1 text-small text-accent">{project.client}</p>
          )}
          <p className="mt-4 max-w-[62ch] text-body text-muted-foreground">
            {project.description}
          </p>
          <ul className="mt-6 space-y-2">
            {project.capabilities.map((cap) => (
              <li key={cap} className="flex items-start gap-3 text-small text-foreground/85">
                <span className="font-mono text-accent" aria-hidden="true">
                  —
                </span>
                {cap}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-6">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-4 sm:grid-cols-3 lg:grid-cols-1">
            {project.metrics.map((metric) => (
              <div key={metric.label} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-small text-muted-foreground">{metric.label}</dt>
                <dd className="text-[1.75rem] leading-none font-medium tracking-tight text-foreground tabular-nums">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="border-t border-line pt-3">
            <p className="eyebrow mb-3">Built with</p>
            <p className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-small text-foreground">
              {project.tech.map((tech) => (
                <span key={tech} className="whitespace-nowrap">
                  {tech}
                </span>
              ))}
            </p>
          </div>
          {(project.links.length > 0 || project.linkNote) && (
            <div className="flex flex-col items-start gap-2">
              {project.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-small text-accent underline-offset-4 hover:underline"
                >
                  {link.label} <span aria-hidden="true">↗</span>
                </a>
              ))}
              {project.linkNote && (
                <p className="text-small text-muted-foreground">{project.linkNote}</p>
              )}
            </div>
          )}
        </div>
      </div>

      <WorkMedia items={project.media} name={projectNames[project.id]} />
    </article>
  );
}

export default function Projects() {
  return (
    <SectionContainer id="projects">
      <SectionHeading
        section="projects"
        title="Systems Clients Pay For, and the Projects Beside Them"
      />

      <div className="flex flex-col gap-16">
        {groups.map((group) => (
          <div key={group.kind}>
            <h3 className="mb-6 text-lead text-foreground">{group.label}</h3>
            <div className="flex flex-col gap-6">
              {projectDetails
                .filter((project) => project.kind === group.kind)
                .map((project) => (
                  <Reveal key={project.id}>
                    <ProjectCard project={project} />
                  </Reveal>
                ))}
            </div>
          </div>
        ))}
      </div>
    </SectionContainer>
  );
}
