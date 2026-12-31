/**
 * The Sales Assistant, as the lighthouse on the water.
 *
 * The client's own files at the bottom, drafts above them, a room of lamps
 * for the tests, three gates to going live, and at the top a light that only
 * comes on when a person says yes. The client is never named.
 */

import * as THREE from "three";
import { Kit, painted, seeded } from "./kit";
import {
  atDoor, between, chair, createRooms, ease, floorY, INNER, LIFT, onLeft, onRight, plant, shelves, Waking,
  type Interior, type Marks, type Tools,
} from "./rooms";
import { FRONT, PAVEMENT, signBoard } from "./street";

export const towerMarks: Marks = {
  "tower-door": {
    ...atDoor, eye: [-3.4, 1.7, -2.4], frame: { from: [5.8, 0.1, -8.8], to: [5.8, 5.6, -1.4] },
    tall: { guide: [4.85, -6.75], eye: [-3.8, 1.7, -3.7], frame: { from: [5.8, 0.1, -7.1], to: [5.8, 6.4, -2.95] } },
  },
  "tower-knowledge": onRight([11.0, 1.3, -1.9], { frame: { from: [7.5, 0.1, -1.2], to: [12.4, 3.3, -1.2] } }),
  "tower-drafting": onLeft([8.8, 2.0, -9.4], { frame: { from: [7.6, 0.1, -9.3], to: [12.6, 3.35, -9.3] } }),
  "tower-evaluation": onRight([11.4, 1.9, -0.6], { frame: { from: [7.5, 0.3, -0.7], to: [12.4, 3.35, -0.7] } }),
  "tower-releases": onLeft([8.4, 1.6, -9.0], { frame: { from: [7.6, 0.1, -9.0], to: [12.75, 3.3, -9.0] } }),
  "tower-review": onRight([11.6, 1.1, -3.6], {
    guide: [12.7, -4.4], eye: [9.2, 1.8, -8.9], frame: { from: [8.2, 0.1, -3.2], to: [12.1, 3.4, -3.2] },
    tall: { guide: [12.3, -3.4], eye: [9.7, 1.8, -9.2], frame: { from: [8.4, 0.1, -3.2], to: [12.0, 3.3, -3.2] } },
  }),
  goodnight: {
    guide: [7.5, -3.5], shows: null, eye: [10.6, 1.8, -4.7],
    frame: { from: [-60, -14, -18], to: [-60, 8, 0] },
    tall: { guide: [7.6, -4.15], eye: [11.0, 1.8, -5.1], frame: { from: [-60, -12, -13], to: [-60, 6, 0] } },
  },
};

const TESTS = { across: 56, up: 25 } as const;
const QUESTIONS = 30;

