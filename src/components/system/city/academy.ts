/**
 * The Academy: teaching, coaching and bringing AI into a company's work.
 *
 * What is going on now is lit and busy. What is finished is upstairs, under
 * dust sheets and in boxes with their closing date on them.
 */

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Kit, seeded } from "./kit";
import {
  armchair, atDoor, between, chair, createRooms, ease, floorY, onLeft, onRight, plant, rug, Waking,
  type Interior, type Marks, type Tools,
} from "./rooms";

export const academyMarks: Marks = {
  "academy-door": atDoor,
  "academy-adoption": onRight([11.6, 1.4, -1.6], { frame: { from: [7.5, 0.1, -1.4], to: [12.45, 3.3, -1.4] } }),
  "academy-coaching": onLeft([8.6, 1.9, -9.5], { frame: { from: [7.6, 0.2, -9.4], to: [12.6, 3.35, -9.4] } }),
  "academy-mentoring": onRight([11.4, 1.3, -1.7], { frame: { from: [7.6, 0.1, -1.4], to: [12.4, 3.2, -1.4] } }),
  "academy-earlier": onLeft([8.8, 0.9, -8.9], { frame: { from: [7.6, 0.1, -9.0], to: [12.5, 3.0, -9.0] } }),
};

const TRAINEES = 200;

