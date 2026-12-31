/**
 * Am Sayed's Storehouse: the site and the series about Designing
 * Data-Intensive Applications.
 *
 * Sayed is the database and every crate is a chapter, as on the site itself.
 * The crates downstairs, the wall of episodes, a table where three players
 * see three screens, and a desk where the code is written and checked.
 */

import * as THREE from "three";
import { publicFile } from "@/lib/utils";
import type { Speaker } from "./script";
import { storehouseOpen } from "./opening";
import { GuideFigure } from "./guideFigure";
import { Kit, seeded } from "./kit";
import {
  atDoor, between, chair, createRooms, ease, floorY, INNER, onLeft, onRight, picture, plant, rug, Waking,
  type Interior, type Marks, type Tools,
} from "./rooms";

export const storehouseMarks: Marks = {
  // Wide enough on a phone for the board that names the day.
  "storehouse-door": { ...atDoor, tall: { ...atDoor.tall, frame: { from: [5.8, 0.1, -7.1], to: [5.8, 4.3, -2.1] } } },
  "storehouse-shelves": onRight([11.6, 1.5, -0.8], {
    frame: { from: [7.35, 0.1, -1.2], to: [13.1, 3.35, -1.2] },
  }),
  // The two of them by the ledger, half turned to each other.
  "storehouse-chat": {
    guide: [9.5, -2.0], shows: null, friend: [7.95, 1.55, -1.62], eye: [8.75, 1.62, -5.5],
    frame: { from: [7.45, 0.35, -1.6], to: [9.95, 2.15, -1.6] },
  },
  "storehouse-videos": onLeft([8.6, 1.9, -9.6], { frame: { from: [7.8, 0.6, -9.5], to: [12.85, 3.2, -9.5] } }),
  "storehouse-games": onRight([11.3, 1.5, -2.2], { frame: { from: [7.6, 0.1, -1.9], to: [12.3, 3.35, -1.9] } }),
  "storehouse-exercises": onLeft([8.6, 1.9, -9.2], { frame: { from: [7.7, 0.1, -9.2], to: [12.5, 3.3, -9.2] } }),
};

/** Lessons in each chapter, first to last: 63 in all. */
const LESSONS = [5, 5, 5, 7, 4, 6, 4, 7, 4, 3, 4, 5, 2, 2] as const;
const TOTAL = LESSONS.reduce((sum, n) => sum + n, 0);
/** The wall of covers: eleven across, and the last cells hold its name. */
const COVERS = { across: 11, down: 8, count: 85 } as const;

/** The colors of the series. */
const TONES = ["#b8733a", "#d39a5c", "#3f5aa8", "#e24a34", "#f3e9d2", "#17897b"] as const;

/** An exercise from the second chapter, and its answer. */
const CODE: readonly (readonly [string, string])[] = [
  ["def percentile(times, p):", "#f2c14e"],
  ["    s = sorted(times)", "#e9eef2"],
  ["    k = ceil(p / 100 * len(s))", "#e9eef2"],
  ["    return s[k - 1]", "#e9eef2"],
  ["percentile([10, 20, 30, 40], 50)", "#8fd0c4"],
];

