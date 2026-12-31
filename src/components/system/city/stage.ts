/**
 * The stage.
 *
 * Owns the renderer, the lights, the camera and the walk. Plain `three`,
 * no React: the component hands it a canvas and stop numbers, and hears
 * back when the guide has arrived.
 */

import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { cityBuildings, getBuilding, tour, type BuildingId, type Place } from "./cityPlan";
import { GuideFigure } from "./guideFigure";
import { EXPOSURE } from "./kit";
import type { Language, Speaker } from "./script";
import { interiors } from "./interiors";
import { floorY, LIFT, type Interior, type Mark, type P2, type Tools } from "./rooms";
import { createPaint, createSky, createStreet, FRONT, PAVEMENT, SITES, type Street } from "./street";

/** The floor a place is on; the street and the door are at pavement level. */
const levelOf = (place: Place): number => (typeof place === "number" ? place : 0);

interface Leg {
  /** The guide's way, on the ground. */
  readonly walk: readonly P2[];
  /** The camera's way, after where it already is. */
  readonly eyes: readonly THREE.Vector3[];
  /** Share of the leg the guide lets the visitor go first. */
  readonly wait?: number;
  /** Set when the leg goes through a street door, in or out. */
  readonly entering?: boolean;
  /** Set when the leg is a ride in the lift. */
  readonly ride?: { from: number; to: number };
  /** The building whose place this leg is drawn in, when it is not the last one's. */
  readonly into?: BuildingId;
  /** Where the picture goes dark: as the leg ends, or as it begins. */
  readonly dark?: "end" | "start";
  readonly time: number;
}

/** A building that has been built inside, and what to give back when it goes. */
interface Built {
  readonly interior: Interior;
  readonly owned: { dispose(): void }[];
  /** How far its street door stands open. */
  door: number;
}

export interface StageOptions {
  readonly canvas: HTMLCanvasElement;
  readonly font: string;
  /** The stop to open at. */
  readonly start: number;
  readonly language: Language;
  /** Cuts between stops instead of moving, and stills the exhibits. */
  readonly still: boolean;
  readonly quality?: "high" | "low";
  /** Called when the guide sets off and when he arrives. */
  onMoving(moving: boolean): void;
  onReady(): void;
  onLost(): void;
}

/** Where to look from, and at what angle, so that everything fits. */
interface View {
  readonly eye: THREE.Vector3;
  readonly look: THREE.Vector3;
  readonly fov: number;
}

