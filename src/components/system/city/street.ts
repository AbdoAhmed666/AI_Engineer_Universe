/**
 * The street: sky, sea, paving, lamps and the fronts of the buildings.
 *
 * It runs from the visitor toward the sea, with the lighthouse at its end.
 * Facades are Alexandria's own kind, plaster, shutters and iron balconies,
 * and none of them copies a real building.
 */

import * as THREE from "three";
import { Kit, painted, plaster, seeded, setts } from "./kit";
import type { BuildingId } from "./cityPlan";

export const PAVEMENT = 0.15;
/** Half the width between facing fronts. */
export const FRONT = 6;

/** The shop's place on the street, shared with its interior. */
export const SHOP = { z0: -10, z1: 0, depth: 10, floor: 4, floors: 4 } as const;

interface Front {
  readonly id: BuildingId;
  readonly side: 1 | -1;
  readonly z: number;
  readonly width: number;
  readonly floors: number;
  readonly color: string;
  readonly trim: string;
  readonly shutter: string;
}

/** The buildings that line the street. The shop front is built by `shop.ts`. */
const FRONTS: readonly Front[] = [
  { id: "ai-internal-knowledge-assistant", side: -1, z: -1, width: 12, floors: 4, color: "#c9b48e", trim: "#efe5cf", shutter: "#4a6b5a" },
  { id: "ai-interview-agent", side: 1, z: -17.2, width: 12.6, floors: 4, color: "#b9826a", trim: "#eed9c4", shutter: "#3d5a78" },
  { id: "academy", side: -1, z: -14.5, width: 13.4, floors: 4, color: "#a9b3ad", trim: "#eceee6", shutter: "#7a4a3a" },
  { id: "gesture-smart-home", side: 1, z: -30.5, width: 12.6, floors: 5, color: "#d1a765", trim: "#f3e2bd", shutter: "#5a4a72" },
  { id: "storehouse", side: 1, z: -43.4, width: 12.4, floors: 4, color: "#8fae98", trim: "#f2e8cd", shutter: "#b5452f" },
  { id: "office", side: -1, z: -28, width: 12, floors: 2, color: "#c7937f", trim: "#f0dccb", shutter: "#35586a" },
];

/** The bay the door is in, and where its middle is. */
const doorBay = (f: Omit<Front, "id">) => {
  const bays = Math.round(f.width / 3);
  const bay = Math.floor(bays / 2);
  return { bay, z: f.z - f.width / 2 + (f.width / bays) * (bay + 0.5) };
};

/** Where a building's door is, and which way the building faces. */
export interface Site {
  readonly x: number;
  readonly z: number;
  /** Turn from the shop's own direction, in radians. */
  readonly yaw: number;
}

/** The lighthouse, out on the water. */
const SEA_TOWER = -118;

/** The place of every building, by its street door. */
export const SITES: ReadonlyMap<BuildingId, Site> = new Map<BuildingId, Site>([
  ["shop-assistant", { x: FRONT, z: -5, yaw: 0 }],
  ...FRONTS.map((f): [BuildingId, Site] => [f.id, { x: f.side * FRONT, z: doorBay(f).z, yaw: f.side === 1 ? 0 : Math.PI }]),
  ["ai-sales-assistant", { x: 0, z: SEA_TOWER + 6, yaw: Math.PI / 2 }],
]);

/** Plain neighbours, so the street does not end in the air. */
const NEIGHBOURS: readonly Omit<Front, "id">[] = [
  { side: 1, z: 6.8, width: 12.6, floors: 4, color: "#bda98c", trim: "#eadfc8", shutter: "#5b6f63" },
  { side: -1, z: 12.4, width: 13.4, floors: 5, color: "#c59a78", trim: "#efdcc6", shutter: "#4b5f7a" },
  { side: 1, z: 19.8, width: 12.6, floors: 5, color: "#aab0a8", trim: "#e8e9e0", shutter: "#70503e" },
  { side: -1, z: -41, width: 13, floors: 4, color: "#b8a27e", trim: "#eadfc6", shutter: "#4a6b5a" },
];

/** Lamp posts stand where two buildings meet, never before a door or a sign. */
const LAMPS: readonly (readonly [1 | -1, readonly number[]])[] = [
  [-1, [19.2, 5.35, -7.4, -21.6, -34.25, -47.7]],
  [1, [13.3, 0.25, -10.35, -23.75, -37.05, -49.9]],
];

