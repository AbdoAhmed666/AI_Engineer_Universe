/**
 * The rooms every building on the street has in common: floors around an
 * open lift, papered walls, beams and lamps.
 *
 * Every building is written in the shop's coordinates: the street door at
 * x = 6, the rooms behind it, the lift at the back. `sites.ts` says where on
 * the street that is. What stands on a floor is the building's own business.
 */

import * as THREE from "three";
import { boards, Boards, Kit, painted, printed } from "./kit";
import type { LineId, Language, Speaker } from "./script";
import { FRONT, PAVEMENT, SHOP, type Paint } from "./street";

export type P3 = readonly [number, number, number];
export type P2 = readonly [number, number];
export type Own = <T extends { dispose(): void }>(item: T) => T;

/** Opposite corners of what has to be in the picture. */
export interface Frame {
  readonly from: P3;
  readonly to: P3;
}

/** Where everyone stands at a stop. Heights are above that floor. */
export interface Mark {
  readonly guide: P2;
  /** What he points at, or null when he talks to the visitor. */
  readonly shows: P3 | null;
  /** Whom he talks with, when it is not the visitor. */
  readonly friend?: P3;
  readonly eye: P3;
  /** What he came to show. He is always kept in the picture himself. */
  readonly frame: Frame;
  /** Changes for a picture that is as tall as it is wide, or taller. */
  readonly tall?: Partial<Omit<Mark, "tall">>;
}

export type Marks = Partial<Record<LineId, Mark>>;

/** What a building is made with. */
export interface Tools {
  readonly own: Own;
  readonly paint: Paint;
  readonly font: string;
  readonly language: Language;
}

/** The inside of a building. */
export interface Interior {
  readonly group: THREE.Group;
  speak(language: Language): void;
  /** Tells who is speaking, where somebody else than the guide has lines. */
  talk?(who: Speaker | null, turn: number): void;
  /** Shows only what can be seen from a given height. */
  reveal(height: number, outside: boolean): void;
  /** @param stop - Id of the stop he stands at, which wakes its exhibit up; empty while he walks. */
  update(time: number, dt: number, stop: string, liftY: number, still: boolean): void;
  /** How bright a floor is lit, 1 when left out. */
  mood?(level: number): number;
}

/** Middle of the lift platform. */
export const LIFT = { x: 14.4, z: -5, size: 2.3 } as const;

const H = SHOP.floor;
/** The walls of the rooms. */
export const INNER = { x0: FRONT + 0.3, x1: FRONT + SHOP.depth, z0: SHOP.z0 + 0.25, z1: SHOP.z1 - 0.25 } as const;

/** Height of a floor's walking surface. */
export const floorY = (level: number): number => PAVEMENT + level * H;

/** Woods, metals and lamps shared by all rooms. */
export function materials(own: Own, paint: Paint) {
  return {
    wood: own(new THREE.MeshStandardMaterial({
      color: "#a9774a", map: own(painted(512, 512, boards, { tile: 1.6 })), roughness: 0.5,
    })),
    walnut: paint.flat("#6a4229", 0.55),
    oak: paint.flat("#a87a4c", 0.6),
    trim: paint.wall("#f1e4c9"),
    cream: paint.flat("#e9dcc0", 0.7),
    brass: paint.flat("#c9973f", 0.28, 0.85),
    iron: paint.flat("#1d2126", 0.45, 0.55),
    /** Brass that does not throw the lamps back: for frames round small print. */
    gilt: paint.flat("#b08a45", 0.7, 0.25),
    bulb: paint.glow("#ffe0ac", 2.4),
  };
}

export interface RoomStyle {
  /** Wall color of each floor, from the ground up. */
  readonly walls: readonly string[];
  /** Color of the wainscot of each floor. */
  readonly dado: readonly string[];
  /** Whether the front wall and the roof are built too; the shop brings its own. */
  readonly front?: boolean;
  /** The top floor is glass all round. */
  readonly lantern?: boolean;
}

/** 1 is the right-hand wall, -1 the left-hand one, seen from the door. */
export type Side = 1 | -1;

