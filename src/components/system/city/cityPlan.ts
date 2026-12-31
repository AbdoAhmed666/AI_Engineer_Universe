/**
 * City plan.
 *
 * What stands on the street, what each floor holds, and the order the guide
 * walks it in. Imports nothing from `three`: the 3D street and the flat
 * guidebook both read this, so a visitor without 3D gets the same tour.
 * What he says at each stop is in `script.ts`.
 *
 * Floors of project buildings come from `@/lib/architecture`, so a building
 * can never have a floor the project does not document.
 *
 * @example
 * import { cityBuildings, tour } from "./cityPlan";
 */

import { architectures } from "@/lib/architecture";
import { getProject, projectShortNames, type ProjectId } from "@/lib/projects";
import { siteConfig } from "@/lib/constants";
import { publicFile } from "@/lib/utils";
import { arabic } from "./arabic";
import { storehouseOpen } from "./opening";
import { script, type Line, type LineId, type Text } from "./script";
import { words } from "./words";

export type BuildingId = ProjectId | "academy" | "storehouse" | "office";

/** One floor, ground upward. */
export interface CityFloor {
  readonly id: string;
  readonly label: Text;
  /** What stands on it. */
  readonly holds: readonly Text[];
}

export interface CityBuilding {
  readonly id: BuildingId;
  readonly name: Text;
  /** What kind of building it is on the street. */
  readonly place: Text;
  readonly about: Text;
  readonly floors: readonly CityFloor[];
  /** Somewhere to go on reading, or the ways to reach him. */
  readonly links: readonly { readonly label: Text; readonly href: string }[];
  /** Something to know before going in. */
  readonly note?: Text;
  /** Whether its door opens yet. */
  readonly open: boolean;
}

/** The buildings whose inside is built. */
const OPEN: readonly BuildingId[] = ["shop-assistant", "ai-sales-assistant", "ai-internal-knowledge-assistant", "ai-interview-agent", "academy", "gesture-smart-home", "storehouse", "office"];

/** Site text with its Egyptian twin. A name with none is the same in both. */
const both = (en: string): Text => ({ en, ar: arabic[en] ?? en });

function projectBuilding(id: ProjectId, place: string): CityBuilding {
  const project = getProject(id);
  return {
    id,
    name: both(projectShortNames[id]),
    place: both(place),
    about: both(project.summary),
    floors: architectures[id].layers.map((layer) => ({
      id: layer.id,
      label: both(layer.label),
      holds: layer.modules.map((part) => both(part.label)),
    })),
    links: project.links.map(({ label, href }) => ({ label: both(label), href })),
    open: OPEN.includes(id),
  };
}

const floor = (id: string, label: string, ...holds: string[]): CityFloor => ({
  id,
  label: both(label),
  holds: holds.map(both),
});

/** Every building, in the order the street is walked. */
export const cityBuildings: readonly CityBuilding[] = [
  projectBuilding("shop-assistant", "Auto-parts shop"),
  projectBuilding("ai-sales-assistant", "Lighthouse at the end of the street"),
  projectBuilding("ai-internal-knowledge-assistant", "Library"),
  projectBuilding("ai-interview-agent", "Interview hall"),
  {
    id: "academy",
    name: both("Academy"),
    place: both("Training center"),
    about: both("Teaching, coaching and bringing AI into a company's daily work."),
    floors: [
      floor("adoption", "AI adoption", "SkillsDynamix, since October 2026"),
      floor("coaching", "Coaching", "Elharefa and DEPI, since October 2024", "200+ trainees"),
      floor("mentoring", "Mentoring", "Udacity, since November 2026"),
      floor("earlier", "Earlier teaching", "Eyouth, Arabian Academy and iSchool, until October 2026"),
    ],
    links: [],
    open: OPEN.includes("academy"),
  },
  projectBuilding("gesture-smart-home", "Smart house"),
  {
    id: "storehouse",
    name: both("Am Sayed's Storehouse"),
    place: both("Storehouse"),
    about: both("A free place to learn the ideas of a database book, Designing Data-Intensive Applications, in Egyptian Arabic and English."),
    floors: [
      floor("shelves", "Shelves", "14 chapters", "63 lessons"),
      floor("videos", "Videos", "85 short episodes"),
      floor("games", "Games", "A game in every lesson", "3 team games"),
      floor("exercises", "Exercises", "Python, checked in the browser"),
    ],
    links: storehouseOpen ? [{ label: both("Open the storehouse"), href: "https://makhzan-am-sayed.abdoahmed.workers.dev/" }] : [],
    note: storehouseOpen ? undefined : words.opens,
    open: OPEN.includes("storehouse"),
  },
  {
    id: "office",
    name: both("Office"),
    place: both("Front desk"),
    about: both("Certificates, the CV and how to get in touch."),
    floors: [
      floor("desk", "Front desk", "CV", "Contact"),
      floor("certificates", "Certificates", "AWS AI Practitioner", "HCIA-AI", "Degree, 2025"),
    ],
    links: [
      { label: both("CV"), href: siteConfig.cv && publicFile(siteConfig.cv) },
      { label: both("Email"), href: siteConfig.social.email && `mailto:${siteConfig.social.email}` },
      { label: both("LinkedIn"), href: siteConfig.social.linkedin },
      { label: both("GitHub"), href: siteConfig.social.github },
    ].flatMap(({ label, href }) => (href ? [{ label, href }] : [])),
    open: OPEN.includes("office"),
  },
];

