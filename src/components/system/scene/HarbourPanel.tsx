/**
 * The harbour's readable half.
 *
 * A bar with every stop on the tour, and a panel for the building being
 * visited. Everything the scene says in light is said here in words, and
 * both can be worked entirely from the keyboard.
 */

"use client";

import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { getProject, type ProjectId } from "@/lib/projects";
import { cn } from "@/lib/utils";
import type { Building, Harbour } from "./harbour";

export interface HarbourPanelProps {
  harbour: Harbour;
  current: Building | null;
  /** Index of the current building on the tour, or -1. */
  position: number;
  /** The open storey, if any. */
  storey: string | null;
  onVisit: (index: number) => void;
  onOverview: () => void;
  onStorey: (id: string | null) => void;
  onHoverStorey: (id: string | null) => void;
  onLeaveTo: (id: ProjectId) => void;
}

const GOLD = "text-[#ffc987]";

export function HarbourPanel({
  harbour,
  current,
  position,
  storey,
  onVisit,
  onOverview,
  onStorey,
  onHoverStorey,
  onLeaveTo,
}: HarbourPanelProps): React.ReactElement {
  const project = current ? getProject(current.id) : null;

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-end sm:block">
      {current && project && (
        <section
          key={current.id}
          aria-label={current.name}
          className={cn(
            "harbour-panel pointer-events-auto overflow-y-auto overscroll-contain border-line-strong bg-background/88 backdrop-blur-xl",
            "max-h-[46dvh] rounded-t-2xl border-t px-5 pt-5 pb-4",
            "sm:absolute sm:top-24 sm:right-8 sm:bottom-28 sm:max-h-none sm:w-[23.5rem] sm:rounded-xl sm:border sm:p-6"
          )}
        >
          <p
            className={cn(
              "text-small",
              current.kind === "client" ? GOLD : "text-accent"
            )}
          >
            {current.kind === "client" ? "Client work" : "Project"}
          </p>
          <h3 className="mt-1 text-h3 text-foreground">{current.name}</h3>
          {project.client && (
            <p className="mt-1 text-small text-muted-foreground">{project.client}</p>
          )}
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-foreground/85">
            {project.summary}
          </p>

          <dl className="mt-5 grid grid-cols-3 gap-4 border-y border-line py-4">
            {project.metrics.map((metric) => (
              <div key={metric.label} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-[0.8125rem] leading-snug text-muted-foreground">
                  {metric.label}
                </dt>
                <dd
                  className={cn(
                    "text-[1.25rem] leading-none whitespace-nowrap font-medium tabular-nums",
                    current.kind === "client" ? GOLD : "text-foreground"
                  )}
                >
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-5 text-small text-muted-foreground">
            {`${current.storeys.length} floors, one per layer of the system`}
          </p>
          {/* Top storey first, the way a building is read. */}
          <ul className="mt-2 flex flex-col-reverse">
            {current.storeys.map((item) => {
              const open = storey === item.id;
              return (
                <li key={item.id} className="border-t border-line last:border-t-0 first:border-b">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => onStorey(open ? null : item.id)}
                    onPointerEnter={() => onHoverStorey(item.id)}
                    onPointerLeave={() => onHoverStorey(null)}
                    className="group flex w-full items-center gap-3 py-2.5 text-left"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-5 w-1 shrink-0 rounded-full transition-colors",
                        item.kind === "ai" ? "bg-[#6cc4ff]" : "bg-[#ffcf94]",
                        open ? "opacity-100" : "opacity-45 group-hover:opacity-100"
                      )}
                    />
                    <span className="flex-1 text-[0.9375rem] text-foreground">
                      {item.label}
                    </span>
                    <span className="text-[0.8125rem] text-muted-foreground tabular-nums">
                      {item.modules.length}
                    </span>
                    <ChevronDown
                      size={15}
                      aria-hidden="true"
                      className={cn(
                        "text-muted-foreground transition-transform",
                        open && "rotate-180"
                      )}
                    />
                  </button>
                  {open && (
                    <ul className="flex flex-col gap-3 pb-4 pl-4">
                      {item.modules.map((module) => (
                        <li key={module.label}>
                          <p className="text-small text-foreground">{module.label}</p>
                          <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-muted-foreground">
                            {module.source}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
          {current.deployedOn.length > 0 && (
            <p className="mt-4 text-[0.8125rem] text-muted-foreground">
              {`Runs on ${current.deployedOn.join(", ")}`}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              type="button"
              onClick={() => onLeaveTo(current.id)}
              className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-small font-medium text-accent-foreground transition-colors hover:bg-foreground"
            >
              Read the full case
            </button>
            {project.links.slice(0, 1).map((link) => (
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
          </div>
        </section>
      )}

      <nav
        aria-label="Harbor tour"
        className={cn(
          "pointer-events-auto flex items-center gap-1 border-line-strong bg-background/88 backdrop-blur-xl",
          "w-full border-t px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]",
          "sm:absolute sm:bottom-8 sm:left-1/2 sm:w-auto sm:-translate-x-1/2 sm:rounded-xl sm:border sm:p-1.5"
        )}
      >
        <TourStep label="Previous building" onClick={() => onVisit(position === -1 ? harbour.buildings.length - 1 : position - 1)}>
          <ArrowLeft size={16} aria-hidden="true" />
        </TourStep>
        <ul className="flex flex-1 snap-x items-center gap-1 overflow-x-auto [scrollbar-width:none]">
          <li className="snap-start">
            <TourStop active={!current} onClick={onOverview}>
              Overview
            </TourStop>
          </li>
          {harbour.buildings.map((item, index) => (
            <li key={item.id} className="snap-start">
              <TourStop
                active={current?.id === item.id}
                gold={item.kind === "client"}
                onClick={() => onVisit(index)}
              >
                {item.shortName}
              </TourStop>
            </li>
          ))}
        </ul>
        <TourStep label="Next building" onClick={() => onVisit(position + 1)}>
          <ArrowRight size={16} aria-hidden="true" />
        </TourStep>
      </nav>
    </div>
  );
}

/** One place on the tour bar. */
function TourStop({
  active,
  gold = false,
  onClick,
  children,
}: {
  active: boolean;
  gold?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <button
      type="button"
      aria-current={active ? "true" : undefined}
      onClick={onClick}
      ref={(node) => {
        if (active) node?.scrollIntoView({ block: "nearest", inline: "center" });
      }}
      className={cn(
        "flex h-10 items-center gap-2 rounded-lg px-3 text-small whitespace-nowrap transition-colors",
        active
          ? "bg-foreground/12 text-foreground"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {gold && (
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#ffb454]" />
      )}
      {children}
    </button>
  );
}

/** An arrow at either end of the tour bar. */
function TourStep({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground"
    >
      {children}
    </button>
  );
}