export interface Rooms {
  readonly group: THREE.Group;
  readonly levels: readonly THREE.Group[];
  readonly signs: Boards;
  readonly palette: ReturnType<typeof materials>;
  /** Puts a plane on a wall. */
  hang(level: number, material: THREE.Material, w: number, h: number, x: number, y: number, side: Side, off?: number): THREE.Mesh;
  /** A framed board on a wall, painted in the visitor's language. */
  board(level: number, box: { x: number; y: number; w: number; h: number; side: Side; frame?: THREE.Material | null; off?: number; level?: number }, draw: BoardPainter): THREE.Mesh;
  /** A mesh of its own, for a part that moves. */
  part(level: number, geometry: THREE.BufferGeometry, material: THREE.Material, at: P3): THREE.Mesh;
  /** Many copies of one shape. */
  many(level: number, geometry: THREE.BufferGeometry, material: THREE.Material, count: number): THREE.InstancedMesh;
  /** Finishes a floor. */
  build(level: number, kit: Kit): void;
  reveal(height: number, outside: boolean): void;
  /** Moves the lift. */
  ride(y: number): void;
}

/** Draws on a board. `pen` writes in the site's own type. */
export type BoardPainter = (pen: Pen, w: number, h: number) => void;

/** Writing on a board, in the language it is painted in. */
/** Keeps numbers and English in their own order on an Arabic board. */
export const straight = (text: string): string =>
  /[\u0600-\u06ff]/.test(text)
    ? text.replace(/(?<![A-Za-z\d])~?\d(?:[\d.,]*\d)?(?:–\d(?:[\d.,]*\d)?)?(?:\s?MB|%|¢)?/g, (part) => `\u2066${part}\u2069`)
    : `\u2066${text}\u2069`;

export class Pen {
  constructor(readonly c: CanvasRenderingContext2D, private readonly font: string, readonly rtl: boolean) {}
  say = (en: string, ar: string): string => (this.rtl ? ar : en);
  fill(color: string, x: number, y: number, w: number, h: number, round = 0): void {
    this.c.fillStyle = color;
    this.c.beginPath();
    this.c.roundRect(x, y, w, h, round);
    this.c.fill();
  }
  /** Writes a line, smaller if it would not fit. `at` is where it starts, or its middle. */
  text(words: string, x: number, y: number, size: number, color: string, options: { weight?: number; center?: boolean; width?: number; end?: boolean } = {}): void {
    const { c } = this;
    const text = this.rtl ? straight(words) : words;
    const { weight = 600, center = false, width = Infinity, end = false } = options;
    let fit = size;
    c.font = `${weight} ${fit}px ${this.font}`;
    const wide = c.measureText(text).width;
    if (wide > width) {
      fit = (size * width) / wide;
      c.font = `${weight} ${fit}px ${this.font}`;
    }
    c.fillStyle = color;
    c.textAlign = center ? "center" : this.rtl !== end ? "right" : "left";
    c.fillText(text, x, y);
  }
}

