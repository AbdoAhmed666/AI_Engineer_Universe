/**
 * The Gesture Smart Home: a ring reads a hand, and the house answers.
 *
 * The ring and its six signals, the samples being cleaned, the first try
 * beside the one that worked, a small house that obeys, and the live screen.
 * Moving bars show the idea only; every number is one the project documents.
 */

import * as THREE from "three";
import { Kit, seeded } from "./kit";
import {
  atDoor, between, chair, createRooms, ease, floorY, onLeft, onRight, plant, rug, Waking,
  type Interior, type Marks, type Tools,
} from "./rooms";

export const houseMarks: Marks = {
  "home-door": atDoor,
  "home-sensors": onRight([11.5, 1.9, -1.6], { frame: { from: [7.5, 0.2, -1.4], to: [12.4, 3.3, -1.4] } }),
  "home-data": onLeft([8.6, 1.5, -9.0], { frame: { from: [7.6, 0.2, -9.0], to: [12.7, 3.3, -9.0] } }),
  "home-model": onRight([11.6, 1.8, -1.2], { frame: { from: [7.5, 0.1, -1.2], to: [12.4, 3.35, -1.2] } }),
  "home-service": onLeft([9.0, 1.6, -9.0], { frame: { from: [7.8, 0.1, -9.0], to: [12.4, 3.2, -9.0] } }),
  "home-client": onRight([11.2, 1.9, -0.6], { frame: { from: [7.8, 0.3, -0.6], to: [12.2, 3.3, -0.6] } }),
};

const AXES = 6;
const DOTS = 64;
const TONES = ["#ff7a4a", "#ffc02e", "#7bd05a", "#3fc6d8", "#6f8cff", "#e46bd0"] as const;
const SAMPLES = 90;

