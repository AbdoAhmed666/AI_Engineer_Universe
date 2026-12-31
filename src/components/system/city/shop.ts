/**
 * The Shop Assistant building, inside and out.
 *
 * Four floors around an open lift, one per layer of the system. Everything
 * on a floor is one of that layer's documented parts made into an object.
 * Nothing here shows the shop's own numbers: the sales table is a pattern,
 * and the two phone screens come from the public demo shop.
 */

import * as THREE from "three";
import { publicFile } from "@/lib/utils";
import { Kit, printed, seeded } from "./kit";
import { createRooms, floorY, INNER as inner, LIFT, straight, type Interior, type Marks, type Tools } from "./rooms";
import { FRONT, PAVEMENT, SHOP, signBoard } from "./street";

export const shopMarks: Marks = {
  // He stands to the left of what he shows: the lantern is in his right hand.
  street: {
    guide: [-0.7, 6.7], shows: null, eye: [0.7, 1.62, 10.2],
    frame: { from: [2.4, 0.4, -12], to: [5.6, 4.6, -5] },
    tall: { guide: [-0.75, 6.4], eye: [-0.05, 1.6, 10.6], frame: { from: [-7, 2, -118], to: [7, 27, -118] } },
  },
  door: {
    guide: [4.75, -7.6], shows: [5.8, 3.0, -5.6], eye: [-2.4, 1.75, -2.6],
    frame: { from: [5.8, 0.1, -8.8], to: [5.8, 3.95, -1.2] },
    tall: { guide: [4.85, -6.75], eye: [-3.2, 1.8, -3.9], frame: { from: [5.8, 0.1, -7.1], to: [5.8, 3.95, -2.95] } },
  },
  server: {
    guide: [11.95, -2.85], shows: [10.4, 1.5, -2], eye: [9.5, 1.7, -6.3],
    frame: { from: [8.2, 0.3, -1.8], to: [11.6, 3.1, -1.8] },
    tall: { guide: [11.15, -3.0], eye: [10.0, 1.75, -7.4], frame: { from: [9.3, 0.4, -1.9], to: [11, 2.7, -1.9] } },
  },
  sync: {
    guide: [8.25, -8.1], shows: [10.4, 1.9, -9.3], eye: [10.1, 1.7, -4.2],
    frame: { from: [8.8, 0.2, -9.4], to: [11.1, 3.3, -9.4] },
    tall: { guide: [8.45, -8.3], eye: [9.7, 1.7, -2.6] },
  },
  forecast: {
    guide: [12.85, -3.0], shows: [11.6, 1.15, -2.1], eye: [9.0, 2.2, -7.0],
    frame: { from: [7.5, 0.5, -1.2], to: [12.2, 3.35, -1.2] },
    tall: { guide: [11.7, -3.35], shows: [10.6, 1.15, -2.1], eye: [9.9, 2.3, -9.2], frame: { from: [7.7, 0.7, -0.4], to: [11.8, 3.3, -0.4] } },
  },
  benchmark: {
    guide: [7.25, -7.9], shows: [8.35, 1.5, -9], eye: [10.0, 1.75, -3.4],
    frame: { from: [7.75, 0.2, -9.3], to: [12.0, 3.4, -9.3] },
    tall: { guide: [7.35, -8.35], eye: [9.9, 1.85, -1.6], frame: { from: [7.75, 0.2, -9.3], to: [12.45, 3.4, -9.3] } },
  },
  alerts: {
    guide: [12.65, -1.85], shows: [11.5, 2.05, -0.5], eye: [9.6, 1.75, -6.5],
    frame: { from: [7.7, 0.5, -0.5], to: [12.2, 2.9, -0.5] },
    tall: { guide: [12.2, -2.1], eye: [10, 1.75, -8.6] },
  },
  traders: {
    guide: [7.15, -8.0], shows: [8.3, 1.9, -9.6], eye: [9.4, 1.7, -4.4],
    frame: { from: [7.75, 0.7, -9.6], to: [11.05, 3.0, -9.6] },
    tall: { guide: [7.3, -8.5], eye: [9.2, 1.75, -2.2] },
  },
  search: {
    guide: [10.6, -8.1], shows: [11.9, 2.0, -9.6], eye: [12.1, 1.7, -4.7],
    frame: { from: [11.1, 0.1, -9.5], to: [13.4, 2.75, -9.5] },
    tall: { guide: [10.75, -8.5], eye: [11.9, 1.75, -2.7] },
  },
  questions: {
    guide: [11.75, -1.95], shows: [10.4, 1.9, -0.6], eye: [9.9, 1.6, -5.4],
    frame: { from: [8.9, 0.1, -0.6], to: [11.1, 3.1, -0.6] },
    tall: { guide: [11.5, -1.85], eye: [10.2, 1.6, -6.4] },
  },
  reports: {
    guide: [8.25, -8.05], shows: [9.6, 1.9, -9.5], eye: [10.1, 1.6, -4.6],
    frame: { from: [8.9, 0.1, -9.4], to: [11.1, 3.1, -9.4] },
    tall: { guide: [8.5, -8.15], eye: [9.8, 1.6, -3.6] },
  },
};
/** What the four benchmark columns stand for: total miss over total sold. */
const METHODS = [
  { name: "13-week average", ar: "متوسط 13 أسبوع", miss: 86.1 },
  { name: "Croston", ar: "Croston", miss: 87.8 },
  { name: "8-week average", ar: "متوسط 8 أسابيع", miss: 89.9 },
  { name: "ML model", ar: "موديل ML", miss: 90.6 },
] as const;

