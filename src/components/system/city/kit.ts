/**
 * Building kit.
 *
 * Collects simple solids by material and merges each pile into one mesh, so
 * a street of a few thousand parts costs a couple of dozen draw calls.
 * Texture coordinates come from world position, so plaster and stone keep
 * one scale whatever they are wrapped around.
 */

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** A hole in a wall: position and size along the wall, and its height range. */
export interface Hole {
  readonly at: number;
  readonly width: number;
  readonly bottom: number;
  readonly top: number;
}

export class Kit {
  private readonly piles = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(
    material: THREE.Material,
    source: THREE.BufferGeometry,
    position: readonly [number, number, number],
    rotation: readonly [number, number, number] = [0, 0, 0]
  ): void {
    const geometry = source.index ? source.toNonIndexed() : source;
    geometry.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...position),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
        new THREE.Vector3(1, 1, 1)
      )
    );
    projectUV(geometry);
    const pile = this.piles.get(material) ?? [];
    pile.push(geometry);
    this.piles.set(material, pile);
    if (geometry !== source) source.dispose();
  }

  /** A box by its center. `soft` rounds the edges, once that is big enough to see. */
  box(
    material: THREE.Material,
    size: readonly [number, number, number],
    at: readonly [number, number, number],
    soft = 0,
    rotation?: readonly [number, number, number]
  ): void {
    this.add(
      material,
      soft >= 0.03
        ? new RoundedBoxGeometry(size[0], size[1], size[2], soft >= 0.08 ? 3 : 1, soft)
        : new THREE.BoxGeometry(...size),
      at,
      rotation
    );
  }

  cylinder(
    material: THREE.Material,
    top: number,
    bottom: number,
    height: number,
    at: readonly [number, number, number],
    sides = 16,
    rotation?: readonly [number, number, number]
  ): void {
    this.add(material, new THREE.CylinderGeometry(top, bottom, height, sides), at, rotation);
  }

  ball(material: THREE.Material, radius: number, at: readonly [number, number, number]): void {
    this.add(material, new THREE.SphereGeometry(radius, radius > 0.1 ? 16 : 9, radius > 0.1 ? 12 : 7), at);
  }

  /** A wall along z at a given x, with rectangular holes in it. */
  wall(
    material: THREE.Material,
    x: number,
    thickness: number,
    z: readonly [number, number],
    y: readonly [number, number],
    holes: readonly Hole[]
  ): void {
    const panel = (z0: number, z1: number, y0: number, y1: number) => {
      if (z1 - z0 < 0.01 || y1 - y0 < 0.01) return;
      this.box(material, [thickness, y1 - y0, z1 - z0], [x, (y0 + y1) / 2, (z0 + z1) / 2]);
    };
    let from = z[0];
    for (const hole of [...holes].sort((a, b) => a.at - b.at)) {
      const left = hole.at - hole.width / 2;
      const right = hole.at + hole.width / 2;
      panel(from, left, y[0], y[1]);
      panel(left, right, y[0], hole.bottom);
      panel(left, right, hole.top, y[1]);
      from = right;
    }
    panel(from, z[1], y[0], y[1]);
  }

  /** Merges every pile into the parent. */
  build(parent: THREE.Object3D, shadows = false): void {
    for (const [material, pile] of this.piles) {
      const merged = mergeGeometries(pile);
      for (const geometry of pile) geometry.dispose();
      const mesh = new THREE.Mesh(merged, material);
      mesh.receiveShadow = shadows;
      mesh.castShadow = shadows && !material.transparent;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.piles.clear();
  }
}

