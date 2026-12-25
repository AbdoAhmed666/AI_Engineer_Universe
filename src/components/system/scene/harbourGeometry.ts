/**
 * Harbour geometry.
 *
 * Builds every building into one mesh. A storey is a prism with its corners
 * cut, and each wall carries what the facade shader needs to draw rooms
 * behind glass: where on the wall a point is, how big the wall is, which
 * storey it belongs to and how many bays it has.
 */

import * as THREE from "three";
import { SLAB, type Building } from "./harbour";

/** What a surface is. Read by the facade shader as `aMeta.y`. */
const SURFACE = {
  /** Plain metal. */
  metal: -1,
  /** A lit edge between two storeys. */
  edge: -2,
} as const;

type Point = readonly [number, number];

/** Corners of a rectangle with its corners cut, seen from above. */
function outline(width: number, depth: number, chamfer: number): Point[] {
  const w = width / 2;
  const d = depth / 2;
  const c = chamfer;
  return [
    [-w + c, d],
    [w - c, d],
    [w, d - c],
    [w, -d + c],
    [w - c, -d],
    [-w + c, -d],
    [-w, -d + c],
    [-w, d - c],
  ];
}

class Builder {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly wall: number[] = [];
  private readonly size: number[] = [];
  private readonly meta: number[] = [];

  constructor(
    private readonly origin: readonly [number, number, number],
    private readonly turn: number
  ) {}

  private vertex(
    x: number,
    y: number,
    z: number,
    normal: readonly [number, number, number],
    wall: Point,
    size: Point,
    meta: readonly [number, number, number, number]
  ) {
    const cos = Math.cos(this.turn);
    const sin = Math.sin(this.turn);
    this.position.push(
      x * cos + z * sin + this.origin[0],
      y + this.origin[1],
      -x * sin + z * cos + this.origin[2]
    );
    this.normal.push(
      normal[0] * cos + normal[2] * sin,
      normal[1],
      -normal[0] * sin + normal[2] * cos
    );
    this.wall.push(...wall);
    this.size.push(...size);
    this.meta.push(...meta);
  }

  /**
   * A prism between two heights.
   *
   * @param bays - Bays on each of the eight walls, or a `SURFACE`.
   */
  prism(
    corners: readonly Point[],
    y0: number,
    y1: number,
    storey: number,
    gold: number,
    ai: number,
    bays: (wall: number) => number,
    cap: boolean
  ) {
    const height = y1 - y0;
    corners.forEach((from, wall) => {
      const to = corners[(wall + 1) % corners.length];
      const dx = to[0] - from[0];
      const dz = to[1] - from[1];
      const length = Math.hypot(dx, dz);
      if (length < 1e-4) return;
      const normal = [-dz / length, 0, dx / length] as const;
      const size: Point = [length, height];
      const meta = [storey, bays(wall), gold, ai] as const;
      const quad: readonly [Point, number, Point][] = [
        [from, y0, [0, 0]],
        [to, y0, [length, 0]],
        [to, y1, [length, height]],
        [from, y0, [0, 0]],
        [to, y1, [length, height]],
        [from, y1, [0, height]],
      ];
      for (const [point, y, at] of quad) {
        this.vertex(point[0], y, point[1], normal, at, size, meta);
      }
    });

    if (!cap) return;
    const meta = [storey, SURFACE.metal, gold, ai] as const;
    for (let i = 1; i < corners.length - 1; i += 1) {
      for (const point of [corners[0], corners[i], corners[i + 1]]) {
        this.vertex(point[0], y1, point[1], [0, 1, 0], [0, 0], [1, 1], meta);
      }
    }
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    const attribute = (name: string, data: number[], size: number) =>
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    attribute("position", this.position, 3);
    attribute("normal", this.normal, 3);
    attribute("aWall", this.wall, 2);
    attribute("aSize", this.size, 2);
    attribute("aMeta", this.meta, 4);
    return geometry;
  }
}

/** One building, as one geometry. */
export function buildingGeometry(building: Building): THREE.BufferGeometry {
  const builder = new Builder(building.origin, building.turn);
  const gold = building.kind === "client" ? 1 : 0;

  // The plinth.
  const ground = building.storeys[0];
  builder.prism(
    outline(ground.width + 0.7, ground.depth + 0.7, ground.chamfer + 0.2),
    0.1,
    ground.base,
    ground.index,
    gold,
    0,
    () => SURFACE.metal,
    true
  );

  building.storeys.forEach((storey, level) => {
    const ai = storey.kind === "ai" ? 1 : 0;
    builder.prism(
      outline(storey.width, storey.depth, storey.chamfer),
      storey.base,
      storey.top,
      storey.index,
      gold,
      ai,
      // Front and back carry one bay per part. The sides are only there to
      // close the building, so they are drawn as unlit glass.
      (wall) => (wall === 0 || wall === 4 ? storey.modules.length : 0),
      false
    );

    // The slab above it, a little proud of the walls, with a lit edge.
    const next = building.storeys[level + 1];
    const width = Math.max(storey.width, next?.width ?? 0) + 0.16;
    const depth = Math.max(storey.depth, next?.depth ?? 0) + 0.16;
    const chamfer = Math.max(storey.chamfer, 0.12);
    builder.prism(
      outline(width, depth, chamfer),
      storey.top,
      storey.top + SLAB * 0.45,
      storey.index,
      gold,
      ai,
      () => SURFACE.edge,
      false
    );
    builder.prism(
      outline(width, depth, chamfer),
      storey.top + SLAB * 0.45,
      storey.top + SLAB,
      storey.index,
      gold,
      ai,
      () => SURFACE.metal,
      true
    );
  });

  return builder.build();
}