const DADO_COLORS = ["#7d5f3c", "#2c5561", "#6f3426", "#41607d"] as const;
const FLOOR_COLORS = ["#c2a273", "#4f7f8c", "#a8614c", "#6d8fae"] as const;

export function createShop(tools: Tools, name: string): Interior {
  const { own, paint, font } = tools;
  const { z0, z1, depth, floor: H, floors } = SHOP;
  const rooms = createRooms(tools, { walls: FLOOR_COLORS, dado: DADO_COLORS });
  const { group, levels, hang, signs } = rooms;
  const { walnut, oak, trim, cream, brass, iron } = rooms.palette;
  const facade = paint.wall("#d8b98a");
  const shutter = paint.flat("#2f6a63", 0.65);
  const glass = own(new THREE.MeshStandardMaterial({
    color: "#cfe0ea", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.14, depthWrite: false,
  }));
  const card = signs.card.bind(signs);

  // The front ----------------------------------------------------------------
  const shell = new Kit();
  // The gaps to the houses next door.
  for (const [from, to] of [[z0 - 0.75, z0 + 0.06], [z1 - 0.06, z1 + 0.55]]) {
    shell.box(facade, [depth, floors * H + 1, to - from], [FRONT + depth / 2 + 0.14, PAVEMENT + (floors * H + 1) / 2 - 0.2, (from + to) / 2]);
  }
  const windows = [z0 + 2.1, (z0 + z1) / 2, z1 - 2.1];
  for (let level = 0; level < floors; level++) {
    const y = floorY(level);
    const paper = paint.wall(FLOOR_COLORS[level]);

    // Front wall: shop windows and door below, tall windows above.
    const holes = level === 0
      ? windows.map((at, i) => i === 1
        ? { at, width: 1.9, bottom: y, top: y + 2.75 }
        : { at, width: 2.7, bottom: y + 0.55, top: y + 2.75 })
      : windows.map((at) => ({ at, width: 1.5, bottom: y + 0.75, top: y + 2.85 }));
    shell.wall(facade, FRONT + 0.08, 0.24, [z0, z1], [y - (level ? 0.3 : 0), y + H - 0.3], holes);
    shell.wall(paper, FRONT + 0.25, 0.1, [z0, z1], [y - (level ? 0.3 : 0), y + H - 0.3], holes);
    holes.forEach((o, i) => {
      const h = o.top - o.bottom;
      const cy = (o.top + o.bottom) / 2;
      const wide = o.width + 0.36;
      shell.box(trim, [0.42, 0.18, wide], [FRONT + 0.05, o.top + 0.09, o.at], 0.03);
      for (const s of [-1, 1]) shell.box(trim, [0.36, h, 0.18], [FRONT + 0.08, cy, o.at + s * (o.width / 2 + 0.09)], 0.02);
      const isDoor = level === 0 && i === 1;
      if (!isDoor) {
        shell.box(trim, [0.5, 0.1, wide], [FRONT + 0.05, o.bottom - 0.05, o.at], 0.03);
        const panes = level === 0 ? 3 : 2;
        for (let k = 1; k < panes; k++) shell.box(iron, [0.05, h, 0.05], [FRONT + 0.08, cy, o.at - o.width / 2 + (k * o.width) / panes]);
        shell.box(iron, [0.05, 0.05, o.width], [FRONT + 0.08, o.bottom + h * 0.72, o.at]);
        shell.box(glass, [0.02, h, o.width], [FRONT + 0.08, cy, o.at]);
        if (level > 0) for (const s of [-1, 1]) {
          const leaf = 0.72;
          const zz = o.at + s * (o.width / 2 + 0.2 + leaf / 2);
          shell.box(shutter, [0.06, h, leaf], [FRONT - 0.09, cy, zz], 0.015);
          for (let k = 0; k < 11; k++) shell.box(shutter, [0.04, 0.05, leaf - 0.12], [FRONT - 0.125, o.bottom + ((k + 0.6) * h) / 11.2, zz], 0, [0, 0, 0.5]);
        }
      } else {
        // The door stands open, folded back into the room.
        for (const s of [-1, 1]) {
          shell.box(shutter, [0.92, 2.62, 0.07], [FRONT + 0.72, y + 1.33, o.at + s * 0.99], 0.02);
          shell.box(glass, [0.6, 1.2, 0.09], [FRONT + 0.72, y + 1.75, o.at + s * 0.99]);
        }
      }
    });
    if (level > 0) shell.box(trim, [0.3, 0.22, z1 - z0 + 0.1], [FRONT, y - 0.18, LIFT.z], 0.04);
  }
  const roof = floorY(floors) - 0.3;
  shell.box(cream, [depth + 0.3, 0.3, z1 - z0], [FRONT + depth / 2, roof + 0.15, LIFT.z]);
  shell.box(trim, [0.6, 0.24, z1 - z0 + 0.2], [FRONT - 0.12, roof + 0.1, LIFT.z], 0.05);
  shell.box(facade, [0.3, 0.9, z1 - z0], [FRONT + 0.1, roof + 0.7, LIFT.z]);
  shell.box(trim, [0.42, 0.12, z1 - z0 + 0.1], [FRONT + 0.1, roof + 1.18, LIFT.z], 0.03);
  // The signal mast on the roof, as in the harbor.
  shell.cylinder(iron, 0.05, 0.12, 5, [FRONT + 2.6, roof + 2.8, LIFT.z], 8);
  for (const r of [0.9, 1.8, 2.7]) shell.box(iron, [0.05, 0.05, 1.7 - r * 0.4], [FRONT + 2.6, roof + 1.8 + r, LIFT.z]);
  shell.ball(paint.glow("#ffb95e", 3), 0.16, [FRONT + 2.6, roof + 5.4, LIFT.z]);
  // Striped awnings over the shop windows, crates and tyres outside.
  const stripe = [paint.flat("#2f6a63", 0.85), paint.flat("#eadfc6", 0.85)];
  for (const at of [windows[0], windows[2]]) {
    for (let k = 0; k < 9; k++) {
      shell.box(stripe[k % 2], [1.25, 0.04, 0.34], [FRONT - 0.58, PAVEMENT + 2.86, at - 1.36 + k * 0.34], 0, [0, 0, 0.34]);
      shell.box(stripe[k % 2], [0.03, 0.2, 0.34], [FRONT - 1.17, PAVEMENT + 2.56, at - 1.36 + k * 0.34]);
    }
  }
  const rubber = paint.flat("#1a1b1d", 0.85);
  const tyre = (kit: Kit, x: number, y: number, z: number, upright: boolean) => {
    kit.add(rubber, new THREE.TorusGeometry(0.26, 0.11, 12, 28), [x, y, z], upright ? [0, 0.25, 0] : [Math.PI / 2, 0, 0]);
    kit.add(paint.flat("#8a8f96", 0.3, 0.8), new THREE.TorusGeometry(0.15, 0.025, 8, 22), [x, y, z], upright ? [0, 0.25, 0] : [Math.PI / 2, 0, 0]);
  };
  for (let k = 0; k < 3; k++) tyre(shell, FRONT - 0.55, PAVEMENT + 0.12 + k * 0.23, z1 - 0.7, false);
  shell.box(oak, [0.7, 0.5, 0.9], [FRONT - 0.5, PAVEMENT + 0.25, z0 + 0.8], 0.02);
  shell.box(oak, [0.5, 0.4, 0.6], [FRONT - 0.5, PAVEMENT + 0.7, z0 + 0.8], 0.02);
  const front = new THREE.Group();
  shell.build(front, true);
  group.add(front);
  const { mesh: sign, width: signWidth } = signBoard(own, name, font, 0.72, { ground: "#1d4a45", ink: "#ffe6ad" });
  sign.position.set(FRONT - 0.16, PAVEMENT + 3.3, LIFT.z);
  sign.rotation.y = -Math.PI / 2;
  const signBack = new THREE.Mesh(own(new THREE.BoxGeometry(0.12, 0.86, signWidth + 0.16)), brass);
  signBack.position.set(FRONT - 0.09, PAVEMENT + 3.3, LIFT.z);
  front.add(signBack, sign);

  // Ground floor: the counter, the old computer, the tube -------------------
  {
    const kit = new Kit();
    const y = floorY(0);
    const beige = paint.flat("#d3c8ad", 0.6);
    kit.box(walnut, [4.4, 1.0, 0.85], [10, y + 0.5, -1.75], 0.03);
    kit.box(oak, [4.6, 0.07, 1.05], [10, y + 1.035, -1.75], 0.025);
    for (let k = 0; k < 5; k++) kit.box(oak, [0.72, 0.66, 0.03], [8.24 + k * 0.88, y + 0.5, -2.19], 0.01);
    kit.box(beige, [0.72, 0.16, 0.52], [10, y + 1.15, -1.7], 0.02);
    kit.box(beige, [0.66, 0.54, 0.34], [10, y + 1.51, -1.86], 0.05);
    kit.box(beige, [0.46, 0.4, 0.36], [10, y + 1.5, -1.58], 0.08);
    kit.box(beige, [0.62, 0.035, 0.22], [10, y + 1.09, -2.12], 0.012);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) kit.box(cream, [0.034, 0.018, 0.034], [9.745 + k * 0.0425, y + 1.112, -2.2 + r * 0.047]);
    // Shelves of parts behind the counter, and along the other wall.
    const random = seeded(5);
    const tones = ["#b5533c", "#d6a34a", "#3f6f8a", "#e4d6b4", "#5e7f5b"].map((c) => paint.flat(c, 0.8));
    const shelf = (cx: number, side: 1 | -1, w: number) => {
      const wz = side === 1 ? inner.z1 - 0.24 : inner.z0 + 0.24;
      for (let r = 0; r < 4; r++) {
        const sy = y + 0.75 + r * 0.66;
        kit.box(oak, [w, 0.05, 0.42], [cx, sy, wz], 0.01);
        for (let sx = cx - w / 2 + 0.2; sx < cx + w / 2 - 0.18;) {
          const bw = 0.2 + random() * 0.24;
          const bh = 0.2 + random() * 0.3;
          if (random() > 0.16) kit.box(tones[Math.floor(random() * 5)], [bw, bh, 0.3], [sx + bw / 2, sy + 0.03 + bh / 2, wz], 0.012);
          sx += bw + 0.03;
        }
      }
      for (const e of [-1, 0, 1]) kit.box(walnut, [0.06, 2.95, 0.42], [cx + (e * w) / 2, y + 1.48, wz], 0.01);
    };
    shelf(10, 1, 5.6);
    shelf(7.3, -1, 1.6);
    shelf(12.6, -1, 2.2);
    for (let k = 0; k < 4; k++) tyre(kit, 12.95, y + 0.12 + k * 0.23, -1.5, false);
    tyre(kit, 12.3, y + 0.38, -9.1, true);
    // The clock and the tube.
    kit.cylinder(brass, 0.46, 0.46, 0.08, [9.3, y + 2.45, inner.z0 + 0.08], 40, [Math.PI / 2, 0, 0]);
    for (const c of [0.0, 0.62, 1.9]) kit.cylinder(brass, 0.19, 0.19, 0.09, [10.6, y + 0.72 + c, -9.35], 24);
    kit.box(walnut, [0.8, 0.62, 0.6], [10.6, y + 0.31, -9.35], 0.03);
    kit.build(levels[0], true);
    hang(0, card(512, 384, (c, w, h) => {
      c.fillStyle = "#06264a";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#9fd0ff";
      c.font = `600 30px ui-monospace, Menlo, monospace`;
      c.fillText("SQL Server 2008", 34, 62);
      c.font = `24px ui-monospace, Menlo, monospace`;
      c.fillStyle = "#6fa8dc";
      ["items", "invoices", "traders", "payments"].forEach((t, i) => c.fillText(`> ${t}`, 34, 118 + i * 38));
      c.fillStyle = "#ffd27a";
      c.fillText("READ ONLY", 34, 330);
    }), 0.54, 0.4, 10, 1.52, 1).position.z = -2.035;
    hang(0, card(256, 256, (c, w, h) => {
      c.fillStyle = "#f6edd6";
      c.fillRect(0, 0, w, h);
      c.translate(w / 2, h / 2);
      c.fillStyle = "rgba(47,106,99,0.28)";
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 100, -Math.PI / 2, Math.PI / 2);
      c.fill();
      for (let k = 0; k < 12; k++) {
        c.fillStyle = "#2b2622";
        c.save();
        c.rotate((k * Math.PI) / 6);
        c.fillRect(-3, -112, 6, k % 3 ? 12 : 22);
        c.restore();
      }
    }), 0.8, 0.8, 9.3, 2.45, -1, 0.125).geometry = own(new THREE.CircleGeometry(0.42, 40));
  }
  const hand = new THREE.Group();
  hand.position.set(9.3, floorY(0) + 2.45, inner.z0 + 0.15);
  const pointer = new THREE.Mesh(own(new THREE.BoxGeometry(0.022, 0.36, 0.012)), paint.flat("#2b2622"));
  pointer.position.y = 0.16;
  const boss = new THREE.Mesh(own(new THREE.SphereGeometry(0.03, 12, 10)), brass);
  hand.add(pointer, boss);
  levels[0].add(hand);

  // The tube runs through every floor; the copy travels up it.
  const tubeMaterial = own(new THREE.MeshStandardMaterial({ color: "#d9eef2", roughness: 0.04, transparent: true, opacity: 0.24, depthWrite: false }));
  const corner = floorY(0) + 3.22;
  const way = new THREE.CatmullRomCurve3(
    [[10.6, floorY(0) + 0.62], [10.6, corner - 0.35], [10.72, corner - 0.1], [11, corner], [15.1, corner], [15.42, corner + 0.12], [15.55, corner + 0.4], [15.55, floorY(floors) - 0.7]]
      .map(([x, y]) => new THREE.Vector3(x, y, -9.35)),
    false, "catmullrom", 0.05
  );
  group.add(new THREE.Mesh(own(new THREE.TubeGeometry(way, 160, 0.14, 18)), tubeMaterial));
  const capsules = [0, 1, 2].map(() => {
    const c = new THREE.Mesh(own(new THREE.CapsuleGeometry(0.085, 0.2, 6, 14)), paint.glow("#ffc56b", 2.3));
    c.position.set(10.6, 0, -9.35);
    group.add(c);
    return c;
  });

  // First floor: the sales table and the four columns ----------------------
  const WEEKS = 68;
  const ROWS = 9;
  const bars = new THREE.InstancedMesh(
    own(new RoundedBar()),
    own(new THREE.MeshStandardMaterial({ roughness: 0.45 })),
    WEEKS * ROWS
  );
  const barHeights = new Float32Array(WEEKS * ROWS);
  const columns: THREE.Mesh[] = [];
  {
    const kit = new Kit();
    const y = floorY(1);
    kit.box(walnut, [5.3, 0.09, 1.6], [10, y + 0.86, -1.9], 0.03);
    kit.box(paint.flat("#17323c", 0.6), [5.05, 0.03, 1.36], [10, y + 0.91, -1.9], 0.01);
    for (const tx of [-2.45, 2.45]) for (const tz of [-0.62, 0.62]) kit.cylinder(walnut, 0.05, 0.035, 0.84, [10 + tx, y + 0.42, -1.9 + tz], 12);
    kit.box(walnut, [4.6, 0.3, 0.9], [10, y + 0.15, -9.0], 0.03);
    kit.box(oak, [4.7, 0.05, 1.0], [10, y + 0.32, -9.0], 0.02);
    // Rolled charts, for a room people work in.
    for (let k = 0; k < 5; k++) kit.cylinder(cream, 0.035, 0.035, 0.85, [6.95 + (k % 3) * 0.09, y + 0.45, -0.8 - (k % 2) * 0.09], 10, [0.08, 0, 0.05 * k]);
    kit.cylinder(brass, 0.2, 0.17, 0.5, [7.05, y + 0.25, -0.84], 18);
    // The four weeks nobody has seen yet, asked on the wall above the table.
    kit.box(walnut, [3.94, 1.5, 0.06], [9.75, y + 2.42, inner.z1 - 0.05], 0.03);
    hang(1, card(1560, 580, (c, w, h, say, rtl) => {
      const from = rtl ? w - 60 : 60;
      c.fillStyle = "#12303a";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffe6ad";
      c.font = `600 74px ${font}`;
      c.textAlign = rtl ? "right" : "left";
      c.fillText(say("What will sell in the next four weeks?", "هيتباع كام في الأربع أسابيع الجايين؟"), from, 112);
      const slot = (w - 120) / (WEEKS + 4);
      const random = seeded(17);
      const foot = 446;
      for (let k = 0; k < WEEKS; k++) {
        const burst = random() > 0.4 ? 24 + random() * random() * 210 : 7;
        c.fillStyle = "#6fb0bc";
        c.fillRect(60 + k * slot, foot - burst, slot - 5, burst);
      }
      c.fillStyle = "rgba(255,197,107,0.16)";
      c.fillRect(60 + WEEKS * slot - 2, 176, slot * 4, foot - 176);
      c.strokeStyle = "#ffc56b";
      c.lineWidth = 5;
      c.setLineDash([14, 10]);
      c.strokeRect(60 + WEEKS * slot - 2, 176, slot * 4, foot - 176);
      c.setLineDash([]);
      c.fillStyle = "#ffc56b";
      c.textAlign = "center";
      c.font = `700 104px ${font}`;
      c.fillText("?", 60 + (WEEKS + 2) * slot - 2, 346);
      c.textAlign = rtl ? "right" : "left";
      c.fillStyle = "#c9dde1";
      c.font = `500 44px ${font}`;
      c.fillText(say("68 weeks of sales, about 1,100 items", "68 أسبوع مبيعات، حوالي 1,100 صنف"), from, 520);
      c.textAlign = rtl ? "left" : "right";
      c.fillStyle = "#8fb3bb";
      c.font = `400 36px ${font}`;
      c.fillText(say("Bars show the idea", "العواميد للتوضيح"), w - from, 520);
    }), 3.78, 1.405, 9.75, 2.42, 1, 0.09);
    // One ledger a week, 68 of them.
    const spines = ["#7a3b2e", "#c08a3a", "#2f5a66", "#d9c9a3", "#4f6b48"].map((c) => paint.flat(c, 0.75));
    const spine = seeded(23);
    kit.box(walnut, [1.92, 2.5, 0.05], [13.05, y + 1.27, inner.z1 - 0.05], 0.01);
    for (const e of [-1, 1]) kit.box(walnut, [0.06, 2.5, 0.36], [13.05 + e * 0.96, y + 1.25, inner.z1 - 0.2], 0.01);
    for (let r = 0; r <= 4; r++) kit.box(oak, [1.9, 0.05, 0.36], [13.05, y + 0.12 + r * 0.6, inner.z1 - 0.2], 0.01);
    for (let k = 0; k < WEEKS; k++) {
      const tall = 0.36 + spine() * 0.1;
      kit.box(spines[Math.floor(spine() * 5)], [0.09, tall, 0.25],
        [13.05 - 0.84 + (k % 17) * 0.105, y + 0.145 + Math.floor(k / 17) * 0.6 + tall / 2, inner.z1 - 0.2]);
    }
    // Beside the columns: the test is run again every day.
    kit.box(walnut, [1.72, 1.82, 0.06], [13.05, y + 2.26, inner.z0 + 0.05], 0.03);
    hang(1, card(640, 680, (c, w, h, say) => {
      c.fillStyle = "#f4ead2";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#1d343c";
      c.textAlign = "center";
      c.font = `600 54px ${font}`;
      c.fillText(say("Tested again", "الامتحان بيتعاد"), w / 2, 84);
      c.fillText(say("every day", "كل يوم"), w / 2, 144);
      const cx = w / 2;
      const cy = 384;
      const reach = 196;
      c.strokeStyle = "#2f7f8c";
      c.lineWidth = 18;
      c.beginPath();
      c.arc(cx, cy, reach, -Math.PI * 0.42, Math.PI * 1.4);
      c.stroke();
      c.save();
      c.translate(cx + reach * Math.cos(Math.PI * 1.42), cy + reach * Math.sin(Math.PI * 1.42));
      c.rotate(Math.PI * 1.96);
      c.fillStyle = "#2f7f8c";
      c.beginPath();
      c.moveTo(40, 0);
      c.lineTo(-18, -36);
      c.lineTo(-18, 36);
      c.fill();
      c.restore();
      METHODS.forEach((method, i) => {
        c.fillStyle = i === 0 ? "#b97a12" : "#5c6f74";
        c.font = `${i === 0 ? 700 : 500} ${i === 0 ? 34 : 30}px ${font}`;
        c.fillText(say(method.name, method.ar), cx, cy - 66 + i * 50);
      });
      c.fillStyle = "#1d343c";
      c.font = `500 36px ${font}`;
      c.fillText(say("The best one gets the job", "والأشطر ياخد الشغل"), w / 2, 640);
    }), 1.6, 1.7, 13.05, 2.26, -1, 0.09);
    kit.build(levels[1], true);
    const random = seeded(44);
    const pace = Array.from({ length: ROWS }, () => 0.25 + random() * 0.75);
    const low = new THREE.Color("#2f7f8c");
    const high = new THREE.Color("#ffc56b");
    for (let r = 0; r < ROWS; r++) for (let w = 0; w < WEEKS; w++) {
      const i = r * WEEKS + w;
      // Spare parts sell in bursts, with many empty weeks.
      const burst = random() > 0.55 ? random() * random() : 0;
      barHeights[i] = 0.012 + burst * pace[r] * 0.62;
      bars.setColorAt(i, low.clone().lerp(high, Math.min(1, barHeights[i] * 2.4)));
    }
    bars.position.set(10, y + 0.925, -1.9);
    bars.frustumCulled = false;
    levels[1].add(bars);

    METHODS.forEach((method, i) => {
      const h = (method.miss / 100) * 1.75;
      const best = i === 0;
      const column = new THREE.Mesh(
        own(new THREE.CylinderGeometry(0.3, 0.3, 1, 36)),
        best ? paint.flat("#e0a53a", 0.25, 0.75) : paint.flat("#8fb3bb", 0.5)
      );
      column.castShadow = true;
      column.position.set(8.35 + i * 1.1, y + 0.345, -9.0);
      column.userData.height = h;
      columns.push(column);
      levels[1].add(column);
      hang(1, card(420, 210, (c, w, hh, say) => {
        c.fillStyle = best ? "#ffe6ad" : "#f1ead9";
        c.fillRect(0, 0, w, hh);
        c.fillStyle = "#22282c";
        c.textAlign = "center";
        c.font = `700 82px ${font}`;
        c.fillText(straight(`${method.miss}%`), w / 2, 96);
        c.font = `500 43px ${font}`;
        c.fillText(say(method.name, method.ar), w / 2, 166);
      }), 0.92, 0.46, 8.35 + i * 1.1, 2.62, -1);
    });
    hang(1, card(1400, 120, (c, w, h, say) => {
      c.fillStyle = "#17323c";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffe6ad";
      c.textAlign = "center";
      c.font = `600 56px ${font}`;
      c.fillText(say("How far each method missed. Lower is better.", "كل طريقة غلطت قد إيه. الأقل أحسن."), w / 2, 78);
    }), 4.55, 0.39, 10, 3.16, -1);
  }

  // Second floor: alarm lamps, traders, the search desk ---------------------
  const alarms: THREE.MeshStandardMaterial[] = [];
  {
    const kit = new Kit();
    const y = floorY(2);
    kit.box(walnut, [4.6, 1.75, 0.14], [10, y + 1.95, inner.z1 - 0.08], 0.03);
    kit.box(paint.flat("#2a2f35", 0.6, 0.2), [4.3, 1.45, 0.06], [10, y + 1.95, inner.z1 - 0.16], 0.02);
    for (let i = 0; i < 4; i++) {
      const lx = 8.5 + i;
      kit.cylinder(brass, 0.31, 0.34, 0.12, [lx, y + 2.05, inner.z1 - 0.22], 32, [Math.PI / 2, 0, 0]);
      const material = own(new THREE.MeshStandardMaterial({ color: "#6b2a1e", emissive: "#ff5a2e", emissiveIntensity: 0.1, roughness: 0.25 }));
      const lamp = new THREE.Mesh(own(new THREE.SphereGeometry(0.25, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2)), material);
      lamp.rotation.x = -Math.PI / 2;
      lamp.position.set(lx, y + 2.05, inner.z1 - 0.27);
      levels[2].add(lamp);
      alarms.push(material);
      kit.box(brass, [0.5, 0.09, 0.03], [lx, y + 1.5, inner.z1 - 0.2], 0.01);
    }
    kit.box(oak, [2.2, 0.07, 0.75], [10, y + 0.84, -1.15], 0.02);
    for (const s of [-1, 1]) kit.box(walnut, [0.08, 0.82, 0.65], [10 + s, y + 0.41, -1.15], 0.01);
    kit.box(iron, [0.2, 0.07, 0.3], [9.7, y + 0.91, -1.2], 0.03);
    kit.cylinder(cream, 0.055, 0.05, 0.11, [10.5, y + 0.93, -1.1], 16);

    // Three traders: a silhouette, a light, the reasons as plain lines.
    const lights = [["#57c26a", 3], ["#f2b63c", 2], ["#e2523a", 1]] as const;
    lights.forEach(([color, good], i) => {
      const cx = 8.3 + i * 1.12;
      kit.box(oak, [0.98, 1.56, 0.06], [cx, y + 1.8, inner.z0 + 0.06], 0.02);
      hang(2, card(300, 480, (c, w, h) => {
        c.fillStyle = "#f4ecd9";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#b9ad94";
        c.beginPath();
        c.arc(w / 2, 120, 44, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(w / 2, 236, 86, 66, 0, Math.PI, 0);
        c.fill();
        for (let k = 0; k < 4; k++) {
          c.fillStyle = "#d9cdb2";
          c.fillRect(40, 268 + k * 34, w - 80, 13);
          c.fillStyle = k < good ? "#4f9d5d" : "#c65742";
          c.fillRect(40, 268 + k * 34, (w - 80) * (k < good ? 0.82 - k * 0.12 : 0.24 + k * 0.05), 13);
        }
        c.fillStyle = color;
        c.beginPath();
        c.arc(w / 2, 438, 25, 0, Math.PI * 2);
        c.fill();
      }), 0.88, 1.41, cx, 1.8, -1, 0.1);
      const orb = new THREE.Mesh(own(new THREE.SphereGeometry(0.12, 20, 16)), paint.glow(color, 1.7));
      orb.position.set(cx, y + 2.78, inner.z0 + 0.16);
      levels[2].add(orb);
      kit.cylinder(brass, 0.145, 0.145, 0.06, [cx, y + 2.66, inner.z0 + 0.14], 20);
    });

    // The search desk: a card index under a lit board.
    kit.box(walnut, [2.2, 1.05, 0.55], [12.3, y + 0.525, inner.z0 + 0.3], 0.03);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) {
      kit.box(oak, [0.39, 0.28, 0.03], [11.44 + k * 0.43, y + 0.24 + r * 0.32, inner.z0 + 0.59], 0.01);
      kit.ball(brass, 0.02, [11.44 + k * 0.43, y + 0.24 + r * 0.32, inner.z0 + 0.62]);
    }
    kit.box(brass, [2.2, 1.32, 0.06], [12.3, y + 2.0, inner.z0 + 0.05], 0.02);
    kit.build(levels[2], true);
    hang(2, card(1000, 580, (c, w, h) => {
      c.fillStyle = "#17242f";
      c.fillRect(0, 0, w, h);
      c.textAlign = "center";
      c.direction = "rtl";
      c.fillStyle = "#93a6b5";
      c.font = `400 38px ${font}, sans-serif`;
      c.fillText("المكتوب", w / 2, 76);
      c.fillStyle = "#ffffff";
      c.font = `600 76px ${font}, sans-serif`;
      c.fillText("طلمبه باور اوبترا", w / 2, 178);
      c.fillStyle = "#ffc56b";
      c.beginPath();
      c.moveTo(w / 2 - 26, 246);
      c.lineTo(w / 2 + 26, 246);
      c.lineTo(w / 2, 286);
      c.fill();
      c.fillStyle = "#93a6b5";
      c.font = `400 38px ${font}, sans-serif`;
      c.fillText("المقصود", w / 2, 366);
      c.fillStyle = "#ffdf9e";
      c.font = `600 84px ${font}, sans-serif`;
      c.fillText("طلمبة باور أوبترا", w / 2, 474);
    }), 2.08, 1.2, 12.3, 2.0, -1, 0.09);
  }

  // Top floor: two phones the size of a door --------------------------------
  const screens: { readonly map: THREE.Texture; readonly seen: number; readonly stop: string; since: number }[] = [];
  {
    const kit = new Kit();
    const y = floorY(3);
    const loader = new THREE.TextureLoader();
    // The screen holds the top of the chat, large enough to read, and rolls on.
    const phone = (src: string, pixels: number, x: number, side: 1 | -1, stop: string) => {
      const h = 2.62;
      const w = 1.74;
      const wz = side === 1 ? inner.z1 - 0.32 : inner.z0 + 0.32;
      kit.box(paint.flat("#15181c", 0.25, 0.4), [w + 0.14, h + 0.22, 0.12], [x, y + 1.62, wz], 0.055);
      kit.box(oak, [w + 0.7, 0.2, 0.7], [x, y + 0.1, wz], 0.03);
      kit.box(brass, [w * 0.5, 0.1, 0.3], [x, y + 0.27, wz], 0.03);
      const map = own(loader.load(publicFile(src)));
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      const seen = (800 * h) / w / pixels;
      map.repeat.set(1, seen);
      map.offset.y = 1 - seen;
      screens.push({ map, seen, stop, since: 0 });
      hang(3, own(printed(new THREE.MeshBasicMaterial({ map }), 0.8)), w, h, x, 1.62, side, 0.385);
    };
    phone("/work/shop-assistant-trader.webp", 1444, 10, 1, "questions");
    phone("/work/shop-assistant-weekly.webp", 1616, 10, -1, "reports");
    // Armchairs, a rug, plants: the floor where someone reads the answers.
    const cloth = paint.flat("#b5533c", 0.95);
    for (const [ax, az, turn] of [[7.75, -1.6, 2.4], [12.2, -8.4, -0.7]] as const) {
      const place = (px: number, py: number, pz: number): [number, number, number] =>
        [ax + px * Math.cos(turn) + pz * Math.sin(turn), y + py, az - px * Math.sin(turn) + pz * Math.cos(turn)];
      kit.box(cloth, [0.85, 0.3, 0.8], place(0, 0.32, 0), 0.09, [0, turn, 0]);
      kit.box(cloth, [0.85, 0.75, 0.24], place(0, 0.68, -0.38), 0.1, [0, turn, 0]);
      for (const s of [-1, 1]) kit.box(cloth, [0.2, 0.52, 0.8], place(s * 0.42, 0.42, 0), 0.08, [0, turn, 0]);
    }
    const leaves = paint.flat("#4c6b3c", 0.95);
    const random = seeded(61);
    for (const [px, pz] of [[7.1, -0.9], [13, -9.1]] as const) {
      kit.cylinder(paint.flat("#8c4e35"), 0.25, 0.19, 0.46, [px, y + 0.23, pz], 20);
      for (let k = 0; k < 16; k++) {
        const a = random() * 6.28;
        const tilt = 0.25 + random() * 0.6;
        const g = new THREE.SphereGeometry(0.5, 8, 8);
        g.scale(0.13, 1, 0.05);
        g.translate(0, 0.5, 0);
        kit.add(leaves, g, [px, y + 0.42, pz], [Math.cos(a) * tilt, a, Math.sin(a) * tilt]);
      }
    }
    kit.box(paint.flat("#8f3b34", 1), [3.4, 0.02, 2.6], [10, y + 0.012, -5]);
    kit.box(paint.flat("#e2c48c", 1), [3.0, 0.022, 2.2], [10, y + 0.014, -5]);
    kit.box(paint.flat("#2f5a66", 1), [2.8, 0.024, 2.0], [10, y + 0.016, -5]);
    kit.build(levels[3], true);
  }

  // Motion -----------------------------------------------------------------
  const matrix = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  let raised = 0;
  let columnsUp = 0;
  const setBars = (grown: number) => {
    for (let r = 0; r < ROWS; r++) for (let w = 0; w < WEEKS; w++) {
      const i = r * WEEKS + w;
      const t = THREE.MathUtils.clamp(grown * 1.6 - (w / WEEKS) * 0.6, 0, 1);
      matrix.makeScale(0.052, 0.004 + barHeights[i] * t * t * (3 - 2 * t), 0.1);
      matrix.setPosition((w - (WEEKS - 1) / 2) * 0.0725, 0, (r - (ROWS - 1) / 2) * 0.145);
      bars.setMatrixAt(i, matrix);
    }
    bars.instanceMatrix.needsUpdate = true;
  };
  const setColumns = (grown: number) => {
    columns.forEach((column, i) => {
      const t = THREE.MathUtils.clamp(grown * 1.5 - i * 0.16, 0.001, 1);
      const h = column.userData.height * (1 - (1 - t) ** 3);
      column.scale.y = Math.max(0.01, h);
      column.position.y = floorY(1) + 0.345 + h / 2;
    });
  };

  setBars(0);
  setColumns(0);

  return {
    group,
    speak: (to) => signs.speak(to),
    reveal: rooms.reveal,
    update(time, dt, stop, liftY, still) {
      rooms.ride(liftY);
      hand.rotation.z = still ? -Math.PI : -((time * 0.5) % (Math.PI * 2));
      capsules.forEach((capsule, i) => {
        const t = still ? 0.05 + i * 0.3 : (time * 0.07 + i / 3) % 1;
        way.getPointAt(t, capsule.position);
        capsule.quaternion.setFromUnitVectors(up, way.getTangentAt(t));
      });
      const grow = (value: number, on: boolean) => (still ? 1 : THREE.MathUtils.clamp(value + (on ? dt * 0.62 : -dt * 2), 0, 1));
      const nextBars = stop === "forecast" || stop === "benchmark" ? grow(Math.max(raised, 0), true) : raised;
      if (nextBars !== raised) setBars((raised = nextBars));
      const nextColumns = stop === "forecast" || stop === "benchmark" ? grow(Math.max(columnsUp, 0), stop === "benchmark") : columnsUp;
      if (nextColumns !== columnsUp) setColumns((columnsUp = nextColumns));
      for (const screen of screens) {
        screen.since = screen.stop === stop && !still ? screen.since + dt : 0;
        // Holds, rolls to the end, holds, rolls back.
        const lap = (screen.since % 26) / 26;
        const down = THREE.MathUtils.smoothstep(lap, 0.3, 0.52) - THREE.MathUtils.smoothstep(lap, 0.8, 0.98);
        screen.map.offset.y = (1 - screen.seen) * (1 - down);
      }
      alarms.forEach((material, i) => {
        const beat = still ? 1 : Math.max(0, Math.sin(time * 1.9 - i * 1.55));
        material.emissiveIntensity = stop === "alerts" ? 0.25 + beat * 3.4 : 0.2;
      });
    },
  };
}

/** A bar whose foot is at the origin, so scaling it grows it upward. */
class RoundedBar extends THREE.BoxGeometry {
  constructor() {
    super(1, 1, 1);
    this.translate(0, 0.5, 0);
  }
}
