/**
 * Harbour layout.
 *
 * Turns `@/lib/architecture` into a place: a quay in a night harbour, with
 * one building per project. Imports nothing from `three`, so the whole
 * layout can be computed and checked without a renderer.
 *
 * What a building says about its project, and all it says:
 *
 *   storeys       = the layers the project documents
 *   lit bays      = the parts of that layer, one bay each
 *   blue storey   = the AI layer
 *   gold crown    = client work
 *
 * The setting is scenery and claims nothing: the water, the sky, the far
 * shore. It is Alexandria because the author is, which is also why the
 * largest client system stands there as a lighthouse. Nothing in the
 * setting is lit or labelled, so what is lit is always a documented part.
 *
 * @example
 * import { getHarbour } from "./harbour";
 *
 * const { buildings, lamps } = getHarbour();
 */

import {
  architectures,
  cityOrder,
  deployments,
  type ArchitectureModule,
  type BuildingForm,
  type LayerKind,
} from "@/lib/architecture";
import { pipeline } from "@/lib/pipeline";
import {
  getProject,
  projectNames,
  projectShortNames,
  type ProjectId,
  type ProjectKind,
} from "@/lib/projects";

/** A point in world space. */
export type Vec3 = readonly [number, number, number];

/** One storey of a building. */
export interface Storey {
  /** Position in the flat list of every storey, which the shader indexes. */
  readonly index: number;
  readonly id: string;
  readonly label: string;
  readonly kind: LayerKind;
  readonly modules: readonly ArchitectureModule[];
  /** Pipeline stages this storey implements. */
  readonly stages: readonly string[];
  /** Height of its floor and of its ceiling. */
  readonly base: number;
  readonly top: number;
  readonly width: number;
  readonly depth: number;
  /** How much of each corner is cut away. */
  readonly chamfer: number;
}

/** A generated building. */
export interface Building {
  readonly id: ProjectId;
  readonly name: string;
  readonly shortName: string;
  readonly kind: ProjectKind;
  readonly form: BuildingForm;
  readonly origin: Vec3;
  /** Rotation about the vertical, so buildings face the water. */
  readonly turn: number;
  /** Direction the camera visits it from, as an angle about the vertical. */
  readonly view: number;
  readonly storeys: readonly Storey[];
  /** Height of the roof, and of whatever stands on it. */
  readonly roof: number;
  readonly crown: number;
  /** Widest storey, for framing. */
  readonly footprint: number;
  readonly deployedOn: readonly string[];
}

/** A lamp on the quay, standing for one pipeline stage. */
export interface Lamp {
  readonly id: string;
  readonly label: string;
  readonly position: Vec3;
}

export interface Harbour {
  readonly buildings: readonly Building[];
  readonly lamps: readonly Lamp[];
  readonly storeyCount: number;
}

/** Height of the quay above the water. */
export const QUAY_TOP = 0.2;

/** Radius of the quay. */
export const QUAY_RADIUS = 11.4;

/**
 * Where each building stands, which way it faces, and the side it is visited
 * from. `view` is chosen so that no other building stands in the way.
 */
const SITES: Record<
  ProjectId,
  { x: number; z: number; turn: number; view: number }
> = {
  "ai-sales-assistant": { x: -0.4, z: -0.3, turn: 0.32, view: 0.1 },
  "shop-assistant": { x: 5.4, z: 2.8, turn: 0.4, view: -0.1 },
  "ai-interview-agent": { x: -2.05, z: 5.85, turn: 0.24, view: -0.12 },
  "ai-internal-knowledge-assistant": { x: -8.15, z: 0.65, turn: 0.02, view: -0.38 },
  "gesture-smart-home": { x: 7.4, z: -5.0, turn: 0.5, view: 0.82 },
};

interface StoreyShape {
  width: number;
  depth: number;
  height: number;
  chamfer: number;
}

/**
 * Proportions of a storey, by form.
 *
 * In the ordinary forms a storey is as wide as the number of parts in it.
 * The two landmark forms have a silhouette to keep, so there the parts are
 * counted by the bays alone.
 */
function shape(form: BuildingForm, level: number, parts: number): StoreyShape {
  switch (form) {
    case "lighthouse": {
      // Square at the foot, eight-sided at the top, as the Pharos was.
      const width = 4.1 - level * 0.52;
      return {
        width,
        depth: width,
        height: 2.05 - level * 0.16,
        chamfer: width * Math.min(0.08 + level * 0.075, 0.292),
      };
    }
    case "station": {
      const width = 5 - level * 0.62;
      return {
        width,
        depth: 3.3 - level * 0.4,
        height: 1.12,
        chamfer: 0.34,
      };
    }
    case "facility":
      return { width: 1.9 + parts * 0.42, depth: 2.7, height: 1, chamfer: 0.16 };
    case "control":
      return { width: 1.7 + parts * 0.34, depth: 3, height: 0.85, chamfer: 0.16 };
    case "tower":
      return { width: 1.35 + parts * 0.24, depth: 1.85, height: 1.2, chamfer: 0.2 };
  }
}

/** How far the crown rises above the roof. */
const CROWN: Record<BuildingForm, number> = {
  lighthouse: 2.5,
  station: 3.6,
  facility: 0.5,
  control: 0.5,
  tower: 1.1,
};

/** Gap between storeys, where the lit edge of the slab shows. */
export const SLAB = 0.1;

/** Lays the harbour out. */
export function getHarbour(): Harbour {
  let index = 0;

  const buildings = cityOrder.map((id): Building => {
    const architecture = architectures[id];
    const site = SITES[id];
    let y = QUAY_TOP + 0.14;

    const storeys = architecture.layers.map((layer, level): Storey => {
      const size = shape(architecture.form, level, layer.modules.length);
      const base = y;
      const top = base + size.height;
      y = top + SLAB;
      return {
        index: index++,
        id: layer.id,
        label: layer.label,
        kind: layer.kind,
        modules: layer.modules,
        stages: layer.stages,
        base,
        top,
        width: size.width,
        depth: size.depth,
        chamfer: size.chamfer,
      };
    });

    return {
      id,
      name: projectNames[id],
      shortName: projectShortNames[id],
      kind: getProject(id).kind,
      form: architecture.form,
      origin: [site.x, 0, site.z],
      turn: site.turn,
      view: site.view,
      storeys,
      roof: y,
      crown: y + CROWN[architecture.form],
      footprint: Math.max(...storeys.map((storey) => storey.width)),
      deployedOn: deployments[id],
    };
  });

  // The nine stages of the retrieval pipeline, as lamps along the seaward
  // edge. They light for the building that implements them, and stay dark
  // for one that does not.
  const span = 1.9;
  const lamps = pipeline.stages.map((stage, order): Lamp => {
    const angle = -span / 2 + (span * order) / (pipeline.stages.length - 1);
    const radius = QUAY_RADIUS - 0.75;
    return {
      id: stage.id,
      label: stage.label,
      position: [
        Math.sin(angle + 0.3) * radius,
        QUAY_TOP + 0.62,
        Math.cos(angle + 0.3) * radius,
      ],
    };
  });

  return { buildings, lamps, storeyCount: index };
}
