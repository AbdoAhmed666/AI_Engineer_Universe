/**
 * The Interview Agent, as a hall with a stage.
 *
 * Records in cabinets and an index on the wall, a stage where the questions
 * get harder, a gate that wants a signed key, and the two real screens of
 * the project with a report coming out of a printer.
 */

import * as THREE from "three";
import { publicFile } from "@/lib/utils";
import { Kit, seeded } from "./kit";
import {
  atDoor, between, chair, createRooms, ease, floorY, onLeft, onRight, picture, plant, rug, Waking,
  type Interior, type Marks, type Tools,
} from "./rooms";

export const interviewMarks: Marks = {
  "interview-door": atDoor,
  "interview-data": onRight([11.4, 1.5, -1.0], { frame: { from: [7.6, 0.1, -0.8], to: [12.4, 3.3, -0.8] } }),
  "interview-ai": onLeft([8.8, 1.9, -9.0], { frame: { from: [7.6, 0.1, -8.9], to: [12.5, 3.35, -8.9] } }),
  "interview-service": onRight([11.6, 1.5, -1.5], { frame: { from: [7.5, 0.1, -1.4], to: [12.4, 3.2, -1.4] } }),
  "interview-interface": onLeft([8.8, 2.1, -9.5], { frame: { from: [7.55, 0.3, -9.4], to: [12.75, 3.3, -9.4] } }),
};

/** Question cards on the index board, as shares of its width and height. */
const CARDS = [
  [0.14, 0.2], [0.36, 0.14], [0.62, 0.17], [0.86, 0.24], [0.12, 0.5], [0.88, 0.55],
  [0.16, 0.8], [0.4, 0.86], [0.66, 0.84], [0.87, 0.82], [0.3, 0.4], [0.71, 0.45],
] as const;
/** The ones that fit the candidate. */
const FITTING = [10, 2, 11, 5, 4] as const;