export interface Street {
  readonly group: THREE.Group;
  /** Swings a building's door, 0 shut and 1 open. */
  door(id: BuildingId, open: number): void;
  /** Shows the lighthouse as it is seen from the street, or makes room for the real one. */
  distant(shown: boolean): void;
  /** Softens the lighthouse for the light version, which has no bloom to roll it off. */
  dim(): void;
  /** Turns the lighthouse beam. */
  update(time: number): void;
}

/** Shared paint, so the shop front matches the street. */
export interface Paint {
  wall(color: string): THREE.MeshStandardMaterial;
  flat(color: string, roughness?: number, metalness?: number): THREE.MeshStandardMaterial;
  glow(color: string, strength: number): THREE.MeshBasicMaterial;
  readonly plasterMap: THREE.Texture;
}

export function createPaint(own: <T extends { dispose(): void }>(item: T) => T): Paint {
  const plasterMap = own(painted(512, 512, plaster, { tile: 3.2 }));
  const cache = new Map<string, THREE.Material>();
  const cached = <T extends THREE.Material>(key: string, make: () => T): T => {
    const found = cache.get(key) as T | undefined;
    if (found) return found;
    const made = own(make());
    cache.set(key, made);
    return made;
  };
  return {
    plasterMap,
    wall: (color) =>
      cached(`w${color}`, () => new THREE.MeshStandardMaterial({
        color, map: plasterMap, bumpMap: plasterMap, bumpScale: 0.6, roughness: 0.93,
      })),
    flat: (color, roughness = 0.75, metalness = 0) =>
      cached(`f${color}${roughness}${metalness}`, () =>
        new THREE.MeshStandardMaterial({ color, roughness, metalness })),
    glow: (color, strength) =>
      cached(`g${color}${strength}`, () =>
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength) })),
  };
}