export function createAcademy(tools: Tools): Interior {
  const { own, paint } = tools;
  const rooms = createRooms(tools, {
    walls: ["#6f8f86", "#b98f56", "#7886a3", "#8b8076"], dado: ["#38524b", "#6f4f26", "#3f4c6b", "#4d453e"], front: true,
  });
  const { walnut, oak, brass, gilt, iron, cream } = rooms.palette;
  const random = seeded(53);

  // Ground floor: AI switched on, desk by desk -----------------------------------
  const lamp = own(new THREE.MeshStandardMaterial({ color: "#6a5a34", emissive: "#ffc56b", emissiveIntensity: 0.2, roughness: 0.3 }));
  const sockets: THREE.MeshBasicMaterial[] = [];
  const pulses: THREE.Mesh[] = [];
  const cables: THREE.CatmullRomCurve3[] = [];
  const DESKS = [7.95, 9.35, 10.75, 12.15] as const;
  {
    const kit = new Kit();
    const y = floorY(0);
    const dark = new THREE.Color("#1b2836");
    DESKS.forEach((x, k) => {
      kit.box(oak, [1.15, 0.06, 0.72], [x, y + 0.76, -1.25], 0.015);
      for (const e of [-1, 1]) kit.box(walnut, [0.05, 0.74, 0.62], [x + e * 0.52, y + 0.37, -1.25], 0.01);
      // A laptop, asleep until its turn comes. It faces the room.
      kit.box(iron, [0.52, 0.025, 0.34], [x, y + 0.803, -1.42], 0.01);
      kit.box(iron, [0.54, 0.36, 0.025], [x, y + 0.98, -1.2], 0.01, [-0.18, 0, 0]);
      const glass = own(new THREE.MeshBasicMaterial({ color: dark.clone() }));
      const screen = rooms.part(0, new THREE.PlaneGeometry(0.49, 0.31), glass, [x, y + 0.984, -1.218]);
      screen.rotation.set(0.18, Math.PI, 0);
      sockets.push(glass);
      // Papers, a cup: somebody works here.
      for (let p = 0; p < 3; p++) kit.box(cream, [0.2, 0.008, 0.27], [x - 0.4 + p * 0.012, y + 0.795 + p * 0.008, -1.3], 0, [0, p * 0.13, 0]);
      if (k % 2) kit.cylinder(paint.flat("#b5533c", 0.6), 0.04, 0.034, 0.09, [x + 0.42, y + 0.835, -1.2], 14);
      chair(kit, rooms, 0, x, -0.62, 0);
      cables.push(new THREE.CatmullRomCurve3([
        new THREE.Vector3(10.05, y + 2.3, -0.42), new THREE.Vector3(10.05 + (x - 10.05) * 0.45, y + 1.72 + Math.abs(x - 10.05) * 0.1, -0.44),
        new THREE.Vector3(x, y + 1.5, -0.46), new THREE.Vector3(x, y + 1.1, -0.95),
      ]));
      rooms.levels[0].add(new THREE.Mesh(own(new THREE.TubeGeometry(cables[k], 40, 0.016, 8)), iron));
      pulses.push(rooms.part(0, new THREE.SphereGeometry(0.045, 12, 10), paint.glow("#ffd27a", 2), [x, y, 0]));
    });
    // The source: a lamp that says AI.
    kit.cylinder(brass, 0.36, 0.36, 0.09, [10.05, y + 2.55, -0.34], 36, [Math.PI / 2, 0, 0]);
    const bulb = rooms.part(0, new THREE.SphereGeometry(0.3, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), lamp, [10.05, y + 2.55, -0.38]);
    bulb.rotation.x = -Math.PI / 2;
    plant(kit, paint, [13.15, y, -0.85], random);
    for (let k = 0; k < 3; k++) armchair(kit, paint.flat("#3f6f63", 0.95), 0, 8 + k * 1.6, -9.0, 0);
    rooms.build(0, kit);
    rooms.board(0, { x: 8.35, y: 2.75, w: 1.9, h: 0.62, side: 1 }, (pen, w, h) => {
      pen.fill("#20332f", 0, 0, w, h);
      pen.text("SkillsDynamix", w / 2, h * 0.5, h * 0.36, "#e9f3ee", { center: true, width: w * 0.9 });
      pen.text(pen.say("since October 2026", "من أكتوبر 2026"), w / 2, h * 0.82, h * 0.22, "#a9c7bb", { center: true, weight: 500 });
    });
    rooms.board(0, { x: 11.75, y: 2.75, w: 1.9, h: 0.62, side: 1 }, (pen, w, h) => {
      pen.fill("#f4ead2", 0, 0, w, h);
      pen.text(pen.say("AI in the daily work", "الـ AI في شغل كل يوم"), w / 2, h * 0.5, h * 0.29, "#22392f", { center: true, width: w * 0.9 });
      pen.text(pen.say("department by department", "قسم قسم"), w / 2, h * 0.8, h * 0.21, "#5b6f64", { center: true, weight: 500, width: w * 0.9 });
    });
  }

  // First floor: a cap on the wall for every trainee --------------------------------
  const caps = rooms.many(1, capShape(), own(new THREE.MeshStandardMaterial({ roughness: 0.8 })), TRAINEES);
  {
    const kit = new Kit();
    const y = floorY(1);
    const tones = ["#c9452f", "#e0a53a", "#2f7f8c", "#5e8f4b", "#4c5a99", "#d9c9a3"].map((c) => new THREE.Color(c));
    for (let r = 0; r < 8; r++) {
      kit.box(walnut, [4.5, 0.035, 0.05], [10.2, y + 1.28 + r * 0.142, -9.7]);
      for (let k = 0; k < 25; k++) {
        kit.cylinder(brass, 0.008, 0.008, 0.07, [8.09 + k * 0.176, y + 1.24 + r * 0.142, -9.66], 6, [Math.PI / 2, 0, 0]);
        caps.setColorAt(r * 25 + k, tones[Math.floor(random() * tones.length)]);
      }
    }
    // Workbenches: projects to earn from, not exercises.
    for (const [x, tone] of [[8.7, "#3f6f8a"], [10.4, "#b5533c"], [12.1, "#5e7f5b"]] as const) {
      kit.box(oak, [1.35, 0.06, 0.6], [x, y + 0.74, -8.95], 0.015);
      for (const e of [-1, 1]) kit.box(walnut, [0.05, 0.72, 0.5], [x + e * 0.6, y + 0.36, -8.95], 0.01);
      kit.box(paint.flat(tone, 0.7), [0.4, 0.26, 0.3], [x - 0.3, y + 0.9, -8.95], 0.02);
      kit.box(brass, [0.12, 0.05, 0.03], [x - 0.3, y + 1.05, -8.95], 0.01);
      kit.box(iron, [0.4, 0.02, 0.28], [x + 0.3, y + 0.78, -8.9], 0.01);
      kit.box(iron, [0.4, 0.26, 0.02], [x + 0.3, y + 0.92, -9.06], 0.01, [-0.2, 0, 0]);
    }
    rug(kit, paint, 1, 10, -6.9, 4.6, 2.4, ["#5a3a2c", "#e2c48c", "#2f5a66"]);
    for (let k = 0; k < 4; k++) chair(kit, rooms, 1, 8 + k * 1.2, -0.75, Math.PI);
    rooms.build(1, kit);
    rooms.board(1, { x: 10.2, y: 2.83, w: 3.9, h: 0.86, side: -1 }, (pen, w, h) => {
      pen.fill("#25402f", 0, 0, w, h);
      pen.text(pen.say("Elharefa, DEPI: 200+ trainees", "الحريفة، DEPI: أكتر من 200 متدرب"), w / 2, h * 0.46, h * 0.33, "#f3efe0", { center: true, width: w * 0.92 });
      pen.text(pen.say("Round 5 finished in December 2026", "الراوند الخامس خلص في ديسمبر 2026"), w / 2, h * 0.8, h * 0.21, "#bcd3bf", { center: true, weight: 500, width: w * 0.9 });
    });
  }

  // Second floor: two chairs, and questions that get answers ---------------------------
  const bubbles: THREE.Mesh[] = [];
  {
    const kit = new Kit();
    const y = floorY(2);
    rug(kit, paint, 2, 10.0, -2.3, 4.4, 2.6, ["#2b3350", "#d8c08a", "#6f4a5c"]);
    armchair(kit, paint.flat("#c08a3a", 0.95), 2, 11.35, -1.6, Math.PI + 0.7);
    armchair(kit, paint.flat("#2f6a63", 0.95), 2, 8.65, -1.6, Math.PI - 0.7);
    kit.cylinder(oak, 0.42, 0.42, 0.05, [10, y + 0.55, -1.75], 30);
    kit.cylinder(walnut, 0.05, 0.2, 0.52, [10, y + 0.27, -1.75], 16);
    kit.box(iron, [0.42, 0.02, 0.28], [10.05, y + 0.59, -1.78], 0.01, [0, 0.3, 0]);
    for (const e of [-1, 1]) kit.cylinder(cream, 0.045, 0.038, 0.09, [10 + e * 0.29, y + 0.62, -1.9], 14);
    plant(kit, paint, [7.2, y, -0.85], random);
    plant(kit, paint, [13.1, y, -0.85], random);
    for (let k = 0; k < 4; k++) chair(kit, rooms, 2, 8 + k * 1.2, -9.2, 0);
    rooms.build(2, kit);
    rooms.board(2, { x: 10, y: 3.0, w: 2.7, h: 0.62, side: 1 }, (pen, w, h) => {
      pen.fill("#1d2742", 0, 0, w, h);
      pen.text(pen.say("Udacity mentor", "Mentor في Udacity"), w / 2, h * 0.5, h * 0.36, "#eef1fb", { center: true, width: w * 0.9 });
      pen.text(pen.say("since November 2026", "من نوفمبر 2026"), w / 2, h * 0.82, h * 0.22, "#aab6dc", { center: true, weight: 500 });
    });
    // Speech in the air between them: a question, then what it needed.
    const speech = (question: boolean) => rooms.signs.card(620, 300, (c, w, h, say) => {
      c.fillStyle = question ? "#ffe6ad" : "#cfe9dd";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#1f2b28";
      c.textAlign = "center";
      c.font = `700 92px ${tools.font}`;
      c.fillText(question ? say("Why?", "ليه؟") : say("Look here", "بُص هنا"), w / 2, h / 2 + 34, w - 60);
    }, 0.82);
    for (const [x, question] of [[11.15, true], [8.95, false]] as const) {
      const bubble = rooms.part(2, bubbleShape(1.05, 0.5, question ? 1 : -1), speech(question), [x, y + 1.95, -1.15]);
      bubble.rotation.y = Math.PI;
      bubbles.push(bubble);
    }
  }

  // Top floor: finished, boxed and dated ---------------------------------------------------
  const motes = rooms.many(3, new THREE.SphereGeometry(0.008, 5, 4), paint.glow("#ffe2b0", 0.8), 90);
  {
    const kit = new Kit();
    const y = floorY(3);
    const sheet = paint.flat("#b9b2a4", 0.98);
    // Three trunks with their names on, closed.
    ["Eyouth", "Arabian Academy", "iSchool"].forEach((name, k) => {
      const x = 8.45 + k * 1.55;
      const tone = paint.flat(["#5d4636", "#4a5449", "#4b4a5e"][k], 0.85);
      kit.box(tone, [1.3, 0.62, 0.72], [x, y + 0.31, -8.95], 0.03);
      kit.box(tone, [1.34, 0.2, 0.76], [x, y + 0.71, -8.95], 0.07);
      for (const e of [-0.45, 0.45]) kit.box(gilt, [0.07, 0.86, 0.79], [x + e, y + 0.42, -8.95], 0.01);
      kit.box(gilt, [0.16, 0.14, 0.05], [x, y + 0.6, -8.57], 0.01);
      const tag = rooms.signs.card(560, 210, (c, w, h) => {
        c.fillStyle = "#e4d8bb";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#3a3128";
        c.textAlign = "center";
        c.font = `600 74px ${tools.font}`;
        c.fillText(name, w / 2, h / 2 + 26, w - 36);
      }, 0.6);
      rooms.part(3, new THREE.PlaneGeometry(0.76, 0.285), tag, [x, y + 0.33, -8.584]);
    });
    // Twenty small certificates of workshops, faded on the wall.
    for (let k = 0; k < 20; k++) {
      const [x, h] = [8.22 + (k % 10) * 0.4, 1.62 + Math.floor(k / 10) * 0.42];
      kit.box(walnut, [0.33, 0.27, 0.03], [x, y + h, -9.68], 0.01);
      kit.box(paint.flat("#cbbf9f", 0.95), [0.28, 0.22, 0.012], [x, y + h, -9.66]);
      kit.box(paint.flat("#9c8f6f", 0.95), [0.17, 0.018, 0.006], [x, y + h + 0.03, -9.652]);
      kit.box(paint.flat("#9c8f6f", 0.95), [0.11, 0.014, 0.006], [x, y + h - 0.02, -9.652]);
    }
    // Desks under dust sheets.
    for (const [x, z, w] of [[8.2, -1.2, 1.5], [10.3, -1.0, 1.9], [12.3, -1.3, 1.2]] as const) {
      kit.box(sheet, [w, 0.82, 0.8], [x, y + 0.41, z], 0.12);
      kit.box(sheet, [w * 0.45, 0.5, 0.45], [x + 0.1, y + 0.95, z], 0.14);
    }
    rooms.build(3, kit);
    rooms.board(3, { x: 10.0, y: 2.76, w: 2.9, h: 0.66, side: -1 }, (pen, w, h) => {
      pen.fill("#3b352e", 0, 0, w, h);
      pen.text(pen.say("Earlier teaching", "تدريس قديم"), w / 2, h * 0.48, h * 0.36, "#d9cdb4", { center: true, width: w * 0.9 });
      pen.text(pen.say("finished in October 2026", "خلص في أكتوبر 2026"), w / 2, h * 0.82, h * 0.23, "#a89c84", { center: true, weight: 500, width: w * 0.9 });
    });
  }

  // Motion ------------------------------------------------------------------------------------
  const wake = {
    desks: new Waking("academy-adoption", 6),
    caps: new Waking("academy-coaching", 4),
    talk: new Waking("academy-mentoring", 2),
  };
  const matrix = new THREE.Matrix4();
  const asleep = new THREE.Color("#1b2836");
  const awake = new THREE.Color("#8fd0e6");
  let hung = -1;
  const hangCaps = (t: number) => {
    if (t === hung) return;
    hung = t;
    for (let i = 0; i < TRAINEES; i++) {
      const on = between(t, (i / TRAINEES) * 0.85, (i / TRAINEES) * 0.85 + 0.12);
      matrix.makeScale(Math.max(0.001, on), Math.max(0.001, on), Math.max(0.001, on));
      matrix.setPosition(8.09 + (i % 25) * 0.176, floorY(1) + 1.24 + Math.floor(i / 25) * 0.142, -9.655 + (1 - on) * 0.4);
      caps.setMatrixAt(i, matrix);
    }
    caps.instanceMatrix.needsUpdate = true;
  };
  hangCaps(0);
  const dust = Array.from({ length: 90 }, () => [7.4 + random() * 5.6, random() * 2.9, -9.2 + random() * 6, random() * 6.28]);

  return {
    group: rooms.group,
    reveal: rooms.reveal,
    speak: (language) => rooms.signs.speak(language),
    // Memories are kept in a softer light.
    mood: (level) => (level === 3 ? 0.55 : 1),
    update(time, dt, stop, liftY, still) {
      rooms.ride(liftY);
      const at = still ? 0.5 : time;

      if (rooms.levels[0].visible) {
        const t = wake.desks.step(stop, dt, still);
        lamp.emissiveIntensity = 0.2 + ease(t * 5) * 1.5;
        DESKS.forEach((_, i) => {
          const from = 0.12 + i * 0.2;
          const run = THREE.MathUtils.clamp((t - from) / 0.16, 0, 1);
          pulses[i].visible = run > 0 && run < 1;
          cables[i].getPoint(run, pulses[i].position);
          sockets[i].color.lerpColors(asleep, awake, between(t, from + 0.15, from + 0.22));
        });
      }
      if (rooms.levels[1].visible) hangCaps(wake.caps.step(stop, dt, still));
      if (rooms.levels[2].visible) {
        const t = wake.talk.step(stop, dt, still);
        bubbles.forEach((bubble, i) => {
          const on = Math.max(0.001, between(t, i * 0.5, i * 0.5 + 0.3));
          bubble.scale.setScalar(on);
          bubble.position.y = floorY(2) + 1.95 + Math.sin(at * 1.4 + i * 2) * 0.025;
        });
      }
      if (rooms.levels[3].visible) {
        dust.forEach(([x, y, z, a], i) => {
          matrix.identity().setPosition(x + Math.sin(at * 0.15 + a) * 0.3, floorY(3) + 0.2 + ((y + at * 0.02) % 2.9), z + Math.cos(at * 0.12 + a) * 0.3);
          motes.setMatrixAt(i, matrix);
        });
        motes.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

/** His kind of cap, seen from above, as it hangs on a peg. */
function capShape(): THREE.BufferGeometry {
  const crown = new THREE.SphereGeometry(0.066, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  crown.scale(1, 0.75, 1);
  crown.rotateX(Math.PI / 2);
  const brim = new THREE.CylinderGeometry(0.05, 0.05, 0.012, 14);
  brim.scale(1, 1, 0.75);
  brim.rotateX(Math.PI / 2);
  brim.translate(0, -0.052, 0.006);
  return mergeGeometries([crown, brim]);
}

/** A speech bubble with its tail to one side, its picture spread over the whole of it. */
function bubbleShape(w: number, h: number, tail: 1 | -1): THREE.BufferGeometry {
  const r = 0.12;
  const [x, y] = [w / 2, h / 2];
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -y);
  if (tail === -1) shape.lineTo(-x + 0.2, -y).lineTo(-x + 0.12, -y - 0.17).lineTo(-x + 0.4, -y);
  else shape.lineTo(x - 0.4, -y).lineTo(x - 0.12, -y - 0.17).lineTo(x - 0.2, -y);
  shape.lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y)
    .lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  const geometry = new THREE.ShapeGeometry(shape, 8);
  const at = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / w + 0.5, THREE.MathUtils.clamp(at.getY(i) / h + 0.5, 0, 1));
  return geometry;
}