/** Box-projects texture coordinates, one unit per metre. */
function projectUV(geometry: THREE.BufferGeometry): void {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(normal.getX(i));
    const y = Math.abs(normal.getY(i));
    const z = Math.abs(normal.getZ(i));
    const flat = y > x && y > z;
    uv[i * 2] = x > z && !flat ? position.getZ(i) : position.getX(i);
    uv[i * 2 + 1] = flat ? position.getZ(i) : position.getY(i);
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/** A small repeatable random source, so the street is the same every visit. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** How bright the renderer exposes the scene. */
export const EXPOSURE = 1.12;

/**
 * Keeps a printed board or a screen the color it was drawn in.
 *
 * The scene is graded like film, which washes flat artwork out: black text
 * on white turns to grey on grey. This undoes the grade ahead of time, so
 * what reaches the eye is the picture itself. `level` is how white its white is.
 */
export function printed(material: THREE.MeshBasicMaterial, level: number): THREE.MeshBasicMaterial {
  material.fog = false;
  material.customProgramCacheKey = () => `printed${level}`;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `vec3 ungrade(vec3 c) {
  const mat3 filmIn = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 filmOut = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  vec3 t = clamp(inverse(filmOut) * c, 0.0, 0.9);
  vec3 a = 1.0 - 0.983729 * t;
  vec3 b = 0.0245786 - 0.4329510 * t;
  vec3 v = (-b + sqrt(b * b + 4.0 * a * (0.000090537 + 0.238081 * t))) / (2.0 * a);
  return max(inverse(filmIn) * v, 0.0) * ${(0.6 / EXPOSURE).toFixed(6)};
}
void main() {`)
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>
  gl_FragColor.rgb = ungrade(gl_FragColor.rgb * ${level.toFixed(3)});`);
  };
  return material;
}

/** Text for a board, picked by the language it is painted in. */
export type Say = (en: string, ar: string) => string;

/** Boards that are painted again when the visitor changes the language. */
export class Boards {
  private readonly painted: (() => void)[] = [];
  constructor(private readonly own: <T extends { dispose(): void }>(item: T) => T, private language: "en" | "ar") {}

  /** A board drawn in its own colors. `level` is how white its white is. */
  card(
    width: number,
    height: number,
    draw: (context: CanvasRenderingContext2D, width: number, height: number, say: Say, rtl: boolean) => void,
    level = 0.72
  ): THREE.MeshBasicMaterial {
    const map = this.own(painted(width, height, (context, w, h) => {
      const paint = () => {
        const rtl = this.language === "ar";
        context.save();
        context.clearRect(0, 0, w, h);
        context.direction = rtl ? "rtl" : "ltr";
        draw(context, w, h, (en, ar) => (rtl ? ar : en), rtl);
        context.restore();
      };
      paint();
      this.painted.push(() => {
        paint();
        map.needsUpdate = true;
      });
    }));
    return this.own(printed(new THREE.MeshBasicMaterial({ map }), level));
  }

  speak(language: "en" | "ar"): void {
    if (language === this.language) return;
    this.language = language;
    for (const paint of this.painted) paint();
  }
}

type Painter = (context: CanvasRenderingContext2D, width: number, height: number) => void;

/** A texture painted on a canvas. */
export function painted(
  width: number,
  height: number,
  paint: Painter,
  options: { tile?: number; data?: boolean } = {}
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) paint(context, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  if (!options.data) texture.colorSpace = THREE.SRGBColorSpace;
  if (options.tile) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.setScalar(1 / options.tile);
  }
  texture.anisotropy = 8;
  return texture;
}

const grey = (value: number, alpha = 1) =>
  `rgba(${value | 0},${value | 0},${value | 0},${alpha})`;

/** Old painted plaster: soft blotches and a little grain. */
export const plaster: Painter = (c, w, h) => {
  const random = seeded(7);
  c.fillStyle = grey(226);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const r = 20 + random() * 90;
    const x = random() * w;
    const y = random() * h;
    const tone = 190 + random() * 65;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
      const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      g.addColorStop(0, grey(tone, 0.14));
      g.addColorStop(1, grey(tone, 0));
      c.fillStyle = g;
      c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = grey(random() > 0.5 ? 255 : 150, 0.08);
    c.fillRect(random() * w, random() * h, 2, 2);
  }
};

/** Setts laid in courses. `bump` paints height instead of color. */
export const setts = (bump: boolean): Painter => (c, w, h) => {
  const random = seeded(21);
  c.fillStyle = grey(bump ? 40 : 74);
  c.fillRect(0, 0, w, h);
  const rows = 16;
  const columns = 10;
  const rh = h / rows;
  const cw = w / columns;
  for (let r = 0; r < rows; r++) {
    for (let k = -1; k <= columns; k++) {
      const seedTone = seeded(r * 97 + ((k + columns) % columns) * 13 + 5);
      const tone = bump ? 175 + seedTone() * 70 : 128 + seedTone() * 72;
      const x = k * cw + (r % 2) * cw * 0.5 + 3;
      const y = r * rh + 3;
      const g = c.createLinearGradient(0, y, 0, y + rh);
      g.addColorStop(0, grey(tone));
      g.addColorStop(1, grey(tone * 0.86));
      c.fillStyle = g;
      c.beginPath();
      c.roundRect(x, y, cw - 6, rh - 6, 9);
      c.fill();
    }
  }
  for (let i = 0; i < 6000; i++) {
    c.fillStyle = grey(random() * 255, 0.07);
    c.fillRect(random() * w, random() * h, 3, 3);
  }
};

/** Floorboards. */
export const boards: Painter = (c, w, h) => {
  const random = seeded(3);
  const count = 8;
  for (let i = 0; i < count; i++) {
    const y = (i * h) / count;
    const tone = 176 + random() * 60;
    c.fillStyle = grey(tone);
    c.fillRect(0, y, w, h / count);
    for (let k = 0; k < 26; k++) {
      c.strokeStyle = grey(tone - 40 - random() * 40, 0.2);
      c.lineWidth = 1 + random() * 1.5;
      const line = y + random() * (h / count);
      c.beginPath();
      c.moveTo(0, line);
      c.bezierCurveTo(w * 0.3, line + 4, w * 0.6, line - 4, w, line);
      c.stroke();
    }
    c.fillStyle = grey(50, 0.75);
    c.fillRect(0, y, w, 3);
    c.fillRect(random() * w, y, 3, h / count);
  }
};