/** Where a building's rooms go on the street. */
function placeOf(id: BuildingId): THREE.Matrix4 {
  const site = SITES.get(id);
  if (!site) throw new Error(`No place for: ${id}`);
  return new THREE.Matrix4().makeRotationY(site.yaw).setPosition(site.x, 0, site.z)
    .multiply(new THREE.Matrix4().makeTranslation(-FRONT, 0, -LIFT.z));
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const UP = new THREE.Vector3(0, 1, 0);

export class CityStage {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(48, 1, 0.08, 600);
  private readonly owned: { dispose(): void }[] = [];
  private readonly guide: GuideFigure;
  private readonly street: Street;
  /**
   * Everything but the guide, the visitor and their lights. Whatever building
   * he is at, the scene is seen from that building's place, with its door at
   * x = 6: one way of walking, looking and lighting serves the whole street.
   */
  private readonly world = new THREE.Group();
  private readonly built = new Map<BuildingId, Built>();
  private readonly tools: Omit<Tools, "own" | "language">;
  private language: Language;
  /** The building he is at. */
  private here: BuildingId = "shop-assistant";
  /** 1 in the light, 0 in the dark of a cut. */
  private bright = 1;
  private readonly spot = new THREE.SpotLight("#ffe7cc", 0, 14, 1.15, 0.75, 1.3);
  private readonly fill: THREE.PointLight[] = [];
  private readonly hemisphere = new THREE.HemisphereLight("#8fa0d0", "#59483f", 1.0);
  private readonly shadow: THREE.Mesh;
  private composer: EffectComposer | null = null;
  private high: boolean;

  private stop = 0;
  private legs: Leg[] = [];
  private leg: Leg | null = null;
  private legTime = 0;
  private legStart = new THREE.Vector3();
  private walked = 0;
  private moving = false;
  private paused = false;
  private liftY = PAVEMENT;
  private guideLevelY = PAVEMENT;

  private readonly eye = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly goalEye = new THREE.Vector3();
  private readonly goalLook = new THREE.Vector3();
  private yaw = 0;
  private pitch = 0;
  private wantYaw = 0;
  private wantPitch = 0;

  private frame = 0;
  private last = 0;
  private time = 0;
  private shown = 0;
  private slow = 0;
  private width = 1;
  private height = 1;
  /** How much the caption covers, margins included. */
  private cover = { width: 0, height: 0 };
  /** The part of the picture nothing lies over, in pixels. */
  private clear = { left: 0, right: 1, top: 0, bottom: 1 };
  private tall = false;
  private fov = 48;
  private goalFov = 48;
  private readonly offset = new THREE.Vector2();
  private readonly goalOffset = new THREE.Vector2();
  private disposed = false;

  constructor(private readonly options: StageOptions) {
    const own = <T extends { dispose(): void }>(item: T): T => {
      this.owned.push(item);
      return item;
    };
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    this.high = options.quality ? options.quality === "high" : !coarse;

    this.renderer = new THREE.WebGLRenderer({ canvas: options.canvas, antialias: !this.high, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = EXPOSURE;
    this.renderer.shadowMap.enabled = this.high;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    options.canvas.addEventListener("webglcontextlost", this.onLost);

    this.scene.fog = new THREE.Fog("#6d5a68", 26, 190);
    const sky = createSky(own);
    this.world.add(sky);
    this.scene.add(this.world);
    const reflected = new THREE.PMREMGenerator(this.renderer);
    const world = new THREE.Scene();
    const mirror = createSky(own);
    mirror.scale.setScalar(0.2);
    world.add(mirror);
    const environment = reflected.fromScene(world, 0.02, 0.1, 100);
    this.owned.push(environment.texture, environment, reflected);
    this.scene.environment = environment.texture;
    this.scene.environmentIntensity = 0.55;

    const paint = createPaint(own);
    this.language = options.language;
    this.tools = { paint, font: options.font };
    this.street = createStreet(own, paint, options.font, new Map(cityBuildings.map((b) => [b.id, b.name.en])));
    if (!this.high) this.street.dim();
    this.world.add(this.street.group);
    this.build("shop-assistant");

    const dusk = new THREE.DirectionalLight("#ff9e66", 0.75);
    dusk.position.set(-6, 7, -40);
    this.world.add(dusk, dusk.target);
    this.scene.add(this.hemisphere);
    this.spot.castShadow = this.high;
    this.spot.shadow.mapSize.setScalar(1024);
    this.spot.shadow.bias = -0.0006;
    this.spot.shadow.normalBias = 0.03;
    this.spot.shadow.radius = 5;
    this.spot.shadow.camera.near = 0.3;
    this.scene.add(this.spot, this.spot.target);
    for (let i = 0; i < 2; i++) {
      const light = new THREE.PointLight("#ffc98c", 0, 11, 1.4);
      this.fill.push(light);
      this.scene.add(light);
    }

    const lantern = new THREE.PointLight("#ffb866", 2.6, 6, 1.6);
    this.guide = new GuideFigure(lantern);
    this.scene.add(this.guide.root);
    const blob = document.createElement("canvas");
    blob.width = blob.height = 64;
    const pen = blob.getContext("2d");
    if (pen) {
      const g = pen.createRadialGradient(32, 32, 2, 32, 32, 32);
      g.addColorStop(0, "rgba(0,0,0,0.62)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      pen.fillStyle = g;
      pen.fillRect(0, 0, 64, 64);
    }
    this.shadow = new THREE.Mesh(
      own(new THREE.PlaneGeometry(1, 1)),
      own(new THREE.MeshBasicMaterial({ map: own(new THREE.CanvasTexture(blob)), transparent: true, depthWrite: false, fog: false }))
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.shadow);

    if (this.high) this.compose();
    this.resize();
    this.jump(options.start);
    this.frame = requestAnimationFrame(this.tick);
  }

  private compose(): void {
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.65, 1.3));
    this.composer.addPass(new OutputPass());
  }

  resize = (): void => {
    const box = this.options.canvas.parentElement;
    const width = Math.max(1, box?.clientWidth ?? window.innerWidth);
    const height = Math.max(1, box?.clientHeight ?? window.innerHeight);
    this.width = width;
    this.height = height;
    const ratio = Math.min(window.devicePixelRatio || 1, this.high ? 1.75 : 1.4);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.composer?.setPixelRatio(ratio);
    this.composer?.setSize(width, height);
    this.camera.aspect = width / height;
    this.compute();
    if (!this.moving) this.aim(true);
  };

  /** Tells the stage how much of a corner, or of the foot, the caption takes. */
  setCover(width: number, height: number): void {
    if (width === this.cover.width && height === this.cover.height) return;
    const first = this.cover.width === 0;
    this.cover = { width, height };
    this.compute();
    if (!this.moving) this.aim(first);
  }

  /** Works out which part of the picture is free, and centers it there. */
  private compute(): void {
    const { width, height, cover } = this;
    const below = width < height || cover.width > width * 0.6;
    const edge = Math.min(24, width * 0.025);
    this.clear = {
      left: edge,
      right: below ? width - edge : width - Math.max(edge, cover.width * 0.86),
      top: Math.min(76, height * 0.17),
      bottom: below ? height - cover.height - 10 : height - edge,
    };
    const { left, right, top, bottom } = this.clear;
    this.tall = (right - left) / Math.max(1, bottom - top) < 1.15;
    this.goalOffset.set((width - left - right) / 2, (height - top - bottom) / 2);
  }

  /** Turns the visitor's head, in radians. */
  turn(yaw: number, pitch: number): void {
    this.wantYaw = THREE.MathUtils.clamp(this.wantYaw + yaw, -1.35, 1.35);
    this.wantPitch = THREE.MathUtils.clamp(this.wantPitch + pitch, -0.5, 0.6);
  }

  /** Goes to a stop: on foot when it is the next one, by a cut otherwise. */
  goTo(index: number): void {
    if (index === this.stop && !this.moving) return;
    const from = this.stop;
    const settled = !this.moving;
    this.stop = index;
    this.wantYaw = this.wantPitch = 0;
    if (this.options.still || !settled || index !== from + 1) this.jump(index);
    else this.travel(from, index);
  }

  /** Holds the walk where it is, or lets it go on. */
  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  /** Who is saying something, and which turn of a conversation it is. */
  setTalking(who: Speaker | null, turn = 0): void {
    this.guide.talking = who === "keeper";
    for (const { interior } of this.built.values()) interior.talk?.(who, turn);
  }

  speak(language: Language): void {
    this.language = language;
    for (const { interior } of this.built.values()) interior.speak(language);
  }

  /** Builds the inside of a building, unless it stands already. */
  private build(id: BuildingId): Built {
    const standing = this.built.get(id);
    if (standing) return standing;
    // The shop is always there, behind its windows. Of the rest, only the one
    // he is at and the one he is going to.
    for (const [other, { interior, owned }] of this.built) {
      if (other === "shop-assistant" || other === this.here) continue;
      this.world.remove(interior.group);
      interior.group.traverse((node) => {
        if (node instanceof THREE.Mesh) node.geometry.dispose();
      });
      for (const item of owned) item.dispose();
      this.street.door(other, 0);
      this.built.delete(other);
    }
    const owned: { dispose(): void }[] = [];
    const own = <T extends { dispose(): void }>(item: T): T => {
      owned.push(item);
      return item;
    };
    const interior = interiors[id].create({ ...this.tools, own, language: this.language }, getBuilding(id).name.en);
    interior.group.applyMatrix4(placeOf(id));
    this.world.add(interior.group);
    const built: Built = { interior, owned, door: 0 };
    this.built.set(id, built);
    return built;
  }

  /** Sees the scene from another building's place. Nothing moves in the picture. */
  private settle(id: BuildingId): void {
    if (id === this.here) return;
    const change = placeOf(id).invert().multiply(placeOf(this.here));
    for (const point of [this.eye, this.look, this.goalEye, this.goalLook, this.guide.root.position]) point.applyMatrix4(change);
    this.guide.root.rotation.y += (SITES.get(this.here)?.yaw ?? 0) - (SITES.get(id)?.yaw ?? 0);
    this.here = id;
    this.place();
  }

  private place(): void {
    placeOf(this.here).invert().decompose(this.world.position, this.world.quaternion, this.world.scale);
    this.world.updateMatrixWorld(true);
    this.scene.environmentRotation.y = this.world.rotation.y;
    this.street.distant(this.here !== "ai-sales-assistant");
  }

  /** The same spot on the ground, told from another building's place. */
  private carry(spot: P2, from: BuildingId, to: BuildingId): THREE.Vector3 {
    return new THREE.Vector3(spot[0], 0, spot[1]).applyMatrix4(placeOf(from)).applyMatrix4(placeOf(to).invert());
  }

  /** Finishes the walk that is under way. */
  arrive(): void {
    if (this.moving) this.jump(this.stop);
  }

  private mark(index: number): Mark {
    const { id, building } = tour[index];
    const mark = interiors[building].marks[id];
    if (!mark) throw new Error(`Nowhere to stand for: ${id}`);
    return this.tall && mark.tall ? { ...mark, ...mark.tall } : mark;
  }

  private groundOf(index: number): number {
    const { place } = tour[index];
    return place === "street" ? 0 : floorY(levelOf(place));
  }

  /** Aims and zooms so the guide and what he shows fill the free part. */
  private view(index: number): View {
    const { eye: from, guide, frame } = this.mark(index);
    const y = this.groundOf(index);
    const eye = new THREE.Vector3(from[0], from[1] + y, from[2]);
    const points: THREE.Vector3[] = [];
    for (const px of [frame.from[0], frame.to[0]])
      for (const py of [frame.from[1], frame.to[1]])
        for (const pz of [frame.from[2], frame.to[2]]) points.push(new THREE.Vector3(px, py + y, pz));
    const aside = new THREE.Vector3(guide[0] - eye.x, 0, guide[1] - eye.z).normalize().cross(UP).multiplyScalar(0.42);
    for (const side of [-1, 1])
      for (const h of [0, 1.86]) points.push(new THREE.Vector3(guide[0], y + h, guide[1]).addScaledVector(aside, side));

    const { left, right, top, bottom } = this.clear;
    const ahead = points.reduce((sum, p) => sum.add(p.clone().sub(eye).normalize()), new THREE.Vector3()).normalize();
    const across = new THREE.Vector3();
    const upward = new THREE.Vector3();
    let slope = 0.45;
    for (let pass = 0; pass < 8; pass++) {
      across.crossVectors(ahead, UP).normalize();
      upward.crossVectors(across, ahead);
      let [u0, u1, v0, v1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (const p of points) {
        const d = p.clone().sub(eye);
        const depth = Math.max(0.3, d.dot(ahead));
        const u = d.dot(across) / depth;
        const v = d.dot(upward) / depth;
        [u0, u1, v0, v1] = [Math.min(u0, u), Math.max(u1, u), Math.min(v0, v), Math.max(v1, v)];
      }
      slope = Math.max(
        ((u1 - u0) / 2) * (this.height / Math.max(1, right - left)),
        ((v1 - v0) / 2) * (this.height / Math.max(1, bottom - top))
      );
      ahead.addScaledVector(across, (u0 + u1) / 2).addScaledVector(upward, (v0 + v1) / 2).normalize();
    }
    return {
      eye,
      look: eye.clone().addScaledVector(ahead, 6),
      fov: THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(Math.atan(slope)) * 2, 30, 86),
    };
  }

  private aim(now: boolean): void {
    const { eye, look, fov } = this.view(this.stop);
    this.goalEye.copy(eye);
    this.goalLook.copy(look);
    this.goalFov = fov;
    if (now) {
      this.eye.copy(eye);
      this.look.copy(look);
      this.fov = fov;
      this.offset.copy(this.goalOffset);
    }
  }

  private jump(index: number): void {
    this.stop = index;
    this.legs = [];
    this.leg = null;
    this.bright = 1;
    const { building } = tour[index];
    this.build(building).door = 1;
    this.here = building;
    this.place();
    const mark = this.mark(index);
    const y = this.groundOf(index);
    this.liftY = floorY(levelOf(tour[index].place));
    this.guideLevelY = y;
    this.guide.root.position.set(mark.guide[0], y, mark.guide[1]);
    this.aim(true);
    this.yaw = this.pitch = this.wantYaw = this.wantPitch = 0;
    this.face(1000);
    this.setMoving(false);
  }

  private setMoving(moving: boolean): void {
    if (this.moving === moving) return;
    this.moving = moving;
    this.options.onMoving(moving);
  }

  private travel(from: number, to: number): void {
    const a = tour[from].place;
    const b = tour[to].place;
    const start = this.mark(from).guide;
    const end = this.mark(to).guide;
    const { eye } = this.view(to);
    const legs: Leg[] = [];
    const metres = (path: readonly P2[]) =>
      path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);
    const add = (walk: readonly P2[], eyes: readonly THREE.Vector3[], pace = 1.7, wait = 0, entering = false) =>
      legs.push({ walk, eyes, wait, entering, time: Math.max(1.3, metres(walk) / pace) / (1 - wait) });

    const ride = (from: number, y: number) => {
      const stand: P2 = [LIFT.x + 0.5, LIFT.z - 0.5];
      const inside = (at: number) => new THREE.Vector3(LIFT.x - 0.78, at + 1.6, LIFT.z + 0.62);
      // He goes round the visitor to the lift, and the visitor follows him in.
      add([start, [11.7, (start[1] + LIFT.z) / 2 - 0.3], [13.0, LIFT.z - 0.15], stand],
        [this.goalEye.clone(), new THREE.Vector3(11, from + 1.65, LIFT.z + 0.4), inside(from)]);
      legs.push({ walk: [stand], eyes: [inside(y)], ride: { from, to: y }, time: 2.3 + Math.abs(y - from) * 0.11 });
      return stand;
    };

    const { building: home } = tour[from];
    const { building: next } = tour[to];
    if (home !== next) {
      // Down, out of the door, and over to the next building.
      this.build(next);
      const y = floorY(0);
      const stand = ride(floorY(levelOf(a)), y);
      const out: P2 = [3.2, LIFT.z - 0.2];
      legs.push({
        walk: [stand, [12.7, LIFT.z], [7.6, LIFT.z], [5.1, LIFT.z], out],
        eyes: [new THREE.Vector3(10.4, y + 1.65, LIFT.z - 0.3), new THREE.Vector3(7.4, y + 1.65, LIFT.z - 0.05),
          new THREE.Vector3(5.2, 1.68, LIFT.z), new THREE.Vector3(0.7, 1.66, LIFT.z + 0.9)],
        wait: 0.12, entering: true, time: 5.6,
      });
      if (next === "ai-sales-assistant") {
        // Too long to walk: he sets off down the street, and it goes dark.
        const away = this.carry([-1.5, 30], "shop-assistant", home);
        const toward = new THREE.Vector3(away.x - out[0], 0, away.z - out[1]).normalize();
        const at = (metres: number): P2 => [out[0] + toward.x * metres, out[1] + toward.z * metres];
        legs.push({ walk: [out, at(3), at(6.5)], eyes: [new THREE.Vector3(at(1.4)[0], 1.7, at(1.4)[1])], dark: "end", time: 4 });
        const near = this.mark(to).guide;
        legs.push({ walk: [[-3.4, near[1] + 1.4], near], eyes: [eye], into: next, dark: "start", time: 4.6 });
      } else if (home === "ai-sales-assistant") {
        // The way back is as long: along the causeway, dark, and up the street.
        legs.push({
          walk: [out, [1.2, LIFT.z - 2.9], [-1.6, LIFT.z - 2.6], [-4.4, LIFT.z - 1]],
          eyes: [new THREE.Vector3(0.3, 1.7, LIFT.z + 0.7)], dark: "end", time: 4,
        });
        const near = this.mark(to).guide;
        legs.push({ walk: [[-3.0, near[1] + 1.4], near], eyes: [eye], into: next, dark: "start", time: 4.6 });
      } else {
        const begin = this.carry(out, home, next);
        const seen = this.carry([0.7, LIFT.z + 0.9], home, next);
        // He goes by the visitor at more than an arm's length, and leads the way.
        const by = seen.z - (this.tall ? 2.9 : 2.5);
        const path: P2[] = [[begin.x, begin.z], [seen.x - 0.9, by], [3.2, end[1] + (by - end[1]) * 0.3], end];
        legs.push({
          walk: path, into: next, time: metres(path) / 2.7,
          eyes: [new THREE.Vector3(seen.x - 0.5, 1.68, seen.z - 0.15), new THREE.Vector3((seen.x + eye.x) / 2 - 0.4, 1.72, (seen.z + eye.z) / 2), eye],
        });
      }
    } else if (a === "street") {
      add([start, [1.6, 0.4], end], [new THREE.Vector3(-1.3, 1.65, 5), eye], 2.0);
    } else if (a === "door") {
      const y = floorY(0);
      add([start, [5.05, -5.2], [7.4, -5], [10.4, -4.6], end],
        [new THREE.Vector3(2.4, 1.7, -4.4), new THREE.Vector3(6.2, y + 1.65, -5.05), new THREE.Vector3(8.2, y + 1.65, -5.6), eye], 1.5, 0, true);
    } else if (a !== b) {
      const low = floorY(levelOf(a));
      const high = floorY(levelOf(b));
      const stand = ride(low, high);
      // Coming out, the visitor goes first and he walks out toward them.
      add([stand, [12.7, LIFT.z], end], [new THREE.Vector3(10.9, high + 1.65, LIFT.z - 0.3), eye], 1.7, 0.3);
    } else {
      // The long way across a floor goes round the visitor, never through.
      const far = Math.abs(end[1] - start[1]) > 3;
      add(far ? [start, [12.4, -4.9], [10.9, -7.5], end] : [start, end], [eye]);
    }
    this.legs = legs;
    this.setMoving(true);
    this.next();
  }

  private next(): void {
    this.leg = this.legs.shift() ?? null;
    if (this.leg?.into) {
      this.settle(this.leg.into);
      if (this.leg.dark) {
        const [x, z] = this.leg.walk[0];
        this.guide.root.position.set(x, 0, z);
        const [eye] = this.leg.eyes;
        this.goalEye.set(eye.x - 1.4, eye.y, eye.z + 0.5);
        this.eye.copy(this.goalEye);
        this.goalLook.set(x, 1.35, z);
        this.look.copy(this.goalLook);
      }
    }
    this.legTime = 0;
    this.walked = 0;
    this.legStart.copy(this.goalEye);
    if (!this.leg) {
      this.aim(false);
      this.setMoving(false);
    }
  }

  /** Turns the guide toward the visitor, or part of the way to what he shows. */
  private face(rate: number, dt = 1): void {
    const mark = tour[this.stop].building === this.here ? this.mark(this.stop) : null;
    const shows = mark?.shows ?? mark?.friend;
    const at = this.guide.root.position;
    const toEye = Math.atan2(this.eye.x - at.x, this.eye.z - at.z);
    let goal = toEye;
    if (shows) {
      const toShow = Math.atan2(shows[0] - at.x, shows[2] - at.z);
      const gap = Math.atan2(Math.sin(toShow - toEye), Math.cos(toShow - toEye));
      goal = toEye + THREE.MathUtils.clamp(gap, -0.95, 0.95) * 0.5;
    }
    this.turnGuide(goal, rate, dt);
  }

  private turnGuide(goal: number, rate: number, dt: number): void {
    const now = this.guide.root.rotation.y;
    const gap = Math.atan2(Math.sin(goal - now), Math.cos(goal - now));
    this.guide.root.rotation.y = now + gap * (1 - Math.exp(-rate * dt));
  }

  private step(dt: number): number {
    const leg = this.leg;
    if (!leg) {
      this.face(5, dt);
      return 0;
    }
    if (this.paused) {
      this.face(3, dt);
      return 0;
    }
    this.legTime += dt;
    const t = Math.min(1, this.legTime / leg.time);
    const wait = leg.wait ?? 0;
    this.bright = leg.dark === "end" ? 1 - smooth(THREE.MathUtils.clamp((t - 0.72) / 0.28, 0, 1))
      : leg.dark === "start" ? smooth(THREE.MathUtils.clamp(t / 0.3, 0, 1)) : 1;
    const w = THREE.MathUtils.clamp((t - wait) / (1 - wait), 0, 1);
    const guide = this.guide.root.position;
    let speed = 0;

    if (leg.walk.length > 1) {
      // Even pace along the path, easing in and out at its ends only.
      const curve = new THREE.CatmullRomCurve3(leg.walk.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
      const length = curve.getLength();
      const eased = w < 0.12 ? (w * w) / 0.24 : w > 0.88 ? 0.88 - ((1 - w) * (1 - w)) / 0.24 : w - 0.06;
      const along = THREE.MathUtils.clamp(eased / 0.88, 0, 1);
      speed = ((along - this.walked) * length) / Math.max(dt, 0.001);
      this.walked = along;
      const p = curve.getPointAt(along);
      guide.x = p.x;
      guide.z = p.z;
      const ahead = curve.getTangentAt(Math.min(0.999, along));
      if (w > 0 && w < 0.97) this.turnGuide(Math.atan2(ahead.x, ahead.z), 9, dt);
    } else {
      this.face(4, dt);
    }

    if (leg.ride) {
      const y = THREE.MathUtils.lerp(leg.ride.from, leg.ride.to, smooth(t));
      const rise = y - this.liftY;
      this.liftY = y;
      this.guideLevelY = y;
      this.goalEye.y += rise;
      this.eye.y += rise;
      this.look.y += rise;
    } else {
      // On the ground floor, and out in the street, his feet follow the kerb.
      if (this.liftY <= floorY(0)) {
        this.guideLevelY = guide.x > 4.1 ? PAVEMENT : THREE.MathUtils.clamp((guide.x - 3.95) / 0.15, 0, 1) * PAVEMENT;
      }
      const way = new THREE.CatmullRomCurve3([this.legStart, ...leg.eyes], false, "centripetal");
      this.goalEye.copy(way.getPoint(THREE.MathUtils.clamp(t * 1.04 - 0.04, 0, 1)));
      this.giveRoom(this.goalEye, 1);
    }

    // Watch him walk, then settle on what he came to show.
    const final = this.view(this.stop);
    const last = this.legs.length === 0;
    const settle = last ? smooth(THREE.MathUtils.clamp((t - (this.tall ? 0.7 : 0.58)) / (this.tall ? 0.3 : 0.42), 0, 1)) : 0;
    this.goalLook.set(guide.x, this.guideLevelY + 1.35, guide.z).lerp(final.look, settle);
    this.goalFov = THREE.MathUtils.lerp(this.tall ? 66 : 50, final.fov, settle);

    if (t >= 1) this.next();
    return Math.max(0, speed);
  }

  /** Keeps the visitor an arm's length from the guide, and inside the walls. */
  private giveRoom(eye: THREE.Vector3, share: number): void {
    const { x, z } = this.guide.root.position;
    const wide = this.tall ? 2.5 : 2.1;
    const near = THREE.MathUtils.lerp(wide, 1.45, THREE.MathUtils.clamp((x - 11.6) / 1.8, 0, 1)) * share;
    const gap = Math.hypot(eye.x - x, eye.z - z);
    const entering = this.leg?.entering ?? false;
    if (gap < near) {
      const push = near / Math.max(gap, 0.01);
      eye.x = x + (eye.x - x) * push;
      eye.z = z + (eye.z - z) * push;
      if (x > 6.6 && !entering) eye.x = THREE.MathUtils.clamp(eye.x, 6.9, 15.2);
      if (x > 6.6) eye.z = THREE.MathUtils.clamp(eye.z, -9.2, -0.8);
    }
    // Between the open doors there is only the middle.
    if (entering && eye.x > FRONT - 0.6 && eye.x < FRONT + 1.4) {
      eye.z = THREE.MathUtils.clamp(eye.z, LIFT.z - 0.4, LIFT.z + 0.4);
    }
  }

  private light(): void {
    const outside = this.eye.x < 6.2;
    const y = this.guideLevelY;
    const into = THREE.MathUtils.clamp((this.eye.x - 4.2) / 2.6, 0, 1);
    // Walking through a door he has the room's light behind him.
    const facing = this.leg?.entering ?? false;
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.6, 0.3, into);
    this.hemisphere.intensity = THREE.MathUtils.lerp(1.15, 0.72, into);
    if (into > 0) {
      const look = this.goalLook;
      this.spot.position.set(9.9, y + 3.45, -5);
      this.spot.target.position.set(THREE.MathUtils.clamp(look.x, 8, 13), y + 0.4, THREE.MathUtils.clamp(look.z, -9, -1.2));
      const lit = Math.max(into, 0.55);
      this.spot.intensity = 24 * lit;
      this.fill[0].position.set(8.8, y + 2.7, -5);
      this.fill[1].position.set(11.8, y + 2.7, -5);
      this.fill[0].intensity = this.fill[1].intensity = 4.2 * lit;
      if (facing) {
        const { x, z } = this.guide.root.position;
        this.fill[1].position.set(THREE.MathUtils.lerp(x, this.eye.x, 0.75), y + 2.35, THREE.MathUtils.lerp(z, this.eye.z, 0.75));
        this.fill[1].intensity = 6.5;
      }
    } else {
      // Outside, one light stays by the visitor so his face is never in the
      // dark, one is over the shop door, and the third is the shop window.
      const { x, z } = this.guide.root.position;
      this.fill[0].position.set(THREE.MathUtils.lerp(x, this.eye.x, 0.55) + 0.9, 2.9, THREE.MathUtils.lerp(z, this.eye.z, 0.55));
      this.fill[1].position.set(4.4, 4, -5.2);
      this.fill[0].intensity = 11;
      this.fill[1].intensity = 16;
      this.spot.position.set(9.5, 3.4, -5);
      this.spot.target.position.set(10, 0.5, -2);
      this.spot.intensity = 34;
    }
    const { interior } = this.build(this.here);
    const level = Math.round((y - PAVEMENT) / (floorY(1) - PAVEMENT));
    const mood = THREE.MathUtils.lerp(1, interior.mood?.(level) ?? 1, into);
    for (const light of [this.spot, ...this.fill, this.hemisphere]) light.intensity *= mood;
    interior.reveal(this.eye.y - 1.65 + PAVEMENT, outside);
    const seen = outside || this.eye.x < 12 || y < 14 || this.here === "ai-sales-assistant";
    this.street.group.visible = seen;
    for (const [id, other] of this.built) {
      if (id === this.here) continue;
      // From outside, the shop shows all its floors; the others are shut.
      other.interior.reveal(0, true);
      other.interior.group.visible = seen && (id === "shop-assistant" || other.door > 0.01);
    }
    interior.group.visible = true;
    this.renderer.toneMappingExposure = EXPOSURE * this.bright;
  }

  private tick = (now: number): void => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.tick);
    const raw = this.last ? (now - this.last) / 1000 : 1 / 60;
    this.last = now;
    if (document.hidden) return;
    this.advance(Math.min(raw, 0.05));
    this.render();
    this.watch(raw);
  };

  /** Moves everything by one step. */
  advance(dt: number): void {
    this.time += dt;
    const speed = this.step(dt);
    const ease = 1 - Math.exp(-6.5 * dt);
    this.eye.lerp(this.goalEye, ease);
    this.look.lerp(this.goalLook, ease);
    if (this.leg && !this.leg.ride) this.giveRoom(this.eye, 0.85);
    const zoom = 1 - Math.exp(-4 * dt);
    this.fov += (this.goalFov - this.fov) * zoom;
    this.offset.lerp(this.goalOffset, zoom);
    this.camera.fov = this.fov;
    // The caption covers a part, so the picture is centered on what is left.
    this.camera.setViewOffset(this.width, this.height, this.offset.x, this.offset.y, this.width, this.height);
    const turnEase = 1 - Math.exp(-9 * dt);
    this.yaw += (this.wantYaw - this.yaw) * turnEase;
    this.pitch += (this.wantPitch - this.pitch) * turnEase;

    const sway = this.options.still ? 0 : 1;
    this.camera.position.copy(this.eye);
    this.camera.position.y += Math.sin(this.time * 0.9) * 0.012 * sway;
    this.camera.position.x += Math.sin(this.time * 0.6) * 0.016 * sway;
    const aim = this.look.clone().sub(this.camera.position);
    const spherical = new THREE.Spherical().setFromVector3(aim);
    spherical.theta += this.yaw;
    spherical.phi = THREE.MathUtils.clamp(spherical.phi + this.pitch, 0.35, 2.7);
    this.camera.lookAt(aim.setFromSpherical(spherical).add(this.camera.position));

    const root = this.guide.root;
    root.position.y = this.guideLevelY;
    this.shadow.position.set(root.position.x, this.guideLevelY + 0.02, root.position.z);
    this.shadow.scale.setScalar(0.95);
    const mark = this.mark(this.stop);
    const y = this.groundOf(this.stop);
    const shows = mark.shows && !this.moving ? new THREE.Vector3(mark.shows[0], mark.shows[1] + y, mark.shows[2]) : null;
    // He glances at what he shows, and mostly at the visitor.
    let glance = shows && this.time % 7 < 2.2 ? shows : this.camera.position;
    // With a friend he looks at the friend, and now and then at the visitor.
    const { friend } = mark;
    if (friend && !this.moving && this.time % 6 < 4.4) glance = new THREE.Vector3(friend[0], friend[1] + y, friend[2]);
    root.updateMatrixWorld(true);
    this.guide.update(this.options.still ? 0.4 : dt, this.moving ? speed : 0, glance, shows);

    this.light();
    this.street.update(this.options.still ? 0.9 : this.time);
    // An exhibit wakes up when he has arrived, not while he is on his way.
    for (const [id, item] of this.built) {
      const here = id === this.here;
      item.interior.update(this.time, dt, here && !this.moving ? tour[this.stop].id : "", here ? this.liftY : PAVEMENT, this.options.still);
      // A door opens for him, and falls shut behind him.
      item.door = THREE.MathUtils.clamp(item.door + (here ? dt : -dt) * 0.9, 0, 1);
      this.street.door(id, smooth(item.door));
    }
  }

  render(): void {
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
    if (++this.shown === 2) this.options.onReady();
  }

  /** Drops to the light version when the device cannot keep up. */
  private watch(raw: number): void {
    if (!this.high || this.options.quality || this.shown < 30) return;
    this.slow = this.slow * 0.96 + (raw > 0.034 ? 0.04 : 0);
    if (this.slow < 0.7) return;
    this.high = false;
    this.composer?.dispose();
    this.composer = null;
    this.spot.castShadow = false;
    this.resize();
  }

  private onLost = (event: Event): void => {
    event.preventDefault();
    if (!this.disposed) this.options.onLost();
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.options.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.scene.traverse((node) => {
      if (node instanceof THREE.Mesh) node.geometry.dispose();
    });
    this.guide.dispose();
    for (const { owned } of this.built.values()) for (const item of owned) item.dispose();
    for (const item of this.owned) item.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
  }
}