export function createRooms(tools: Tools, style: RoomStyle): Rooms {
  const { own, paint } = tools;
  const palette = materials(own, paint);
  const { wood, walnut, trim, cream, brass, iron, bulb } = palette;
  const group = new THREE.Group();
  const levels: THREE.Group[] = [];
  const signs = new Boards(own, tools.language);
  const floors = style.walls.length;
  const midX = (INNER.x0 + INNER.x1) / 2;
  const width = SHOP.z1 - SHOP.z0;
  const hole = LIFT.size / 2 + 0.12;

  for (let level = 0; level < floors; level++) {
    const kit = new Kit();
    const y = floorY(level);
    const top = y + H - 0.3;
    const paper = paint.wall(style.walls[level]);
    const lower = paint.flat(style.dado[level], 0.8);
    const glazed = style.lantern === true && level === floors - 1;
    levels.push(new THREE.Group());
    group.add(levels[level]);

    // Floor slab with the lift opening cut out of it.
    const slab = (x0: number, x1: number, s0: number, s1: number) => {
      kit.box(wood, [x1 - x0, 0.12, s1 - s0], [(x0 + x1) / 2, y - 0.06, (s0 + s1) / 2]);
      if (level > 0) kit.box(cream, [x1 - x0, 0.18, s1 - s0], [(x0 + x1) / 2, y - 0.21, (s0 + s1) / 2]);
    };
    if (level === 0) slab(INNER.x0 - 0.3, INNER.x1, INNER.z0, INNER.z1);
    else {
      slab(INNER.x0, LIFT.x - hole, INNER.z0, INNER.z1);
      slab(LIFT.x - hole, LIFT.x + hole, INNER.z0, LIFT.z - hole);
      slab(LIFT.x - hole, LIFT.x + hole, LIFT.z + hole, INNER.z1);
      slab(LIFT.x + hole, INNER.x1, INNER.z0, INNER.z1);
      for (const s of [-1, 1]) {
        kit.box(brass, [LIFT.size + 0.24, 0.06, 0.06], [LIFT.x, y + 1.0, LIFT.z + s * hole]);
        for (let k = 0; k <= 8; k++) kit.cylinder(iron, 0.012, 0.012, 1, [LIFT.x - hole + (k * hole) / 4, y + 0.5, LIFT.z + s * hole], 6);
      }
    }
    if (glazed) glaze(kit, y);
    else {
      // Side and back walls, wainscot, skirting, picture rail.
      for (const s of [1, -1]) {
        const wz = s === 1 ? INNER.z1 + 0.1 : INNER.z0 - 0.1;
        kit.box(paper, [SHOP.depth, H, 0.2], [midX, y + H / 2 - 0.15, wz]);
        kit.box(trim, [SHOP.depth, 0.24, 0.06], [midX, y + 0.12, wz - s * 0.13], 0.02);
        kit.box(lower, [SHOP.depth, 0.76, 0.04], [midX, y + 0.62, wz - s * 0.11]);
        kit.box(lower, [SHOP.depth, 0.06, 0.09], [midX, y + 1.02, wz - s * 0.13], 0);
        kit.box(trim, [SHOP.depth, 0.1, 0.08], [midX, top - 0.05, wz - s * 0.14], 0.02);
      }
      kit.box(paper, [0.2, H, width], [INNER.x1 + 0.1, y + H / 2 - 0.15, LIFT.z]);
      kit.box(trim, [0.06, 0.24, width], [INNER.x1 - 0.03, y + 0.12, LIFT.z], 0.02);
    }
    // Ceiling beams and hanging lamps.
    if (!glazed) {
      for (const bx of [7.6, 10, 12.4]) kit.box(walnut, [0.18, 0.2, width - 0.5], [bx, top - 0.1, LIFT.z], 0.02);
      for (const [lx, lz] of [[8.8, -5], [11.2, -5]]) {
        kit.cylinder(iron, 0.01, 0.01, 0.62, [lx, top - 0.31, lz], 6);
        kit.cylinder(brass, 0.07, 0.3, 0.2, [lx, top - 0.7, lz], 22);
        kit.ball(bulb, 0.085, [lx, top - 0.8, lz]);
      }
    }
    if (style.front && !glazed) {
      // The street side: a door below, windows full of evening above.
      const at = [LIFT.z - 2.9, LIFT.z + 2.9];
      kit.wall(paper, FRONT + 0.36, 0.1, [INNER.z0, INNER.z1], [y - 0.15, top],
        level === 0 ? [{ at: LIFT.z, width: 1.72, bottom: y - 0.15, top: y + 2.35 }] : []);
      const evening = paint.glow("#4a5478", 0.42);
      for (const z of at) {
        kit.box(trim, [0.1, 2.1, 1.7], [FRONT + 0.42, y + 1.95, z], 0.02);
        kit.box(evening, [0.1, 1.86, 1.46], [FRONT + 0.43, y + 1.95, z]);
        kit.box(trim, [0.12, 1.9, 0.05], [FRONT + 0.44, y + 1.95, z]);
        kit.box(trim, [0.12, 0.05, 1.5], [FRONT + 0.44, y + 2.3, z]);
      }
      kit.box(trim, [0.06, 0.24, 3.2], [FRONT + 0.44, y + 0.12, INNER.z0 + 1.75], 0.02);
      kit.box(trim, [0.06, 0.24, 3.2], [FRONT + 0.44, y + 0.12, INNER.z1 - 1.75], 0.02);
    }
    if (style.front && level === floors - 1) kit.box(cream, [SHOP.depth, 0.18, width], [midX, top + 0.1, LIFT.z]);
    kit.build(levels[level], true);
  }

  /** A lantern room: iron ribs, glass and a low wall. */
  function glaze(kit: Kit, y: number): void {
    const glass = own(new THREE.MeshStandardMaterial({
      color: "#cfe0ea", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.1, depthWrite: false,
    }));
    const lower = paint.flat(style.dado[floors - 1], 0.8);
    kit.box(palette.oak, [SHOP.depth, 0.08, width], [midX, y + 3.62, LIFT.z]);
    for (const bx of [7.4, 9.4, 11.4, 13.4]) kit.box(walnut, [0.16, 0.16, width - 0.4], [bx, y + 3.52, LIFT.z], 0.02);
    for (const s of [1, -1]) {
      const wz = s === 1 ? INNER.z1 : INNER.z0;
      kit.box(lower, [SHOP.depth, 0.7, 0.16], [midX, y + 0.35, wz]);
      kit.box(brass, [SHOP.depth, 0.06, 0.24], [midX, y + 0.73, wz]);
      kit.box(glass, [SHOP.depth, 2.8, 0.03], [midX, y + 2.15, wz]);
      for (let k = 0; k <= 6; k++) kit.box(iron, [0.07, 2.9, 0.09], [INNER.x0 + (k * (INNER.x1 - INNER.x0)) / 6, y + 2.2, wz]);
      for (const h of [1.75, 2.75]) kit.box(iron, [SHOP.depth, 0.035, 0.06], [midX, y + h, wz]);
    }
    for (const wx of [INNER.x0, INNER.x1]) {
      kit.box(lower, [0.16, 0.7, width - 0.5], [wx, y + 0.35, LIFT.z]);
      kit.box(brass, [0.24, 0.06, width - 0.5], [wx, y + 0.73, LIFT.z]);
      kit.box(glass, [0.03, 2.8, width - 0.5], [wx, y + 2.15, LIFT.z]);
      for (let k = 0; k <= 6; k++) kit.box(iron, [0.09, 2.9, 0.07], [wx, y + 2.2, INNER.z0 + (k * (INNER.z1 - INNER.z0)) / 6]);
      for (const h of [1.75, 2.75]) kit.box(iron, [0.06, 0.035, width - 0.5], [wx, y + h, LIFT.z]);
    }
  }

  // Lift -------------------------------------------------------------------
  const lift = new THREE.Group();
  const cage = new Kit();
  const half = LIFT.size / 2;
  cage.box(walnut, [LIFT.size, 0.1, LIFT.size], [0, -0.05, 0], 0.02);
  cage.box(brass, [LIFT.size, 0.04, 0.05], [0, 0.02, half - 0.03]);
  for (const [px, pz] of [[1, 1], [1, -1]]) cage.cylinder(brass, 0.03, 0.03, 2.5, [px * (half - 0.05), 1.25, pz * (half - 0.05)], 10);
  for (const s of [-1, 1]) {
    cage.box(brass, [LIFT.size - 0.1, 0.05, 0.05], [0, 1.02, s * (half - 0.05)]);
    for (let k = 0; k <= 7; k++) cage.cylinder(brass, 0.01, 0.01, 1, [-half + 0.1 + (k * (LIFT.size - 0.2)) / 7, 0.5, s * (half - 0.05)], 6);
  }
  cage.box(brass, [0.05, 0.05, LIFT.size - 0.1], [half - 0.05, 2.5, 0]);
  cage.build(lift, true);
  lift.position.set(LIFT.x, PAVEMENT, LIFT.z);
  group.add(lift);
  const rails = new Kit();
  for (const s of [-1, 1]) rails.box(iron, [0.1, floors * H, 0.1], [LIFT.x + half + 0.1, floorY(0) + (floors * H) / 2 - 0.2, LIFT.z + s * 0.7]);
  rails.build(group);

  const part: Rooms["part"] = (level, geometry, material, at) => {
    const mesh = new THREE.Mesh(own(geometry), material);
    mesh.position.set(at[0], at[1], at[2]);
    mesh.castShadow = mesh.receiveShadow = material instanceof THREE.MeshStandardMaterial && !material.transparent;
    levels[level].add(mesh);
    return mesh;
  };
  const hang: Rooms["hang"] = (level, material, w, h, x, y, side, off = 0.03) => {
    const mesh = new THREE.Mesh<THREE.BufferGeometry>(own(new THREE.PlaneGeometry(w, h)), material);
    mesh.position.set(x, floorY(level) + y, side === 1 ? INNER.z1 - off : INNER.z0 + off);
    mesh.rotation.y = side === 1 ? Math.PI : 0;
    levels[level].add(mesh);
    return mesh;
  };

  return {
    group, levels, signs, palette, part, hang,
    board(level, { x, y, w, h, side, frame = walnut, off = 0.09, level: white = 0.72 }, draw) {
      // About 400 dots to the metre: sharp from where the visitor stands.
      const scale = Math.min(400, 1500 / Math.max(w, h));
      const material = signs.card(Math.round(w * scale), Math.round(h * scale), (c, pw, ph, _say, rtl) => draw(new Pen(c, tools.font, rtl), pw, ph), white);
      const mesh = hang(level, material, w, h, x, y, side, off);
      if (frame) {
        const back = part(level, new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.05), frame, [x, floorY(level) + y, side === 1 ? INNER.z1 - off + 0.03 : INNER.z0 + off - 0.03]);
        back.receiveShadow = true;
      }
      return mesh;
    },
    many(level, geometry, material, count) {
      const mesh = new THREE.InstancedMesh(own(geometry), material, count);
      mesh.frustumCulled = false;
      levels[level].add(mesh);
      return mesh;
    },
    build: (level, kit) => kit.build(levels[level], true),
    reveal(height, outside) {
      const at = (height - PAVEMENT) / H;
      levels.forEach((level, i) => {
        level.visible = outside ? true : Math.abs(i - at) < 1.05;
      });
    },
    ride(y) {
      lift.position.y = y;
    },
  };
}