export function createHouse(tools: Tools): Interior {
  const { own, paint } = tools;
  const rooms = createRooms(tools, {
    walls: ["#5a5480", "#b98a4e", "#4f7a78", "#a8695c", "#5f6b8c"], dado: ["#342f52", "#6f4d22", "#2a4745", "#613831", "#333c57"], front: true,
  });
  const { walnut, oak, brass, gilt, iron, cream } = rooms.palette;
  const random = seeded(97);
  const gold = paint.flat("#e0a53a", 0.24, 0.85);

  // Ground floor: the ring, and what it feels ---------------------------------------
  const ring = new THREE.Group();
  const waves = rooms.many(0, new THREE.SphereGeometry(0.02, 8, 6), own(new THREE.MeshBasicMaterial()), AXES * DOTS);
  const arcs: THREE.MeshBasicMaterial[] = [];
  {
    const kit = new Kit();
    const y = floorY(0);
    kit.cylinder(walnut, 0.62, 0.7, 0.42, [11.5, y + 0.21, -1.35], 40);
    kit.cylinder(brass, 0.64, 0.64, 0.03, [11.5, y + 0.43, -1.35], 40);
    const parts = new Kit();
    parts.add(gold, new THREE.TorusGeometry(0.62, 0.115, 20, 64), [0, 0, 0]);
    // The little board that sits where a stone would.
    parts.box(paint.flat("#1f5a3c", 0.5), [0.46, 0.09, 0.32], [0, 0.76, 0], 0.02);
    parts.box(iron, [0.2, 0.05, 0.16], [-0.06, 0.82, 0], 0.01);
    parts.box(gilt, [0.08, 0.04, 0.18], [0.15, 0.82, 0]);
    parts.build(ring, true);
    ring.position.set(11.5, y + 1.42, -1.35);
    rooms.levels[0].add(ring);
    // The signal leaving it.
    for (let k = 0; k < 3; k++) {
      const material = own(new THREE.MeshBasicMaterial({ color: new THREE.Color("#9fe4ff").multiplyScalar(1.4), transparent: true, opacity: 0.2, depthWrite: false }));
      const arc = rooms.part(0, new THREE.TorusGeometry(0.2 + k * 0.16, 0.018, 8, 24, Math.PI * 0.6), material, [10.82, y + 2.2, -1.3]);
      arc.rotation.z = Math.PI * 0.7;
      arcs.push(material);
    }
    kit.box(walnut, [2.62, 1.86, 0.06], [8.85, y + 1.72, -0.32], 0.02);
    kit.box(paint.flat("#101a28", 0.7), [2.5, 1.74, 0.03], [8.85, y + 1.72, -0.36]);
    for (let k = 0; k < 3; k++) chair(kit, rooms, 0, 8.2 + k * 1.4, -9.2, 0);
    plant(kit, paint, [13.15, y, -0.9], random);
    rooms.build(0, kit);
    rooms.board(0, { x: 8.85, y: 2.95, w: 2.5, h: 0.42, side: 1 }, (pen, w, h) => {
      pen.fill("#1d1938", 0, 0, w, h);
      pen.text(pen.say("Six axes of movement", "ست محاور حركة"), w / 2, h * 0.69, h * 0.54, "#ffe6ad", { center: true, width: w * 0.92 });
    });
    rooms.board(0, { x: 11.35, y: 2.98, w: 1.7, h: 0.36, side: 1 }, (pen, w, h) => {
      pen.fill("#101a28", 0, 0, w, h);
      pen.text("ESP8266 · WebSocket", w / 2, h * 0.68, h * 0.5, "#9fe4ff", { center: true, width: w * 0.92 });
    });
    for (let a = 0; a < AXES; a++) for (let k = 0; k < DOTS; k++) waves.setColorAt(a * DOTS + k, new THREE.Color(TONES[a]));
  }

  // First floor: uneven samples go in, even ones come out -------------------------------
  const samples = rooms.many(1, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), own(new THREE.MeshStandardMaterial({ roughness: 0.5 })), SAMPLES);
  const nature = Array.from({ length: SAMPLES }, () => ({ height: 0.08 + random() * 0.75, off: (random() - 0.5) * 0.16, dirt: random(), lane: (random() - 0.5) * 0.36 }));
  {
    const kit = new Kit();
    const y = floorY(1);
    kit.box(walnut, [5.0, 0.72, 0.8], [10.15, y + 0.36, -9.1], 0.02);
    kit.box(iron, [5.1, 0.07, 0.7], [10.15, y + 0.77, -9.1], 0.01);
    for (let k = 0; k < 11; k++) kit.cylinder(paint.flat("#8a8f96", 0.3, 0.8), 0.045, 0.045, 0.74, [7.75 + k * 0.48, y + 0.74, -9.1], 12, [Math.PI / 2, 0, 0]);
    // Two gates: one cleans, one sets the scale.
    for (const [x, tone] of [[9.3, "#2f7f8c"], [11.0, "#b5533c"]] as const) {
      const body = paint.flat(tone, 0.5, 0.1);
      for (const e of [-1, 1]) kit.box(body, [0.5, 1.2, 0.14], [x, y + 1.38, -9.1 + e * 0.42], 0.03);
      kit.box(body, [0.56, 0.24, 1.02], [x, y + 2.02, -9.1], 0.05);
      kit.box(brass, [0.58, 0.04, 1.04], [x, y + 1.89, -9.1], 0.01);
      kit.ball(paint.glow("#ffd27a", 1.8), 0.05, [x, y + 2.03, -8.57]);
    }
    kit.box(brass, [1.5, 0.012, 0.012], [12.0, y + 1.24, -8.74]);
    rug(kit, paint, 1, 10, -6.8, 4.4, 2.2, ["#4a3a6a", "#e2c48c", "#7a4636"]);
    rooms.build(1, kit);
    rooms.board(1, { x: 10.15, y: 2.94, w: 3.5, h: 0.62, side: -1 }, (pen, w, h) => {
      pen.fill("#3a2812", 0, 0, w, h);
      pen.text(pen.say("300,000 rows of motion", "300,000 صف حركة"), w / 2, h * 0.5, h * 0.4, "#ffe6ad", { center: true, width: w * 0.92 });
      pen.text(pen.say("after augmentation. Blocks show the idea.", "بعد الـ augmentation. المكعبات للتوضيح."), w / 2, h * 0.83, h * 0.21, "#cdb78d", { center: true, weight: 500, width: w * 0.92 });
    });
    const name = (x: number, en: string, ar: string) => rooms.board(1, { x, y: 2.36, w: 0.98, h: 0.27, side: -1, frame: null, off: 0.12 }, (pen, w, h) => {
      pen.fill("#f4ead2", 0, 0, w, h, 8);
      pen.text(pen.say(en, ar), w / 2, h * 0.71, h * 0.56, "#3a2812", { center: true, width: w * 0.88 });
    });
    name(9.3, "Clean", "تنضيف");
    name(11.0, "One scale", "مقياس واحد");
  }

  // Second floor: the first try, the one that worked, and a small forest -------------------
  const columns: THREE.Mesh[] = [];
  const cells: THREE.MeshStandardMaterial[][] = [[], []];
  const leaves: THREE.MeshStandardMaterial[] = [];
  const COLUMN = 1.75;
  {
    const kit = new Kit();
    const y = floorY(2);
    kit.box(walnut, [2.0, 0.2, 0.8], [11.55, y + 0.1, -1.1], 0.02);
    for (const [x, tone] of [[12.1, "#8fb3bb"], [11.0, "#e0a53a"]] as const) {
      const column = rooms.part(2, new THREE.CylinderGeometry(0.28, 0.28, 1, 32).translate(0, 0.5, 0), tone === "#e0a53a" ? gold : paint.flat(tone, 0.5), [x, y + 0.2, -1.1]);
      columns.push(column);
    }
    // The network: two rows of cells, read forward and back.
    kit.box(paint.flat("#13262c", 0.6), [1.98, 1.2, 0.1], [9.35, y + 2.2, -0.38], 0.03);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) {
      const x = 10.13 - k * 0.26;
      const lit = own(new THREE.MeshStandardMaterial({ color: "#3a5058", emissive: r ? "#ff9d5c" : "#6fd6ff", emissiveIntensity: 0.05, roughness: 0.4 }));
      rooms.part(2, new THREE.BoxGeometry(0.17, 0.26, 0.09), lit, [x, y + 2.42 - r * 0.45, -0.47]);
      cells[r].push(lit);
      if (k < 6) kit.box(iron, [0.09, 0.025, 0.03], [x - 0.13, y + 2.42 - r * 0.45, -0.45]);
    }
    // The only forest on this street.
    kit.box(paint.flat("#8c4e35", 0.8), [2.3, 0.3, 0.8], [8.75, y + 0.15, -1.15], 0.04);
    kit.box(paint.flat("#4a3626", 1), [2.2, 0.03, 0.7], [8.75, y + 0.3, -1.15]);
    for (let k = 0; k < 9; k++) {
      const [x, z] = [7.85 + (k % 5) * 0.45 + (k > 4 ? 0.22 : 0), k > 4 ? -0.98 : -1.34];
      const h = 0.34 + random() * 0.22;
      kit.cylinder(walnut, 0.022, 0.034, h, [x, y + 0.3 + h / 2, z], 8);
      const leaf = own(new THREE.MeshStandardMaterial({ color: "#4f8a4a", emissive: "#9dff7a", emissiveIntensity: 0, roughness: 0.9 }));
      for (let c = 0; c < 3; c++) rooms.part(2, new THREE.ConeGeometry(0.19 - c * 0.045, 0.26, 12), leaf, [x, y + 0.36 + h + c * 0.13, z]);
      leaves.push(leaf);
    }
    for (let k = 0; k < 4; k++) chair(kit, rooms, 2, 8 + k * 1.2, -9.2, 0);
    rooms.build(2, kit);
    const plaque = (x: number, y0: number, w: number, big: string, small: [string, string], ground = "#f1ead9") =>
      rooms.board(2, { x, y: y0, w, h: 0.56, side: 1, frame: gilt }, (pen, pw, h) => {
        pen.fill(ground, 0, 0, pw, h);
        pen.text(big, pw / 2, h * 0.52, h * 0.46, "#1f2b2c", { center: true, width: pw * 0.9 });
        pen.text(pen.say(...small), pw / 2, h * 0.84, h * 0.24, "#4c5a5b", { center: true, weight: 500, width: pw * 0.9 });
      });
    plaque(12.1, 2.75, 0.96, "~81%", ["first approach", "أول طريقة"]);
    plaque(11.0, 2.75, 0.96, "95–98%", ["on validation data", "على بيانات التحقق"], "#ffe6ad");
    rooms.board(2, { x: 9.35, y: 3.07, w: 1.98, h: 0.34, side: 1 }, (pen, w, h) => {
      pen.fill("#13262c", 0, 0, w, h);
      pen.text("BiLSTM", w / 2, h * 0.72, h * 0.6, "#cfeaf2", { center: true });
    });
    rooms.board(2, { x: 8.75, y: 1.32, w: 1.5, h: 0.27, side: 1, frame: null }, (pen, w, h) => {
      pen.fill("#dcead2", 0, 0, w, h, 8);
      pen.text("Random Forest", w / 2, h * 0.72, h * 0.58, "#2b4a26", { center: true, width: w * 0.9 });
    });
  }

  // Third floor: a house that does as it's told ------------------------------------------------
  const glow: THREE.MeshStandardMaterial[] = [];
  const fan = new THREE.Group();
  const shade = { mesh: null as THREE.Mesh | null };
  const notes: THREE.Mesh[] = [];
  const hand = new THREE.Group();
  {
    const kit = new Kit();
    const y = floorY(3);
    kit.box(walnut, [2.75, 0.7, 0.95], [10.0, y + 0.35, -9.1], 0.03);
    const wall = paint.flat("#f0e2c4", 0.85);
    const roof = paint.flat("#8f3b34", 0.8);
    const base = y + 0.72;
    // Open at the front, two rooms up and two down.
    kit.box(wall, [2.5, 0.05, 0.75], [10, base + 0.02, -9.15]);
    kit.box(wall, [2.5, 0.05, 0.75], [10, base + 0.75, -9.15]);
    kit.box(wall, [2.6, 0.05, 0.8], [10, base + 1.48, -9.15]);
    kit.box(wall, [2.5, 1.48, 0.04], [10, base + 0.74, -9.52]);
    for (const x of [-1.25, 0, 1.25]) kit.box(wall, [0.05, 1.48, 0.75], [10 + x, base + 0.74, -9.15]);
    const pitch = Math.atan2(0.62, 1.38);
    for (const e of [-1, 1]) kit.box(roof, [1.56, 0.07, 0.95], [10 + e * 0.69, base + 1.8, -9.13], 0.01, [0, 0, -e * pitch]);
    kit.box(paint.flat("#7a4a3a"), [0.2, 0.42, 0.2], [10.75, base + 2.02, -9.2], 0.01);
    // Rooms: a bed, a sofa, a kitchen, a bath. Each has its light.
    kit.box(paint.flat("#3f6f8a", 0.9), [0.62, 0.16, 0.36], [9.3, base + 0.87, -9.25], 0.03);
    kit.box(cream, [0.16, 0.07, 0.3], [9.06, base + 0.98, -9.25], 0.02);
    kit.box(paint.flat("#c08a3a", 0.95), [0.6, 0.2, 0.26], [9.35, base + 0.14, -9.3], 0.05);
    kit.box(paint.flat("#c08a3a", 0.95), [0.6, 0.3, 0.08], [9.35, base + 0.22, -9.42], 0.03);
    kit.box(paint.flat("#5e7f5b", 0.7), [0.8, 0.34, 0.22], [10.68, base + 0.21, -9.36], 0.01);
    kit.box(oak, [0.84, 0.03, 0.26], [10.68, base + 0.4, -9.36]);
    kit.box(cream, [0.56, 0.2, 0.3], [10.65, base + 0.88, -9.25], 0.05);
    for (const [x, h] of [[9.37, 1.36], [10.63, 1.36], [9.37, 0.64], [10.63, 0.64]]) {
      const lamp = own(new THREE.MeshStandardMaterial({ color: "#7a6a4a", emissive: "#ffcf80", emissiveIntensity: 0.05 }));
      rooms.part(3, new THREE.SphereGeometry(0.06, 14, 10), lamp, [x, base + h, -9.1]);
      const wash = own(new THREE.MeshStandardMaterial({ color: "#a89878", emissive: "#ffb95e", emissiveIntensity: 0, roughness: 1 }));
      rooms.part(3, new THREE.PlaneGeometry(1.19, 0.68), wash, [x, base + h - 0.27, -9.495]);
      glow.push(lamp, wash);
    }
    const blades = new Kit();
    for (let k = 0; k < 3; k++) blades.box(oak, [0.36, 0.012, 0.07], [Math.cos(k * 2.094) * 0.18, 0, -Math.sin(k * 2.094) * 0.18], 0, [0, k * 2.094, 0]);
    blades.build(fan);
    fan.position.set(9.37, base + 0.58, -9.0);
    rooms.levels[3].add(fan);
    shade.mesh = rooms.part(3, new THREE.BoxGeometry(0.5, 1, 0.02).translate(0, -0.5, 0), paint.flat("#b5533c", 0.9), [10.63, base + 1.42, -9.46]);
    // The book it writes everything down in.
    kit.cylinder(walnut, 0.06, 0.2, 0.9, [12.05, y + 0.45, -8.95], 16);
    kit.box(oak, [0.78, 0.04, 0.56], [12.05, y + 0.97, -8.95], 0.01, [0.5, 0, 0]);
    kit.box(cream, [0.7, 0.05, 0.5], [12.05, y + 1.01, -8.94], 0.01, [0.5, 0, 0]);
    for (let r = 0; r < 6; r++) {
      const note = rooms.part(3, new THREE.BoxGeometry(0.5 - (r % 3) * 0.08, 0.006, 0.018), paint.flat("#3a3f48", 0.9), [12.05, y + 1.115 - r * 0.036, -9.09 + r * 0.064]);
      note.rotation.x = 0.5;
      notes.push(note);
    }
    plant(kit, paint, [13.1, y, -9.2], random);
    for (let k = 0; k < 4; k++) chair(kit, rooms, 3, 8 + k * 1.2, -0.8, Math.PI);
    rooms.build(3, kit);
    rooms.board(3, { x: 12.05, y: 2.05, w: 1.05, h: 0.62, side: -1, frame: gilt }, (pen, w, h) => {
      pen.fill("#f4ead2", 0, 0, w, h);
      pen.text(pen.say("Seen", "شافت"), w / 2, h * 0.42, h * 0.3, "#4a2b22", { center: true });
      pen.text(pen.say("and written down", "وكتبت"), w / 2, h * 0.76, h * 0.22, "#7a5a4a", { center: true, weight: 500, width: w * 0.88 });
    });
    // The hand that asks.
    const skin = paint.flat("#d9a078", 0.7);
    const palm = new Kit();
    palm.box(skin, [0.26, 0.28, 0.09], [0, 0, 0], 0.04);
    for (let k = 0; k < 4; k++) palm.box(skin, [0.052, 0.24 - Math.abs(k - 1.4) * 0.03, 0.055], [-0.098 + k * 0.066, 0.23, 0], 0.024);
    palm.box(skin, [0.055, 0.2, 0.055], [0.18, 0.03, 0], 0.024, [0, 0, -0.7]);
    palm.box(paint.flat("#2b3350", 0.8), [0.25, 0.2, 0.12], [0, -0.22, 0], 0.04);
    palm.add(gold, new THREE.TorusGeometry(0.036, 0.012, 8, 20), [-0.032, 0.17, 0], [Math.PI / 2, 0, 0]);
    palm.build(hand, true);
    hand.position.set(8.25, y + 1.75, -9.0);
    rooms.levels[3].add(hand);
  }

  // Top floor: what it saw, and how sure it is ---------------------------------------------------
  const bars: THREE.Mesh[] = [];
  let dial: THREE.Mesh;
  {
    const kit = new Kit();
    const y = floorY(4);
    kit.box(paint.flat("#15181c", 0.25, 0.4), [4.0, 2.3, 0.1], [10, y + 2.0, -0.4], 0.04);
    kit.box(walnut, [3.0, 0.5, 0.6], [10, y + 0.25, -0.7], 0.03);
    rug(kit, paint, 4, 10, -3.6, 4.6, 2.4, ["#33284a", "#c9a86a", "#3f6f8a"]);
    for (let k = 0; k < 3; k++) chair(kit, rooms, 4, 8.6 + k * 1.4, -9.2, 0);
    plant(kit, paint, [13.1, y, -0.9], random);
    plant(kit, paint, [7.0, y, -0.9], random);
    rooms.build(4, kit);
    const face = rooms.signs.card(1400, 790, (c, w, h, say, rtl) => {
      c.fillStyle = "#0d1420";
      c.fillRect(0, 0, w, h);
      const x = (at: number) => (rtl ? w - at : at);
      c.textAlign = rtl ? "right" : "left";
      c.fillStyle = "#e8edf2";
      c.font = `600 54px ${tools.font}`;
      c.fillText(say("Live gesture", "الحركة دلوقتي"), x(60), 92);
      c.fillStyle = "#e2523a";
      c.beginPath();
      c.arc(x(w - 214), 73, 15, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#e8edf2";
      c.font = `600 42px ${tools.font}`;
      c.fillText(say("Live", "لايف"), x(w - 184), 89);
      c.fillStyle = "#8c98a5";
      c.font = `500 40px ${tools.font}`;
      c.fillText(say("How sure it is", "متأكد قد إيه"), x(690), 196);
      c.font = `400 30px ${tools.font}`;
      c.fillText(say("Bars show the idea", "الأعمدة للتوضيح"), x(690), h - 50);
      c.fillStyle = "#1a2536";
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.roundRect(rtl ? 60 : 690, 232 + k * 116, w - 750, 74, 18);
        c.fill();
      }
      c.beginPath();
      c.roundRect(rtl ? w - 620 : 60, 150, 560, 580, 30);
      c.fill();
    });
    const screen = new THREE.Mesh(own(new THREE.PlaneGeometry(3.88, 2.19)), face);
    screen.position.set(10, y + 2.0, -0.456);
    screen.rotation.y = Math.PI;
    rooms.levels[4].add(screen);
    for (let k = 0; k < 4; k++) bars.push(rooms.part(4, new THREE.PlaneGeometry(1, 0.2), own(new THREE.MeshBasicMaterial({ color: "#8fafc4" })), [10, y + 2.35 - k * 0.3215, -0.462]));
    for (const bar of bars) bar.rotation.y = Math.PI;
    // The gesture itself, drawn as the path a hand takes.
    dial = rooms.part(4, new THREE.TorusGeometry(0.42, 0.045, 12, 60, Math.PI * 1.7), paint.glow("#ffd27a", 1.1), [10, y + 1.9, -0.52]);
  }

  // Motion --------------------------------------------------------------------------------------------
  const wake = {
    ring: new Waking("home-sensors", 2.5),
    data: new Waking("home-data", 2),
    model: new Waking("home-model", 3.5),
    house: new Waking("home-service", 9),
  };
  const matrix = new THREE.Matrix4();
  const dirty = [new THREE.Color("#8d5a3a"), new THREE.Color("#6d6a5a"), new THREE.Color("#a8462f")];
  const clean = new THREE.Color("#4fb0c0");
  const even = new THREE.Color("#ffc56b");
  const tint = new THREE.Color();
  let rtl = tools.language === "ar";

  return {
    group: rooms.group,
    reveal: rooms.reveal,
    speak(language) {
      rtl = language === "ar";
      rooms.signs.speak(language);
    },
    update(time, dt, stop, liftY, still) {
      rooms.ride(liftY);
      const at = still ? 1.2 : time;

      if (rooms.levels[0].visible) {
        const t = wake.ring.step(stop, dt, still);
        ring.rotation.set(Math.sin(at * 1.1) * 0.3, at * 0.5, Math.sin(at * 0.8) * 0.28);
        for (let a = 0; a < AXES; a++) for (let k = 0; k < DOTS; k++) {
          const run = at * (1.5 + a * 0.23) - k * (0.17 + a * 0.02);
          const swing = Math.sin(run) * 0.6 + Math.sin(run * 2.7 + a) * 0.4;
          matrix.identity().setPosition(9.98 - (k / (DOTS - 1)) * 2.26, floorY(0) + 2.4 - a * 0.27 + swing * 0.09 * (0.25 + t * 0.75), -0.4);
          waves.setMatrixAt(a * DOTS + k, matrix);
        }
        waves.instanceMatrix.needsUpdate = true;
        arcs.forEach((arc, k) => {
          arc.opacity = 0.12 + Math.max(0, Math.sin(at * 3 - k * 0.8)) * 0.85;
        });
      }

      if (rooms.levels[1].visible) {
        wake.data.step(stop, dt, still);
        nature.forEach((sample, i) => {
          const run = (at * 0.035 + i / SAMPLES) % 1;
          const x = 7.72 + run * 4.86;
          // Dirt goes at the first gate; every height becomes one at the second.
          const washed = between(x, 9.2, 9.4);
          const scaled = between(x, 10.9, 11.1);
          const height = THREE.MathUtils.lerp(sample.height, 0.4, scaled);
          matrix.makeRotationY(sample.off * 8 * (1 - washed));
          matrix.scale(new THREE.Vector3(0.05, height, 0.09));
          matrix.setPosition(x, floorY(1) + 0.81, -9.1 + THREE.MathUtils.lerp(sample.lane, Math.round(sample.lane * 6) / 6.5, scaled));
          samples.setMatrixAt(i, matrix);
          samples.setColorAt(i, tint.copy(dirty[Math.floor(sample.dirt * 3)]).lerp(clean, washed).lerp(even, scaled));
        });
        samples.instanceMatrix.needsUpdate = true;
        if (samples.instanceColor) samples.instanceColor.needsUpdate = true;
      }

      if (rooms.levels[2].visible) {
        const t = wake.model.step(stop, dt, still);
        // 81 and 96.5, the middle of the range, on one scale.
        [0.81, 0.965].forEach((share, i) => {
          columns[i].scale.y = Math.max(0.01, share * COLUMN * between(t, i * 0.45, 0.45 + i * 0.5));
        });
        cells.forEach((row, r) => row.forEach((cell, k) => {
          const pass = ((at * 0.9) % 1.4) * 7;
          const from = r ? 6 - k : k;
          cell.emissiveIntensity = 0.08 + Math.max(0, 1 - Math.abs(pass - from - 0.5) * 0.9) * 2.4;
        }));
        leaves.forEach((leaf, i) => {
          leaf.emissiveIntensity = Math.max(0, Math.sin(at * 1.7 + i * 2.4)) * 0.4;
        });
      }

      if (rooms.levels[3].visible) {
        const t = wake.house.step(stop, dt, still);
        // Wave by wave: a light, another, the fan, the blind.
        const step = t * 6;
        hand.rotation.z = Math.sin(at * 5.5) * 0.3 * (t > 0 && t < 1 ? 1 : 0.15);
        for (let k = 0; k < 4; k++) {
          const on = ease((step - 0.6 - k * 0.9) * 3);
          glow[k * 2].emissiveIntensity = 0.05 + on * 2.6;
          glow[k * 2 + 1].emissiveIntensity = on * 0.55;
        }
        fan.rotation.y += still ? 0 : dt * 9 * ease(step - 4);
        if (shade.mesh) shade.mesh.scale.y = 0.08 + 0.42 * ease((step - 4.8) * 1.4);
        notes.forEach((note, k) => {
          note.visible = step > 0.8 + k * 0.85;
        });
      }

      if (rooms.levels[4].visible) {
        // One gesture at a time leads, then the next.
        const beat = (at / 2.6) % 4;
        const lead = Math.floor(beat);
        const turn = ease((beat - lead) * 3.5);
        const before = (lead + 3) % 4;
        bars.forEach((bar, k) => {
          const share = 0.09 + 0.04 * Math.sin(at * 2 + k * 1.9) + (k === lead ? 0.74 * turn : 0) + (k === before ? 0.74 * (1 - turn) : 0);
          const full = 1.8;
          const wide = share * full;
          bar.scale.x = wide;
          // The board is seen from its front, where its left is +x.
          bar.position.x = 10 + (rtl ? 1 : -1) * (wide / 2 - 0.027);
          (bar.material as THREE.MeshBasicMaterial).color.set(k === lead ? "#ffc56b" : "#5d7488");
        });
        dial.position.x = 10 + (rtl ? -1 : 1) * 0.998;
        dial.position.y = floorY(4) + 1.81;
        dial.rotation.set(0, Math.PI, (lead * Math.PI) / 2 + turn * (Math.PI / 2) + Math.sin(at * 2) * 0.12);
      }
    },
  };
}
