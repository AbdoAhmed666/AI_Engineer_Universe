/**
 * Project harbour.
 *
 * The 3D page: Alexandria's harbour at night, with one building per project
 * on a quay in the middle of it. Client work stands there as landmarks, a
 * lighthouse and a signal station; every storey and every lit bay comes from
 * `./harbour`, which reads them from what the projects document.
 *
 * This file owns the scene, the camera and the inspector. The dialog around
 * it — focus, Escape, scroll lock — belongs to `WorldOverlay`.
 *
 * Two levels of quality. `high` adds bloom; `low` is the same scene without
 * it and at a lower resolution, and is what a phone gets. A device that
 * cannot hold a frame rate on `high` is moved down while it runs.
 *
 * With reduced motion the camera cuts instead of travelling, the beam and
 * the water stand still, and frames are drawn only when something changes.
 */

/*
 * The frame loop writes to `three` objects, DOM nodes and one shared ref on
 * every frame. That is what a frame loop is, and the compiler's rule against
 * changing values after render cannot tell it from a mistake, so the rule is
 * off for this file and only this file.
 */
/* eslint-disable react-hooks/immutability */

"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import type { ProjectId } from "@/lib/projects";
import { cn } from "@/lib/utils";
import {
  getHarbour,
  QUAY_RADIUS,
  QUAY_TOP,
  type Building,
  type Harbour,
} from "./harbour";
import { buildingGeometry } from "./harbourGeometry";
import {
  beamMaterial,
  facadeMaterial,
  glowMaterial,
  HARBOUR,
  MAX_STOREYS,
  quayMaterial,
  shoreMaterial,
  signalMaterial,
  skyMaterial,
  waterMaterial,
} from "./harbourMaterials";
import { HarbourPanel } from "./HarbourPanel";

export interface HarbourSceneProps {
  /** Called once the first frame has been drawn. */
  onReady?: () => void;
  /** Called when the graphics context is lost and the scene cannot go on. */
  onLost?: () => void;
  /** Leaves the harbour for a project's full entry on the page. */
  onLeaveTo: (id: ProjectId) => void;
  /** Told when a building is being visited, and when the view is wide again. */
  onVisiting: (visiting: boolean) => void;
}

type Quality = "high" | "low";

/** What is being looked at: a building, and maybe one storey of it. */
interface Focus {
  readonly building: ProjectId;
  readonly storey: string | null;
}

// ─── Shared clockwork ────────────────────────────────────────────────────────

/** Everything the frame loop reads and writes without going through React. */
interface Stage {
  /** Seconds of scene time. Stands still under reduced motion. */
  time: number;
  /** Per storey, where its light is and where it is going. */
  glow: Float32Array;
  glowGoal: Float32Array;
  /** Per building, the same. */
  awake: Float32Array;
  awakeGoal: Float32Array;
}

/** Moves a value toward its goal at a rate that does not depend on fps. */
function approach(from: number, to: number, rate: number, delta: number): number {
  return to + (from - to) * Math.exp(-rate * delta);
}

/** Light arrives storey by storey when the harbour opens. */
const WAKE = { start: 0.5, perStorey: 0.13, perBuilding: 0.22 } as const;

// ─── Camera ──────────────────────────────────────────────────────────────────

/** Where the camera is, as an orbit around a point. */
interface Pose {
  azimuth: number;
  polar: number;
  radius: number;
  x: number;
  y: number;
  z: number;
  /** Shift of the picture, as a fraction of the screen, to clear the panel. */
  shiftX: number;
  shiftY: number;
}

const FOV = 34;

const LIMITS = { minRadius: 7, maxRadius: 72, minPolar: 0.5, maxPolar: 1.53 } as const;

/** The whole harbour, framed for the shape of the screen. */
function overview(aspect: number): Pose {
  const narrow = aspect < 0.85;
  return {
    azimuth: 0.3,
    polar: narrow ? 1.44 : 1.465,
    radius: narrow ? 34 / aspect : Math.max(31, 25 + 12 / aspect),
    x: narrow ? 0 : 0.4,
    y: narrow ? 5.2 : 4.9,
    z: 0,
    shiftX: 0,
    shiftY: narrow ? 0.03 : 0,
  };
}

/** Where the opening move begins: high, far out, over the water. */
function approachFrom(aspect: number): Pose {
  const end = overview(aspect);
  return { ...end, azimuth: -0.75, polar: 1.16, radius: end.radius * 1.75, y: 1 };
}

/** One building, framed beside the panel, or above it on a phone. */
function closeUp(building: Building, aspect: number): Pose {
  const narrow = aspect < 0.85;
  const height = building.crown;
  const tan = Math.tan((FOV * Math.PI) / 360);
  const roomY = narrow ? 0.37 : 0.76;
  const roomX = narrow ? 0.86 : 0.46;
  const forHeight = (height + 0.6) / (2 * tan * roomY);
  const forWidth = (building.footprint + 1.2) / (2 * tan * aspect * roomX);
  return {
    azimuth: building.view,
    polar: 1.43,
    radius: Math.max(forHeight, forWidth, 9),
    x: building.origin[0],
    y: height * 0.5,
    z: building.origin[2],
    shiftX: narrow ? 0 : 0.15,
    shiftY: narrow ? 0.25 : 0.01,
  };
}