export function createTower(tools: Tools, name: string): Interior {
  const { own, paint, font } = tools;
  const rooms = createRooms(tools, {
    walls: ["#6f7f92", "#a08a68", "#3b4364", "#7f7468", "#6f7f92"],
    dado: ["#3a4658", "#5d4a2c", "#23293f", "#463f37", "#2f3a4d"], front: true, lantern: true,
  });
  const { walnut, oak, brass, gilt, iron, cream, trim } = rooms.palette;
  const random = seeded(113);

  outside();

  // Ground floor: files, and a catalog as big as a table ---------------------------------
  const leaf = new THREE.Group();
  {
    const kit = new Kit();
    const y = floorY(0);
    const binders = ["#35506e", "#8a4a35", "#54684a", "#c08a3a", "#5d5470"].map((c) => paint.flat(c, 0.7));
    for (let k = 0; k < 2; k++) {
      const x = 11.45 - k * 2.45;
      kit.box(walnut, [2.36, 2.5, 0.05], [x, y + 1.25, -0.29]);
      for (const e of [-1, 1]) kit.box(walnut, [0.06, 2.5, 0.36], [x + e * 1.18, y + 1.25, -0.44], 0.01);
      for (let r = 0; r <= 4; r++) kit.box(oak, [2.36, 0.05, 0.36], [x, y + 0.08 + r * 0.6, -0.44], 0.01);
      for (let r = 0; r < 4; r++) for (let b = 0; b < 17; b++) {
        if (random() < 0.07) continue;
        const bx = x - 1.08 + b * 0.135;
        kit.box(binders[(r + k * 2) % 5], [0.115, 0.44, 0.28], [bx, y + 0.33 + r * 0.6, -0.45], 0.008);
        kit.box(cream, [0.07, 0.14, 0.006], [bx, y + 0.4 + r * 0.6, -0.594]);
      }
    }
    // The catalog, open on a table of its own.
    kit.box(walnut, [2.5, 0.72, 1.0], [10.1, y + 0.36, -2.15], 0.03);
    kit.box(paint.flat("#4a2f28", 0.8), [2.1, 0.05, 0.98], [10.1, y + 0.76, -2.15], 0.01);
    for (const e of [-1, 1]) {
      // Hundreds of sheets a side, fanned a little at the edge.
      for (let k = 0; k < 14; k++) kit.box(k % 4 ? cream : paint.flat("#dccfae", 0.9), [0.94 - k * 0.006, 0.013, 0.86], [10.1 + e * (0.5 - k * 0.004), y + 0.792 + k * 0.0135, -2.15], 0, [0, 0, e * 0.03]);
      for (let r = 0; r < 9; r++) kit.box(paint.flat("#8d8470", 0.9), [r % 4 === 3 ? 0.44 : 0.7, 0.003, 0.022], [10.1 + e * 0.5, y + 0.995, -2.42 + r * 0.066], 0, [0, 0, e * 0.03]);
    }
    kit.box(paint.flat("#a83a32", 0.7), [0.05, 0.004, 1.0], [10.1, y + 0.985, -2.2]);
    plant(kit, paint, [13.1, y, -0.95], random);
    for (const x of [8.2, 10.6]) shelves(kit, rooms, 0, x, -1, 2.3, { colors: binders, random, rows: 5, gap: 0.1 });
    rooms.build(0, kit);
    const page = rooms.part(0, new THREE.PlaneGeometry(0.93, 0.85), own(new THREE.MeshStandardMaterial({ color: "#efe4c8", roughness: 0.9, side: THREE.DoubleSide })), [0, 0, 0]);
    page.removeFromParent();
    page.rotation.x = -Math.PI / 2;
    page.position.x = 0.47;
    leaf.add(page);
    leaf.position.set(10.1, y + 0.99, -2.15);
    rooms.levels[0].add(leaf);
    rooms.board(0, { x: 10.2, y: 2.95, w: 3.9, h: 0.52, side: 1 }, (pen, w, h) => {
      pen.fill("#17202e", 0, 0, w, h);
      pen.text(pen.say("The client's own files, and a catalog of ~1,000 pages", "ملفات العميل نفسها، وكتالوج حوالي 1,000 صفحة"), w / 2, h * 0.67, h * 0.42, "#ffe6ad", { center: true, width: w * 0.94 });
    });
  }

  // First floor: a draft, with a flag on what has no source ----------------------------------
  const flag = new THREE.Group();
  const meter = new THREE.Group();
  const written: THREE.Mesh[] = [];
  {
    const kit = new Kit();
    const y = floorY(1);
    kit.box(walnut, [3.4, 0.78, 0.8], [9.6, y + 0.39, -9.2], 0.03);
    kit.box(oak, [3.55, 0.05, 0.92], [9.6, y + 0.8, -9.2], 0.02);
    // The letter on its easel.
    kit.box(oak, [2.5, 0.06, 0.2], [9.3, y + 0.86, -9.28], 0.01);
    kit.box(walnut, [2.56, 1.86, 0.05], [9.3, y + 1.85, -9.5], 0.02);
    // Pen, ink, a pile of drafts.
    kit.cylinder(iron, 0.06, 0.07, 0.09, [10.95, y + 0.87, -9.0], 16);
    kit.cylinder(brass, 0.008, 0.012, 0.32, [10.97, y + 1.03, -9.0], 8, [0, 0, -0.35]);
    for (let p = 0; p < 6; p++) kit.box(cream, [0.24, 0.01, 0.33], [8.2, y + 0.835 + p * 0.011, -9.0], 0, [0, p * 0.07 - 0.2, 0]);
    // The meter's case.
    kit.box(walnut, [1.3, 1.5, 0.3], [12.0, y + 1.5, -9.5], 0.05);
    kit.box(walnut, [1.0, 0.76, 0.4], [12.0, y + 0.38, -9.45], 0.03);
    kit.cylinder(brass, 0.05, 0.05, 0.12, [12.0, y + 2.28, -9.5], 16);
    chair(kit, rooms, 1, 9.3, -8.35, Math.PI);
    for (const x of [8.2, 10.6]) shelves(kit, rooms, 1, x, 1, 2.3, { colors: ["#35506e", "#8a4a35", "#c08a3a"].map((c) => paint.flat(c, 0.7)), random, rows: 4, gap: 0.3 });
    rooms.build(1, kit);
    rooms.board(1, { x: 9.3, y: 1.86, w: 2.44, h: 1.74, side: -1, off: 0.28, frame: null }, (pen, w, h) => {
      pen.fill("#fdfaf0", 0, 0, w, h);
      pen.text(pen.say("Draft reply", "مسودة رد"), pen.rtl ? w * 0.94 : w * 0.06, h * 0.14, h * 0.095, "#23303a");
      const tag = w * 0.24;
      pen.fill("#e6eef3", pen.rtl ? w * 0.06 : w * 0.94 - tag, h * 0.055, tag, h * 0.115, 10);
      pen.text(pen.say("Not sent", "ما اتبعتش"), (pen.rtl ? w * 0.06 : w * 0.94 - tag) + tag / 2, h * 0.135, h * 0.06, "#35586a", { center: true, width: tag * 0.86 });
    });
    [0.96, 0.9, 0.55, 0.94, 0.82, 0.4].forEach((share, k) => {
      const line = rooms.part(1, new THREE.PlaneGeometry(1, 0.052), paint.flat("#8b949b", 0.9), [9.3, y + 2.32 - k * 0.2, -9.462]);
      line.userData.wide = 2.14 * share;
      written.push(line);
    });
    // A figure with no source behind it.
    const pole = new Kit();
    pole.cylinder(brass, 0.012, 0.012, 0.62, [0, 0.31, 0], 8);
    pole.ball(brass, 0.025, [0, 0.63, 0]);
    pole.box(paint.flat("#d5352b", 0.8), [0.38, 0.24, 0.012], [0.2, 0.48, 0], 0.004);
    pole.build(flag, true);
    flag.position.set(9.3, y + 1.69, -9.42);
    rooms.levels[1].add(flag);
    rooms.board(1, { x: 12.0, y: 1.65, w: 1.1, h: 0.98, side: -1, off: 0.41, frame: gilt }, (pen, w, h) => {
      const { c } = pen;
      pen.fill("#f4ead2", 0, 0, w, h);
      const [cx, cy, reach] = [w / 2, h * 0.62, h * 0.42];
      c.lineWidth = h * 0.05;
      c.strokeStyle = "#cdbf9d";
      c.beginPath();
      c.arc(cx, cy, reach, Math.PI, Math.PI * 2);
      c.stroke();
      // From 0 to 20 cents: the part a draft costs is marked.
      c.strokeStyle = "#5e9b62";
      c.lineWidth = h * 0.09;
      c.beginPath();
      c.arc(cx, cy, reach, Math.PI * 1.5, Math.PI * 1.65);
      c.stroke();
      pen.text(pen.say("10–13¢ a draft", "10–13 سنت للمسودة"), w / 2, h * 0.81, h * 0.115, "#2b2622", { center: true, width: w * 0.9 });
      pen.text(pen.say("US cents", "سنت أمريكي"), w / 2, h * 0.94, h * 0.075, "#7a6a4a", { center: true, weight: 500 });
    });
    const needle = new Kit();
    needle.box(paint.flat("#c9452f", 0.6), [0.018, 0.36, 0.01], [0, 0.17, 0]);
    needle.cylinder(brass, 0.035, 0.035, 0.03, [0, 0, 0], 16, [Math.PI / 2, 0, 0]);
    needle.build(meter);
    meter.position.set(12.0, y + 1.65 - 0.98 * 0.12, -9.31);
    rooms.levels[1].add(meter);
    rooms.board(1, { x: 9.3, y: 3.08, w: 2.9, h: 0.38, side: -1 }, (pen, w, h) => {
      pen.fill("#2b2112", 0, 0, w, h);
      pen.text(pen.say("No source? A person checks it.", "من غير مصدر؟ إنسان يراجعه."), w / 2, h * 0.69, h * 0.54, "#ffb9a8", { center: true, width: w * 0.92 });
    });
  }

  // Second floor: a lamp for every test ------------------------------------------------------
  const count = TESTS.across * TESTS.up;
  const tests = rooms.many(2, new THREE.SphereGeometry(0.026, 8, 6), own(new THREE.MeshBasicMaterial()), count);
  const cards: THREE.Mesh[] = [];
  {
    const kit = new Kit();
    const y = floorY(2);
    kit.box(walnut, [4.76, 2.02, 0.08], [10, y + 1.98, -0.3], 0.03);
    kit.box(paint.flat("#12162a", 0.8), [4.62, 1.88, 0.03], [10, y + 1.98, -0.35]);
    kit.box(walnut, [4.76, 0.5, 0.5], [10, y + 0.42, -0.55], 0.03);
    for (let k = 0; k < 4; k++) chair(kit, rooms, 2, 8 + k * 1.2, -9.2, 0);
    kit.box(iron, [0.05, 2.6, 0.05], [12.75, y + 1.3, -0.5]);
    for (let k = 0; k < 9; k++) kit.box(iron, [0.42, 0.04, 0.05], [12.95, y + 0.25 + k * 0.28, -0.5]);
    kit.box(iron, [0.05, 2.6, 0.05], [13.15, y + 1.3, -0.5]);
    rooms.build(2, kit);
    for (let k = 0; k < QUESTIONS; k++) {
      const card = rooms.part(2, new THREE.BoxGeometry(0.125, 0.18, 0.012), cream, [12.2 - k * 0.152, y + 0.76, -0.6]);
      card.rotation.x = 0.16;
      cards.push(card);
    }
    rooms.board(2, { x: 10, y: 3.2, w: 4.2, h: 0.36, side: 1 }, (pen, w, h) => {
      pen.fill("#12162a", 0, 0, w, h);
      pen.text(pen.say("~1,400 automated tests, and an exam of 30 questions", "حوالي 1,400 اختبار أوتوماتيك، وامتحان من 30 سؤال"), w / 2, h * 0.69, h * 0.54, "#ffe6ad", { center: true, width: w * 0.95 });
    });
    const matrix = new THREE.Matrix4();
    const off = new THREE.Color("#2a2f48");
    for (let i = 0; i < count; i++) {
      matrix.setPosition(12.24 - (i % TESTS.across) * (4.48 / (TESTS.across - 1)), y + 2.86 - Math.floor(i / TESTS.across) * (1.76 / (TESTS.up - 1)), -0.38);
      tests.setMatrixAt(i, matrix);
      tests.setColorAt(i, off);
    }
  }

  // Third floor: three gates, six releases, a copy every day --------------------------------------
  const wings: THREE.Group[][] = [];
  const reels: THREE.Mesh[] = [];
  let approval: THREE.Mesh;
  {
    const kit = new Kit();
    const y = floorY(3);
    const names = [["Locked", "مقفول"], ["1-week trial", "تجربة أسبوع"], ["Live", "التشغيل"]] as const;
    const tones = ["#8a3a32", "#c08a3a", "#4f8a5b"] as const;
    names.forEach(([en, ar], g) => {
      const x = 8.35 + g * 1.32;
      for (const e of [-1, 1]) {
        kit.box(trim, [0.16, 2.05, 0.3], [x + e * 0.56, y + 1.02, -9.2], 0.02);
        kit.ball(brass, 0.075, [x + e * 0.56, y + 2.12, -9.2]);
      }
      const pair: THREE.Group[] = [];
      for (const e of [-1, 1]) {
        const wing = new THREE.Group();
        const bars = new Kit();
        const tone = paint.flat(tones[g], 0.5, 0.3);
        for (let k = 0; k < 4; k++) bars.cylinder(tone, 0.018, 0.018, 1.6, [-e * (0.07 + k * 0.115), 0.92, 0], 8);
        for (const h of [0.22, 1.1, 1.68]) bars.box(tone, [0.46, 0.05, 0.04], [-e * 0.24, h, 0], 0.01);
        bars.build(wing, true);
        wing.position.set(x + e * 0.48, y, -9.2);
        rooms.levels[3].add(wing);
        pair.push(wing);
      }
      wings.push(pair);
      rooms.board(3, { x, y: 2.58, w: 1.2, h: 0.42, side: -1, frame: gilt }, (pen, w, h) => {
        pen.fill(tones[g], 0, 0, w, h);
        pen.text(pen.say(en, ar), w / 2, h * 0.69, h * 0.46, "#ffffff", { center: true, width: w * 0.9 });
      });
    });
    // The padlock on the first.
    kit.box(brass, [0.24, 0.2, 0.08], [8.35, y + 1.02, -9.12], 0.02);
    kit.add(iron, new THREE.TorusGeometry(0.075, 0.018, 8, 20, Math.PI), [8.35, y + 1.12, -9.12]);
    // Six crates, numbered as they shipped.
    for (let k = 0; k < 6; k++) {
      const [cx, cy] = [12.05 + (k % 2) * 0.52, y + 0.24 + Math.floor(k / 2) * 0.47];
      kit.box(oak, [0.48, 0.45, 0.45], [cx, cy, -9.3], 0.02);
      const face = rooms.signs.card(120, 120, (c, w, h) => {
        c.fillStyle = "#e8d3a6";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#4a3320";
        c.font = `700 84px ${font}`;
        c.textAlign = "center";
        c.fillText(String(k + 1), w / 2, 90);
      });
      rooms.part(3, new THREE.PlaneGeometry(0.28, 0.28), face, [cx, cy, -9.07]);
    }
    // Tape reels: a copy of everything, every day.
    kit.box(walnut, [1.2, 0.06, 0.3], [12.3, y + 2.0, -9.55], 0.01);
    for (let k = 0; k < 3; k++) {
      const reel = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 6).rotateX(Math.PI / 2);
      reels.push(rooms.part(3, reel, paint.flat(["#35506e", "#8a4a35", "#54684a"][k], 0.6), [11.93 + k * 0.37, y + 2.2, -9.52]));
    }
    for (let k = 0; k < 4; k++) chair(kit, rooms, 3, 8 + k * 1.2, -0.8, Math.PI);
    rooms.build(3, kit);
    const label = (x: number, h: number, w: number, en: string, ar: string) =>
      rooms.board(3, { x, y: h, w, h: 0.26, side: -1, frame: null }, (pen, pw, ph) => {
        pen.fill("#f4ead2", 0, 0, pw, ph, 8);
        pen.text(pen.say(en, ar), pw / 2, ph * 0.72, ph * 0.56, "#3a2f22", { center: true, width: pw * 0.92 });
      });
    label(12.3, 1.74, 1.1, "6 releases", "6 إصدارات");
    label(12.3, 2.58, 1.3, "Daily backup", "نسخة كل يوم");
    // What the last gate waits for.
    const paper = rooms.signs.card(420, 300, (c, w, h, say) => {
      c.fillStyle = "#fdfaf0";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#4f8a5b";
      c.lineWidth = 12;
      c.strokeRect(16, 16, w - 32, h - 32);
      c.fillStyle = "#2f6a3f";
      c.textAlign = "center";
      c.font = `700 56px ${font}`;
      c.fillText(say("Approved", "موافق"), w / 2, 140, w - 60);
      c.font = `500 40px ${font}`;
      c.fillText(say("in writing", "كتابةً"), w / 2, 212);
    }, 0.84);
    approval = rooms.part(3, new THREE.PlaneGeometry(0.56, 0.4), paper, [10.99, y + 1.2, -8.98]);
  }

  // Top: the light, and the hand that turns it on ---------------------------------------------------
  const flame = own(new THREE.MeshStandardMaterial({ color: "#8a7a58", emissive: "#ffdf9e", emissiveIntensity: 0.05 }));
  const lens = new THREE.Group();
  const stamp = new THREE.Group();
  const beams: THREE.MeshBasicMaterial[] = [];
  let seal: THREE.Mesh;
  {
    const kit = new Kit();
    const y = floorY(4);
    const [lx, lz] = [9.4, -3.1];
    kit.cylinder(walnut, 0.62, 0.74, 0.5, [lx, y + 0.25, lz], 40);
    kit.cylinder(brass, 0.66, 0.66, 0.05, [lx, y + 0.52, lz], 40);
    kit.cylinder(brass, 0.12, 0.2, 0.4, [lx, y + 0.72, lz], 20);
    const crystal = own(new THREE.MeshStandardMaterial({ color: "#dff0f4", roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.24, depthWrite: false }));
    const optic = new Kit();
    for (let k = 0; k < 7; k++) {
      const h = (k - 3) * 0.24;
      optic.cylinder(crystal, 0.66 - Math.abs(k - 3) * 0.075, 0.66 - Math.abs(k - 3) * 0.075, 0.2, [0, h, 0], 24);
      optic.add(brass, new THREE.TorusGeometry(0.67 - Math.abs(k - 3) * 0.075, 0.014, 8, 48), [0, h + 0.12, 0], [Math.PI / 2, 0, 0]);
    }
    for (let k = 0; k < 6; k++) optic.cylinder(brass, 0.016, 0.016, 0.98, [Math.cos(k * 1.047) * 0.675, 0.06, Math.sin(k * 1.047) * 0.675], 8);
    for (const e of [-1, 1]) optic.cylinder(brass, e > 0 ? 0.12 : 0.44, e > 0 ? 0.44 : 0.3, 0.1, [0, e * 0.86 + 0.05, 0], 32);
    optic.build(lens);
    lens.position.set(lx, y + 1.86, lz);
    rooms.levels[4].add(lens);
    rooms.part(4, new THREE.SphereGeometry(0.2, 24, 18), flame, [lx, y + 1.86, lz]);
    const ray = own(painted(256, 32, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.12, "rgba(255,255,255,0.8)");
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
    for (const e of [0, Math.PI]) {
      const light = own(new THREE.MeshBasicMaterial({ map: ray, color: "#ffdca0", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      const beam = new THREE.Mesh(own(new THREE.PlaneGeometry(16, 1.6).translate(8.6, 0, 0)), light);
      beam.rotation.y = e;
      lens.add(beam);
      beams.push(light);
    }
    // The desk where somebody decides.
    kit.box(oak, [1.5, 0.06, 0.9], [11.45, y + 0.78, -3.2], 0.02);
    for (const ex of [-1, 1]) for (const ez of [-1, 1]) kit.box(walnut, [0.07, 0.76, 0.07], [11.45 + ex * 0.66, y + 0.38, -3.2 + ez * 0.36], 0.01);
    kit.cylinder(paint.flat("#a83a32", 0.7), 0.14, 0.14, 0.03, [11.95, y + 0.83, -3.0], 24);
    chair(kit, rooms, 4, 11.5, -2.35, Math.PI);
    rooms.build(4, kit);
    const reply = rooms.signs.card(560, 400, (c, w, h, say, rtl) => {
      c.fillStyle = "#fdfaf0";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#23303a";
      c.textAlign = rtl ? "right" : "left";
      c.font = `600 50px ${font}`;
      c.fillText(say("Draft reply", "مسودة رد"), rtl ? w - 36 : 36, 74);
      c.fillStyle = "#c3cace";
      for (let k = 0; k < 6; k++) {
        const wide = [480, 450, 470, 300, 460, 210][k];
        c.fillRect(rtl ? w - 36 - wide : 36, 112 + k * 44, wide, 16);
      }
    }, 0.84);
    const sheet = rooms.part(4, new THREE.PlaneGeometry(0.72, 0.52), reply, [11.3, y + 0.825, -3.32]);
    sheet.rotation.set(-Math.PI / 2, 0, Math.PI);
    const mark = rooms.signs.card(260, 150, (c, w, h, say) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = "#fdfaf0";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#2f7a45";
      c.lineWidth = 10;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = "#2f7a45";
      c.textAlign = "center";
      c.font = `700 70px ${font}`;
      c.fillText(say("Yes", "موافق"), w / 2, 100, w - 40);
    }, 0.84);
    seal = rooms.part(4, new THREE.PlaneGeometry(0.28, 0.16), mark, [11.12, y + 0.829, -3.42]);
    seal.rotation.set(-Math.PI / 2, 0, Math.PI - 0.12);
    const parts = new Kit();
    parts.cylinder(walnut, 0.03, 0.045, 0.16, [0, 0.13, 0], 16);
    parts.ball(walnut, 0.05, [0, 0.24, 0]);
    parts.box(brass, [0.24, 0.05, 0.13], [0, 0.03, 0], 0.01);
    parts.build(stamp, true);
    rooms.levels[4].add(stamp);
  }

  // Motion --------------------------------------------------------------------------------------------
  const wake = {
    draft: new Waking("tower-drafting", 6),
    tests: new Waking("tower-evaluation", 5),
    gates: new Waking("tower-releases", 7),
    light: new Waking("tower-review", 5),
  };
  const lampOff = new THREE.Color("#2a2f48");
  const lampOn = new THREE.Color("#ffb03a").multiplyScalar(1.05);
  const lampNew = new THREE.Color("#fff0c4").multiplyScalar(2);
  const tint = new THREE.Color();
  let rtl = tools.language === "ar";
  let approved = false;

  return {
    group: rooms.group,
    reveal: rooms.reveal,
    speak(language) {
      rtl = language === "ar";
      rooms.signs.speak(language);
    },
    mood: (level) => (level === 2 ? 0.62 : level === 4 ? 0.7 : 1),
    update(time, dt, stop, liftY, still) {
      rooms.ride(liftY);
      const at = still ? 0.5 : time;

      if (rooms.levels[0].visible) {
        // A page turns, rests, and the next one turns.
        leaf.rotation.z = still ? 0.5 : ease(((at / 2.4) % 1) * 1.7) * Math.PI;
      }
      if (rooms.levels[1].visible) {
        const t = wake.draft.step(stop, dt, still);
        written.forEach((line, k) => {
          const grown = Math.max(0.001, between(t, k * 0.09, k * 0.09 + 0.1));
          const wide = (line.userData.wide as number) * grown;
          line.scale.x = wide;
          line.position.x = 9.3 + (rtl ? 1 : -1) * (1.07 - wide / 2);
        });
        // The flag goes up on the short third line, where its figure is.
        const up = between(t, 0.6, 0.72);
        flag.position.x = 9.3 + (rtl ? 1 : -1) * (1.07 - 2.14 * 0.55 - 0.12);
        flag.scale.set(rtl ? -1 : 1, Math.max(0.001, up), 1);
        flag.rotation.z = up === 1 ? Math.sin(at * 2.4) * 0.035 : 0;
        // Eleven and a half cents, the middle of what a draft costs.
        const share = (11.5 / 20) * between(t, 0.05, 0.7);
        meter.rotation.z = Math.PI / 2 - share * Math.PI + (t > 0.7 && !still ? Math.sin(at * 1.7) * 0.03 : 0);
      }
      if (rooms.levels[2].visible) {
        const t = wake.tests.step(stop, dt, still);
        const front = t * (TESTS.across + TESTS.up + 6);
        for (let i = 0; i < count; i++) {
          // Lit in a wave from one corner, as if somebody ran past with a match.
          const age = front - ((i % TESTS.across) + Math.floor(i / TESTS.across));
          if (age <= 0) tint.copy(lampOff);
          else if (age < 4) tint.lerpColors(lampNew, lampOn, age / 4);
          else tint.copy(lampOn).multiplyScalar(0.86 + Math.sin(at * 1.3 + i * 1.7) * 0.14);
          tests.setColorAt(i, tint);
        }
        if (tests.instanceColor) tests.instanceColor.needsUpdate = true;
        cards.forEach((card, k) => {
          card.position.y = floorY(2) + 0.76 + Math.max(0, Math.sin(at * 2.2 - k * 0.42)) * 0.05 * t;
        });
      }
      if (rooms.levels[3].visible) {
        const t = wake.gates.step(stop, dt, still);
        const open = [0, 0.95 * between(t, 0.3, 0.5), 1.45 * between(t, 0.75, 0.95)];
        // The first stays shut, and only gives a rattle.
        const rattle = t > 0.05 && t < 0.18 ? Math.sin(at * 40) * 0.02 : 0;
        wings.forEach(([left, right], g) => {
          left.rotation.y = -open[g] - (g ? 0 : rattle);
          right.rotation.y = open[g] + (g ? 0 : rattle);
        });
        approval.visible = t > 0.56;
        approval.scale.setScalar(Math.max(0.001, between(t, 0.56, 0.66)));
        approval.position.y = floorY(3) + 1.2 + between(t, 0.72, 0.9) * 0.62;
        reels.forEach((reel) => {
          reel.rotation.z = -at * 0.8;
        });
      }
      if (rooms.levels[4].visible) {
        if (stop === "goodnight") approved = true;
        else if (stop !== "" && stop !== "tower-review") approved = false;
        const t = approved || still ? 1 : wake.light.step(stop, dt, still);
        if (stop === "goodnight") wake.light.value = 1;
        const down = between(t, 0.3, 0.42) - between(t, 0.5, 0.64);
        const over = between(t, 0.1, 0.3) - between(t, 0.6, 0.8);
        const y = floorY(4);
        stamp.position.set(THREE.MathUtils.lerp(11.95, 11.12, over), y + 0.845 + 0.3 * over - 0.3 * down, THREE.MathUtils.lerp(-3.0, -3.42, over));
        seal.visible = t > 0.44;
        const on = between(t, 0.72, 0.95);
        flame.emissiveIntensity = 0.05 + on * 5;
        // By the window the beam goes right past the visitor, so it stays faint there.
        for (const beam of beams) beam.opacity = on * (stop === "goodnight" ? 0.07 : 0.2);
        lens.rotation.y = at * 0.32 * (still ? 0 : 1);
      }
    },
  };

  /** The rock, the causeway and the front of the tower, seen from the water's side. */
  function outside(): void {
    const kit = new Kit();
    const front = new THREE.Group();
    const stone = paint.wall("#a89f9c");
    const edge = paint.wall("#cfc6bc");
    const slab = paint.wall("#8f8a84");
    const lit = paint.glow("#ffc878", 1.1);
    const wide = INNER.z1 - INNER.z0 + 0.5;
    const top = floorY(4) + 0.6;
    // Four storeys of stone with a door in it, narrow windows above.
    kit.wall(stone, FRONT + 0.15, 0.3, [LIFT.z - wide / 2, LIFT.z + wide / 2], [0, top], [{ at: LIFT.z, width: 1.7, bottom: 0, top: PAVEMENT + 2.4 }]);
    for (const e of [-1, 1]) {
      kit.box(stone, [10.2, top, 0.3], [FRONT + 5.1, top / 2, LIFT.z + (e * wide) / 2]);
      kit.box(edge, [0.5, top, 0.55], [FRONT + 0.05, top / 2, LIFT.z + e * (wide / 2 - 0.2)], 0.04);
      kit.box(edge, [0.34, 2.45, 0.24], [FRONT - 0.02, PAVEMENT + 1.2, LIFT.z + e * 0.97], 0.03);
      for (const h of [1.6, 6.0, 9.9, 13.8]) {
        kit.box(edge, [0.2, 1.75, 1.05], [FRONT - 0.02, h + 0.7, LIFT.z + e * 2.9], 0.03);
        kit.box(lit, [0.2, 1.45, 0.72], [FRONT - 0.05, h + 0.7, LIFT.z + e * 2.9]);
        kit.box(iron, [0.03, 1.45, 0.05], [FRONT - 0.17, h + 0.7, LIFT.z + e * 2.9]);
      }
    }
    kit.box(edge, [0.4, 0.28, 2.3], [FRONT - 0.04, PAVEMENT + 2.55, LIFT.z], 0.03);
    for (const h of [4.7, 8.6, 12.5]) kit.box(edge, [0.42, 0.2, wide + 0.1], [FRONT + 0.05, h, LIFT.z], 0.04);
    kit.box(edge, [1.0, 0.3, wide + 1.0], [FRONT - 0.1, top - 0.1, LIFT.z], 0.05);
    // The doors, folded back.
    for (const e of [-1, 1]) kit.box(paint.flat("#35506e", 0.65), [0.82, 2.32, 0.07], [FRONT + 0.75, PAVEMENT + 1.17, LIFT.z + e * 0.84], 0.02);
    // The roof of the lantern room.
    kit.box(iron, [SHOP_ROOF, 0.16, wide + 0.5], [INNER.x0 + 4.85, floorY(4) + 3.75, LIFT.z], 0.03);
    kit.add(iron, new THREE.ConeGeometry(6.6, 1.7, 4), [INNER.x0 + 4.85, floorY(4) + 4.65, LIFT.z], [0, Math.PI / 4, 0]);
    kit.ball(brass, 0.32, [INNER.x0 + 4.85, floorY(4) + 5.6, LIFT.z]);
    // Ground: a landing at the door and the way back over the water.
    kit.box(slab, [3.0, 0.5, 13], [FRONT - 0.4, PAVEMENT - 0.25, LIFT.z], 0.04);
    kit.box(edge, [0.2, 0.18, 13], [4.18, PAVEMENT / 2, LIFT.z], 0.03);
    kit.box(slab, [12, 0.5, 13], [-1.9, -0.25, LIFT.z]);
    kit.box(slab, [34, 0.5, 5.4], [-24, -0.25, LIFT.z]);
    for (const e of [-1, 1]) {
      kit.box(edge, [12, 0.72, 0.4], [-1.9, 0.3, LIFT.z + e * 6.5], 0.05);
      kit.box(edge, [34, 0.72, 0.34], [-24, 0.3, LIFT.z + e * 2.7], 0.05);
    }
    kit.box(slab, [13, 3, 14], [FRONT + 6, -1.6, LIFT.z], 0.2);
    const rock = paint.wall("#6c6468");
    for (let k = 0; k < 26; k++) {
      const boulder = new THREE.IcosahedronGeometry(0.7 + random() * 0.9, 0);
      const e = k % 2 ? 1 : -1;
      kit.add(rock, boulder, [-7 + random() * 24, -0.9, LIFT.z + e * (7.0 + random() * 1.6)], [random() * 6, random() * 6, random() * 6]);
    }
    // Two lamps like the ones on the street.
    for (const e of [-1, 1]) {
      kit.cylinder(iron, 0.13, 0.19, 0.5, [3.6, 0.25, LIFT.z + e * 4.7], 10);
      kit.cylinder(iron, 0.045, 0.07, 3.4, [3.6, 2.0, LIFT.z + e * 4.7], 10);
      kit.ball(paint.glow("#ffd9a0", 2.1), 0.2, [3.6, 3.85, LIFT.z + e * 4.7]);
    }
    kit.build(front, true);
    const { mesh, width } = signBoard(own, name, font, 0.62, { ground: "#1c2c44", ink: "#ffe6ad" });
    mesh.position.set(FRONT - 0.2, PAVEMENT + 3.35, LIFT.z);
    mesh.rotation.y = -Math.PI / 2;
    const back = new THREE.Mesh(own(new THREE.BoxGeometry(0.1, 0.74, width + 0.12)), gilt);
    back.position.set(FRONT - 0.13, PAVEMENT + 3.35, LIFT.z);
    front.add(mesh, back);
    rooms.group.add(front);
  }
}

const SHOP_ROOF = INNER.x1 - INNER.x0 + 0.7;