export function createStorehouse(tools: Tools): Interior {
  const { own, paint } = tools;
  const rooms = createRooms(tools, {
    walls: ["#c79a45", "#c07a5c", "#6f9c86", "#8a83b0"], dado: ["#8a6420", "#7d4230", "#3f6654", "#544d7c"], front: true,
  });
  const { walnut, oak, brass, iron, cream } = rooms.palette;
  const random = seeded(85);
  const navy = paint.flat("#14202e", 0.5, 0.3);
  const tones = TONES.map((tone) => paint.flat(tone, 0.85));

  // Ground floor: a crate for every chapter, a parcel for every lesson -------------------
  const crates: THREE.Group[] = [];
  const homes: number[] = [];
  const parcels = rooms.many(0, new THREE.BoxGeometry(1, 1, 1), own(new THREE.MeshStandardMaterial({ roughness: 0.85 })), TOTAL);
  const spots: THREE.Matrix4[] = [];
  const sayed = new GuideFigure(null, { coat: "#17897b", coatDark: "#0f6157", skin: "#c08a5f", storekeeper: true });
  own(sayed);
  {
    const kit = new Kit();
    const y = floorY(0);
    const z = -0.62;
    const step = 0.56;
    const first = 12.02;
    // The racking: two decks of crates, and odd boxes on top.
    for (const h of [0.3, 1.4, 2.42]) kit.box(navy, [4.06, 0.05, 0.62], [first - step * 3, y + h, z], 0.01);
    for (const x of [first + 0.33, first - step * 3, first - step * 6 - 0.33]) {
      // The middle post is at the back only, clear of the numbers.
      for (const d of x === first - step * 3 ? [0.28] : [-0.28, 0.28]) kit.box(navy, [0.06, 2.8, 0.06], [x, y + 1.4, z + d], 0.01);
    }
    for (let at = 0; at < 3.6;) {
      const w = 0.22 + random() * 0.26;
      const h = 0.16 + random() * 0.24;
      kit.box(tones[Math.floor(random() * tones.length)], [w, h, 0.42], [first + 0.2 - at - w / 2, y + 2.445 + h / 2, z], 0.012);
      at += w + 0.05;
    }
    const color = new THREE.Color();
    LESSONS.forEach((lessons, c) => {
      // Chapter 1 at the visitor's left, seven to a deck, reading down.
      const x = first - (c % 7) * step;
      const base = y + (c < 7 ? 1.425 : 0.325);
      const crate = new THREE.Group();
      const wood = new Kit();
      wood.box(oak, [0.5, 0.42, 0.5], [0, 0.21, 0], 0.012);
      for (const h of [0.05, 0.37]) wood.box(walnut, [0.52, 0.055, 0.52], [0, h, 0], 0.008);
      wood.build(crate, true);
      const label = rooms.signs.card(256, 170, (g, w, h) => {
        g.fillStyle = "#fbf4e2";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#c8402b";
        g.font = `700 132px ${tools.font}`;
        g.textAlign = "center";
        g.fillText(String(c + 1), w / 2, h / 2 + 47);
      }, 0.8);
      const plate = new THREE.Mesh(own(new THREE.PlaneGeometry(0.3, 0.2)), label);
      plate.position.set(0, 0.21, -0.262);
      plate.rotation.y = Math.PI;
      crate.add(plate);
      crate.position.set(x, base, z);
      rooms.levels[0].add(crate);
      crates.push(crate);
      homes.push(z);
      // Four parcels to a row, a second row on top of the first.
      for (let k = 0; k < lessons; k++) {
        const row = Math.floor(k / 4);
        const matrix = new THREE.Matrix4().makeScale(0.108, 0.13, 0.26);
        matrix.setPosition(x + 0.18 - (k % 4) * 0.12 - row * 0.02, base + 0.42 + 0.067 + row * 0.134, z - 0.06);
        parcels.setColorAt(spots.length, color.set(TONES[(c + k * 2) % TONES.length]));
        spots.push(matrix);
      }
    });
    // Sayed's corner: a high desk with the big ledger open on it.
    kit.box(walnut, [0.62, 1.02, 0.5], [7.72, y + 0.51, -0.68], 0.02);
    kit.box(oak, [0.74, 0.05, 0.62], [7.72, y + 1.05, -0.72], 0.01, [-0.14, 0, 0]);
    for (const e of [-1, 1]) kit.box(cream, [0.27, 0.03, 0.36], [7.72 + e * 0.138, y + 1.095, -0.74], 0.006, [-0.14, 0, e * 0.06]);
    // Goods waiting on the other side of the room.
    for (let k = 0; k < 14; k++) {
      const s = 0.42 + random() * 0.3;
      const row = k < 9 ? 0 : 1;
      kit.box(k % 3 ? tones[k % tones.length] : oak, [s, 0.42, 0.5], [7.4 + (row ? k - 8.6 : k) * 0.62, y + 0.21 + row * 0.43, -9.3], 0.015);
    }
    rug(kit, paint, 0, 10, -5.6, 4.4, 2.2, ["#14202e", "#e2c48c", "#17695f"]);
    rooms.build(0, kit);
    sayed.root.position.set(7.95, y, -1.62);
    sayed.root.rotation.y = Math.PI + 0.35;
    rooms.levels[0].add(sayed.root);
    rooms.board(0, { x: 10.35, y: 3.2, w: 3.3, h: 0.46, side: 1, off: 0.14 }, (pen, w, h) => {
      pen.fill("#c8402b", 0, 0, w, h);
      pen.text(pen.say("14 chapters, 63 lessons", "14 شابتر، 63 درس"), w / 2, h * 0.7, h * 0.52, "#fbf4e2", { center: true, width: w * 0.92 });
    });
  }

  // Until the day it opens, a board on the pavement names the day.
  if (!storehouseOpen) {
    const stand = new THREE.Group();
    const kit = new Kit();
    kit.box(walnut, [0.07, 1.42, 1.16], [0, 0.78, 0], 0.02);
    for (const e of [-0.5, 0.5]) kit.box(walnut, [0.5, 0.06, 0.07], [0.12, 0.05, e], 0.01);
    kit.build(stand, true);
    const sign = rooms.signs.card(560, 690, (c, w, h, say, rtl) => {
      c.fillStyle = "#c8402b";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = c.fillStyle = "#fbf4e2";
      c.lineWidth = 8;
      c.strokeRect(26, 26, w - 52, h - 52);
      c.textAlign = "center";
      c.font = `600 84px ${tools.font}`;
      c.fillText(say("Opens", "بيفتح"), w / 2, 168, w - 90);
      c.font = `700 270px ${tools.font}`;
      c.fillText("10", w / 2, 440, w - 90);
      c.font = `600 96px ${tools.font}`;
      c.fillText(say("January", "يناير"), w / 2, rtl ? 580 : 590, w - 90);
    }, 0.95);
    const face = new THREE.Mesh(own(new THREE.PlaneGeometry(1.04, 1.281)), sign);
    face.position.set(-0.042, 0.8, 0);
    face.rotation.y = -Math.PI / 2;
    stand.add(face);
    stand.position.set(4.95, floorY(0), -3.3);
    stand.rotation.y = -0.22;
    rooms.group.add(stand);
  }

  // First floor: every episode's cover ------------------------------------------------------
  const wall = { x: 10.35, y: 2.08, w: 4.9, h: 2.0 } as const;
  const cell = { w: wall.w / COVERS.across, h: wall.h / COVERS.down } as const;
  const shades = rooms.many(1, new THREE.PlaneGeometry(1, 1), own(new THREE.MeshBasicMaterial({ color: "#101a26" })), COVERS.count);
  const cover = (i: number) => ({
    x: wall.x - wall.w / 2 + ((i % COVERS.across) + 0.5) * cell.w,
    y: floorY(1) + wall.y + wall.h / 2 - (Math.floor(i / COVERS.across) + 0.5) * cell.h,
  });
  const marker = new THREE.Group();
  {
    const kit = new Kit();
    const y = floorY(1);
    kit.box(navy, [wall.w + 0.16, wall.h + 0.16, 0.08], [wall.x, y + wall.y, INNER.z0 + 0.06], 0.02);
    const { material } = picture(own, publicFile("/city/episodes.webp"), 0.86);
    rooms.hang(1, material, wall.w, wall.h, wall.x, wall.y, -1, 0.112);
    rooms.board(1, {
      x: wall.x + wall.w / 2 - cell.w * 1.5, y: wall.y - wall.h / 2 + cell.h / 2, w: cell.w * 3 - 0.03, h: cell.h - 0.03, side: -1, frame: null, off: 0.118,
    }, (pen, w, h) => {
      pen.fill("#17897b", 0, 0, w, h);
      pen.text(pen.say("85 episodes", "85 حلقة"), w / 2, h * 0.7, h * 0.56, "#fbf4e2", { center: true, width: w * 0.9 });
    });
    // A frame that goes from one cover to the next.
    const edge = paint.glow("#ffd27a", 1.7);
    for (const s of [-1, 1]) {
      const across = new THREE.Mesh(own(new THREE.BoxGeometry(cell.w + 0.03, 0.022, 0.02)), edge);
      across.position.y = (s * cell.h) / 2;
      const up = new THREE.Mesh(own(new THREE.BoxGeometry(0.022, cell.h + 0.03, 0.02)), edge);
      up.position.x = (s * cell.w) / 2;
      marker.add(across, up);
    }
    rooms.levels[1].add(marker);
    // Somewhere to sit and watch, with tea.
    kit.box(paint.flat("#8f3b2b", 0.95), [2.8, 0.18, 0.62], [10.3, y + 0.42, -7.4], 0.07);
    for (const e of [-1.2, 1.2]) kit.box(walnut, [0.08, 0.34, 0.54], [10.3 + e, y + 0.17, -7.4], 0.01);
    kit.cylinder(brass, 0.24, 0.24, 0.03, [8.35, y + 0.52, -7.5], 28);
    kit.cylinder(walnut, 0.03, 0.12, 0.5, [8.35, y + 0.26, -7.5], 12);
    for (const e of [-0.08, 0.09]) kit.cylinder(paint.flat("#a6431f", 0.2), 0.03, 0.024, 0.08, [8.35 + e, y + 0.575, -7.5 + e * 0.6], 14);
    rug(kit, paint, 1, 10.3, -7.3, 4.4, 2.0, ["#3a2320", "#e2c48c", "#17695f"]);
    for (let k = 0; k < 4; k++) chair(kit, rooms, 1, 8 + k * 1.2, -0.75, Math.PI);
    plant(kit, paint, [13.2, y, -9.1], random);
    rooms.build(1, kit);
  }

  // Second floor: one incident, three screens --------------------------------------------------
  const alarm = own(new THREE.MeshStandardMaterial({ color: "#7a1f16", emissive: "#ff4a2c", emissiveIntensity: 0.1, roughness: 0.3 }));
  const bars: THREE.Mesh[] = [];
  const GAMES = [
    { x: 11.65, tone: "#e24a34", en: "The big sale night", ar: "ليلة العرض الكبير" },
    { x: 10.05, tone: "#3f5aa8", en: "Ticket day", ar: "يوم فتح التذاكر" },
    { x: 8.45, tone: "#17897b", en: "The report that lied", ar: "التقرير اللي كدب" },
  ] as const;
  const lines: THREE.Mesh[] = [];
  {
    const kit = new Kit();
    const y = floorY(2);
    GAMES.forEach(({ x, tone, en, ar }, g) => {
      // A cabinet each: a slanted panel, a screen, and a name over it.
      const body = paint.flat(tone, 0.55);
      kit.box(body, [1.16, 1.0, 0.72], [x, y + 0.5, -1.0], 0.03);
      kit.box(body, [1.16, 1.32, 0.4], [x, y + 1.64, -0.78], 0.03);
      kit.box(navy, [1.2, 0.05, 0.56], [x, y + 1.03, -1.2], 0.01, [-0.2, 0, 0]);
      kit.box(navy, [1.0, 0.78, 0.04], [x, y + 1.62, -0.99], 0.02);
      for (let k = 0; k < 3; k++) kit.cylinder(paint.flat(["#ffd27a", "#fbf4e2", "#e24a34"][k], 0.4), 0.045, 0.045, 0.04, [x + 0.12 - k * 0.16, y + 1.075, -1.26], 18, [-0.2, 0, 0]);
      kit.cylinder(iron, 0.012, 0.012, 0.14, [x + 0.36, y + 1.12, -1.26], 8);
      kit.ball(brass, 0.036, [x + 0.36, y + 1.2, -1.26]);
      rooms.board(2, { x, y: 2.13, w: 1.12, h: 0.24, side: 1, frame: null, off: 0.752 }, (pen, w, h) => {
        pen.fill("#fbf4e2", 0, 0, w, h);
        pen.text(pen.say(en, ar), w / 2, h * 0.7, h * 0.54, "#14202e", { center: true, width: w * 0.92 });
      });
      // The same trouble, seen three ways: bars, a line, a row of lamps.
      const glow = (color: string) => paint.glow(color, 0.95);
      if (g === 0) for (let k = 0; k < 7; k++) {
        const bar = rooms.part(2, new THREE.BoxGeometry(0.08, 1, 0.012), glow(k > 4 ? "#ff6a4a" : "#ffd27a"), [x + 0.36 - k * 0.12, y + 1.3, -1.02]);
        bar.userData.k = k;
        bars.push(bar);
      }
      if (g === 1) for (let k = 0; k < 24; k++) {
        const seat = rooms.part(2, new THREE.BoxGeometry(0.08, 0.08, 0.012), glow("#8fd0e6"), [x + 0.35 - (k % 8) * 0.1, y + 1.42 + Math.floor(k / 8) * 0.17, -1.02]);
        seat.userData.k = k;
        lines.push(seat);
      }
      if (g === 2) for (let k = 0; k < 2; k++) {
        const size = 0.3;
        const card = rooms.signs.card(300, 300, (c, w, h) => {
          c.fillStyle = k ? "#e24a34" : "#17897b";
          c.fillRect(0, 0, w, h);
          c.fillStyle = "#fbf4e2";
          c.font = `700 150px ${tools.font}`;
          c.textAlign = "center";
          c.direction = "ltr";
          c.fillText(k ? "35" : "40", w / 2, h / 2 + 54);
        }, 0.85);
        const face = rooms.part(2, new THREE.PlaneGeometry(size, size), card, [x + 0.2 - k * 0.4, y + 1.62, -1.02]);
        face.rotation.y = Math.PI;
      }
      chair(kit, rooms, 2, x, -2.0, 0);
    });
    // One alarm for all three.
    kit.cylinder(brass, 0.17, 0.2, 0.08, [10.05, y + 2.52, -0.6], 26);
    rooms.part(2, new THREE.SphereGeometry(0.15, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2), alarm, [10.05, y + 2.56, -0.6]);
    rug(kit, paint, 2, 10, -2.6, 4.8, 2.4, ["#14202e", "#e2c48c", "#8f3b2b"]);
    for (const [bx, tone] of [[8.1, 0], [8.8, 2], [9.5, 3], [11.6, 5], [12.3, 1]] as const) kit.box(tones[tone], [0.56, 0.5, 0.5], [bx, y + 0.25, -9.3], 0.015);
    rooms.build(2, kit);
    rooms.board(2, { x: 10.05, y: 3.12, w: 3.6, h: 0.46, side: 1 }, (pen, w, h) => {
      pen.fill("#14202e", 0, 0, w, h);
      pen.text(pen.say("One problem, a different screen for each player", "مشكلة واحدة، ولكل لاعب شاشة"), w / 2, h * 0.68, h * 0.46, "#ffd27a", { center: true, width: w * 0.94 });
    });
  }

  // Top floor: write it, run it, see whether it is right ------------------------------------------
  const typed: THREE.Mesh[] = [];
  let tick: THREE.Mesh;
  {
    const kit = new Kit();
    const y = floorY(3);
    kit.box(oak, [3.9, 0.07, 0.95], [10.1, y + 0.78, -8.95], 0.02);
    for (const x of [8.3, 11.9]) kit.box(walnut, [0.09, 0.76, 0.8], [x, y + 0.38, -8.95], 0.01);
    kit.box(navy, [3.66, 1.98, 0.09], [10.1, y + 2.1, -9.35], 0.03);
    kit.box(iron, [0.14, 0.34, 0.1], [10.1, y + 0.98, -9.35], 0.02);
    kit.box(iron, [0.9, 0.03, 0.26], [10.1, y + 0.83, -8.75], 0.01);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 14; k++) kit.box(cream, [0.044, 0.014, 0.04], [10.1 - 0.37 + k * 0.057, y + 0.85, -8.84 + r * 0.055]);
    kit.cylinder(cream, 0.05, 0.045, 0.1, [11.5, y + 0.87, -8.8], 16);
    kit.box(tones[0], [0.34, 0.26, 0.3], [8.6, y + 0.945, -9.0], 0.012, [0, 0.3, 0]);
    chair(kit, rooms, 3, 10.1, -8.05, Math.PI);
    rug(kit, paint, 3, 10.1, -7.3, 4.4, 2.2, ["#2b2748", "#e2c48c", "#17695f"]);
    for (let k = 0; k < 8; k++) kit.box(tones[(k * 5) % tones.length], [0.52, 0.42, 0.5], [8 + (k % 5) * 0.62 + (k > 4 ? 0.3 : 0), y + 0.21 + (k > 4 ? 0.43 : 0), -0.7], 0.015);
    plant(kit, paint, [13.0, y, -0.95], random);
    rooms.build(3, kit);
    rooms.hang(3, own(new THREE.MeshBasicMaterial({ color: "#0d1722" })), 3.54, 1.86, 10.1, 2.1, -1, 0.448);
    // Code reads from the left in both languages.
    CODE.forEach(([text, color], i) => {
      const last = i === CODE.length - 1;
      const card = rooms.signs.card(1400, 100, (c) => {
        c.direction = "ltr";
        c.textAlign = "left";
        c.fillStyle = color;
        c.font = `500 62px ui-monospace, Menlo, Consolas, monospace`;
        c.fillText(text, 20, 70);
      }, 0.85);
      card.transparent = true;
      const line = rooms.part(3, new THREE.PlaneGeometry(1, 0.236), card, [10.1, y + 2.83 - i * 0.27 - (last ? 0.1 : 0), -9.29]);
      typed.push(line);
    });
    const done = rooms.signs.card(900, 150, (c, w, h, say, rtl) => {
      c.fillStyle = "#17897b";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = c.fillStyle = "#fbf4e2";
      c.lineWidth = 16;
      c.lineCap = c.lineJoin = "round";
      const at = rtl ? w - 90 : 90;
      c.beginPath();
      c.moveTo(at - 32, h / 2);
      c.lineTo(at - 8, h / 2 + 26);
      c.lineTo(at + 36, h / 2 - 28);
      c.stroke();
      c.font = `600 74px ${tools.font}`;
      c.textAlign = rtl ? "right" : "left";
      c.fillText(say("20. That's right!", "20. صح!"), rtl ? w - 170 : 170, h / 2 + 26, w - 220);
    }, 0.85);
    tick = rooms.part(3, new THREE.PlaneGeometry(1.7, 0.283), done, [9.32, y + 1.38, -9.27]);
    rooms.board(3, { x: 10.1, y: 3.32, w: 3.2, h: 0.34, side: -1 }, (pen, w, h) => {
      pen.fill("#f4ead2", 0, 0, w, h);
      pen.text(pen.say("Write it, run it, see if it's right", "اكتبه، شغّله، وشوف صح ولا لأ"), w / 2, h * 0.7, h * 0.54, "#2b2748", { center: true, width: w * 0.92 });
    });
  }

  // Motion --------------------------------------------------------------------------------------
  const wake = {
    shelves: new Waking("storehouse-shelves", 5),
    wall: new Waking("storehouse-videos", 3.4),
    games: new Waking("storehouse-games", 2),
    code: new Waking("storehouse-exercises", 6),
  };
  const matrix = new THREE.Matrix4();
  const shrink = new THREE.Matrix4();
  const eyes = new THREE.Vector3();
  const reach = new THREE.Vector3();
  const ledger = new THREE.Vector3();
  let speaker: Speaker | null = null;
  let turn = 0;
  let facing = sayed.root.rotation.y;
  let stacked = -1;
  let lit = -1;

  return {
    group: rooms.group,
    reveal: rooms.reveal,
    speak: (language) => rooms.signs.speak(language),
    talk(who, at) {
      speaker = who;
      turn = at;
      sayed.talking = who === "sayed";
    },
    update(time, dt, stop, liftY, still) {
      rooms.ride(liftY);
      const at = still ? 0.6 : time;

      if (rooms.levels[0].visible) {
        // The shelves stay full while the two of them talk.
        const chatting = stop === "storehouse-chat";
        const t = wake.shelves.step(chatting ? "storehouse-shelves" : stop, dt, still);
        if (t !== stacked) {
          stacked = t;
          spots.forEach((spot, i) => {
            const on = Math.max(0.001, between(t, (i / TOTAL) * 0.7, (i / TOTAL) * 0.7 + 0.1));
            shrink.makeScale(on, on, on);
            parcels.setMatrixAt(i, matrix.copy(spot).multiply(shrink));
          });
          parcels.instanceMatrix.needsUpdate = true;
        }
        // One crate at a time comes forward, as if somebody had asked for it.
        const lap = at / 2.6;
        const now = (Math.floor(lap) * 5 + 2) % LESSONS.length;
        const out = still || t < 0.8 ? 0 : Math.sin(ease(lap % 1) * Math.PI) * 0.16;
        crates.forEach((crate, i) => {
          crate.position.z = homes[i] - (i === now ? out : 0);
        });
        rooms.group.updateWorldMatrix(true, false);
        rooms.group.localToWorld(eyes.set(9.3, floorY(0) + 1.8, -7.2));
        rooms.group.localToWorld(reach.copy(crates[now].position).setY(crates[now].position.y + 0.2));
        // To his friend he turns halfway, and he has it in writing.
        const goal = Math.PI + (chatting ? -0.6 : 0.35);
        facing = still ? goal : facing + (goal - facing) * (1 - Math.exp(-3.5 * dt));
        sayed.root.rotation.y = facing;
        sayed.root.updateMatrixWorld(true);
        let looks = time % 5.2 < 3 ? eyes : reach;
        let points: THREE.Vector3 | null = null;
        if (chatting) {
          looks = rooms.group.localToWorld(reach.set(9.5, floorY(0) + 1.6, -2.0));
          rooms.group.localToWorld(ledger.set(7.72, floorY(0) + 1.12, -0.78));
          if (speaker === "sayed" && turn === 3) [looks, points] = [ledger, ledger];
          else if (speaker === "sayed" && turn > 7) looks = eyes;
        }
        sayed.update(still ? 0.4 : dt, 0, looks, points);
      }

      if (rooms.levels[1].visible) {
        const t = wake.wall.step(stop, dt, still);
        if (t !== lit) {
          lit = t;
          for (let i = 0; i < COVERS.count; i++) {
            const { x, y } = cover(i);
            const on = between(t, (i / COVERS.count) * 0.85, (i / COVERS.count) * 0.85 + 0.12);
            matrix.makeScale(cell.w * Math.max(0.0001, 1 - on), cell.h, 1).setPosition(x, y, INNER.z0 + 0.115);
            shades.setMatrixAt(i, matrix);
          }
          shades.instanceMatrix.needsUpdate = true;
        }
        const { x, y } = cover((Math.floor(at / 1.1) * 23) % COVERS.count);
        marker.visible = t > 0.98;
        marker.position.set(x, y, INNER.z0 + 0.125);
      }

      if (rooms.levels[2].visible) {
        const t = wake.games.step(stop, dt, still);
        alarm.emissiveIntensity = 0.1 + t * (1.2 + Math.sin(at * 5) * 1.1);
        for (const bar of bars) {
          const k = bar.userData.k as number;
          const tall = 0.08 + ease(t) * (0.12 + k * 0.055 + Math.sin(at * 2.2 + k) * 0.03);
          bar.scale.y = tall;
          bar.position.y = floorY(2) + 1.3 + tall / 2;
        }
        for (const seat of lines) {
          const k = seat.userData.k as number;
          seat.visible = still ? k % 3 !== 0 : t < 0.2 || Math.sin(k * 12.9 + Math.floor(at * 1.4) * 0.7) > -0.35;
        }
      }

      if (rooms.levels[3].visible) {
        const t = wake.code.step(stop, dt, still);
        typed.forEach((line, i) => {
          const wide = 3.3;
          // A few letters at a time, the way a person types.
          const share = between(t, i * 0.15, i * 0.15 + 0.14);
          const shown = Math.max(0.001, still ? 1 : Math.floor(share * 12) / 12);
          const map = (line.material as THREE.MeshBasicMaterial).map;
          line.scale.x = wide * shown;
          line.position.x = 10.1 - wide / 2 + (wide * shown) / 2;
          if (map) map.repeat.x = shown;
        });
        tick.scale.setScalar(Math.max(0.001, between(t, 0.82, 0.92)));
      }
    },
  };
}
