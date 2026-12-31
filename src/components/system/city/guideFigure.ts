/**
 * The guide.
 *
 * An original figure: an old lamp keeper in a long coat, carrying a lantern.
 * Built from primitives and moved by joint angles, so there is no model file
 * to download. He is nobody in particular, and must stay that way.
 */

import * as THREE from "three";

const UP = new THREE.Vector3(0, 1, 0);
/** Hip to knee, and knee to sole. */
const THIGH = 0.41;
const SHIN = 0.46;

function mesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0
): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(x, y, z);
  result.castShadow = true;
  return result;
}

/** What a figure wears. The guide's own clothes are the ones left out. */
export interface Dress {
  readonly coat: string;
  readonly coatDark: string;
  readonly skin: string;
  /** A knitted cap and round glasses, in place of the flat cap and scarf. */
  readonly storekeeper: boolean;
}

const LAMP_KEEPER: Dress = { coat: "#22344f", coatDark: "#17243a", skin: "#b67d58", storekeeper: false };

/** Eases an angle toward a goal at a rate that does not depend on frame time. */
function toward(from: number, to: number, rate: number, dt: number): number {
  return from + (to - from) * (1 - Math.exp(-rate * dt));
}

export class GuideFigure {
  readonly root = new THREE.Group();
  /** Where the head is, for the camera to look at. */
  readonly headHeight = 1.62;

  private readonly body = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly hips: THREE.Group[] = [];
  private readonly knees: THREE.Group[] = [];
  private readonly shoulders: THREE.Group[] = [];
  private readonly elbows: THREE.Group[] = [];
  private readonly lids: THREE.Mesh[] = [];
  private readonly lantern = new THREE.Group();
  private readonly coat: THREE.Mesh;
  private readonly owned: { dispose(): void }[] = [];

  /** Set while he is saying something, for livelier hands and moustache. */
  talking = false;
  private chat = 0;
  private readonly whiskers: THREE.Mesh[] = [];

  private phase = 0;
  private stride = 0;
  private time = 0;
  private pointing = 0;
  private headYaw = 0;
  private headPitch = 0;

  /** @param lanternLight - The light in his lantern; without one his hand is empty. */
  constructor(private readonly lanternLight: THREE.PointLight | null, dress: Dress = LAMP_KEEPER) {
    const cloth = this.material(dress.coat, 0.86);
    const clothDark = this.material(dress.coatDark, 0.9);
    const trousers = this.material("#3a3532", 0.92);
    const skin = this.material(dress.skin, 0.62);
    const hair = this.material("#e6e0d4", 0.85);
    const scarf = this.material("#d99a35", 0.8);
    const leather = this.material("#3b2417", 0.5);
    const brass = this.material("#c9973f", 0.3, 0.85);
    const eye = this.material("#1a1412", 0.25);
    const glow = this.keep(
      new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffcf7a").multiplyScalar(2.2) })
    );

    this.root.add(this.body);

    // The coat: one turned profile, belted, flaring to the thigh.
    const profile = [
      [0.0, 1.45], [0.075, 1.45], [0.13, 1.43], [0.205, 1.37], [0.222, 1.28],
      [0.212, 1.14], [0.192, 1.0], [0.19, 0.96], [0.215, 0.86], [0.262, 0.66],
      [0.285, 0.56], [0.272, 0.55], [0.2, 0.7], [0, 0.8],
    ].map(([r, y]) => new THREE.Vector2(r, y)).reverse();
    this.coat = mesh(this.keep(new THREE.LatheGeometry(profile, 28)), cloth);
    this.coat.scale.z = 0.74;
    this.body.add(this.coat);

    const belt = mesh(this.keep(new THREE.TorusGeometry(0.193, 0.021, 8, 28)), leather, 0, 0.98);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1, 0.76, 1.5);
    this.body.add(belt);
    this.body.add(mesh(this.keep(new THREE.BoxGeometry(0.055, 0.05, 0.02)), brass, 0, 0.98, 0.156));
    const button = this.keep(new THREE.SphereGeometry(0.0125, 10, 8));
    for (const y of [1.08, 1.17, 1.26]) {
      for (const x of [-0.055, 0.055]) this.body.add(mesh(button, brass, x, y, 0.153));
    }
    // The opening of the coat, a darker seam down the front.
    this.body.add(mesh(this.keep(new THREE.BoxGeometry(0.008, 0.4, 0.012)), clothDark, 0.012, 1.16, 0.155));

    if (dress.storekeeper) this.dressStorekeeper(hair);
    else {
    // Scarf, with one end hanging.
    const wrap = mesh(this.keep(new THREE.TorusGeometry(0.088, 0.04, 10, 24)), scarf, 0, 1.455, 0.004);
    wrap.rotation.x = Math.PI / 2 + 0.12;
    this.body.add(wrap);
    const tail = mesh(this.keep(new THREE.BoxGeometry(0.075, 0.25, 0.022)), scarf, 0.07, 1.32, 0.15);
    tail.rotation.set(-0.12, 0, 0.1);
    this.body.add(tail);
    }