/** A lit name board. Its width follows the text. */
export function signBoard(
  own: <T extends { dispose(): void }>(item: T) => T,
  text: string,
  font: string,
  height: number,
  colors: { ground: string; ink: string } = { ground: "#14202e", ink: "#ffdf9e" }
): { mesh: THREE.Mesh; width: number } {
  const size = 128;
  const probe = document.createElement("canvas").getContext("2d");
  if (probe) probe.font = `600 ${size * 0.52}px ${font}`;
  const pixels = Math.ceil((probe?.measureText(text).width ?? 600) + size * 0.9);
  const map = own(
    painted(pixels, size, (c, w, h) => {
      c.fillStyle = colors.ground;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = colors.ink;
      c.globalAlpha = 0.5;
      c.lineWidth = 3;
      c.strokeRect(9, 9, w - 18, h - 18);
      c.globalAlpha = 1;
      c.fillStyle = colors.ink;
      c.font = `600 ${size * 0.52}px ${font}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, w / 2, h / 2 + 3);
    })
  );
  const width = (height * pixels) / size;
  const material = own(new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.15, 1.15, 1.15) }));
  return { mesh: new THREE.Mesh(own(new THREE.PlaneGeometry(width, height)), material), width };
}

/** Built on the way: the solid behind a front, and the leaves of its door. */
interface Doorway {
  readonly body: Kit;
  readonly leaves: readonly [Kit, Kit];
}

function front(kit: Kit, paint: Paint, f: Omit<Front, "id">, seed: number, way?: Doorway): void {
  const random = seeded(seed);
  const s = f.side;
  const wall = paint.wall(f.color);
  const trim = paint.wall(f.trim);
  const shutter = paint.flat(f.shutter, 0.7);
  const iron = paint.flat("#1d2126", 0.5, 0.5);
  const lit = [paint.glow("#ffc878", 1.25), paint.glow("#ffb35c", 0.95), paint.glow("#ffe0a8", 1.05)];
  const dark = paint.flat("#1b2a3c", 0.12, 0.2);
  const x = (offset: number) => s * (FRONT - offset);
  const H = 3.7;
  const ground = 4.1;
  const top = PAVEMENT + ground + (f.floors - 1) * H;

  if (way) {
    // A front one hand thick with a way in, and a body that can be taken out.
    const { z } = doorBay(f);
    kit.wall(wall, s * (FRONT + 0.15), 0.3, [f.z - f.width / 2, f.z + f.width / 2], [0, top],
      [{ at: z, width: 1.7, bottom: 0, top: PAVEMENT + 2.35 }]);
    way.body.box(wall, [8.7, top - PAVEMENT, f.width], [s * (FRONT + 4.65), (top + PAVEMENT) / 2, f.z]);
  } else kit.box(wall, [9, top - PAVEMENT, f.width], [s * (FRONT + 4.5), (top + PAVEMENT) / 2, f.z]);
  // Cornices, plinth and corner strips.
  kit.box(trim, [0.5, 0.2, f.width + 0.1], [x(0.2), top + 0.06, f.z], 0.04);
  kit.box(trim, [0.34, 0.24, f.width + 0.04], [x(0.12), top - 0.18, f.z], 0.04);
  kit.box(wall, [0.3, 0.8, f.width], [s * (FRONT + 0.15), top + 0.5, f.z]);
  kit.box(trim, [0.26, 0.24, f.width], [x(0.1), PAVEMENT + ground - 0.05, f.z], 0.04);
  kit.box(trim, [0.16, 0.55, f.width], [x(0.05), PAVEMENT + 0.27, f.z], 0.03);
  for (const end of [-1, 1]) {
    kit.box(trim, [0.16, top - ground, 0.5], [x(0.05), (top + ground) / 2, f.z + end * (f.width / 2 - 0.27)], 0.03);
  }

  const bays = Math.round(f.width / 3);
  const step = f.width / bays;
  for (let b = 0; b < bays; b++) {
    const z = f.z - f.width / 2 + step * (b + 0.5);
    // Ground floor: an arched opening, the middle one a door.
    const door = b === doorBay(f).bay;
    const wide = door ? 1.7 : 1.9;
    const tall = 2.35;
    const base = PAVEMENT + (door ? 0 : 0.55);
    const glass = random() > 0.35 || door ? lit[b % 3] : dark;
    if (door && way) {
      // A fanlight over the door, and nothing in the doorway itself.
      const arch = (radius: number) => {
        const half = new THREE.CylinderGeometry(radius, radius, 0.2, 28, 1, false, 0, Math.PI);
        half.rotateZ(Math.PI / 2);
        return half;
      };
      for (const e of [-1, 1]) kit.box(trim, [0.2, tall + 0.1, 0.2], [x(0.06), base + tall / 2, z + e * (wide / 2 + 0.1)], 0.03);
      const lintel = base + tall;
      kit.box(trim, [0.2, 0.1, wide + 0.4], [x(0.06), lintel + 0.03, z]);
      kit.add(trim, arch(wide / 2 + 0.2), [x(0.06), lintel, z]);
      kit.add(lit[0], arch(wide / 2), [x(0.075), lintel + 0.05, z]);
      for (let k = 1; k < 5; k++) kit.box(iron, [0.04, wide / 2, 0.035], [x(0.19), lintel + 0.05 + (Math.sin((k * Math.PI) / 5) * wide) / 4, z + (Math.cos((k * Math.PI) / 5) * wide) / 4], 0, [Math.PI / 2 - (k * Math.PI) / 5, 0, 0]);
      for (const half of [0, 1]) {
        const leaf = way.leaves[half];
        // Hung at the frame: drawn from the hinge toward the middle.
        const to = half ? -1 : 1;
        const w = wide / 2 - 0.02;
        leaf.box(shutter, [0.07, tall - 0.05, w], [0, tall / 2, (to * w) / 2], 0.02);
        for (const py of [0.62, 1.62]) leaf.box(trim, [0.09, 0.72, w - 0.3], [0, py, (to * w) / 2], 0.02);
        for (const face of [-1, 1]) leaf.ball(paint.flat("#c9973f", 0.3, 0.8), 0.04, [face * 0.07, 1.05, to * (w - 0.1)]);
      }
      continue;
    }
    kit.box(trim, [0.2, tall + 0.1, wide + 0.4], [x(0.06), base + tall / 2, z], 0.03);
    kit.cylinder(trim, wide / 2 + 0.2, wide / 2 + 0.2, 0.2, [x(0.06), base + tall, z], 28, [0, 0, Math.PI / 2]);
    kit.box(glass, [0.2, tall, wide], [x(0.075), base + tall / 2, z]);
    kit.cylinder(glass, wide / 2, wide / 2, 0.2, [x(0.075), base + tall, z], 28, [0, 0, Math.PI / 2]);
    kit.box(iron, [0.05, tall, 0.06], [x(0.19), base + tall / 2, z]);
    kit.box(iron, [0.05, 0.06, wide], [x(0.19), base + tall, z]);
    if (door) {
      for (const half of [-1, 1]) {
        kit.box(shutter, [0.07, tall * 0.96, wide / 2 - 0.05], [x(0.2), base + tall * 0.48, z + (half * wide) / 4], 0.02);
        kit.ball(paint.flat("#c9973f", 0.3, 0.8), 0.04, [x(0.27), base + 1.05, z + half * 0.1]);
      }
    } else if (glass !== dark) {
      kit.box(iron, [0.04, 0.05, wide], [x(0.19), base + tall * 0.45, z]);
    }

    for (let level = 1; level < f.floors; level++) {
      const y = PAVEMENT + ground + (level - 1) * H;
      const balcony = level === 1 ? b % 2 === 1 : random() > 0.62;
      const sill = balcony ? 0.08 : 0.85;
      const h = balcony ? 2.55 : 1.8;
      const w = 1.15;
      const pane = random() > 0.42 ? lit[Math.floor(random() * 3)] : dark;
      const open = random() > 0.25;
      kit.box(trim, [0.16, h + 0.32, w + 0.34], [x(0.05), y + sill + h / 2 + 0.02, z], 0.03);
      kit.box(pane, [0.16, h, w], [x(0.065), y + sill + h / 2, z]);
      kit.box(trim, [0.05, h, 0.05], [x(0.16), y + sill + h / 2, z]);
      kit.box(trim, [0.05, 0.05, w], [x(0.16), y + sill + h * 0.68, z]);
      kit.box(trim, [0.36, 0.1, w + 0.5], [x(0.13), y + sill + h + 0.24, z], 0.03);
      if (!balcony) kit.box(trim, [0.34, 0.09, w + 0.42], [x(0.13), y + sill - 0.1, z], 0.03);
      for (const half of [-1, 1]) {
        const leaf = w / 2;
        const zz = open ? z + half * (w / 2 + 0.2 + leaf / 2) : z + (half * leaf) / 2;
        const off = open ? 0.09 : 0.17;
        kit.box(shutter, [0.05, h, leaf], [x(off), y + sill + h / 2, zz], 0.012);
        for (let k = 0; k < 9; k++) {
          kit.box(shutter, [0.035, 0.05, leaf - 0.1], [x(off + 0.035), y + sill + ((k + 0.7) * h) / 9.4, zz], 0, [0, 0, s * 0.5]);
        }
      }
      if (balcony) {
        const reach = 0.95;
        const wideB = w + 1.5;
        kit.box(trim, [reach, 0.14, wideB], [x(reach / 2), y - 0.02, z], 0.04);
        for (const half of [-1, 1]) {
          kit.box(trim, [0.45, 0.4, 0.14], [x(0.2), y - 0.27, z + half * wideB * 0.36], 0.05);
          kit.box(iron, [reach, 0.04, 0.04], [x(reach / 2), y + 1.0, z + (half * (wideB - 0.08)) / 2]);
        }
        kit.box(iron, [0.05, 0.05, wideB], [x(reach - 0.05), y + 1.0, z]);
        const count = Math.round(wideB / 0.15);
        for (let k = 0; k <= count; k++) {
          kit.box(iron, [0.02, 0.95, 0.02], [x(reach - 0.05), y + 0.52, z - wideB / 2 + (k * wideB) / count]);
        }
        if (random() > 0.45) {
          const leaves = paint.flat("#4c6b3c", 0.95);
          kit.box(paint.flat("#8c4e35"), [0.24, 0.22, 0.8], [x(reach - 0.24), y + 0.18, z - 0.35], 0.03);
          for (let k = 0; k < 6; k++) {
            kit.ball(leaves, 0.12 + random() * 0.07, [x(reach - 0.24 + (random() - 0.5) * 0.12), y + 0.4 + random() * 0.12, z - 0.68 + k * 0.13]);
          }
        }
      }
    }
  }
}

const skyVertex = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const skyFragment = /* glsl */ `
varying vec3 vDirection;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec3 d = normalize(vDirection);
  float h = max(d.y, 0.0);
  float sea = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), vec3(0.0, 0.0, -1.0)), 0.0), 2.0);
  vec3 low = mix(vec3(0.36, 0.33, 0.47), vec3(1.0, 0.50, 0.25), sea);
  vec3 mid = mix(vec3(0.17, 0.23, 0.41), vec3(0.47, 0.36, 0.49), sea * 0.75);
  vec3 high = vec3(0.045, 0.085, 0.20);
  vec3 c = mix(low, mid, smoothstep(0.0, 0.17, h));
  c = mix(c, high, smoothstep(0.12, 0.62, h));
  vec2 p = d.xz / (d.y + 0.12);
  float cloud = noise(p * vec2(0.9, 2.6)) * 0.6 + noise(p * vec2(2.1, 6.0)) * 0.4;
  cloud = smoothstep(0.52, 0.85, cloud) * smoothstep(0.03, 0.14, h) * (1.0 - smoothstep(0.25, 0.6, h));
  c = mix(c, mix(vec3(0.34, 0.26, 0.38), vec3(1.0, 0.56, 0.38), sea), cloud * 0.55);
  vec2 cell = floor(d.xz / (d.y + 0.35) * 95.0);
  float star = step(0.9965, hash(cell)) * smoothstep(0.32, 0.7, h);
  c += star * 0.55 * hash(cell + 3.0);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** The dusk sky, also used to light everything by reflection. */