/** What a hand on the scene has changed, applied on top of the goal pose. */
interface Hold {
  azimuth: number;
  polar: number;
  zoom: number;
  /** Scene seconds since it was last touched. */
  idle: number;
}

/**
 * Lifts a name that would cover another one, and lengthens its stem to match.
 *
 * Names are pinned over their roofs, and roofs line up from some angles. The
 * lowest name keeps its place and the ones it touches move up, so nothing is
 * ever hidden behind anything. A name near the side of the screen is moved
 * in until all of it shows, and its stem leans back to its building.
 */
function spread(nodes: (HTMLElement | null)[], width: number) {
  const placed: { left: number; right: number; top: number }[] = [];
  const boxes = nodes
    .filter((node): node is HTMLElement => node !== null)
    .map((node) => {
      const match = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(node.style.transform);
      const anchor = match ? Number(match[1]) : 0;
      const half = node.offsetWidth / 2 + 4;
      const x = THREE.MathUtils.clamp(anchor, half + 4, Math.max(width - half - 4, half + 4));
      return { node, anchor, x, y: match ? Number(match[2]) : 0, half };
    })
    .sort((a, b) => b.y - a.y);

  const ROW = 38;
  const STEM = 16;
  for (const box of boxes) {
    let top = box.y - STEM;
    let moved = true;
    while (moved) {
      moved = false;
      for (const other of placed) {
        const apart = box.x + box.half < other.left || box.x - box.half > other.right;
        if (apart || Math.abs(other.top - top) >= ROW) continue;
        top = other.top - ROW;
        moved = true;
      }
    }
    placed.push({ left: box.x - box.half, right: box.x + box.half, top });
    box.node.style.setProperty("--lean", `${Math.round(box.x - box.anchor)}px`);
    box.node.style.setProperty("--stem", `${Math.round(box.y - top)}px`);
  }
}

/**
 * Drives the camera, and pins the names to their buildings.
 *
 * Both happen inside the frame loop, on `three` and DOM objects directly:
 * sending a drag through React state would re-render the tree every frame.
 */
