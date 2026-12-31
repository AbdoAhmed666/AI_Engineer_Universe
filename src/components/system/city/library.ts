/**
 * The Knowledge Assistant, as a library.
 *
 * Its documents hang in the air by meaning, a scale weighs the model before
 * and after INT8, a counter hands the answer out as it is written, and a
 * desk is where somebody reads it.
 */

import * as THREE from "three";
import { Kit, seeded } from "./kit";
import {
  armchair, atDoor, between, createRooms, ease, floorY, onLeft, onRight, plant, rug, shelves, straight, Waking,
  type Interior, type Marks, type Tools,
} from "./rooms";

export const libraryMarks: Marks = {
  "library-door": atDoor,
  "library-corpus": onRight([11.2, 1.9, -2.6], {
    guide: [12.9, -3.4], eye: [9.2, 1.75, -8.0],
    frame: { from: [7.7, 0.5, -2.2], to: [12.1, 3.3, -2.2] },
    tall: { guide: [12.0, -3.9], eye: [9.9, 1.75, -9.1], frame: { from: [8.0, 0.6, -2.2], to: [11.9, 3.2, -2.2] } },
  }),
  "library-processing": onLeft([8.6, 1.7, -9], { frame: { from: [7.5, 0.1, -9.0], to: [12.75, 3.35, -9.0] } }),
  "library-service": onRight([11.6, 1.6, -1.6], { frame: { from: [7.45, 0.1, -1.4], to: [12.55, 3.4, -1.4] } }),
  "library-application": onLeft([8.7, 1.9, -9.2], { frame: { from: [7.9, 0.1, -9.2], to: [12.2, 3.25, -9.2] } }),
};

/** Families of documents, and where each gathers. */
const FAMILIES = [
  { color: "#ff6a2a", at: [-1.35, 0.35, 0.1] },
  { color: "#2fb4d8", at: [-0.35, -0.42, -0.25] },
  { color: "#ffc02e", at: [0.25, 0.55, 0.15] },
  { color: "#62c447", at: [1.0, -0.3, 0.2] },
  { color: "#ee4f8e", at: [1.5, 0.42, -0.2] },
] as const;
const EACH = 44;