/** A lit screen or a photograph, in its own colors. */
export function picture(own: Own, src: string, level = 0.8): { material: THREE.MeshBasicMaterial; map: THREE.Texture } {
  const map = own(new THREE.TextureLoader().load(src));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return { material: own(printed(new THREE.MeshBasicMaterial({ map }), level)), map };
}

/** Follows whether an exhibit is awake: 0 asleep, 1 fully up. */
export class Waking {
  value = 0;
  constructor(private readonly id: string, private readonly seconds = 1.6) {}
  step(stop: string, dt: number, still: boolean): number {
    if (still) return (this.value = 1);
    // Stays up while he walks on, and starts again on the next visit.
    if (stop === this.id) this.value = Math.min(1, this.value + dt / this.seconds);
    else if (stop !== "") this.value = 0;
    return this.value;
  }
}

/** Eases a 0 to 1 value. */
export const ease = (t: number): number => {
  const k = THREE.MathUtils.clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
};
/** The share of `t` that falls between two moments. */
export const between = (t: number, from: number, to: number): number => ease((t - from) / (to - from));

/** Marks for an exhibit on the right-hand wall. */
export const onRight = (shows: P3, change: Partial<Mark> = {}): Mark => ({
  guide: [12.85, -3.0], shows, eye: [9.3, 1.9, -7.2],
  frame: { from: [7.5, 0.4, -0.7], to: [12.2, 3.35, -0.7] },
  ...change,
  tall: { guide: [12.75, -2.6], eye: [10.1, 1.9, -9.15], ...change.tall },
});
/** Marks for an exhibit on the left-hand wall. */
export const onLeft = (shows: P3, change: Partial<Mark> = {}): Mark => ({
  guide: [7.25, -7.9], shows, eye: [10.2, 1.8, -3.0],
  frame: { from: [7.75, 0.3, -9.3], to: [12.3, 3.35, -9.3] },
  ...change,
  tall: { guide: [7.15, -8.3], eye: [9.9, 1.85, -0.95], ...change.tall },
});