export const getBuilding = (id: BuildingId): CityBuilding => {
  const found = cityBuildings.find((building) => building.id === id);
  if (!found) throw new Error(`Unknown building: ${id}`);
  return found;
};

/** Where a stop happens: the street, a door, or a floor by number. */
export type Place = "street" | "door" | number;

export interface TourStop extends Line {
  readonly id: LineId;
  readonly building: BuildingId;
  readonly place: Place;
}

/** The whole walk, building by building, from the ground up. */
const ROUTE: readonly (readonly [BuildingId, readonly (readonly [LineId, Place])[]])[] = [
  ["shop-assistant", [
    ["street", "street"], ["door", "door"], ["server", 0], ["sync", 0], ["forecast", 1], ["benchmark", 1],
    ["alerts", 2], ["traders", 2], ["search", 2], ["questions", 3], ["reports", 3],
  ]],
  ["ai-sales-assistant", [
    ["tower-door", "door"], ["tower-knowledge", 0], ["tower-drafting", 1], ["tower-evaluation", 2], ["tower-releases", 3],
    ["tower-review", 4],
  ]],
  ["ai-internal-knowledge-assistant", [
    ["library-door", "door"], ["library-corpus", 0], ["library-processing", 1], ["library-service", 2], ["library-application", 3],
  ]],
  ["ai-interview-agent", [
    ["interview-door", "door"], ["interview-data", 0], ["interview-ai", 1], ["interview-service", 2], ["interview-interface", 3],
  ]],
  ["academy", [
    ["academy-door", "door"], ["academy-adoption", 0], ["academy-coaching", 1], ["academy-mentoring", 2], ["academy-earlier", 3],
  ]],
  ["gesture-smart-home", [
    ["home-door", "door"], ["home-sensors", 0], ["home-data", 1], ["home-model", 2], ["home-service", 3], ["home-client", 4],
  ]],
  ["storehouse", [
    ["storehouse-door", "door"], ["storehouse-shelves", 0], ["storehouse-chat", 0], ["storehouse-videos", 1], ["storehouse-games", 2], ["storehouse-exercises", 3],
  ]],
  ["office", [["office-door", "door"], ["office-desk", 0], ["office-certificates", 1], ["goodnight", 1]]],
];

/** Every stop of the buildings that are open. */
export const tour: readonly TourStop[] = ROUTE.filter(([building]) => OPEN.includes(building)).flatMap(
  ([building, stops]) => stops.map(([id, place]) => ({ ...(script[id] as Line), id, building, place }))
);

/** Index of the first stop on a floor of a building, or at its door. */
export function firstStopOn(building: BuildingId, place: Place): number {
  return tour.findIndex((stop) => stop.building === building && stop.place === place);
}

/** What a floor is called on a lift button. */
export const floorButton = (level: number): string => (level === 0 ? "G" : String(level));