function Rig({
  harbour,
  goal,
  hold,
  labels,
  lampLabels,
  still,
  onReady,
}: {
  harbour: Harbour;
  goal: Building | null;
  hold: RefObject<Hold>;
  labels: RefObject<(HTMLElement | null)[]>;
  lampLabels: RefObject<(HTMLElement | null)[]>;
  still: boolean;
  onReady?: () => void;
}): null {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const pose = useRef<Pose | null>(null);
  const flight = useRef(0);
  const drawn = useRef(0);

  const anchors = useMemo(
    () =>
      harbour.buildings.map(
        (building) =>
          new THREE.Vector3(building.origin[0], building.crown + 0.35, building.origin[2])
      ),
    [harbour]
  );
  const lampAnchors = useMemo(
    () => harbour.lamps.map((lamp) => new THREE.Vector3(...lamp.position)),
    [harbour]
  );

  useEffect(() => {
    flight.current = 0;
    hold.current.azimuth = 0;
    hold.current.polar = 0;
    hold.current.zoom = 1;
    invalidate();
  }, [goal, hold, invalidate]);

  // Turning a phone, or resizing the window, needs a frame of its own when
  // frames are only drawn on demand.
  useEffect(() => invalidate(), [size, invalidate]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const aspect = size.width / Math.max(size.height, 1);
    const end = goal ? closeUp(goal, aspect) : overview(aspect);

    if (!pose.current) {
      pose.current = still ? { ...end } : approachFrom(aspect);
    }
    const at = pose.current;
    const touch = hold.current;
    touch.idle += delta;

    // The camera gathers speed at the start of a flight instead of jumping.
    flight.current = Math.min(1, flight.current + delta / 1.1);
    const rate = still ? 1e3 : 2.6 * flight.current * flight.current + 0.12;
    at.azimuth = approach(at.azimuth, end.azimuth, rate, delta);
    at.polar = approach(at.polar, end.polar, rate, delta);
    at.radius = approach(at.radius, end.radius, rate, delta);
    at.x = approach(at.x, end.x, rate, delta);
    at.y = approach(at.y, end.y, rate, delta);
    at.z = approach(at.z, end.z, rate, delta);
    at.shiftX = approach(at.shiftX, end.shiftX, rate, delta);
    at.shiftY = approach(at.shiftY, end.shiftY, rate, delta);

    // Left alone, the view breathes from side to side.
    const breath = still
      ? 0
      : Math.sin(touch.idle * 0.16) *
        (goal ? 0.09 : 0.15) *
        Math.min(1, touch.idle / 4);
    const azimuth = at.azimuth + touch.azimuth + breath;
    const polar = THREE.MathUtils.clamp(
      at.polar + touch.polar,
      LIMITS.minPolar,
      LIMITS.maxPolar
    );
    const radius = THREE.MathUtils.clamp(
      at.radius * touch.zoom,
      LIMITS.minRadius,
      LIMITS.maxRadius * 1.6
    );

    camera.position.set(
      at.x + radius * Math.sin(polar) * Math.sin(azimuth),
      Math.max(at.y + radius * Math.cos(polar), 0.7),
      at.z + radius * Math.sin(polar) * Math.cos(azimuth)
    );
    camera.lookAt(at.x, at.y, at.z);
    camera.setViewOffset(
      size.width,
      size.height,
      at.shiftX * size.width,
      at.shiftY * size.height,
      size.width,
      size.height
    );
    camera.updateMatrixWorld();

    const point = new THREE.Vector3();
    const pin = (
      nodes: (HTMLElement | null)[],
      points: THREE.Vector3[],
      anchor: string
    ) => {
      points.forEach((source, index) => {
        const node = nodes[index];
        if (!node) return;
        point.copy(source).project(camera);
        const x = ((point.x + 1) / 2) * size.width;
        const y = ((1 - point.y) / 2) * size.height;
        node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ${anchor}`;
        node.style.visibility = point.z > 1 ? "hidden" : "visible";
      });
    };
    pin(labels.current, anchors, "translate(-50%, -100%)");
    spread(labels.current, size.width);
    pin(lampLabels.current, lampAnchors, "translate(-50%, -170%)");

    drawn.current += 1;
    if (drawn.current === 2) onReady?.();
    if (drawn.current < 3) invalidate();
  });

  return null;
}

// ─── Scenery ─────────────────────────────────────────────────────────────────

/** Sky, sea and far shore. Unlit and unlabelled: none of it is a claim. */
function Scenery({ stage }: { stage: RefObject<Stage> }): React.ReactElement {
  const sky = useMemo(() => skyMaterial(), []);
  const water = useMemo(() => waterMaterial(QUAY_RADIUS), []);
  const shore = useMemo(() => shoreMaterial(), []);
  const shoreRef = useRef<THREE.InstancedMesh>(null);
  const count = 260;

  useEffect(() => {
    const mesh = shoreRef.current;
    if (!mesh) return;
    // A fixed sequence rather than `Math.random`, so the shore is the same
    // place on every visit.
    let state = 7;
    const next = () => {
      state = (state * 16807) % 2147483647;
      return state / 2147483647;
    };
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    for (let index = 0; index < count; index += 1) {
      const angle = Math.PI * (0.42 + 1.24 * next());
      const radius = 88 + 30 * next();
      const bump = 0.5 + 0.5 * Math.sin(angle * 9) * Math.sin(angle * 4 + 1);
      const height = (0.7 + 2.6 * next() * next() + 3.2 * bump * next()) * 2;
      quaternion.setFromAxisAngle(up, angle);
      matrix.compose(
        new THREE.Vector3(Math.sin(angle) * radius, 0, Math.cos(angle) * radius),
        quaternion,
        // Centred on the waterline, so the lower half is its reflection.
        new THREE.Vector3(1.2 + 3.6 * next(), height, 3)
      );
      mesh.setMatrixAt(index, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  useFrame(() => {
    sky.uniforms.uTime.value = stage.current.time;
    water.uniforms.uTime.value = stage.current.time;
  });

  return (
    <group>
      <mesh material={sky} renderOrder={-10} raycast={() => null}>
        <sphereGeometry args={[220, 32, 20]} />
      </mesh>
      <instancedMesh
        ref={shoreRef}
        args={[undefined, undefined, count]}
        material={shore}
        raycast={() => null}
      >
        <boxGeometry />
      </instancedMesh>
      <mesh
        material={water}
        rotation-x={-Math.PI / 2}
        renderOrder={1}
        raycast={() => null}
      >
        <circleGeometry args={[200, 64]} />
      </mesh>
    </group>
  );
}

/** The quay the buildings stand on, and the pipeline lamps along its edge. */
function Quay({
  harbour,
  stage,
  litStages,
}: {
  harbour: Harbour;
  stage: RefObject<Stage>;
  litStages: ReadonlySet<string>;
}): React.ReactElement {
  const material = useMemo(
    () =>
      quayMaterial(
        QUAY_RADIUS,
        harbour.buildings.map((building) => ({
          x: building.origin[0],
          z: building.origin[2],
          reach: building.footprint,
          gold: building.kind === "client",
        }))
      ),
    [harbour]
  );
  const bulbs = useRef<THREE.InstancedMesh>(null);
  const posts = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const matrix = new THREE.Matrix4();
    harbour.lamps.forEach((lamp, index) => {
      matrix.makeTranslation(...lamp.position);
      bulbs.current?.setMatrixAt(index, matrix);
      matrix.makeTranslation(
        lamp.position[0],
        (lamp.position[1] + QUAY_TOP) / 2,
        lamp.position[2]
      );
      posts.current?.setMatrixAt(index, matrix);
    });
    if (bulbs.current) bulbs.current.instanceMatrix.needsUpdate = true;
    if (posts.current) posts.current.instanceMatrix.needsUpdate = true;
  }, [harbour]);

  useEffect(() => {
    const mesh = bulbs.current;
    if (!mesh) return;
    const on = new THREE.Color(HARBOUR.blue).multiplyScalar(2.4);
    const off = new THREE.Color("#4a6478");
    harbour.lamps.forEach((lamp, index) =>
      mesh.setColorAt(index, litStages.has(lamp.id) ? on : off)
    );
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    invalidate();
  }, [harbour, litStages, invalidate]);

  useFrame(() => {
    material.uniforms.uTime.value = stage.current.time;
    material.uniforms.uAwake.value = stage.current.awake;
  });

  return (
    <group>
      <mesh
        material={material}
        rotation-x={-Math.PI / 2}
        position-y={QUAY_TOP}
        renderOrder={2}
        raycast={() => null}
      >
        <circleGeometry args={[QUAY_RADIUS, 96]} />
      </mesh>
      <mesh position-y={QUAY_TOP / 2} raycast={() => null}>
        <cylinderGeometry args={[QUAY_RADIUS, QUAY_RADIUS, QUAY_TOP, 96, 1, true]} />
        <meshBasicMaterial color="#0b1520" />
      </mesh>
      <mesh position-y={QUAY_TOP * 0.62} raycast={() => null}>
        <cylinderGeometry
          args={[QUAY_RADIUS + 0.02, QUAY_RADIUS + 0.02, 0.035, 96, 1, true]}
        />
        <meshBasicMaterial color={HARBOUR.blue} />
      </mesh>
      <instancedMesh
        ref={posts}
        args={[undefined, undefined, harbour.lamps.length]}
        raycast={() => null}
      >
        <cylinderGeometry args={[0.018, 0.026, 0.62, 6]} />
        <meshBasicMaterial color="#2b3f52" />
      </instancedMesh>
      <instancedMesh
        ref={bulbs}
        args={[undefined, undefined, harbour.lamps.length]}
        raycast={() => null}
      >
        <sphereGeometry args={[0.085, 12, 10]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  );
}

// ─── Buildings ───────────────────────────────────────────────────────────────

/** The lantern on the lighthouse, its glow and its turning beam. */
function Lantern({
  building,
  order,
  stage,
}: {
  building: Building;
  order: number;
  stage: RefObject<Stage>;
}): React.ReactElement {
  const beam = useMemo(() => beamMaterial(), []);
  const glow = useMemo(() => glowMaterial("#ffd9a0"), []);
  const arms = useRef<THREE.Group>(null);
  const core = useRef<THREE.MeshBasicMaterial>(null);
  const cone = useMemo(() => {
    // Apex at the origin, opening along +Z.
    const geometry = new THREE.ConeGeometry(2.5, 36, 40, 1, true);
    geometry.translate(0, -18, 0);
    geometry.rotateX(-Math.PI / 2);
    return geometry;
  }, []);

  useFrame(({ camera }) => {
    const { time, awake } = stage.current;
    const power = Math.min(awake[order], 1.35);
    // Dimmer while either arm points at the camera, for the same reason.
    const turn = 1.05 + time * 0.24;
    const toCamera = Math.atan2(
      camera.position.x - building.origin[0],
      camera.position.z - building.origin[2]
    );
    const facing = Math.abs(Math.cos(turn - toCamera));
    beam.uniforms.uPower.value = power * (1 - 0.8 * Math.pow(facing, 6));
    glow.uniforms.uPower.value = power;
    core.current?.color.setRGB(3.4 * power + 0.1, 2.3 * power + 0.08, 1.2 * power + 0.06);
    if (arms.current) arms.current.rotation.y = turn;
  });

  const y = building.roof;
  return (
    <group position={[building.origin[0], y, building.origin[2]]}>
      {/* Gallery */}
      <mesh position-y={0.1} raycast={() => null}>
        <cylinderGeometry args={[1.08, 0.86, 0.2, 24]} />
        <meshBasicMaterial color="#141f2c" />
      </mesh>
      <mesh position-y={0.5} rotation-x={Math.PI / 2} raycast={() => null}>
        <torusGeometry args={[1.04, 0.018, 6, 40]} />
        <meshBasicMaterial color={HARBOUR.gold} />
      </mesh>
      {/* Lens */}
      <mesh position-y={0.95} raycast={() => null}>
        <cylinderGeometry args={[0.42, 0.42, 1.1, 16]} />
        <meshBasicMaterial ref={core} color="#000" />
      </mesh>
      {Array.from({ length: 8 }, (_, index) => {
        const angle = (index / 8) * Math.PI * 2;
        return (
          <mesh
            key={index}
            position={[Math.sin(angle) * 0.66, 0.86, Math.cos(angle) * 0.66]}
            raycast={() => null}
          >
            <cylinderGeometry args={[0.028, 0.028, 1.35, 5]} />
            <meshBasicMaterial color="#101925" />
          </mesh>
        );
      })}
      {/* Cap and spire */}
      <mesh position-y={1.74} raycast={() => null}>
        <coneGeometry args={[0.92, 0.55, 24]} />
        <meshBasicMaterial color="#16222f" />
      </mesh>
      <mesh position-y={1.5} rotation-x={Math.PI / 2} raycast={() => null}>
        <torusGeometry args={[0.8, 0.022, 6, 40]} />
        <meshBasicMaterial color={HARBOUR.gold} />
      </mesh>
      <mesh position-y={2.3} raycast={() => null}>
        <cylinderGeometry args={[0.012, 0.03, 0.75, 6]} />
        <meshBasicMaterial color="#31475a" />
      </mesh>

      <mesh material={glow} position-y={0.95} scale={7.5} renderOrder={6} raycast={() => null}>
        <planeGeometry />
      </mesh>
      <group ref={arms} position-y={0.95}>
        <mesh geometry={cone} material={beam} rotation-x={0.035} renderOrder={5} raycast={() => null} />
        <mesh
          geometry={cone}
          material={beam}
          rotation={[0.035, Math.PI, 0, "YXZ"]}
          renderOrder={5}
          raycast={() => null}
        />
      </group>
    </group>
  );
}

/** The mast on the station, sending: what the shop assistant does all day. */
function Mast({
  building,
  order,
  stage,
}: {
  building: Building;
  order: number;
  stage: RefObject<Stage>;
}): React.ReactElement {
  const rings = useMemo(() => signalMaterial(), []);
  const glow = useMemo(() => glowMaterial(HARBOUR.gold), []);

  useFrame(() => {
    const { time, awake } = stage.current;
    rings.uniforms.uTime.value = time;
    rings.uniforms.uPower.value = awake[order];
    glow.uniforms.uPower.value = awake[order] * (0.75 + 0.25 * Math.sin(time * 2.6));
  });

  return (
    <group position={[building.origin[0], building.roof, building.origin[2]]} rotation-y={building.turn}>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.17, 1.55, 0]}
          rotation-z={side * 0.055}
          raycast={() => null}
        >
          <cylinderGeometry args={[0.02, 0.035, 3.1, 6]} />
          <meshBasicMaterial color="#3a5064" />
        </mesh>
      ))}
      {[0.5, 1.1, 1.7, 2.3].map((y) => (
        <mesh key={y} position-y={y} rotation-z={Math.PI / 2} raycast={() => null}>
          <cylinderGeometry args={[0.013, 0.013, 0.42 - y * 0.1, 5]} />
          <meshBasicMaterial color="#3a5064" />
        </mesh>
      ))}
      <mesh position-y={3.2} raycast={() => null}>
        <sphereGeometry args={[0.09, 12, 10]} />
        <meshBasicMaterial color={new THREE.Color(3, 1.7, 0.6)} />
      </mesh>
      <mesh material={glow} position-y={3.2} scale={2.8} renderOrder={6} raycast={() => null}>
        <planeGeometry />
      </mesh>
      <mesh
        material={rings}
        position-y={3.2}
        rotation-x={-Math.PI / 2 + 0.12}
        scale={7}
        renderOrder={5}
        raycast={() => null}
      >
        <planeGeometry />
      </mesh>
    </group>
  );
}

/** A plain finial for the projects that are not landmarks. */
function Finial({ building }: { building: Building }): React.ReactElement {
  const height = building.crown - building.roof;
  return (
    <group position={[building.origin[0], building.roof, building.origin[2]]} rotation-y={building.turn}>
      <mesh position={[-0.35, height / 2, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.012, 0.024, height, 6]} />
        <meshBasicMaterial color="#3a5064" />
      </mesh>
      <mesh position={[-0.35, height, 0]} raycast={() => null}>
        <sphereGeometry args={[0.045, 10, 8]} />
        <meshBasicMaterial color={new THREE.Color(0.8, 1.7, 2.6)} />
      </mesh>
      <mesh position={[0.3, 0.13, 0]} raycast={() => null}>
        <boxGeometry args={[0.7, 0.26, 0.7]} />
        <meshBasicMaterial color="#152231" />
      </mesh>
    </group>
  );
}

/** Every building, its reflection, and what can be pressed. */
function Buildings({
  harbour,
  stage,
  onHover,
  onOpen,
}: {
  harbour: Harbour;
  stage: RefObject<Stage>;
  onHover: (focus: Focus | null) => void;
  onOpen: (focus: Focus) => void;
}): React.ReactElement {
  const above = useMemo(() => facadeMaterial(false), []);
  const below = useMemo(() => facadeMaterial(true), []);
  const geometries = useMemo(
    () => harbour.buildings.map((building) => buildingGeometry(building)),
    [harbour]
  );

  useFrame(() => {
    for (const material of [above, below]) {
      material.uniforms.uTime.value = stage.current.time;
      material.uniforms.uGlow.value = stage.current.glow;
    }
  });

  return (
    <group>
      {harbour.buildings.map((building, order) => (
        <group key={building.id}>
          <mesh geometry={geometries[order]} material={above} raycast={() => null} />
          <mesh
            geometry={geometries[order]}
            material={below}
            scale-y={-1}
            renderOrder={-1}
            raycast={() => null}
          />
          {building.form === "lighthouse" ? (
            <Lantern building={building} order={order} stage={stage} />
          ) : building.form === "station" ? (
            <Mast building={building} order={order} stage={stage} />
          ) : (
            <Finial building={building} />
          )}

          {/*
            What the pointer hits: one plain box per storey, never drawn. A
            ray stops at the first one, so a storey behind another building
            cannot be pressed through it.
          */}
          {building.storeys.map((storey) => (
            <mesh
              key={storey.id}
              position={[
                building.origin[0],
                (storey.base + storey.top) / 2,
                building.origin[2],
              ]}
              rotation-y={building.turn}
              onPointerOver={(event) => {
                event.stopPropagation();
                onHover({ building: building.id, storey: storey.id });
              }}
              onPointerOut={() => onHover(null)}
              onClick={(event) => {
                event.stopPropagation();
                // A drag that ends on a building is not a press.
                if (event.delta > 8) return;
                onOpen({ building: building.id, storey: storey.id });
              }}
            >
              <boxGeometry
                args={[storey.width + 0.2, storey.top - storey.base + 0.12, storey.depth + 0.2]}
              />
              <meshBasicMaterial colorWrite={false} depthWrite={false} />
            </mesh>
          ))}
          {/* The lantern or the mast: pressing it visits the whole building. */}
          <mesh
            position={[
              building.origin[0],
              (building.roof + building.crown) / 2,
              building.origin[2],
            ]}
            rotation-y={building.turn}
            onPointerOver={(event) => {
              event.stopPropagation();
              onHover({ building: building.id, storey: null });
            }}
            onPointerOut={() => onHover(null)}
            onClick={(event) => {
              event.stopPropagation();
              if (event.delta > 8) return;
              onOpen({ building: building.id, storey: null });
            }}
          >
            <boxGeometry args={[1.7, building.crown - building.roof, 1.7]} />
            <meshBasicMaterial colorWrite={false} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ─── Clock, light and quality ────────────────────────────────────────────────

/** Advances scene time and moves every light toward where it should be. */
function Clockwork({
  harbour,
  stage,
  focus,
  hover,
  still,
}: {
  harbour: Harbour;
  stage: RefObject<Stage>;
  focus: Focus | null;
  hover: Focus | null;
  still: boolean;
}): null {
  const invalidate = useThree((state) => state.invalidate);
  const opened = useRef(0);

  useEffect(() => {
    const { glowGoal, awakeGoal } = stage.current;
    harbour.buildings.forEach((building, order) => {
      const mine = focus?.building === building.id;
      const pointed = hover?.building === building.id;
      // Looking at one building lets the others step back.
      awakeGoal[order] = mine ? 1.5 : focus ? 0.62 : pointed ? 1.35 : 1;
      for (const storey of building.storeys) {
        const chosen = mine && focus.storey === storey.id;
        const under = pointed && hover.storey === storey.id;
        let goal = 1;
        if (mine) goal = focus.storey ? (chosen ? 1.75 : 0.62) : 1.22;
        else if (focus) goal = 0.5;
        if (under) goal = Math.max(goal, 1.5);
        glowGoal[storey.index] = goal;
      }
    });
    invalidate();
  }, [focus, hover, harbour, stage, invalidate]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const now = stage.current;
    opened.current += delta;
    if (!still) now.time += delta;

    let moving = false;
    const settle = (values: Float32Array, index: number, goal: number, at: number) => {
      const target = still || opened.current > at ? goal : 0;
      values[index] = still ? target : approach(values[index], target, 5.5, delta);
      if (Math.abs(values[index] - target) > 0.004) moving = true;
    };
    harbour.buildings.forEach((building, order) => {
      const start = WAKE.start + order * WAKE.perBuilding;
      building.storeys.forEach((storey, level) =>
        settle(now.glow, storey.index, now.glowGoal[storey.index], start + level * WAKE.perStorey)
      );
      settle(
        now.awake,
        order,
        now.awakeGoal[order],
        start + building.storeys.length * WAKE.perStorey
      );
    });
    if (still && moving) invalidate();
  }, -2);

  return null;
}

/** Bloom, for devices that can afford it. Takes over drawing the frame. */
function Bloom(): null {
  const { gl, scene, camera, size, viewport } = useThree();
  const composer = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    const made = new EffectComposer(gl, target);
    made.addPass(new RenderPass(scene, camera));
    made.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.45, 0.85));
    made.addPass(new OutputPass());
    return made;
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setPixelRatio(viewport.dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, viewport.dpr]);

  useEffect(() => () => composer.dispose(), [composer]);

  useFrame(() => composer.render(), 1);
  return null;
}

/** Steps the quality down when frames take too long, and never back up. */
function Governor({
  quality,
  onSlow,
}: {
  quality: Quality;
  onSlow: () => void;
}): null {
  const setDpr = useThree((state) => state.setDpr);
  const window60 = useRef({ frames: 0, seconds: 0, lowered: false });

  useFrame((_, delta) => {
    const sample = window60.current;
    // A long gap is a tab coming back, not a slow frame.
    if (delta > 0.5) return;
    sample.frames += 1;
    sample.seconds += delta;
    if (sample.seconds < 2.5) return;
    const average = sample.seconds / sample.frames;
    sample.frames = 0;
    sample.seconds = 0;
    if (average < 1 / 34) return;
    if (quality === "high") onSlow();
    else if (!sample.lowered) {
      sample.lowered = true;
      setDpr(1);
    }
  });
  return null;
}

/** A quality can be asked for in the address, to check one or the other. */
function startingQuality(): { quality: Quality; pinned: boolean } {
  const asked = new URLSearchParams(window.location.search).get("harbour");
  if (asked === "high" || asked === "low") return { quality: asked, pinned: true };
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  return { quality: coarse || small ? "low" : "high", pinned: false };
}

// ─── Component ───────────────────────────────────────────────────────────────

/** The harbour, its names, its tour bar and its inspector. */
export default function HarbourScene({
  onReady,
  onLost,
  onLeaveTo,
  onVisiting,
}: HarbourSceneProps): React.ReactElement {
  const harbour = useMemo(() => getHarbour(), []);
  const [start] = useState(startingQuality);
  const [quality, setQuality] = useState<Quality>(start.quality);
  const [still] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [focus, setFocus] = useState<Focus | null>(null);
  const [hover, setHover] = useState<Focus | null>(null);

  const stage = useRef<Stage>({
    time: 0,
    glow: new Float32Array(MAX_STOREYS),
    glowGoal: new Float32Array(MAX_STOREYS).fill(1),
    awake: new Float32Array(harbour.buildings.length),
    awakeGoal: new Float32Array(harbour.buildings.length).fill(1),
  });
  const hold = useRef<Hold>({ azimuth: 0, polar: 0, zoom: 1, idle: 0 });
  const labels = useRef<(HTMLElement | null)[]>([]);
  const lampLabels = useRef<(HTMLElement | null)[]>([]);
  const wake = useRef<() => void>(() => {});

  // Closing the harbour gives its context up on purpose, a moment after this
  // has unmounted. Only a loss while it is open is worth reporting.
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const current = harbour.buildings.findIndex((item) => item.id === focus?.building);
  const building = current === -1 ? null : harbour.buildings[current];

  const visiting = building !== null;
  useEffect(() => onVisiting(visiting), [visiting, onVisiting]);

  const litStages = useMemo(() => {
    if (!building) return new Set<string>();
    const storeys = focus?.storey
      ? building.storeys.filter((storey) => storey.id === focus.storey)
      : building.storeys;
    return new Set(storeys.flatMap((storey) => storey.stages));
  }, [building, focus]);

  const visit = useCallback(
    (index: number) => {
      const count = harbour.buildings.length;
      const next = harbour.buildings[(index + count) % count];
      setFocus({ building: next.id, storey: null });
    },
    [harbour]
  );

  // Dragging, pinching and the wheel all write to `hold`, never to state.
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  const touched = useCallback(() => {
    hold.current.idle = 0;
    wake.current();
  }, []);

  const zoom = useCallback(
    (factor: number) => {
      hold.current.zoom = THREE.MathUtils.clamp(hold.current.zoom * factor, 0.42, 1.7);
      touched();
    },
    [touched]
  );

  const onPointerDown = useCallback((event: React.PointerEvent) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }, []);

  useEffect(() => {
    const held = pointers.current;
    const onMove = (event: PointerEvent) => {
      const from = held.get(event.pointerId);
      if (!from) return;
      const others = [...held].filter(([id]) => id !== event.pointerId);
      if (others.length > 0) {
        const other = others[0][1];
        const before = Math.hypot(from.x - other.x, from.y - other.y);
        const after = Math.hypot(event.clientX - other.x, event.clientY - other.y);
        if (before > 0 && after > 0) zoom(before / after);
      } else {
        hold.current.azimuth -= (event.clientX - from.x) * 0.0052;
        hold.current.polar = THREE.MathUtils.clamp(
          hold.current.polar - (event.clientY - from.y) * 0.0034,
          -0.9,
          0.14
        );
        touched();
      }
      held.set(event.pointerId, { x: event.clientX, y: event.clientY });
    };
    const onUp = (event: PointerEvent) => held.delete(event.pointerId);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [touched, zoom]);

  // Escape steps back to the whole harbour before it leaves it, so this has
  // to hear the key before the dialog does.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && focus) {
        event.preventDefault();
        event.stopPropagation();
        setFocus(null);
        return;
      }
      const state = hold.current;
      if (event.key === "ArrowLeft") state.azimuth += 0.09;
      else if (event.key === "ArrowRight") state.azimuth -= 0.09;
      else if (event.key === "ArrowUp") state.polar = Math.max(-0.9, state.polar - 0.05);
      else if (event.key === "ArrowDown") state.polar = Math.min(0.14, state.polar + 0.05);
      else return;
      event.preventDefault();
      touched();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [focus, touched]);

  return (
    <div className="absolute inset-0">
      <div
        className={cn("absolute inset-0 touch-none", hover ? "cursor-pointer" : "cursor-grab")}
        onPointerDown={onPointerDown}
        onWheel={(event) => zoom(Math.exp(event.deltaY * 0.0011))}
      >
        <Canvas
          aria-hidden="true"
          camera={{ fov: FOV, near: 0.5, far: 420 }}
          dpr={quality === "high" ? [1, 1.75] : [1, 1.5]}
          frameloop={still ? "demand" : "always"}
          gl={{
            antialias: quality === "low",
            powerPreference: quality === "high" ? "high-performance" : "default",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.18,
          }}
          onCreated={({ gl, invalidate }) => {
            wake.current = invalidate;
            gl.domElement.addEventListener("webglcontextlost", () => {
              if (alive.current) onLost?.();
            });
          }}
          onPointerMissed={() => setHover(null)}
        >
          <Clockwork
            harbour={harbour}
            stage={stage}
            focus={focus}
            hover={hover}
            still={still}
          />
          <Rig
            harbour={harbour}
            goal={building}
            hold={hold}
            labels={labels}
            lampLabels={lampLabels}
            still={still}
            onReady={onReady}
          />
          <Scenery stage={stage} />
          <Quay harbour={harbour} stage={stage} litStages={litStages} />
          <Buildings
            harbour={harbour}
            stage={stage}
            onHover={setHover}
            onOpen={setFocus}
          />
          {quality === "high" && <Bloom />}
          {!start.pinned && !still && (
            <Governor quality={quality} onSlow={() => setQuality("low")} />
          )}
        </Canvas>
      </div>

      {/*
        Names over the buildings. They live in the DOM so they stay sharp,
        and they repeat the tour bar below, so only the bar is exposed to
        the keyboard and to assistive technology.
      */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {harbour.buildings.map((item, index) => (
          <button
            key={item.id}
            type="button"
            tabIndex={-1}
            ref={(node) => {
              labels.current[index] = node;
            }}
            onClick={() => setFocus({ building: item.id, storey: null })}
            onPointerEnter={() => setHover({ building: item.id, storey: null })}
            onPointerLeave={() => setHover(null)}
            style={{ visibility: "hidden" }}
            className={cn(
              "absolute top-0 left-0 flex flex-col items-center transition-opacity duration-300",
              focus ? "pointer-events-none opacity-0" : "pointer-events-auto opacity-100"
            )}
          >
            <span
              className={cn(
                "translate-x-[var(--lean,0)] rounded-md border bg-background/75 px-2.5 py-1 text-small whitespace-nowrap backdrop-blur-sm max-sm:px-2 max-sm:text-[12px]",
                item.kind === "client"
                  ? "border-[#ffb454]/50 text-[#ffd9a6]"
                  : "border-line-strong text-foreground"
              )}
            >
              {item.shortName}
            </span>
            <span
              className={cn(
                "h-[var(--stem,1rem)] w-px",
                item.kind === "client" ? "bg-[#ffb454]/60" : "bg-foreground/30"
              )}
            />
          </button>
        ))}
        {harbour.lamps.map((lamp, index) => (
          <span
            key={lamp.id}
            ref={(node) => {
              lampLabels.current[index] = node;
            }}
            style={{ visibility: "hidden" }}
            className={cn(
              "absolute top-0 left-0 text-[11px] whitespace-nowrap text-[#a9dcff] transition-opacity duration-300 max-sm:hidden",
              litStages.has(lamp.id) ? "opacity-100" : "opacity-0"
            )}
          >
            {lamp.label}
          </span>
        ))}
      </div>

      <HarbourPanel
        harbour={harbour}
        current={building}
        position={current}
        storey={focus?.storey ?? null}
        onVisit={visit}
        onOverview={() => setFocus(null)}
        onStorey={(id) =>
          building && setFocus({ building: building.id, storey: id })
        }
        onHoverStorey={(id) =>
          setHover(building && id ? { building: building.id, storey: id } : null)
        }
        onLeaveTo={onLeaveTo}
      />
    </div>
  );
}