/** Before a street door: the name board, the door and him beside it. */
export const atDoor: Mark = {
  guide: [4.75, -7.3], shows: [5.8, 2.6, -5.4], eye: [-2.6, 1.75, -2.9],
  frame: { from: [5.8, 0.1, -8.6], to: [5.8, 4.3, -1.6] },
  tall: { guide: [4.85, -6.75], eye: [-3.0, 1.8, -3.9], frame: { from: [5.8, 0.1, -7.1], to: [5.8, 4.3, -2.95] } },
};

/** A shelf of books or files along a wall. */
export function shelves(
  kit: Kit, rooms: Rooms, level: number, x: number, side: Side, width: number,
  options: { rows?: number; colors: readonly THREE.Material[]; random: () => number; gap?: number }
): void {
  const { oak, walnut } = rooms.palette;
  const { rows = 5, colors, random, gap = 0.12 } = options;
  const y = floorY(level);
  const z = side === 1 ? INNER.z1 - 0.2 : INNER.z0 + 0.2;
  const tall = rows * 0.52 + 0.12;
  kit.box(walnut, [width, tall, 0.05], [x, y + tall / 2, side === 1 ? INNER.z1 - 0.04 : INNER.z0 + 0.04]);
  for (const e of [-1, 1]) kit.box(walnut, [0.07, tall, 0.36], [x + (e * width) / 2, y + tall / 2, z], 0.01);
  for (let r = 0; r <= rows; r++) kit.box(oak, [width, 0.05, 0.36], [x, y + 0.06 + r * 0.52, z], 0.01);
  for (let r = 0; r < rows; r++) {
    for (let at = -width / 2 + 0.06; at < width / 2 - 0.1;) {
      const w = 0.045 + random() * 0.05;
      const h = 0.27 + random() * 0.15;
      if (random() > gap) kit.box(colors[Math.floor(random() * colors.length)], [w, h, 0.24], [x + at + w / 2, y + 0.085 + r * 0.52 + h / 2, z]);
      else at += 0.1;
      at += w + 0.004;
    }
  }
}

