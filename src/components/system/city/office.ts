/**
 * The office: the CV on the desk, the ways to reach him on the wall, and the
 * certificates upstairs. The frames are drawn for this room, they are not
 * copies of the documents.
 */

import * as THREE from "three";
import { siteConfig } from "@/lib/constants";
import { Kit, seeded } from "./kit";
import {
  atDoor, between, createRooms, floorY, onLeft, onRight, plant, rug, shelves, Waking,
  type Interior, type Marks, type Tools,
} from "./rooms";

export const officeMarks: Marks = {
  "office-door": atDoor,
  "office-desk": onRight([11.3, 1.4, -2.0], { frame: { from: [7.6, 0.1, -1.2], to: [12.4, 3.3, -1.2] } }),
  "office-certificates": onLeft([8.6, 1.9, -9.6], { frame: { from: [7.6, 0.4, -9.5], to: [12.7, 3.2, -9.5] } }),
  // Good night: he turns his back to the wall and talks to the visitor.
  goodnight: {
    guide: [8.15, -5.9], shows: null, eye: [10.7, 1.75, -2.7],
    frame: { from: [7.7, 0.5, -9.5], to: [11.0, 3.0, -9.5] },
    tall: { guide: [8.1, -5.9], eye: [9.8, 1.75, -2.2], frame: { from: [7.6, 0.6, -9.5], to: [9.6, 2.9, -9.5] } },
  },
};

const WAYS = [
  { name: "Email", ar: "الإيميل", tone: "#b5533c", mark: "@" },
  { name: "LinkedIn", ar: "LinkedIn", tone: "#2f6a9a", mark: "in" },
  { name: "GitHub", ar: "GitHub", tone: "#39414a", mark: "</>" },
] as const;

const CERTIFICATES = [
  { title: "AWS Certified AI Practitioner", ar: "AWS Certified AI Practitioner", by: "Amazon Web Services", byAr: "Amazon Web Services", year: "2026", tone: "#d98a2b" },
  { title: "B.Sc. Computing and Data Science", ar: "بكالوريوس حاسبات وعلوم بيانات", by: "Alexandria University", byAr: "جامعة الإسكندرية", year: "2025", tone: "#2f5a86" },
  { title: "HCIA-AI", ar: "HCIA-AI", by: "NTI and Huawei", byAr: "NTI وهواوي", year: "2024", tone: "#a83a32" },
] as const;