export function createLibrary(tools: Tools): Interior {
  const { own, paint } = tools;
  const rooms = createRooms(tools, {
    walls: ["#7d8a68", "#b99a63", "#5c7f86", "#a5715c"], dado: ["#4a5539", "#735a30", "#2f4f57", "#6a3d2c"], front: true,
  });
  const { walnut, oak, brass, iron, cream } = rooms.palette;
  const random = seeded(71);
  const spines = ["#7a3b2e", "#c08a3a", "#2f5a66", "#d9c9a3", "#4f6b48", "#3b3f63"].map((c) => paint.flat(c, 0.75));

  // Ground floor: documents as points, near when they mean alike -------------
  const count = FAMILIES.length * EACH;
  const middle = new THREE.Vector3(10, floorY(0) + 1.95, -2.5);
  const scattered: THREE.Vector3[] = [];
  const gathered: THREE.Vector3[] = [];
  {
    const kit = new Kit();
    const y = floorY(0);
    for (const x of [7.9, 10.15, 12.4]) shelves(kit, rooms, 0, x, 1, 2.15, { colors: spines, random, rows: 5 });
    for (const x of [7.6, 9.9, 12.2]) shelves(kit, rooms, 0, x, -1, 2.2, { colors: spines, random, rows: 5 });
    kit.cylinder(walnut, 1.15, 1.2, 0.09, [10, y + 0.72, -2.5], 48);
    kit.cylinder(brass, 1.17, 1.17, 0.03, [10, y + 0.755, -2.5], 48);
    kit.cylinder(walnut, 0.14, 0.4, 0.7, [10, y + 0.35, -2.5], 24);
    kit.cylinder(paint.glow("#9fd6e4", 0.9), 0.96, 0.96, 0.02, [10, y + 0.78, -2.5], 48);
    rug(kit, paint, 0, 10, -2.9, 4.2, 3, ["#5a3a2c", "#c9a86a", "#3c5a4c"]);
    rooms.build(0, kit);
  }
  const dots = rooms.many(0, new THREE.SphereGeometry(0.034, 10, 8), own(new THREE.MeshBasicMaterial()), count);
  FAMILIES.forEach((family, f) => {
    const color = new THREE.Color(family.color).multiplyScalar(0.95);
    for (let k = 0; k < EACH; k++) {
      const a = random() * Math.PI * 2;
      const b = Math.acos(2 * random() - 1);
      const r = 0.12 + random() ** 0.6 * 0.34;
      gathered.push(new THREE.Vector3(
        family.at[0] + Math.sin(b) * Math.cos(a) * r, family.at[1] + Math.cos(b) * r, family.at[2] + Math.sin(b) * Math.sin(a) * r));
      scattered.push(new THREE.Vector3((random() - 0.5) * 4, (random() - 0.5) * 1.7, (random() - 0.5) * 1.3));
      dots.setColorAt(f * EACH + k, color);
    }
  });
  // A question comes in, and lights the way to its nearest documents.
  const question = rooms.part(0, new THREE.OctahedronGeometry(0.1), paint.glow("#ffffff", 2.4), [10, 0, -2.5]);
  const NEAREST = 5;
  const threads = new THREE.BufferGeometry();
  threads.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NEAREST * 6), 3));
  const thread = new THREE.LineSegments(own(threads), own(new THREE.LineBasicMaterial({ color: new THREE.Color(2, 1.8, 1.3), transparent: true })));
  thread.frustumCulled = false;
  rooms.levels[0].add(thread);
  const visits = [2, 0, 4, 1, 3];
  const asking = visits.map((f) => new THREE.Vector3(FAMILIES[f].at[0] + 0.08, FAMILIES[f].at[1] + 0.05, FAMILIES[f].at[2] + 0.1));
  const nearest = asking.map((q) => [...gathered].sort((p, r) => p.distanceTo(q) - r.distanceTo(q)).slice(3, 3 + NEAREST));

  // First floor: find, then write; and the model on the scale ----------------
  const beam = new THREE.Group();
  const pans: THREE.Group[] = [];
  const pages: THREE.Mesh[] = [];
  {
    const kit = new Kit();
    const y = floorY(1);
    kit.box(walnut, [2.5, 0.82, 0.8], [8.75, y + 0.41, -9.2], 0.03);
    kit.box(oak, [2.6, 0.05, 0.9], [8.75, y + 0.845, -9.2], 0.02);
    // Two machines, one after the other.
    for (const [x, color] of [[8.05, "#3f6f8a"], [9.45, "#b5533c"]] as const) {
      kit.box(paint.flat(color, 0.55, 0.1), [0.78, 0.8, 0.66], [x, y + 1.27, -9.24], 0.06);
      kit.box(brass, [0.82, 0.05, 0.7], [x, y + 1.69, -9.24], 0.01);
      kit.cylinder(brass, 0.13, 0.13, 0.04, [x, y + 1.42, -8.9], 24, [Math.PI / 2, 0, 0]);
      for (const e of [-1, 1]) kit.box(iron, [0.05, 0.12, 0.5], [x + e * 0.4, y + 1.0, -9.24], 0.01);
    }
    kit.box(iron, [2.3, 0.03, 0.36], [8.75, y + 0.95, -9.24]);
    // The scale's own post.
    kit.cylinder(walnut, 0.42, 0.5, 0.18, [11.55, y + 0.09, -8.9], 32);
    kit.cylinder(brass, 0.05, 0.07, 2.25, [11.55, y + 1.25, -8.9], 18);
    kit.ball(brass, 0.11, [11.55, y + 2.46, -8.9]);
    shelves(kit, rooms, 1, 10, 1, 4.6, { colors: spines, random, rows: 4, gap: 0.3 });
    plant(kit, paint, [13.1, y, -1.0], random);
    rooms.build(1, kit);
    rooms.board(1, { x: 8.75, y: 2.55, w: 2.55, h: 0.72, side: -1 }, (pen, w, h) => {
      pen.fill("#2b2418", 0, 0, w, h);
      const half = w / 2;
      const [first, second] = pen.rtl ? [half * 1.5, half * 0.5] : [half * 0.5, half * 1.5];
      pen.text(pen.say("1. Find", "1. يلاقي"), first, h * 0.46, h * 0.34, "#9fd0e4", { center: true, width: half * 0.86 });
      pen.text(pen.say("2. Write", "2. يكتب"), second, h * 0.46, h * 0.34, "#ffc09a", { center: true, width: half * 0.86 });
      pen.text(pen.say("the right pages", "الصفحات الصح"), first, h * 0.8, h * 0.19, "#d8cfb8", { center: true, weight: 500, width: half * 0.86 });
      pen.text(pen.say("the answer from them", "الإجابة منها"), second, h * 0.8, h * 0.19, "#d8cfb8", { center: true, weight: 500, width: half * 0.86 });
    });
    rooms.board(1, { x: 11.55, y: 3.08, w: 2.1, h: 0.46, side: -1 }, (pen, w, h) => {
      pen.fill("#f4ead2", 0, 0, w, h);
      pen.text(pen.say("INT8: 58.9% smaller", "INT8: أصغر 58.9%"), w / 2, h * 0.66, h * 0.44, "#3a2a12", { center: true, width: w * 0.9 });
    });
    beam.position.set(11.55, y + 2.36, -8.9);
    const arm = new Kit();
    arm.box(brass, [1.72, 0.06, 0.05], [0, 0, 0], 0.01);
    arm.build(beam, true);
    rooms.levels[1].add(beam);
    ([["293 MB", 0.62, "#8a4a35"], ["120 MB", 0.4, "#4f7f5b"]] as const).forEach(([label, size, color], i) => {
      const pan = new THREE.Group();
      const hung = new Kit();
      for (const e of [-1, 1]) hung.cylinder(brass, 0.008, 0.008, 0.98, [e * 0.17, -0.48, 0], 6, [0, 0, e * 0.36]);
      hung.cylinder(brass, 0.36, 0.3, 0.05, [0, -0.96, 0], 32);
      hung.box(paint.flat(color, 0.6), [size, size, size * 0.8], [0, -0.92 + size / 2, 0], 0.04);
      hung.build(pan, true);
      const face = rooms.signs.card(360, 180, (c, w, h) => {
        c.fillStyle = color;
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#fff4dc";
        c.font = `700 78px ${tools.font}`;
        c.textAlign = "center";
        c.fillText(straight(label), w / 2, h / 2 + 28);
      });
      const plate = new THREE.Mesh(own(new THREE.PlaneGeometry(size * 0.92, size * 0.46)), face);
      plate.position.set(0, -0.92 + size / 2, size * 0.4 + 0.006);
      pan.add(plate);
      pans.push(pan);
      rooms.levels[1].add(pan);
      pan.userData.side = i ? 1 : -1;
    });
    for (let k = 0; k < 4; k++) pages.push(rooms.part(1, new THREE.BoxGeometry(0.2, 0.015, 0.27), cream, [8, y + 0.985, -9.24]));
  }

  // Second floor: the counter, and an answer that comes out as it is written -
  const ribbonWidth = 3.5;
  let ribbon: THREE.Mesh;
  let bell: THREE.Mesh;
  {
    const kit = new Kit();
    const y = floorY(2);
    kit.box(walnut, [5, 1.02, 0.7], [10, y + 0.51, -1.5], 0.03);
    kit.box(oak, [5.2, 0.07, 0.95], [10, y + 1.055, -1.55], 0.025);
    for (let k = 0; k < 6; k++) kit.box(oak, [0.68, 0.7, 0.03], [7.93 + k * 0.83, y + 0.5, -1.86], 0.01);
    // The window: posts, bars and an arch of brass.
    for (const x of [7.6, 9.2, 10.8, 12.4]) kit.box(walnut, [0.1, 1.5, 0.1], [x, y + 1.84, -1.35], 0.02);
    kit.box(walnut, [5.0, 0.12, 0.16], [10, y + 2.62, -1.35], 0.02);
    for (const from of [7.6, 10.8]) for (let k = 1; k < 8; k++) kit.cylinder(brass, 0.012, 0.012, 1.42, [from + k * 0.2, y + 1.84, -1.35], 8);
    // The printer the answer comes from.
    kit.box(paint.flat("#2f5a66", 0.5, 0.1), [0.7, 0.42, 0.5], [11.95, y + 1.3, -1.65], 0.06);
    kit.box(iron, [0.03, 0.26, 0.36], [11.59, y + 1.3, -1.72]);
    kit.cylinder(brass, 0.12, 0.12, 0.04, [11.1, y + 1.11, -1.72], 24);
    // Tickets: anyone may ask.
    for (let k = 0; k < 9; k++) kit.box(k % 2 ? cream : paint.flat("#d9a441", 0.8), [0.16, 0.012, 0.09], [7.86, y + 1.1 + k * 0.013, -1.75], 0, [0, k * 0.12, 0]);
    shelves(kit, rooms, 2, 10, -1, 5.4, { colors: spines, random, rows: 5, gap: 0.2 });
    rooms.build(2, kit);
    bell = rooms.part(2, new THREE.SphereGeometry(0.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), brass, [11.1, y + 1.13, -1.72]);
    rooms.board(2, { x: 10, y: 3.1, w: 3.4, h: 0.6, side: 1 }, (pen, w, h) => {
      pen.fill("#173038", 0, 0, w, h);
      pen.text(pen.say("Ask here: FastAPI", "اسأل هنا: FastAPI"), w / 2, h * 0.66, h * 0.46, "#ffe6ad", { center: true, width: w * 0.92 });
    });
    const paper = rooms.signs.card(1400, 150, (c, w, h, say, rtl) => {
      c.fillStyle = "#fbf4e2";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#e4d7b8";
      for (let k = 0; k < 40; k++) {
        c.fillRect(12 + k * 35, 7, 12, 8);
        c.fillRect(12 + k * 35, h - 15, 12, 8);
      }
      c.fillStyle = "#2a2f33";
      c.font = `600 58px ${tools.font}`;
      c.textAlign = rtl ? "right" : "left";
      c.fillText(say("The answer comes out word by word", "الإجابة بتطلع كلمة كلمة وهي بتتكتب"), rtl ? w - 40 : 40, 96, w - 80);
    }, 0.8);
    ribbon = rooms.part(2, new THREE.PlaneGeometry(1, 0.37), paper, [11.55, y + 1.32, -1.98]);
    ribbon.rotation.y = Math.PI;
  }

  // Top floor: somebody asks, and reads --------------------------------------
  const lines: THREE.Mesh[] = [];
  {
    const kit = new Kit();
    const y = floorY(3);
    kit.box(oak, [4.1, 0.07, 0.95], [10, y + 0.78, -8.95], 0.02);
    for (const x of [8.1, 11.9]) kit.box(walnut, [0.09, 0.76, 0.8], [x, y + 0.38, -8.95], 0.01);
    kit.box(paint.flat("#15181c", 0.25, 0.4), [3.56, 2.1, 0.09], [10, y + 2.2, -9.35], 0.03);
    kit.box(iron, [0.14, 0.4, 0.1], [10, y + 1.0, -9.35], 0.02);
    kit.box(iron, [0.8, 0.03, 0.34], [10, y + 0.83, -9.25], 0.01);
    kit.box(iron, [0.9, 0.03, 0.26], [10, y + 0.83, -8.75], 0.01);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 14; k++) kit.box(cream, [0.044, 0.014, 0.04], [10 - 0.37 + k * 0.057, y + 0.85, -8.84 + r * 0.055]);
    // A reading lamp, a cup, and a chair for whoever asked.
    kit.cylinder(brass, 0.11, 0.13, 0.03, [11.7, y + 0.83, -9.05], 20);
    kit.cylinder(brass, 0.012, 0.012, 0.5, [11.7, y + 1.08, -9.05], 8);
    kit.cylinder(paint.flat("#2f6a4a", 0.4), 0.09, 0.2, 0.16, [11.7, y + 1.38, -9.05], 24);
    kit.ball(paint.glow("#ffe0ac", 2.2), 0.06, [11.7, y + 1.3, -9.05]);
    kit.cylinder(cream, 0.05, 0.045, 0.1, [8.6, y + 0.87, -8.8], 16);
    armchair(kit, paint.flat("#3f6f63", 0.95), 3, 12.9, -8.0, -0.75);
    rug(kit, paint, 3, 10, -7.6, 4.6, 2.6, ["#7a3b2e", "#e2c48c", "#2f5a66"]);
    for (const x of [8.2, 10.6]) shelves(kit, rooms, 3, x, 1, 2.3, { colors: spines, random, rows: 4 });
    plant(kit, paint, [13.0, y, -0.95], random);
    rooms.build(3, kit);
    const face = rooms.signs.card(1300, 740, (c, w, h, say, rtl) => {
      const at = (x: number, wide: number) => (rtl ? w - x - wide : x);
      c.fillStyle = "#0f1720";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#1b2836";
      c.fillRect(0, 0, w, 84);
      c.fillStyle = "#cfe0ec";
      c.font = `600 40px ${tools.font}`;
      c.textAlign = rtl ? "right" : "left";
      c.fillText("Knowledge Assistant", rtl ? w - 44 : 44, 56);
      c.fillStyle = "#2f6f86";
      c.beginPath();
      c.roundRect(at(560, 690), 128, 690, 104, 26);
      c.fill();
      c.fillStyle = "#ffffff";
      c.font = `500 46px ${tools.font}`;
      c.fillText(say("A question, in plain words", "سؤال بكلام عادي"), rtl ? w - 600 : 600, 196, 610);
      c.fillStyle = "#1b2836";
      c.beginPath();
      c.roundRect(at(50, 1010), 282, 1010, 390, 26);
      c.fill();
      c.fillStyle = "#9fd0e4";
      c.fillText(say("The answer, and where it came from", "الإجابة، وجاية منين"), rtl ? w - 94 : 94, 352, 920);
    });
    const screen = new THREE.Mesh(own(new THREE.PlaneGeometry(3.44, 1.96)), face);
    screen.position.set(10, y + 2.2, -9.3);
    rooms.levels[3].add(screen);
    // The answer itself is drawn as lines: these are not a real document's words.
    [2.3, 2.12, 2.24, 1.45].forEach((w, i) => {
      const line = rooms.part(3, new THREE.PlaneGeometry(1, 0.072), paint.glow("#c4d2dc", 0.62), [10, y + 2.07 - i * 0.16, -9.29]);
      line.userData.wide = w;
      lines.push(line);
    });
    [0, 1, 2].forEach((i) => {
      const chip = rooms.part(3, new THREE.PlaneGeometry(1, 0.13), paint.glow("#ffc56b", 0.75), [10, y + 1.39, -9.29]);
      chip.userData.wide = 0.55;
      chip.userData.chip = i;
      lines.push(chip);
    });
  }

  // Motion -------------------------------------------------------------------
  const wake = {
    corpus: new Waking("library-corpus", 3.2),
    scale: new Waking("library-processing", 5),
    ribbon: new Waking("library-service", 5.5),
    answer: new Waking("library-application", 5),
  };
  const matrix = new THREE.Matrix4();
  const spot = new THREE.Vector3();
  const turned = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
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
      const at = still ? 0 : time;

      if (rooms.levels[0].visible) {
        const together = ease(wake.corpus.step(stop, dt, still));
        const turn = Math.sin(at * 0.16) * 0.28;
        gathered.forEach((home, i) => {
          spot.lerpVectors(scattered[i], home, ease(together * 1.5 - ((i % EACH) / EACH) * 0.5));
          spot.y += Math.sin(at * 0.8 + i) * 0.012;
          spot.applyAxisAngle(UP, turn).add(middle);
          matrix.setPosition(spot);
          dots.setMatrixAt(i, matrix);
        });
        dots.instanceMatrix.needsUpdate = true;
        const lap = (at / 3.4) % visits.length;
        const now = Math.floor(lap);
        const share = lap - now;
        const next = (now + 1) % visits.length;
        spot.lerpVectors(asking[now], asking[next], ease((share - 0.62) / 0.38)).applyAxisAngle(UP, turn).add(middle);
        question.position.copy(spot);
        question.rotation.y = at * 1.6;
        question.visible = thread.visible = together > 0.96;
        const reach = ease(share / 0.18) * (1 - ease((share - 0.55) / 0.12));
        const ends = threads.getAttribute("position");
        nearest[now].forEach((p, k) => {
          turned.copy(p).applyAxisAngle(UP, turn).add(middle);
          ends.setXYZ(k * 2, spot.x, spot.y, spot.z);
          ends.setXYZ(k * 2 + 1, THREE.MathUtils.lerp(spot.x, turned.x, reach), THREE.MathUtils.lerp(spot.y, turned.y, reach), THREE.MathUtils.lerp(spot.z, turned.z, reach));
        });
        ends.needsUpdate = true;
      }

      if (rooms.levels[1].visible) {
        const up = wake.scale.step(stop, dt, still);
        // The heavy side goes down, with a wobble before it rests.
        const settle = between(up, 0.35, 0.6);
        const wobble = settle > 0 && up < 1 ? Math.sin(up * 34) * (1 - up) * 0.12 : 0;
        const lean = settle * 0.24 + wobble;
        beam.rotation.z = lean;
        for (const pan of pans) {
          const side = pan.userData.side as number;
          pan.position.set(11.55 + Math.cos(lean) * side * 0.82, beam.position.y + Math.sin(lean) * side * 0.82, -8.9);
        }
        pages.forEach((page, i) => {
          const t = still ? 0.3 + i * 0.2 : (at * 0.16 + i / pages.length) % 1;
          page.position.x = 7.62 + t * 2.26;
          page.visible = Math.abs(page.position.x - 8.05) > 0.38 && Math.abs(page.position.x - 9.45) > 0.38;
        });
      }

      if (rooms.levels[2].visible) {
        const out = Math.max(0.05, wake.ribbon.step(stop, dt, still));
        // In small steps, a word at a time.
        const shown = still ? 1 : Math.floor(out * 9) / 9 + ease((out * 9) % 1) / 9;
        const map = (ribbon.material as THREE.MeshBasicMaterial).map;
        ribbon.scale.x = ribbonWidth * shown;
        ribbon.position.x = 11.55 - (ribbonWidth * shown) / 2;
        if (map) {
          map.repeat.x = shown;
          map.offset.x = rtl ? 1 - shown : 0;
        }
        bell.scale.y = stop === "library-service" && !still ? 1 - Math.max(0, Math.sin(at * 9)) * 0.06 * (1 - out) : 1;
      }

      if (rooms.levels[3].visible) {
        const read = wake.answer.step(stop, dt, still);
        lines.forEach((line, i) => {
          const chip = line.userData.chip as number | undefined;
          const from = chip === undefined ? 0.12 + i * 0.16 : 0.8 + chip * 0.06;
          const grown = Math.max(0.001, between(read, from, from + 0.15));
          const wide = line.userData.wide as number;
          const edge = 1.48 - (chip ?? 0) * 0.66;
          line.scale.x = wide * grown;
          line.position.x = 10 + (rtl ? 1 : -1) * (edge - (wide * grown) / 2);
        });
      }
    },
  };
}