    // Head: face, ears, nose, white moustache and brows, a flat cap.
    this.head.position.set(0, 1.5, 0.005);
    this.body.add(this.head);
    const skull = mesh(this.keep(new THREE.SphereGeometry(0.118, 28, 22)), skin, 0, 0.125, 0);
    skull.scale.set(0.93, 1.14, 1);
    this.head.add(skull);
    this.head.add(mesh(this.keep(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 14)), skin, 0, 0, 0));
    const ear = this.keep(new THREE.SphereGeometry(0.026, 12, 10));
    for (const side of [-1, 1]) {
      const e = mesh(ear, skin, side * 0.11, 0.115, 0.0);
      e.scale.set(0.5, 1.2, 0.85);
      this.head.add(e);
      const pupil = mesh(this.keep(new THREE.SphereGeometry(0.0125, 12, 10)), eye, side * 0.041, 0.14, 0.106);
      pupil.scale.set(1, 1.25, 0.6);
      this.head.add(pupil);
      const lid = mesh(this.keep(new THREE.SphereGeometry(0.0165, 12, 10)), skin, side * 0.041, 0.14, 0.1045);
      lid.scale.y = 0.01;
      this.lids.push(lid);
      this.head.add(lid);
      const brow = mesh(this.keep(new THREE.CapsuleGeometry(0.0075, 0.032, 4, 8)), hair, side * 0.044, 0.169, 0.107);
      brow.rotation.set(0.2, 0, Math.PI / 2 - side * 0.18);
      this.head.add(brow);
      const whisker = mesh(this.keep(new THREE.CapsuleGeometry(0.0145, 0.045, 5, 10)), hair, side * 0.031, 0.075, 0.113);
      whisker.rotation.set(0, side * 0.35, Math.PI / 2 - side * 0.38);
      whisker.userData.y = whisker.position.y;
      this.whiskers.push(whisker);
      this.head.add(whisker);
      const temple = mesh(this.keep(new THREE.SphereGeometry(0.036, 12, 10)), hair, side * 0.096, 0.15, -0.035);
      temple.scale.set(0.55, 1.15, 1.2);
      this.head.add(temple);
    }
    const nose = mesh(this.keep(new THREE.SphereGeometry(0.0205, 14, 12)), skin, 0, 0.108, 0.123);
    nose.scale.set(0.85, 1.1, 1.05);
    this.head.add(nose);
    const nape = mesh(this.keep(new THREE.SphereGeometry(0.1, 18, 14)), hair, 0, 0.13, -0.036);
    nape.scale.set(1, 0.95, 0.86);
    this.head.add(nape);
    if (!dress.storekeeper) {
    const cap = mesh(this.keep(new THREE.SphereGeometry(0.134, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2)), clothDark, 0, 0.187, -0.008);
    cap.scale.set(1, 0.6, 1.08);
    cap.rotation.x = 0.06;
    this.head.add(cap);
    const band = mesh(this.keep(new THREE.CylinderGeometry(0.123, 0.12, 0.028, 26)), leather, 0, 0.182, -0.004);
    this.head.add(band);
    const peak = mesh(this.keep(new THREE.CylinderGeometry(0.098, 0.106, 0.012, 24, 1, false, -Math.PI / 2, Math.PI)), clothDark, 0, 0.177, 0.068);
    peak.scale.z = 0.82;
    peak.rotation.x = 0.2;
    this.head.add(peak);
    }

    // Limbs: a joint, a segment, a joint, a segment.
    const thigh = this.keep(new THREE.CapsuleGeometry(0.067, 0.3, 6, 14));
    const shin = this.keep(new THREE.CapsuleGeometry(0.054, 0.28, 6, 14));
    const bootLeg = this.keep(new THREE.CylinderGeometry(0.064, 0.06, 0.2, 14));
    const bootFoot = this.keep(new THREE.CapsuleGeometry(0.05, 0.13, 6, 12));
    const upper = this.keep(new THREE.CapsuleGeometry(0.056, 0.2, 6, 14));
    const lower = this.keep(new THREE.CapsuleGeometry(0.047, 0.18, 6, 14));
    const cuff = this.keep(new THREE.CylinderGeometry(0.056, 0.058, 0.055, 16));
    const palm = this.keep(new THREE.SphereGeometry(0.042, 14, 12));
    const finger = this.keep(new THREE.CapsuleGeometry(0.011, 0.045, 4, 8));
    for (const side of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.088, 0.87, 0);
      hip.add(mesh(thigh, trousers, 0, -0.2, 0));
      const knee = new THREE.Group();
      knee.position.y = -0.41;
      knee.add(mesh(shin, trousers, 0, -0.17, 0));
      knee.add(mesh(bootLeg, leather, 0, -0.3, 0));
      const foot = mesh(bootFoot, leather, 0, -0.41, 0.045);
      foot.rotation.x = Math.PI / 2;
      foot.scale.z = 0.86;
      knee.add(foot);
      hip.add(knee);
      this.body.add(hip);
      this.hips.push(hip);
      this.knees.push(knee);

      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.215, 1.355, 0);
      shoulder.add(mesh(upper, cloth, 0, -0.12, 0));
      const elbow = new THREE.Group();
      elbow.position.y = -0.27;
      elbow.add(mesh(lower, cloth, 0, -0.105, 0));
      elbow.add(mesh(cuff, clothDark, 0, -0.205, 0));
      const hand = mesh(palm, skin, 0, -0.26, 0);
      hand.scale.set(0.72, 1.15, 0.95);
      elbow.add(hand);
      elbow.add(mesh(finger, skin, 0, -0.315, 0.012));
      shoulder.add(elbow);
      this.body.add(shoulder);
      this.shoulders.push(shoulder);
      this.elbows.push(elbow);
    }

    if (!lanternLight) return;
    // The lantern hangs from the right hand and swings a little.
    const post = this.keep(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6));
    this.lantern.position.y = -0.3;
    const handle = mesh(this.keep(new THREE.TorusGeometry(0.05, 0.006, 6, 20, Math.PI)), brass, 0, -0.05, 0);
    this.lantern.add(handle);
    this.lantern.add(mesh(this.keep(new THREE.ConeGeometry(0.075, 0.06, 6)), brass, 0, -0.075, 0));
    this.lantern.add(mesh(this.keep(new THREE.CylinderGeometry(0.07, 0.078, 0.025, 6)), brass, 0, -0.275, 0));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      this.lantern.add(mesh(post, brass, Math.sin(a) * 0.06, -0.185, Math.cos(a) * 0.06));
    }
    const flame = mesh(this.keep(new THREE.SphereGeometry(0.036, 14, 12)), glow, 0, -0.195, 0);
    flame.scale.y = 1.5;
    flame.castShadow = false;
    this.lantern.add(flame);
    lanternLight.position.set(0, -0.19, 0);
    this.lantern.add(lanternLight);
    this.elbows[0].add(this.lantern);
  }

  /** White collar, pens in the pocket, round glasses, a knitted cap. */
  private dressStorekeeper(white: THREE.Material): void {
    const wool = this.material("#f3ecdc", 0.95);
    const rim = this.material("#14202e", 0.4);
    const collar = mesh(this.keep(new THREE.TorusGeometry(0.082, 0.024, 10, 24)), white, 0, 1.445, 0.004);
    collar.rotation.x = Math.PI / 2 + 0.12;
    this.body.add(collar);
    ["#ee4f37", "#fbf4e2"].forEach((color, k) =>
      this.body.add(mesh(this.keep(new THREE.CapsuleGeometry(0.006, 0.05, 4, 8)), this.material(color, 0.5), 0.098 + k * 0.022, 1.27, 0.142)));
    const cap = mesh(this.keep(new THREE.SphereGeometry(0.13, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2)), wool, 0, 0.178, -0.008);
    cap.scale.set(1, 0.72, 1.04);
    this.head.add(cap);
    const edge = mesh(this.keep(new THREE.TorusGeometry(0.124, 0.011, 8, 30)), wool, 0, 0.182, -0.008);
    edge.rotation.x = Math.PI / 2;
    this.head.add(edge);
    for (const side of [-1, 1]) {
      this.head.add(mesh(this.keep(new THREE.TorusGeometry(0.031, 0.0042, 8, 26)), rim, side * 0.041, 0.138, 0.122));
      const arm = mesh(this.keep(new THREE.BoxGeometry(0.004, 0.005, 0.11)), rim, side * 0.098, 0.142, 0.07);
      arm.rotation.y = side * 0.35;
      this.head.add(arm);
    }
    this.head.add(mesh(this.keep(new THREE.BoxGeometry(0.022, 0.005, 0.005)), rim, 0, 0.144, 0.126));
  }

  private keep<T extends { dispose(): void }>(item: T): T {
    this.owned.push(item);
    return item;
  }

  private material(color: string, roughness: number, metalness = 0) {
    return this.keep(new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  }

  /**
   * Moves the joints for one frame.
   *
   * @param speed - Walking speed in metres a second; 0 when standing.
   * @param lookAt - What his head turns to, in world space.
   * @param pointAt - What his free hand points to, or null.
   */
  update(
    dt: number,
    speed: number,
    lookAt: THREE.Vector3,
    pointAt: THREE.Vector3 | null
  ): void {
    this.time += dt;
    this.stride = toward(this.stride, Math.min(speed / 1.5, 1.15), 9, dt);
    this.phase += dt * speed * 4.1;
    const s = this.stride;

    // The lower foot stays on the ground, so the body sinks as the legs part.
    let reach = 0;
    for (let i = 0; i < 2; i++) {
      const p = this.phase + i * Math.PI;
      const hip = -Math.sin(p) * 0.42 * s;
      const knee = Math.max(0, Math.sin(p - 1.9)) * 0.85 * s + 0.03;
      this.hips[i].rotation.x = hip;
      this.knees[i].rotation.x = knee;
      reach = Math.max(reach, THIGH * Math.cos(hip) + SHIN * Math.cos(hip + knee));
    }
    const breath = Math.sin(this.time * 1.5) * 0.004;
    this.body.position.y = reach - THIGH - SHIN + breath;
    this.body.rotation.z = Math.sin(this.phase) * 0.018 * s;
    this.body.rotation.x = 0.045 * s;
    this.coat.rotation.y = Math.sin(this.phase) * 0.06 * s;
    this.coat.scale.z = 0.74 + 0.2 * s;

    // Right arm carries the lantern forward, left arm swings or points.
    this.shoulders[0].rotation.set(-0.42 + Math.sin(this.phase) * 0.08 * s, 0, -0.16);
    this.elbows[0].rotation.x = -0.72;
    if (!this.lanternLight) {
      // Nothing to carry: the arm hangs, a little bent.
      this.shoulders[0].rotation.set(-0.1, 0, -0.13);
      this.elbows[0].rotation.x = -0.5 + Math.sin(this.time * 1.3) * 0.04;
    }
    this.lantern.rotation.x = 1.14 + Math.sin(this.phase * 2) * 0.09 * s + Math.sin(this.time * 1.1) * 0.02;

    this.pointing = toward(this.pointing, pointAt && s < 0.25 ? 1 : 0, 4.5, dt);
    const idle = 1 - s;
    const swing = Math.sin(this.phase + Math.PI) * 0.5 * s;
    this.chat = toward(this.chat, this.talking ? 1 : 0, 6, dt);
    const chat = this.chat;
    const talk = (Math.sin(this.time * 2.1) * 0.06 + Math.sin(this.time * 3.3) * 0.035) * (1 + chat * 1.1);
    // The moustache does the talking.
    const mouth = Math.abs(Math.sin(this.time * 9.5) * Math.sin(this.time * 3.7 + 1)) * chat;
    for (const whisker of this.whiskers) whisker.position.y = whisker.userData.y + mouth * 0.009;
    let armX = swing - 0.16 * idle + talk * idle * 0.6;
    let armZ = 0.12;
    let bend = -0.28 - 0.5 * idle + talk * idle * (1 + chat) - chat * idle * 0.35;
    if (pointAt) {
      const local = this.body.worldToLocal(pointAt.clone()).sub(this.shoulders[1].position);
      const aim = new THREE.Euler().setFromQuaternion(
        new THREE.Quaternion().setFromUnitVectors(UP.clone().negate(), local.normalize()),
        "ZXY"
      );
      armX = THREE.MathUtils.lerp(armX, THREE.MathUtils.clamp(aim.x, -1.9, 0.6), this.pointing);
      armZ = THREE.MathUtils.lerp(armZ, THREE.MathUtils.clamp(aim.z, 0.06, 1.75), this.pointing);
      bend = THREE.MathUtils.lerp(bend, -0.14 + talk * 0.5, this.pointing);
    }
    const arm = this.shoulders[1].rotation;
    arm.order = "ZXY";
    arm.x = toward(arm.x, armX, 10, dt);
    arm.z = toward(arm.z, armZ, 10, dt);
    this.elbows[1].rotation.x = toward(this.elbows[1].rotation.x, bend, 10, dt);

    // The head turns no further than a neck does.
    const eyes = this.body.worldToLocal(lookAt.clone()).sub(this.head.position);
    eyes.y -= 0.12;
    const yaw = THREE.MathUtils.clamp(Math.atan2(eyes.x, eyes.z), -1.05, 1.05);
    const pitch = THREE.MathUtils.clamp(-Math.atan2(eyes.y, Math.hypot(eyes.x, eyes.z)), -0.45, 0.4);
    this.headYaw = toward(this.headYaw, yaw, 5, dt);
    this.headPitch = toward(this.headPitch, pitch + talk * 0.25 * idle, 5, dt);
    this.head.rotation.set(this.headPitch - mouth * 0.05, this.headYaw, talk * 0.18 * idle, "YXZ");

    const blink = this.time % 3.7;
    for (const lid of this.lids) lid.scale.y = blink < 0.13 ? 1.2 : 0.01;
  }

  dispose(): void {
    for (const item of this.owned) item.dispose();
  }
}