export function createOffice(tools: Tools): Interior {
  const { paint } = tools;
  const rooms = createRooms(tools, { walls: ["#8c5a50", "#4f6a78"], dado: ["#54332c", "#2b3f4a"], front: true });
  const { walnut, oak, brass, gilt, iron, cream } = rooms.palette;
  const random = seeded(41);
  const spines = ["#7a3b2e", "#c08a3a", "#2f5a66", "#d9c9a3", "#4f6b48"].map((c) => paint.flat(c, 0.75));

  // Ground floor: the desk, the CV, the wall --------------------------------------
  const plates: THREE.Mesh[] = [];
  let cv: THREE.Mesh;
  {
    const kit = new Kit();
    const y = floorY(0);
    kit.box(walnut, [2.7, 0.86, 0.95], [11.0, y + 0.43, -2.1], 0.03);
    kit.box(oak, [2.85, 0.06, 1.1], [11.0, y + 0.89, -2.1], 0.02);
    for (let k = 0; k < 3; k++) kit.box(oak, [0.78, 0.62, 0.03], [10.12 + k * 0.88, y + 0.44, -2.59], 0.01);
    // The CV on a slanted stand, big enough to read its name.
    kit.box(walnut, [0.86, 0.05, 0.3], [11.2, y + 0.94, -2.2], 0.01);
    kit.box(walnut, [0.86, 1.1, 0.03], [11.2, y + 1.47, -2.02], 0.01, [-0.22, 0, 0]);
    // A lamp, a phone, a bell, papers.
    kit.cylinder(brass, 0.11, 0.13, 0.03, [12.05, y + 0.935, -1.95], 20);
    kit.cylinder(brass, 0.012, 0.012, 0.5, [12.05, y + 1.18, -1.95], 8);
    kit.cylinder(paint.flat("#2f6a4a", 0.4), 0.08, 0.19, 0.16, [12.05, y + 1.48, -1.95], 24);
    kit.ball(paint.glow("#ffe0ac", 2.2), 0.055, [12.05, y + 1.4, -1.95]);
    kit.box(iron, [0.26, 0.09, 0.2], [10.05, y + 0.97, -2.05], 0.03);
    kit.box(iron, [0.3, 0.05, 0.07], [10.05, y + 1.05, -2.05], 0.02);
    for (let p = 0; p < 4; p++) kit.box(cream, [0.21, 0.008, 0.3], [10.45, y + 0.925 + p * 0.009, -2.2], 0, [0, p * 0.1 - 0.15, 0]);
    rug(kit, paint, 0, 10, -5.4, 4.6, 2.6, ["#3a2c4a", "#d8c08a", "#35586a"]);
    for (const x of [8.2, 10.6]) shelves(kit, rooms, 0, x, -1, 2.3, { colors: spines, random, rows: 5, gap: 0.2 });
    plant(kit, paint, [13.15, y, -0.95], random);
    plant(kit, paint, [12.6, y, -9.0], random);
    rooms.build(0, kit);
    const sheet = rooms.signs.card(640, 820, (c, w, h, say, rtl) => {
      const x = (at: number) => (rtl ? w - at : at);
      const bar = (at: number, top: number, wide: number, tall: number, tone: string) => {
        c.fillStyle = tone;
        c.fillRect(rtl ? w - at - wide : at, top, wide, tall);
      };
      c.fillStyle = "#fdfaf2";
      c.fillRect(0, 0, w, h);
      bar(0, 0, w, 16, "#35586a");
      c.fillStyle = "#1d2a33";
      c.textAlign = rtl ? "right" : "left";
      c.font = `700 58px ${tools.font}`;
      c.fillText(siteConfig.name, x(44), 104, w - 88);
      c.font = `500 34px ${tools.font}`;
      c.fillStyle = "#35586a";
      c.fillText(siteConfig.role, x(44), 156, w - 88);
      let top = 214;
      for (const heading of [say("Experience", "الخبرة"), say("Projects", "المشاريع"), say("Skills", "المهارات")]) {
        c.font = `600 34px ${tools.font}`;
        c.fillStyle = "#1d2a33";
        c.fillText(heading, x(44), top + 30);
        for (let k = 0; k < 4; k++) bar(44, top + 54 + k * 28, [540, 500, 530, 330][k], 11, "#c9cfd2");
        top += 196;
      }
    }, 0.86);
    cv = rooms.part(0, new THREE.PlaneGeometry(0.8, 1.025), sheet, [11.2, y + 1.475, -2.045]);
    cv.rotation.set(0.22, Math.PI, 0, "YXZ");
    // Three doors out of here, each with its own plate.
    WAYS.forEach((way, k) => {
      const x = 9.55 - k * 0.95;
      const face = rooms.signs.card(360, 440, (c, w, h, say) => {
        c.fillStyle = way.tone;
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#ffffff";
        c.textAlign = "center";
        c.font = `700 ${way.mark.length > 2 ? 120 : 170}px ${tools.font}`;
        c.fillText(way.mark, w / 2, 230);
        c.font = `600 62px ${tools.font}`;
        c.fillText(say(way.name, way.ar), w / 2, 376, w - 40);
      });
      const back = rooms.part(0, new THREE.BoxGeometry(0.86, 1.04, 0.06), gilt, [x, y + 1.95, -0.31]);
      const plate = new THREE.Mesh(tools.own(new THREE.PlaneGeometry(0.8, 0.98)), face);
      plate.rotation.y = Math.PI;
      plate.position.z = -0.032;
      back.add(plate);
      plates.push(back);
    });
    rooms.board(0, { x: 8.6, y: 2.86, w: 2.7, h: 0.44, side: 1 }, (pen, w, h) => {
      pen.fill("#2b1f1b", 0, 0, w, h);
      pen.text(pen.say("How to reach him", "توصله إزاي"), w / 2, h * 0.7, h * 0.52, "#ffe6ad", { center: true, width: w * 0.92 });
    });
    rooms.board(0, { x: 11.35, y: 2.86, w: 2.1, h: 0.44, side: 1 }, (pen, w, h) => {
      pen.fill("#f4ead2", 0, 0, w, h);
      pen.text(pen.say("Open to work", "فاتح لشغل جديد"), w / 2, h * 0.7, h * 0.52, "#3a2a20", { center: true, width: w * 0.92 });
    });
  }

  // First floor: three frames under their own lamps -----------------------------------
  const lights: THREE.MeshStandardMaterial[] = [];
  {
    const kit = new Kit();
    const y = floorY(1);
    CERTIFICATES.forEach((item, k) => {
      const x = 8.5 + k * 1.62;
      rooms.board(1, { x, y: 1.95, w: 1.42, h: 1.1, side: -1, frame: gilt }, (pen, w, h) => {
        const { c } = pen;
        pen.fill("#fbf6e8", 0, 0, w, h);
        c.strokeStyle = item.tone;
        c.lineWidth = w * 0.012;
        c.strokeRect(w * 0.045, h * 0.055, w * 0.91, h * 0.89);
        pen.fill(item.tone, w * 0.4, h * 0.15, w * 0.2, h * 0.018);
        // The title on one line, or on two when it is long.
        const title = pen.say(item.title, item.ar);
        const parts = title.split(" ");
        const half = title.length > 16 ? Math.ceil(parts.length / 2) : parts.length;
        const lines = [parts.slice(0, half).join(" "), parts.slice(half).join(" ")].filter(Boolean);
        lines.forEach((line, i) => pen.text(line, w / 2, h * (lines.length > 1 ? 0.33 + i * 0.13 : 0.41), h * 0.115, "#23303a", { center: true, width: w * 0.82 }));
        pen.text(pen.say(item.by, item.byAr), w / 2, h * 0.63, h * 0.072, "#5b6770", { center: true, weight: 500, width: w * 0.8 });
        pen.text(item.year, w / 2, h * 0.83, h * 0.13, item.tone, { center: true, weight: 700 });
      });
      kit.cylinder(brass, 0.014, 0.014, 0.26, [x, y + 2.78, -9.6], 8, [Math.PI / 2, 0, 0]);
      kit.cylinder(brass, 0.05, 0.05, 0.6, [x, y + 2.76, -9.46], 16, [0, 0, Math.PI / 2]);
      const tube = tools.own(new THREE.MeshStandardMaterial({ color: "#8a7a58", emissive: "#ffd9a0", emissiveIntensity: 0.1 }));
      rooms.part(1, new THREE.BoxGeometry(0.52, 0.02, 0.05), tube, [x, y + 2.705, -9.46]);
      lights.push(tube);
    });
    // A place to sit and look at them.
    kit.box(paint.flat("#7a4a3a", 0.95), [2.6, 0.2, 0.7], [10.1, y + 0.42, -6.9], 0.08);
    for (const e of [-1.1, 1.1]) kit.box(walnut, [0.08, 0.34, 0.6], [10.1 + e, y + 0.17, -6.9], 0.01);
    rug(kit, paint, 1, 10.1, -7.0, 4.4, 2.2, ["#26343d", "#d8c08a", "#8c5a50"]);
    for (const x of [8.2, 10.6]) shelves(kit, rooms, 1, x, 1, 2.3, { colors: spines, random, rows: 4, gap: 0.25 });
    plant(kit, paint, [13.2, y, -9.1], random);
    plant(kit, paint, [13.2, y, -0.95], random);
    rooms.build(1, kit);
  }

  const wake = { desk: new Waking("office-desk", 2.6), frames: new Waking("office-certificates", 3) };
  return {
    group: rooms.group,
    reveal: rooms.reveal,
    speak: (language) => rooms.signs.speak(language),
    update(time, dt, stop, liftY, still) {
      rooms.ride(liftY);
      if (rooms.levels[0].visible) {
        const t = wake.desk.step(stop, dt, still);
        plates.forEach((plate, i) => {
          // Each turns to the visitor in its moment.
          plate.rotation.y = Math.sin(between(t, 0.2 + i * 0.22, 0.56 + i * 0.22) * Math.PI) * 0.5;
        });
      }
      if (rooms.levels[1].visible) {
        const t = wake.frames.step(stop === "goodnight" ? "office-certificates" : stop, dt, still);
        lights.forEach((light, i) => {
          light.emissiveIntensity = 0.1 + between(t, i * 0.3, i * 0.3 + 0.2) * 2.4;
        });
      }
    },
  };
}