/** A potted plant. */
export function plant(kit: Kit, paint: Paint, at: P3, random: () => number): void {
  const leaves = paint.flat("#4c6b3c", 0.95);
  kit.cylinder(paint.flat("#8c4e35"), 0.25, 0.19, 0.46, [at[0], at[1] + 0.23, at[2]], 20);
  for (let k = 0; k < 16; k++) {
    const a = random() * 6.28;
    const tilt = 0.25 + random() * 0.6;
    const leaf = new THREE.SphereGeometry(0.5, 8, 8);
    leaf.scale(0.13, 1, 0.05);
    leaf.translate(0, 0.5, 0);
    kit.add(leaves, leaf, [at[0], at[1] + 0.42, at[2]], [Math.cos(a) * tilt, a, Math.sin(a) * tilt]);
  }
}

/** A rug under whatever stands on it. */
export function rug(kit: Kit, paint: Paint, level: number, x: number, z: number, w: number, d: number, colors: readonly [string, string, string]): void {
  colors.forEach((color, i) => kit.box(paint.flat(color, 1), [w - i * 0.3, 0.02 + i * 0.002, d - i * 0.3], [x, floorY(level) + 0.012 + i * 0.002, z]));
}

/** An armchair, turned about its own middle. */
export function armchair(kit: Kit, cloth: THREE.Material, level: number, x: number, z: number, turn: number): void {
  const y = floorY(level);
  const place = (px: number, py: number, pz: number): P3 =>
    [x + px * Math.cos(turn) + pz * Math.sin(turn), y + py, z - px * Math.sin(turn) + pz * Math.cos(turn)];
  kit.box(cloth, [0.85, 0.3, 0.8], place(0, 0.32, 0), 0.09, [0, turn, 0]);
  kit.box(cloth, [0.85, 0.75, 0.24], place(0, 0.68, -0.38), 0.1, [0, turn, 0]);
  for (const s of [-1, 1]) kit.box(cloth, [0.2, 0.52, 0.8], place(s * 0.42, 0.42, 0), 0.08, [0, turn, 0]);
}

/** A plain wooden chair, turned about its own middle. */
export function chair(kit: Kit, rooms: Rooms, level: number, x: number, z: number, turn: number, lift = 0): void {
  const { oak, walnut } = rooms.palette;
  const y = floorY(level) + lift;
  const place = (px: number, py: number, pz: number): [number, number, number] =>
    [x + px * Math.cos(turn) + pz * Math.sin(turn), y + py, z - px * Math.sin(turn) + pz * Math.cos(turn)];
  kit.box(oak, [0.46, 0.05, 0.44], place(0, 0.46, 0), 0.015, [0, turn, 0]);
  for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) kit.box(walnut, [0.045, 0.46, 0.045], place(lx, 0.23, lz), 0, [0, turn, 0]);
  for (const e of [-1, 1]) kit.box(walnut, [0.045, 0.5, 0.04], place(e * 0.19, 0.72, -0.2), 0, [0, turn, 0]);
  for (const h of [0.72, 0.9]) kit.box(oak, [0.42, 0.1, 0.03], place(0, h, -0.2), 0.01, [0, turn, 0]);
}