export function createSky(own: <T extends { dispose(): void }>(item: T) => T): THREE.Mesh {
  const sky = new THREE.Mesh(
    own(new THREE.SphereGeometry(260, 40, 24)),
    own(new THREE.ShaderMaterial({ vertexShader: skyVertex, fragmentShader: skyFragment, side: THREE.BackSide, depthWrite: false, fog: false }))
  );
  sky.frustumCulled = false;
  return sky;
}

/** Builds everything outside, apart from the shop. */
export function createStreet(
  own: <T extends { dispose(): void }>(item: T) => T,
  paint: Paint,
  font: string,
  names: ReadonlyMap<BuildingId, string>
): Street {
  const group = new THREE.Group();
  const kit = new Kit();
  const stone = own(new THREE.MeshStandardMaterial({
    color: "#77767c",
    map: own(painted(1024, 1024, setts(false), { tile: 2.6 })),
    bumpMap: own(painted(1024, 1024, setts(true), { tile: 2.6, data: true })),
    bumpScale: 2.2, roughness: 0.36, metalness: 0.05,
  }));
  const slab = paint.wall("#8f8a84");
  const kerb = paint.wall("#a8a29a");
  const iron = paint.flat("#1d2126", 0.45, 0.55);
  const steel = paint.flat("#8a8f96", 0.25, 0.9);

  // Carriageway, pavements, tram rails.
  kit.box(stone, [8.4, 0.2, 90], [0, -0.1, -18]);
  for (const s of [-1, 1]) {
    kit.box(slab, [2.0, PAVEMENT, 90], [s * 5.15, PAVEMENT / 2, -18]);
    kit.box(kerb, [0.18, PAVEMENT + 0.02, 90], [s * 4.2, PAVEMENT / 2, -18], 0.03);
    for (const rail of [-0.72, 0.72]) {
      if (s === 1) kit.box(steel, [0.07, 0.012, 90], [rail, 0.004, -18]);
    }
  }

  // The seafront at the end of the street.
  kit.box(slab, [90, 0.2, 9], [0, -0.05, -67]);
  kit.box(kerb, [90, 0.9, 0.5], [0, 0.4, -71.4], 0.05);

  const bodies = new Map<BuildingId, THREE.Group>();
  const doors = new Map<BuildingId, readonly [THREE.Group, THREE.Group]>();
  FRONTS.forEach((f, i) => {
    const way: Doorway = { body: new Kit(), leaves: [new Kit(), new Kit()] };
    front(kit, paint, f, 11 + i * 17, way);
    const body = new THREE.Group();
    way.body.build(body, true);
    bodies.set(f.id, body);
    group.add(body);
    const hung = way.leaves.map((leaf, half) => {
      const hinge = new THREE.Group();
      leaf.build(hinge, true);
      hinge.position.set(f.side * (FRONT + 0.05), PAVEMENT, doorBay(f).z + (half ? 1 : -1) * 0.85);
      group.add(hinge);
      return hinge;
    });
    doors.set(f.id, [hung[0], hung[1]]);
  });
  NEIGHBOURS.forEach((f, i) => front(kit, paint, f, 301 + i * 23));

  // Lamps: an iron post, two arms, two globes.
  const globe = paint.glow("#ffd9a0", 2.1);
  const pools: [number, number][] = [];
  for (const [s, posts] of LAMPS) {
    for (const z of posts) {
      const px = s * 4.55;
      kit.cylinder(iron, 0.13, 0.19, 0.5, [px, PAVEMENT + 0.25, z], 10);
      kit.cylinder(iron, 0.045, 0.07, 3.6, [px, PAVEMENT + 2.2, z], 10);
      kit.cylinder(iron, 0.09, 0.09, 0.08, [px, PAVEMENT + 1.1, z], 10);
      for (const arm of [-1, 1]) {
        kit.box(iron, [0.04, 0.04, 0.5], [px, PAVEMENT + 3.75, z + arm * 0.25]);
        kit.cylinder(iron, 0.06, 0.09, 0.12, [px, PAVEMENT + 3.82, z + arm * 0.5], 10);
        kit.ball(globe, 0.17, [px, PAVEMENT + 4.02, z + arm * 0.5]);
      }
      kit.ball(iron, 0.07, [px, PAVEMENT + 4.02, z]);
      pools.push([px, z]);
    }
  }

  // Palms along the seafront.
  const trunk = paint.wall("#6d5843");
  const leaf = own(new THREE.MeshStandardMaterial({ color: "#3f5a3a", roughness: 0.9, side: THREE.DoubleSide }));
  for (const [px, pz, tall] of [[-9, -65, 7.2], [9.5, -65.5, 7.8], [-19, -66, 6.8], [20, -65, 7.4], [-30, -66, 7], [31, -66, 7.5]] as const) {
    for (let k = 0; k < 9; k++) {
      kit.cylinder(trunk, 0.17 - k * 0.006, 0.21 - k * 0.006, tall / 9 + 0.02, [px + Math.sin(k * 0.3) * 0.12, (k + 0.5) * (tall / 9), pz], 9);
    }
    for (let k = 0; k < 13; k++) {
      const a = (k / 13) * Math.PI * 2;
      const blade = new THREE.PlaneGeometry(0.62, 3, 1, 6);
      const p = blade.getAttribute("position");
      for (let i = 0; i < p.count; i++) {
        const t = p.getY(i) / 3 + 0.5;
        p.setXYZ(i, p.getX(i) * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) , 0.5 * t - 1.75 * t * t * (0.75 + (k % 3) * 0.2), t * 2.8);
      }
      blade.computeVertexNormals();
      kit.add(leaf, blade, [px, tall + 0.05, pz], [0, a, 0]);
    }
  }

  // The tram, waiting down the street.
  const blue = paint.flat("#2c5f86", 0.35, 0.1);
  const cream = paint.flat("#e9dfc6", 0.45);
  const warm = paint.glow("#ffdba0", 1.15);
  const tz = -56;
  kit.box(blue, [2.3, 1.15, 9.5], [0, 1.0, tz], 0.12);
  kit.box(cream, [2.26, 0.2, 9.46], [0, 1.65, tz], 0.05);
  kit.box(warm, [2.12, 0.95, 9.3], [0, 2.15, tz]);
  kit.box(cream, [2.3, 0.3, 9.5], [0, 2.78, tz], 0.12);
  kit.box(blue, [1.7, 0.18, 8.6], [0, 3.0, tz], 0.08);
  for (let k = 0; k <= 7; k++) {
    for (const s of [-1, 1]) kit.box(cream, [0.08, 1.0, 0.12], [s * 1.08, 2.15, tz - 4.65 + k * 1.33]);
  }
  for (const s of [-1, 0, 1]) kit.box(cream, [0.1, 1.0, 0.08], [s * 1.02, 2.15, tz + 4.66]);
  kit.ball(paint.glow("#fff0cc", 2.6), 0.15, [0, 1.15, tz + 4.75]);
  kit.box(iron, [2.0, 0.4, 7.6], [0, 0.32, tz]);

  kit.build(group, true);

  // The lighthouse, out on the water.
  const lz = SEA_TOWER;
  const far = new THREE.Group();
  group.add(far);
  const pale = paint.wall("#8f8794");
  let y = 0;
  for (const [w, h, sides] of [[9, 9, 4], [6.2, 8, 8], [4, 6, 12]] as const) {
    kit.cylinder(pale, (w / 2) * 0.93, w / 2, h, [0, y + h / 2, lz], sides, [0, sides === 4 ? Math.PI / 4 : 0, 0]);
    kit.cylinder(pale, w / 2 + 0.25, w / 2 + 0.25, 0.5, [0, y + h, lz], sides, [0, sides === 4 ? Math.PI / 4 : 0, 0]);
    y += h;
  }
  kit.cylinder(paint.glow("#ffe2a4", 4.2), 1.1, 1.1, 2, [0, y + 1.3, lz], 14);
  kit.cylinder(iron, 0.1, 1.7, 1.3, [0, y + 3, lz], 14);
  kit.box(pale, [22, 2, 12], [0, -0.4, lz], 0.4);
  kit.build(far, true);

  // The sea.
  const waves = own(painted(512, 512, (c, w, h) => {
    const random = seeded(99);
    c.fillStyle = "#808080";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = `rgba(${random() > 0.5 ? "255,255,255" : "0,0,0"},0.12)`;
      c.beginPath();
      c.ellipse(random() * w, random() * h, 8 + random() * 36, 1.5 + random() * 3, 0, 0, Math.PI * 2);
      c.fill();
    }
  }, { data: true }));
  waves.wrapS = waves.wrapT = THREE.RepeatWrapping;
  waves.repeat.set(26, 60);
  const sea = new THREE.Mesh(
    own(new THREE.PlaneGeometry(520, 260)),
    own(new THREE.MeshStandardMaterial({ color: "#1c2c44", roughness: 0.2, metalness: 0.35, bumpMap: waves, bumpScale: 5 }))
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -1.1, -202);
  group.add(sea);

  // Pools of lamplight on the ground: cheaper than a dozen real lights.
  const poolMap = own(painted(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.42)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }));
  const poolMaterial = own(new THREE.MeshBasicMaterial({ map: poolMap, color: "#ff9d45", transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }));
  const pool = new THREE.InstancedMesh(own(new THREE.PlaneGeometry(9, 9)), poolMaterial, pools.length);
  const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  pools.forEach(([px, pz], i) => {
    pool.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(px * 0.9, PAVEMENT + 0.03, pz), flat, new THREE.Vector3(1, 1, 1)));
  });
  group.add(pool);

  // Glow and beam of the lighthouse.
  const halo = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: poolMap, color: "#ffd08a", transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  halo.position.set(0, y + 1.3, lz + 2);
  halo.scale.setScalar(24);
  far.add(halo);
  const beamMap = own(painted(256, 32, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(255,255,255,0.75)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "destination-in";
    const v = c.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(0.5, "rgba(0,0,0,1)");
    v.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = v;
    c.fillRect(0, 0, w, h);
  }));
  const beam = new THREE.Group();
  const beamMaterial = own(new THREE.MeshBasicMaterial({ map: beamMap, color: "#ffdca0", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  for (const side of [0, Math.PI]) {
    const ray = new THREE.Mesh(own(new THREE.PlaneGeometry(60, 5)), beamMaterial);
    ray.position.x = side ? -30 : 30;
    ray.rotation.z = side;
    beam.add(ray);
  }
  beam.position.copy(halo.position);
  far.add(beam);

  // Name boards over the doors.
  for (const f of FRONTS) {
    const name = names.get(f.id);
    if (!name) continue;
    const { mesh, width } = signBoard(own, name, font, 0.62);
    mesh.position.set(f.side * (FRONT - 0.34), PAVEMENT + 3.78, doorBay(f).z);
    mesh.rotation.y = -f.side * (Math.PI / 2);
    group.add(mesh);
    const back = new THREE.Mesh(own(new THREE.BoxGeometry(width + 0.1, 0.72, 0.12)), iron);
    back.position.set(f.side * (FRONT - 0.27), PAVEMENT + 3.78, doorBay(f).z);
    back.rotation.y = mesh.rotation.y;
    group.add(back);
  }

  return {
    group,
    door(id, open) {
      const leaves = doors.get(id);
      const side = SITES.get(id)?.yaw ? -1 : 1;
      leaves?.forEach((leaf, half) => {
        leaf.rotation.y = (half ? -1 : 1) * side * open * 1.62;
      });
      const body = bodies.get(id);
      if (body) body.visible = open < 0.01;
    },
    distant(shown) {
      far.visible = shown;
    },
    dim() {
      halo.material.opacity = 0.4;
      halo.scale.setScalar(17);
      beamMaterial.opacity = 0.2;
    },
    update(time) {
      beam.rotation.y = time * 0.32;
      waves.offset.y = time * 0.012;
    },
  };
}