export function createInterview(tools: Tools): Interior {
  const { own, paint } = tools;
  const rooms = createRooms(tools, {
    walls: ["#a8705a", "#44587c", "#7d7a5c", "#5d6f86"], dado: ["#63382a", "#26344f", "#4c4a33", "#33435a"], front: true,
  });
  const { walnut, oak, brass, gilt, iron, cream } = rooms.palette;
  const random = seeded(29);

  // Ground floor: cabinets, and an index of what fits --------------------------
  const drawers: THREE.Group[] = [];
  const strings: THREE.Mesh[] = [];
  {
    const kit = new Kit();
    const y = floorY(0);
    const steel = paint.flat("#5d7684", 0.45, 0.35);
    const face = paint.flat("#6f8b99", 0.45, 0.3);
    for (let k = 0; k < 3; k++) {
      const x = 12.0 - k * 0.72;
      kit.box(steel, [0.68, 2.0, 0.7], [x, y + 1.0, -0.65], 0.02);
      for (let r = 0; r < 4; r++) {
        if (k === 1 && r === 2) continue;
        kit.box(face, [0.6, 0.42, 0.04], [x, y + 0.28 + r * 0.48, -1.01], 0.012);
        kit.box(brass, [0.2, 0.035, 0.05], [x, y + 0.22 + r * 0.48, -1.05], 0.01);
        kit.box(cream, [0.2, 0.09, 0.02], [x, y + 0.36 + r * 0.48, -1.03]);
      }
    }
    kit.box(oak, [2.2, 0.06, 0.76], [11.28, y + 2.03, -0.65], 0.01);
    // The drawer that opens has files in it.
    const drawer = new THREE.Group();
    const parts = new Kit();
    parts.box(face, [0.6, 0.42, 0.04], [0, 0, 0], 0.012);
    parts.box(brass, [0.2, 0.035, 0.05], [0, -0.06, -0.04], 0.01);
    parts.box(cream, [0.2, 0.09, 0.02], [0, 0.08, -0.02]);
    parts.box(steel, [0.58, 0.03, 0.6], [0, -0.18, 0.3]);
    for (const e of [-1, 1]) parts.box(steel, [0.02, 0.26, 0.6], [e * 0.28, -0.06, 0.3]);
    for (let k = 0; k < 11; k++) parts.box(k % 3 ? cream : paint.flat("#d9a441", 0.8), [0.5, 0.3 + random() * 0.07, 0.012], [0, 0.0, 0.06 + k * 0.045], 0, [0.12, 0, 0]);
    parts.build(drawer, true);
    drawer.position.set(11.28, y + 0.28 + 2 * 0.48, -1.01);
    rooms.levels[0].add(drawer);
    drawers.push(drawer);
    rug(kit, paint, 0, 10, -3.4, 4.4, 2.2, ["#3a2c4a", "#c9a86a", "#6a3d3d"]);
    plant(kit, paint, [13.1, y, -0.95], random);
    // Chairs along the other wall, for whoever is next.
    for (let k = 0; k < 4; k++) chair(kit, rooms, 0, 8 + k * 1.1, -9.2, 0);
    rooms.build(0, kit);
    rooms.board(0, { x: 11.28, y: 2.75, w: 1.95, h: 0.5, side: 1 }, (pen, w, h) => {
      pen.fill("#1f3a56", 0, 0, w, h);
      pen.text("PostgreSQL", w / 2, h * 0.68, h * 0.5, "#e8f1fa", { center: true });
    });
    const board = { x: 8.75, y: 1.95, w: 2.35, h: 1.75 };
    rooms.board(0, { ...board, side: 1 }, (pen, w, h) => {
      pen.fill("#c69a62", 0, 0, w, h);
      const dots = seeded(8);
      for (let k = 0; k < 900; k++) pen.fill(`rgba(70,40,15,${0.08 + dots() * 0.12})`, dots() * w, dots() * h, 3, 3);
      CARDS.forEach(([cx, cy], i) => {
        const fits = (FITTING as readonly number[]).includes(i);
        const [cw, ch] = [w * 0.17, h * 0.13];
        pen.fill(fits ? "#fff6df" : "#e2d3b4", cx * w - cw / 2, cy * h - ch / 2, cw, ch, 5);
        for (let r = 0; r < 2; r++) pen.fill(fits ? "#8f7a55" : "#b8a684", cx * w - cw * 0.38, cy * h - ch * 0.2 + r * ch * 0.32, cw * (r ? 0.5 : 0.76), ch * 0.12);
      });
      pen.fill("#1f3a56", w * 0.36, h * 0.52, w * 0.28, h * 0.17, 8);
      pen.text(pen.say("Candidate", "المتقدم"), w / 2, h * 0.63, h * 0.075, "#ffffff", { center: true, width: w * 0.25 });
    });
    rooms.board(0, { x: 8.75, y: 3.05, w: 1.9, h: 0.34, side: 1 }, (pen, w, h) => {
      pen.fill("#2b2418", 0, 0, w, h);
      pen.text(pen.say("FAISS: what fits this person", "FAISS: إيه اللي يناسبه"), w / 2, h * 0.68, h * 0.5, "#ffe0ac", { center: true, width: w * 0.92 });
    });
    // Red string from the candidate to the questions that fit.
    const red = paint.flat("#d13a2a", 0.6);
    const at = (cx: number, cy: number) => new THREE.Vector3(board.x + board.w / 2 - cx * board.w, y + board.y + board.h / 2 - cy * board.h, -0.37);
    const from = at(0.5, 0.52);
    for (const i of FITTING) {
      const to = at(CARDS[i][0], CARDS[i][1]);
      const string = rooms.part(0, new THREE.CylinderGeometry(0.011, 0.011, 1, 6).translate(0, 0.5, 0), red, [from.x, from.y, from.z]);
      string.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
      string.userData.length = to.distanceTo(from);
      strings.push(string);
      rooms.part(0, new THREE.SphereGeometry(0.03, 12, 10), red, [to.x, to.y, to.z]);
    }
  }

  // First floor: the stage, five questions, a dial that climbs ----------------
  const lamps: THREE.MeshStandardMaterial[] = [];
  const needle = new THREE.Group();
  const cones: THREE.Mesh[] = [];
  {
    const kit = new Kit();
    const y = floorY(1);
    kit.box(walnut, [5.1, 0.28, 1.5], [10.05, y + 0.14, -8.95], 0.02);
    kit.box(oak, [5.2, 0.05, 1.6], [10.05, y + 0.3, -8.95], 0.02);
    // Curtains either side.
    const velvet = paint.flat("#7a2733", 0.95);
    for (const [from, count] of [[7.62, 6], [11.9, 6]] as const)
      for (let k = 0; k < count; k++) kit.cylinder(velvet, 0.075, 0.085, 2.75, [from + k * 0.115, y + 1.7, -9.5 + (k % 2) * 0.06], 10);
    kit.box(velvet, [5.1, 0.34, 0.2], [10.05, y + 3.12, -9.48], 0.05);
    kit.box(brass, [5.1, 0.04, 0.22], [10.05, y + 2.94, -9.48], 0.01);
    // The chair in the light, and the interviewer: a speaking desk, no face.
    chair(kit, rooms, 1, 9.05, -8.95, 0.35, 0.33);
    kit.box(walnut, [0.7, 1.05, 0.5], [10.9, y + 0.85, -8.95], 0.03);
    kit.box(oak, [0.8, 0.06, 0.6], [10.9, y + 1.4, -8.95], 0.02);
    kit.cylinder(iron, 0.012, 0.012, 0.36, [10.9, y + 1.6, -8.85], 8);
    kit.ball(iron, 0.05, [10.9, y + 1.8, -8.85]);
    // Five lamps, one for each question.
    kit.box(iron, [2.6, 0.1, 0.1], [9.1, y + 2.62, -9.3], 0.02);
    for (let k = 0; k < 5; k++) {
      const x = 8.1 + k * 0.5;
      kit.cylinder(brass, 0.17, 0.17, 0.06, [x, y + 2.4, -9.3], 24, [Math.PI / 2, 0, 0]);
      const glass = own(new THREE.MeshStandardMaterial({ color: "#5b4a2a", emissive: "#ffb648", emissiveIntensity: 0.05, roughness: 0.3 }));
      const lamp = rooms.part(1, new THREE.SphereGeometry(0.135, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass, [x, y + 2.4, -9.28]);
      lamp.rotation.x = Math.PI / 2;
      lamps.push(glass);
    }
    rooms.build(1, kit);
    rooms.board(1, { x: 9.1, y: 1.93, w: 1.75, h: 0.36, side: -1, off: 0.12, frame: gilt }, (pen, w, h) => {
      pen.fill("#1b2436", 0, 0, w, h);
      pen.text(pen.say("5 questions", "5 أسئلة"), w / 2, h * 0.7, h * 0.56, "#ffe0ac", { center: true });
    });
    rooms.board(1, { x: 11.0, y: 2.36, w: 1.3, h: 0.9, side: -1, off: 0.12, frame: gilt }, (pen, w, h) => {
      const { c } = pen;
      pen.fill("#f4ead2", 0, 0, w, h);
      const [cx, cy, reach] = [w / 2, h * 0.68, h * 0.46];
      for (let k = 0; k < 5; k++) {
        const a = Math.PI + ((k + 0.03) * Math.PI) / 5;
        c.strokeStyle = ["#5e9b62", "#a8b24e", "#e0b13f", "#dd8436", "#c9452f"][k];
        c.lineWidth = h * 0.13;
        c.beginPath();
        c.arc(cx, cy, reach, a, a + (Math.PI / 5) * 0.94);
        c.stroke();
        const m = Math.PI + ((k + 0.5) * Math.PI) / 5;
        pen.text(String(k + 1), cx + Math.cos(m) * reach * 0.72, cy + Math.sin(m) * reach * 0.72 + h * 0.035, h * 0.11, "#2b2622", { center: true });
      }
      pen.text(pen.say("Difficulty", "الصعوبة"), w / 2, h * 0.92, h * 0.15, "#2b2622", { center: true });
    });
    const hand = new Kit();
    hand.box(paint.flat("#2b2622"), [0.022, 0.32, 0.012], [0, 0.14, 0], 0);
    hand.cylinder(brass, 0.035, 0.035, 0.03, [0, 0, 0], 18, [Math.PI / 2, 0, 0]);
    hand.build(needle);
    needle.position.set(11.0, y + 2.36 + 0.9 * (0.5 - 0.68), -9.6);
    rooms.levels[1].add(needle);
    // Light falling on the chair.
    const beam = own(new THREE.MeshBasicMaterial({ color: "#ffd9a0", transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    cones.push(rooms.part(1, new THREE.ConeGeometry(0.75, 2.4, 32, 1, true), beam, [9.05, y + 1.5, -8.95]));
  }

  // Second floor: the gate, the key, the glass, the book ------------------------
  const arms = new THREE.Group();
  const key = new THREE.Group();
  const sand: THREE.Mesh[] = [];
  let stream: THREE.Mesh;
  {
    const kit = new Kit();
    const y = floorY(2);
    // A turnstile between two posts.
    for (const x of [11.95, 10.55]) {
      kit.box(paint.flat("#39424c", 0.4, 0.5), [0.34, 1.05, 0.62], [x, y + 0.53, -1.5], 0.05);
      kit.box(brass, [0.36, 0.04, 0.64], [x, y + 1.08, -1.5], 0.01);
    }
    const cross = new Kit();
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3;
      cross.cylinder(brass, 0.028, 0.028, 0.96, [-0.48, Math.sin(a) * 0.0, 0], 12, [0, 0, Math.PI / 2]);
    }
    cross.build(arms, true);
    arms.position.set(11.75, y + 0.88, -1.5);
    rooms.levels[2].add(arms);
    // The key, as long as an arm.
    const cut = new Kit();
    const gold = paint.flat("#e0a53a", 0.25, 0.85);
    cut.add(gold, new THREE.TorusGeometry(0.2, 0.05, 14, 40), [0, 0.52, 0]);
    cut.cylinder(gold, 0.045, 0.045, 0.85, [0, -0.1, 0], 16);
    cut.box(gold, [0.2, 0.09, 0.06], [0.12, -0.46, 0], 0.01);
    cut.box(gold, [0.14, 0.09, 0.06], [0.09, -0.3, 0], 0.01);
    cut.build(key, true);
    key.position.set(11.25, y + 2.05, -1.35);
    rooms.levels[2].add(key);
    // The hourglass: how long a session lasts.
    const glass = own(new THREE.MeshStandardMaterial({ color: "#d9eef2", roughness: 0.04, transparent: true, opacity: 0.22, depthWrite: false }));
    kit.box(walnut, [0.9, 0.95, 0.8], [9.35, y + 0.48, -1.2], 0.03);
    for (const h of [1.0, 2.18]) kit.cylinder(walnut, 0.32, 0.32, 0.07, [9.35, y + h, -1.2], 28);
    for (let k = 0; k < 3; k++) kit.cylinder(brass, 0.02, 0.02, 1.16, [9.35 + Math.cos(k * 2.1) * 0.27, y + 1.59, -1.2 + Math.sin(k * 2.1) * 0.27], 8);
    const bulb = (up: number) => {
      const profile = [[0.025, 0], [0.05, 0.05], [0.17, 0.17], [0.235, 0.34], [0.22, 0.5], [0.12, 0.555]].map(([r, h]) => new THREE.Vector2(r, h * up));
      kit.add(glass, new THREE.LatheGeometry(profile, 28), [9.35, y + 1.59, -1.2]);
    };
    bulb(1);
    bulb(-1);
    const grains = paint.flat("#e2b45a", 0.95);
    sand.push(rooms.part(2, new THREE.ConeGeometry(0.2, 1, 24).rotateX(Math.PI).translate(0, 0.5, 0), grains, [9.35, y + 1.63, -1.2]));
    sand.push(rooms.part(2, new THREE.ConeGeometry(0.21, 1, 24).translate(0, 0.5, 0), grains, [9.35, y + 1.05, -1.2]));
    stream = rooms.part(2, new THREE.CylinderGeometry(0.009, 0.009, 0.46, 6), grains, [9.35, y + 1.36, -1.2]);
    // The book of past interviews, open on its stand.
    kit.cylinder(walnut, 0.07, 0.24, 0.95, [8.0, y + 0.48, -1.3], 18);
    kit.box(oak, [1.0, 0.05, 0.66], [8.0, y + 1.05, -1.3], 0.01, [0.42, 0, 0]);
    for (const e of [-1, 1]) {
      kit.box(paint.flat("#6a2f2a", 0.7), [0.44, 0.03, 0.56], [8.0 + e * 0.225, y + 1.1, -1.3], 0.01, [0.42, 0, e * 0.06]);
      kit.box(cream, [0.41, 0.06, 0.52], [8.0 + e * 0.215, y + 1.135, -1.315], 0.02, [0.42, 0, e * 0.06]);
      for (let r = 0; r < 7; r++) kit.box(paint.flat("#8b8171", 0.9), [0.3 - (r % 3) * 0.05, 0.004, 0.012], [8.0 + e * 0.215, y + 1.215 + (r - 3) * -0.025, -1.355 + (r - 3) * 0.058], 0, [0.42, 0, e * 0.06]);
    }
    for (let k = 0; k < 6; k++) kit.box(paint.flat(["#6a2f2a", "#2f5a66", "#4f6b48"][k % 3], 0.75), [0.07, 0.42, 0.3], [7.62 + k * 0.1, y + 0.22, -0.5], 0.01);
    plant(kit, paint, [13.1, y, -0.95], random);
    for (let k = 0; k < 4; k++) chair(kit, rooms, 2, 8 + k * 1.1, -9.2, 0);
    rooms.build(2, kit);
    const label = (x: number, en: string, ar: string, w = 1.25) =>
      rooms.board(2, { x, y: 2.86, w, h: 0.36, side: 1, frame: gilt }, (pen, pw, h) => {
        pen.fill("#2f2d1f", 0, 0, pw, h);
        pen.text(pen.say(en, ar), pw / 2, h * 0.7, h * 0.52, "#ffe6ad", { center: true, width: pw * 0.92 });
      });
    label(11.25, "Signed key: JWT", "مفتاح موقّع: JWT", 1.75);
    label(9.35, "Session", "الجلسة");
    label(8.0, "History", "السجل", 1.1);
  }

  // Top floor: the project's own two screens, and the report ---------------------
  const sheets: THREE.Mesh[] = [];
  {
    const kit = new Kit();
    const y = floorY(3);
    const screen = (src: string, x: number, h: number, ratio: number, up: number) => {
      const w = h * ratio;
      const { material } = picture(own, publicFile(src), 0.82);
      kit.box(paint.flat("#15181c", 0.25, 0.4), [w + 0.1, h + 0.1, 0.09], [x, y + up, -9.62], 0.03);
      rooms.hang(3, material, w, h, x, up, -1, 0.185);
    };
    screen("/work/interview-agent-interview.webp", 9.3, 1.5, 1600 / 680, 2.3);
    screen("/work/interview-agent-dashboard.webp", 12.02, 1.5, 608 / 587, 2.3);
    // The printer: a report to take home.
    kit.box(walnut, [1.5, 0.78, 0.7], [11.85, y + 0.39, -9.2], 0.02);
    kit.box(paint.flat("#d8dce0", 0.5), [0.86, 0.34, 0.52], [11.85, y + 0.95, -9.25], 0.05);
    kit.box(iron, [0.5, 0.03, 0.03], [11.85, y + 0.98, -8.985]);
    kit.box(paint.flat("#b9c0c6", 0.5), [0.56, 0.02, 0.34], [11.85, y + 0.82, -8.82], 0, [0.12, 0, 0]);
    kit.ball(paint.glow("#7ee08a", 1.6), 0.018, [12.18, y + 1.03, -8.985]);
    kit.box(oak, [2.9, 0.06, 0.6], [9.1, y + 0.75, -9.35], 0.02);
    for (const e of [-1, 1]) kit.box(walnut, [0.07, 0.74, 0.5], [9.1 + e * 1.3, y + 0.37, -9.35], 0.01);
    chair(kit, rooms, 3, 9.1, -8.3, Math.PI);
    rug(kit, paint, 3, 10, -7.2, 4.6, 2.2, ["#2f3f56", "#c9a86a", "#7a4636"]);
    plant(kit, paint, [13.2, y, -9.1], random);
    rooms.build(3, kit);
    const page = rooms.signs.card(300, 420, (c, w, h, say, rtl) => {
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#c9452f";
      c.fillRect(rtl ? w - 96 : 24, 24, 72, 38);
      c.fillStyle = "#ffffff";
      c.font = `700 26px ${tools.font}`;
      c.textAlign = "center";
      c.fillText("PDF", rtl ? w - 60 : 60, 53);
      c.fillStyle = "#1f3a56";
      c.font = `600 36px ${tools.font}`;
      c.textAlign = rtl ? "right" : "left";
      c.fillText(say("Report", "التقرير"), rtl ? w - 24 : 24, 116);
      for (let k = 0; k < 9; k++) {
        c.fillStyle = "#c4ccd4";
        const wide = [250, 220, 240, 150][k % 4];
        c.fillRect(rtl ? w - 24 - wide : 24, 146 + k * 28, wide, 11);
      }
    }, 0.86);
    for (let k = 0; k < 2; k++) {
      const sheet = rooms.part(3, new THREE.PlaneGeometry(0.42, 0.59), page, [11.85, y + 0.9, -8.7]);
      sheets.push(sheet);
    }
  }

  // Motion -----------------------------------------------------------------------
  const wake = {
    data: new Waking("interview-data", 3.4),
    ai: new Waking("interview-ai", 7.5),
    gate: new Waking("interview-service", 5),
    report: new Waking("interview-interface", 4.5),
  };

  return {
    group: rooms.group,
    reveal: rooms.reveal,
    speak: (language) => rooms.signs.speak(language),
    update(time, dt, stop, liftY, still) {
      rooms.ride(liftY);
      const at = still ? 0.6 : time;

      if (rooms.levels[0].visible) {
        const t = wake.data.step(stop, dt, still);
        drawers[0].position.z = -1.01 - between(t, 0, 0.35) * 0.46;
        strings.forEach((string, i) => {
          string.scale.y = Math.max(0.001, (string.userData.length as number) * between(t, 0.3 + i * 0.12, 0.48 + i * 0.12));
        });
      }

      if (rooms.levels[1].visible) {
        // Answer well, and the next one is harder; slip once, and it eases off.
        const t = wake.ai.step(stop, dt, still);
        const steps = [2, 3, 4, 3, 4];
        const lit = Math.min(4, Math.floor(t * 5));
        lamps.forEach((lamp, i) => {
          const on = between(t, i * 0.2, i * 0.2 + 0.06);
          lamp.emissiveIntensity = 0.05 + on * (i === lit && !still ? 2.6 + Math.sin(at * 5) * 0.5 : 1.8);
        });
        const from = lit === 0 ? 1 : steps[lit - 1];
        const level = THREE.MathUtils.lerp(from, steps[lit], t === 0 ? 0 : ease((t * 5 - lit) * 2.4));
        needle.rotation.z = Math.PI / 2 - ((level - 0.5) * Math.PI) / 5 + (still ? 0 : Math.sin(at * 7) * 0.012);
      }

      if (rooms.levels[2].visible) {
        const t = wake.gate.step(stop, dt, still);
        key.rotation.y = at * 0.9;
        key.position.y = floorY(2) + 2.05 - between(t, 0.2, 0.4) * 0.18 + Math.sin(at * 1.3) * 0.02;
        // The arm swings once the key has been shown.
        arms.rotation.y = -between(t, 0.42, 0.7) * 1.15 + between(t, 0.85, 1) * 1.15;
        const run = still ? 0.4 : (at / 14) % 1;
        sand[0].scale.set(Math.cbrt(1 - run), Math.max(0.01, 0.36 * Math.cbrt(1 - run)), Math.cbrt(1 - run));
        sand[1].scale.set(Math.cbrt(run + 0.02), Math.max(0.01, 0.3 * Math.cbrt(run + 0.02)), Math.cbrt(run + 0.02));
        stream.visible = run < 0.97;
      }

      if (rooms.levels[3].visible) {
        const t = wake.report.step(stop, dt, still);
        sheets.forEach((sheet, i) => {
          const out = between(t, 0.15 + i * 0.4, 0.5 + i * 0.4);
          const y = floorY(3);
          sheet.visible = out > 0.02;
          sheet.position.set(11.85 + i * 0.05, y + 0.965 - out * 0.1 + i * 0.012, -9.2 + out * 0.42);
          sheet.rotation.set(-Math.PI / 2 + 0.35 + out * 0.2, 0, i * 0.06);
        });
      }
    },
  };
}
