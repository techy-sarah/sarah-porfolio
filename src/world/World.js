import {
  BackSide, BoxGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Fog, Group,
  InstancedBufferAttribute, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, Object3D, Path,
  PerspectiveCamera, Plane, PlaneGeometry, Raycaster, Scene, Shape, ShapeGeometry, SphereGeometry,
  SRGBColorSpace, TextureLoader, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { buildRoute, DEPTH, EYE, VIEW } from "./route.js";
import {
  ALPHABET, bakeShade, enterKeyGeometry, labelTexture, letterAtlas, merge, mix, petalGeometry, plantKinds, ribbon,
} from "./shapes.js";

const INK = "#17110a";
const CREAM = "#fff3d6";
const { clamp, lerp, smoothstep } = MathUtils;

const WORDS = [
  "HELLO", "I AM", "SARAH", "I", "BUILD", "WEB", "APPS", "FRONT", "TO", "BACK", "CLEAN", "CODE", "FAST", "PAGES",
  "REAL", "USERS", "REACT", "NODE", "NEXT", "KEEP", "GOING", "SHIP", "IT",
];
const LAST_WORDS = ["LETS", "BUILD", "YOURS", "HIRE", "SARAH", "HIRE", "SARAH"];

function random(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class World {
  constructor(canvas, stops, { reduced = false } = {}) {
    this.canvas = canvas;
    this.reduced = reduced;
    this.route = buildRoute(stops);
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.scene = new Scene();
    this.scene.fog = new Fog("#ffc21f", 14, 62);
    this.scene.background = new Color("#ffc21f");
    this.camera = new PerspectiveCamera(50, 1, 0.1, 100);
    this.camera.rotation.order = "YXZ";
    this.rand = random(20210801);
    this.uniforms = { uTime: { value: 0 } };
    this.pointer = new Vector2(0, 0);
    this.look = new Vector2(0, 0);
    this.hasPointer = false;
    this.ray = new Raycaster();
    this.groundPlane = new Plane(new Vector3(0, 1, 0), 0);
    this.target = 0; // scroll position measured in stops
    this.u = this.route.stations[0].u;
    this.last = 0;
    this.blooms = [];
    this.targets = [];
    this.loader = new TextureLoader();
    this.skies = this.route.stations.map((s) => new Color(s.kind === "stack" ? "#d9e45c" : s.sky));

    this.buildSky();
    this.buildGround();
    this.buildKeys();
    this.buildPlants();
    this.buildSubjects();
    this.buildHole();
    this.buildRoots();
    this.buildBurst();
    this.resize();
    this.frame = this.frame.bind(this);
    this.renderer.setAnimationLoop(this.frame);
  }

  paper(color, extra) {
    return new MeshBasicMaterial({ color, side: DoubleSide, ...extra });
  }

  swaying(color, extra) {
    const m = this.paper(color, extra);
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = this.uniforms.uTime;
      s.vertexShader = "uniform float uTime;\n" + s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec3 root = instanceMatrix[3].xyz;
        transformed.x += sin(uTime * 1.1 + root.x * .6 + root.z * .35) * .045 * position.y * position.y;`
      );
    };
    return m;
  }

  buildSky() {
    this.sun = new Mesh(new CircleGeometry(19, 64), new MeshBasicMaterial({ fog: false, depthWrite: false }));
    this.sun.renderOrder = -1;
    this.scene.add(this.sun);
  }

  buildGround() {
    const s = new Shape();
    s.moveTo(-90, -90).lineTo(90, -90).lineTo(90, 400).lineTo(-90, 400).closePath();
    for (const h of [this.route.hole, this.route.exit]) {
      const p = new Path();
      p.absarc(h.x, -h.z, 3.4, 0, Math.PI * 2);
      s.holes.push(p);
    }
    this.ground = new Mesh(new ShapeGeometry(s, 32), new MeshBasicMaterial());
    // The same sheet seen from below is the roof of the cave.
    const roof = new Mesh(this.ground.geometry, new MeshBasicMaterial({ color: INK, side: BackSide, fog: false }));
    this.ground.rotation.x = roof.rotation.x = -Math.PI / 2;
    this.scene.add(this.ground, roof);
  }

  buildKeys() {
    const { curve, length, stations, hole, exit } = this.route;
    const last = stations.at(-1);
    const rows = [];
    const gap = 0.84;
    for (let d = 0; d < length; d += gap) {
      const u = d / length;
      const p = curve.getPointAt(u);
      if (p.y < EYE - 0.35 || Math.abs(p.z - hole.z) < 4.3 || Math.abs(p.z - exit.z) < 4.3) continue;
      const t = curve.getTangentAt(u);
      rows.push({ p, yaw: Math.atan2(-t.x, -t.z), late: p.z < last.cam.z + 16 });
    }
    const count = rows.length * 5;
    const box = bakeShade(new RoundedBoxGeometry(0.76, 0.5, 0.76, 1, 0.1));
    const keys = new InstancedMesh(box, new MeshBasicMaterial({ vertexColors: true }), count);
    const plate = new PlaneGeometry(0.62, 0.62).rotateX(-Math.PI / 2).translate(0, 0.256, 0);
    const offsets = new Float32Array(count * 2);
    const mat = new MeshBasicMaterial({ map: letterAtlas(), transparent: true, depthWrite: false });
    mat.onBeforeCompile = (s) => {
      s.vertexShader = "attribute vec2 aCell;\n" + s.vertexShader.replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\nvMapUv = vec2((aCell.x + uv.x) / 8., 1. - (aCell.y + 1. - uv.y) / 4.);"
      );
    };
    const letters = new InstancedMesh(plate, mat, count);
    this.keyData = [];
    const accents = ["#ff6b5e", "#1f3fd6", "#ffb800", "#e8368f"];
    let word = 0;
    let lateWord = 0;
    const o = new Object3D();
    let n = 0;
    let l = 0;
    rows.forEach((row, r) => {
      let text = "";
      // rows under the hero copy stay blank so it reads cleanly
      if (r % 2 === 0 && row.p.z < -4) text = row.late ? LAST_WORDS[lateWord++ % LAST_WORDS.length] : WORDS[word++ % WORDS.length];
      const pad = Math.floor((5 - text.length) / 2);
      for (let c = 0; c < 5; c++) {
        const ch = text[c - pad];
        o.position.set((c - 2) * 0.82, 0, 0).applyAxisAngle(new Vector3(0, 1, 0), row.yaw);
        o.position.x += row.p.x;
        o.position.z += row.p.z;
        o.rotation.y = row.yaw;
        o.updateMatrix();
        const key = { m: o.matrix.clone(), x: o.position.x, z: o.position.z, press: 0, shown: -1, letter: -1 };
        const cell = ch ? ALPHABET.indexOf(ch) : -1;
        if (cell >= 0) {
          offsets[l * 2] = cell % 8;
          offsets[l * 2 + 1] = Math.floor(cell / 8);
          key.letter = l++;
        }
        const accent = cell < 0 && this.rand() < 0.13 && row.p.z < -4;
        keys.setColorAt(n, new Color(accent ? accents[Math.floor(this.rand() * 4)] : cell < 0 ? "#ffe9b8" : "#fffaf0"));
        this.keyData.push(key);
        n++;
      }
    });
    plate.setAttribute("aCell", new InstancedBufferAttribute(offsets, 2));
    letters.count = l;
    keys.frustumCulled = letters.frustumCulled = false;
    this.keys = keys;
    this.letters = letters;
    this.scene.add(keys, letters);
    this.updateKeys(new Vector3(0, 0, 999), null, 1);
  }

  updateKeys(guide, hit, k) {
    const m = this.tmpM || (this.tmpM = new Matrix4());
    let dirty = false;
    this.keyData.forEach((key, i) => {
      let want = Math.max(0, 1 - Math.hypot(key.x - guide.x, key.z - guide.z) / 1.5);
      if (hit) want = Math.max(want, 1 - Math.hypot(key.x - hit.x, key.z - hit.z) / 1.3);
      key.press += (Math.min(1, want * 1.6) - key.press) * k;
      if (Math.abs(key.press - key.shown) < 0.004) return;
      key.shown = key.press;
      dirty = true;
      m.copy(key.m);
      m.elements[13] = 0.14 - key.press * 0.26;
      this.keys.setMatrixAt(i, m);
      if (key.letter >= 0) this.letters.setMatrixAt(key.letter, m);
    });
    if (dirty) {
      this.keys.instanceMatrix.needsUpdate = true;
      this.letters.instanceMatrix.needsUpdate = true;
    }
  }

  // Keeps plants off the path, out of the hole and away from every view.
  isClear(x, z, r, tall) {
    const { samples, stations, hole, exit } = this.route;
    if ([hole, exit].some((h) => Math.hypot(x - h.x, z - h.z) < 5 + r)) return false;
    for (let i = 0; i < samples.length; i += 6) {
      const p = samples[i];
      if (p.y > -1 && Math.hypot(x - p.x, z - p.z) < 2.9 + r) return false;
    }
    for (const s of stations) {
      const d = s.cam.z - z;
      // the name sits straight on the sky, so keep the view behind it open
      if (s.kind === "gate" && x < 3 && d > -1 && d < 54) return false;
      if (s.kind === "stack" || d < -1 || d > VIEW + 1.5) continue;
      const mid = (s.subject.x * d) / VIEW;
      if (d < VIEW - 0.6 && Math.abs(x - mid) < 3.4 + r) return false;
      if (d >= VIEW - 0.6 && Math.abs(x - s.subject.x) < 3 + r) return false;
      // leave the caption side open
      if (tall && d < 8 && x * s.side < 0) return false;
    }
    return true;
  }

  buildPlants() {
    const kinds = plantKinds();
    const { stations } = this.route;
    const end = stations.at(-1).cam.z;
    const plan = [
      ["tree", 130, 5, 13, 1.2, 24],
      ["sprig", 200, 2, 6.5, 0.7, 18],
      ["flower", 230, 1.6, 5.5, 0.6, 16],
      ["fan", 130, 1, 2.8, 0.9, 16],
      ["grass", 560, 0.5, 1.5, 0.2, 14],
    ];
    const heads = [CREAM, "#ff6b5e", "#1f3fd6", "#e8368f", "#ffffff", "#ff9166"];
    const o = new Object3D();
    for (const [name, count, lo, hi, radius, spread] of plan) {
      const spots = [];
      for (let tries = 0; spots.length < count && tries < count * 14; tries++) {
        const z = this.rand() < 0.76 ? lerp(4, this.route.hole.z - 26, this.rand()) : lerp(end + 12, end - 34, this.rand());
        const x = (this.rand() < 0.5 ? -1 : 1) * (2.6 + this.rand() ** 1.5 * spread);
        const h = lo + this.rand() ** 1.6 * (hi - lo);
        if (this.isClear(x, z, radius + h * 0.06, h > 1.7)) spots.push([x, z, h]);
      }
      const [ink, bloom] = kinds[name];
      const mesh = new InstancedMesh(ink, this.swaying(INK), spots.length);
      const top = bloom && new InstancedMesh(bloom, this.swaying("#ffffff"), spots.length);
      spots.forEach(([x, z, h], i) => {
        o.position.set(x, -0.03, z);
        o.rotation.y = (this.rand() - 0.5) * 0.9;
        const w = h * (0.85 + this.rand() * 0.3);
        o.scale.set(this.rand() < 0.5 ? -w : w, h, h);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        if (top) {
          top.setMatrixAt(i, o.matrix);
          top.setColorAt(i, new Color(heads[Math.floor(this.rand() * heads.length)]));
        }
      });
      for (const m of [mesh, top]) {
        if (!m) continue;
        m.frustumCulled = false;
        this.scene.add(m);
      }
    }
  }

  // A ring of petals that opens as the visitor walks up.
  petals(group, [back, front], rx, ry, size) {
    const geo = petalGeometry();
    const out = [];
    [[back, 14, size, -0.16, 0], [front, 14, size * 0.72, -0.08, 0.5]].forEach(([color, n, len, z, shift]) => {
      for (let i = 0; i < n; i++) {
        const a = ((i + shift) / n) * Math.PI * 2;
        const p = new Mesh(geo, this.paper(color));
        p.position.set(Math.cos(a) * rx, Math.sin(a) * ry, z + (i % 2) * 0.03);
        p.rotation.z = Math.atan2(Math.sin(a) * rx, Math.cos(a) * ry) - Math.PI / 2;
        p.userData = { len, delay: (i / n) * 0.35, spin: p.rotation.z };
        group.add(p);
        out.push(p);
      }
    });
    return out;
  }

  texture(url) {
    const t = this.loader.load(url);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }

  portrait(url, w, h) {
    const m = new Mesh(
      new PlaneGeometry(w, h).translate(0, h / 2, 0),
      new MeshBasicMaterial({ map: this.texture(url), transparent: true, alphaTest: 0.03 })
    );
    m.renderOrder = 2;
    return m;
  }

  buildSubjects() {
    const fan = plantKinds().fan[0];
    for (const s of this.route.stations) {
      if (s.kind === "stack") continue;
      const g = new Group();
      g.position.copy(s.subject);
      g.rotation.y = Math.atan2(s.cam.x - s.subject.x, s.cam.z - s.subject.z) * 0.75;
      const flower = new Group();
      g.add(flower);
      let petals;
      if (s.kind === "project") {
        flower.position.y = 3.35;
        petals = this.petals(flower, s.petals, 2.15, 1.05, 1.65);
        const frame = new Mesh(new RoundedBoxGeometry(5.1, 2.94, 0.16, 3, 0.08), this.paper(INK));
        const screen = new Mesh(new PlaneGeometry(4.82, 2.65), new MeshBasicMaterial({ map: this.texture(`/work/${s.id}.webp`), fog: false }));
        screen.position.z = 0.09;
        screen.userData.url = s.url;
        this.targets.push(screen);
        flower.add(frame, screen);
        const stem = new Mesh(merge([ribbon([[0, 2.4], [0.12, 1.5], [0.05, 0.7], [-0.12, 0]], 0.2, 0.3)]), this.paper(INK));
        stem.position.z = -0.25;
        g.add(stem);
      } else if (s.kind === "contact") {
        flower.position.y = 3.3;
        petals = this.petals(flower, s.petals, 1.6, 1.7, 2);
        this.enter = new Group();
        const key = new Mesh(enterKeyGeometry(), new MeshBasicMaterial({ vertexColors: true, color: "#ff6b5e" }));
        const label = new Mesh(new PlaneGeometry(2.7, 2.7), new MeshBasicMaterial({ map: labelTexture(["HIRE", "ME"], INK), transparent: true }));
        label.position.set(0.55, 0.05, 1.3);
        this.enter.add(key, label);
        this.enter.scale.setScalar(0.84);
        this.enter.rotation.set(-0.12, -0.18, 0);
        flower.add(this.enter);
      } else {
        // The photo is cut to the flower's own circle below the shoulders, so
        // the portrait grows out of the bloom instead of ending in a straight line.
        const r = 1.85;
        this.gateSpan = (r - 0.3 + 1.5) * 2; // across the open petals
        flower.position.y = 2.75;
        petals = this.petals(flower, s.petals, r - 0.3, r - 0.3, 1.5);
        const disc = new Mesh(new CircleGeometry(r, 64), this.paper("#ff9166"));
        disc.position.z = -0.02;
        const photo = this.portrait("/sarah.webp", r * 2, (r * 2 * 1000) / 880);
        photo.position.set(0, -r, 0.02);
        const stem = new Mesh(merge([ribbon([[0, 2.4], [0.12, 1.5], [0.05, 0.7], [-0.12, 0]], 0.2, 0.3)]), this.paper(INK));
        stem.position.z = -0.25;
        flower.add(disc, photo);
        g.add(stem);
        this.gateFoot = [stem];
      }
      // Foliage at the foot hides where each subject meets the ground.
      for (let i = 0; i < 5; i++) {
        const f = new Mesh(fan, this.paper(INK));
        f.position.set((i - 2) * 0.95, -0.05, 0.45 + (i % 2) * 0.25);
        f.scale.setScalar(0.95 + ((i * 7) % 3) * 0.2);
        f.renderOrder = 3;
        g.add(f);
        if (s.kind === "gate") this.gateFoot.push(f);
      }
      this.scene.add(g);
      this.blooms.push({ station: s, group: g, petals, flower, open: 0, baseY: flower.position.y });
    }
  }

  buildHole() {
    const h = this.route.hole;
    const wall = new CylinderGeometry(3.38, 3.38, 13, 40, 12, true);
    const c = [];
    const a = mix("#b98a12", INK, 0.35);
    const b = new Color(INK);
    const col = new Color();
    for (let i = 0; i < wall.attributes.position.count; i++) {
      col.copy(a).lerp(b, smoothstep(6.5 - wall.attributes.position.getY(i), 0, 9));
      c.push(col.r, col.g, col.b);
    }
    wall.setAttribute("color", new Float32BufferAttribute(c, 3));
    const earth = new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false });
    for (const at of [h, this.route.exit]) {
      const tube = new Mesh(wall, earth);
      tube.position.set(at.x, -6.5, at.z);
      this.scene.add(tube);
    }
    const bottom = new Mesh(new CircleGeometry(3.5, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: INK, fog: false }));
    bottom.position.set(h.x, -13, h.z);
    this.scene.add(bottom);

    // Keys tumbling down the hole with you.
    const n = 46;
    this.tumble = new InstancedMesh(bakeShade(new RoundedBoxGeometry(0.62, 0.42, 0.62, 2, 0.09)), new MeshBasicMaterial({ vertexColors: true, fog: false }), n);
    this.tumble.frustumCulled = false;
    const colors = [CREAM, "#ff6b5e", "#ffb800", "#84d9dc", "#e8368f"];
    this.tumbleData = Array.from({ length: n }, (_, i) => {
      this.tumble.setColorAt(i, new Color(colors[i % 5]));
      const ang = i * 2.4;
      const r = 2.2 + this.rand() * 0.8;
      return { x: Math.cos(ang) * r, z: Math.sin(ang) * r, y: this.rand() * 14, s: 0.6 + this.rand() * 0.8 };
    });
    this.scene.add(this.tumble);
  }

  buildRoots() {
    const s = this.route.stations.find((x) => x.kind === "stack");
    const g = new Group();
    g.position.set(0, DEPTH, s.cam.z);
    const colors = ["#ffb800", "#ff6b5e", "#84d9dc", "#fff3d6", "#e8368f"];
    this.wires = [];
    const box = (a, b, w) => {
      const len = a.distanceTo(b);
      const m = new BoxGeometry(w, w, len + w * 0.6);
      const o = new Object3D();
      o.position.copy(a).lerp(b, 0.5);
      o.lookAt(b);
      o.updateMatrix();
      return m.applyMatrix4(o.matrix);
    };
    const byColor = colors.map(() => []);
    const solids = colors.map(() => []);
    for (let i = 0; i < 44; i++) {
      const right = i % 3 !== 0;
      const x0 = (right ? 1 : -1) * (right ? 1.9 + this.rand() * 8 : 6 + this.rand() * 9);
      let p = new Vector3(x0, 9, (right ? -8 : -13) - this.rand() * 14);
      const pts = [p.clone()];
      let y = 9;
      const floor = right ? -4.4 + this.rand() * 6 : 5.6 + this.rand() * 1.2;
      while (y > floor + 1.6) {
        const drop = 1 + this.rand() * 2.6;
        y -= drop;
        p = p.clone().setY(y);
        pts.push(p);
        // 45 degree jog, like a trace on a board
        const j = (this.rand() - 0.4) * 1.8;
        y -= Math.abs(j);
        p = p.clone().add(new Vector3(j * Math.sign(x0), -Math.abs(j), 0));
        if (Math.abs(p.x) < 1.9) p.x = 1.9 * Math.sign(x0);
        pts.push(p);
      }
      const c = i % 5;
      const w = 0.05 + this.rand() * 0.06;
      for (let k = 1; k < pts.length; k++) byColor[c].push(box(pts[k - 1], pts[k], w));
      const end = pts.at(-1);
      if (i % 4 === 1) {
        // Data stores hang from the roots like tubers.
        for (let k = 0; k < 3; k++) solids[c].push(new CylinderGeometry(0.62, 0.62, 0.36, 28).translate(end.x, end.y - 0.25 - k * 0.46, end.z));
      } else {
        byColor[c].push(new TorusGeometry(0.2, 0.07, 8, 20).translate(end.x, end.y - 0.24, end.z));
      }
      const lens = pts.slice(1).map((q, k) => q.distanceTo(pts[k]));
      this.wires.push({ pts, lens, total: lens.reduce((a, b) => a + b, 0), speed: 1.4 + this.rand() * 2, offset: this.rand() * 20 });
    }
    byColor.forEach((list, i) => list.length && g.add(new Mesh(merge(list), new MeshBasicMaterial({ color: mix(colors[i], INK, 0.12) }))));
    solids.forEach((list, i) => {
      list.forEach((geo) => g.add(new Mesh(bakeShade(geo), new MeshBasicMaterial({ color: colors[i], vertexColors: true }))));
    });
    this.pulses = new InstancedMesh(new SphereGeometry(0.12, 10, 8), new MeshBasicMaterial({ color: "#ffffff" }), this.wires.length);
    this.pulses.frustumCulled = false;
    g.add(this.pulses);
    this.roots = g;
    this.scene.add(g);
  }

  buildBurst() {
    const n = 120;
    this.burst = new InstancedMesh(petalGeometry(), this.paper("#ffffff"), n);
    this.burst.frustumCulled = false;
    this.burst.visible = false;
    const colors = ["#1f3fd6", CREAM, "#ff6b5e", "#e8368f"];
    this.burstData = Array.from({ length: n }, (_, i) => {
      this.burst.setColorAt(i, new Color(colors[i % 4]));
      const a = this.rand() * Math.PI * 2;
      const v = 2 + this.rand() * 7;
      return { vx: Math.cos(a) * v, vy: 3 + this.rand() * 8, vz: 1 + this.rand() * 5, spin: this.rand() * 6 };
    });
    this.scene.add(this.burst);
  }

  celebrate() {
    this.pressEnterAt = performance.now();
    if (!this.reduced) this.burst.visible = true;
  }

  resize() {
    const w = window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 800 ? 1.75 : 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.tallness = 1 - smoothstep(this.camera.aspect, 0.75, 1.15);
    this.camera.fov = lerp(50, 76, this.tallness);
    this.camera.updateProjectionMatrix();
    // on tall screens the name sits where the grass would be
    for (const m of this.gateFoot) m.visible = this.camera.aspect > 0.85;
    this.fitGate();
  }

  setPointer(x, y) {
    this.hasPointer = true;
    this.pointer.set((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2);
  }

  // On tall screens the portrait fills the gap between the header and the name.
  // Both edges are in pixels from the top of the screen.
  setHeroGap(top, bottom) {
    this.gap = { top, bottom };
    this.fitGate();
  }

  fitGate() {
    const { flower } = this.blooms[0];
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const s = this.route.stations[0];
    this.gatePitch = null;
    flower.scale.setScalar(1);
    this.blooms[0].baseY = 2.75;
    if (!this.gap || this.camera.aspect > 0.85) return;
    const half = Math.tan(MathUtils.degToRad(this.camera.fov / 2));
    const reach = Math.hypot(s.subject.x - s.cam.x, s.subject.z - s.cam.z);
    const size = clamp(this.gap.bottom - this.gap.top - 22, 120, w * 0.98);
    const span = (size / h) * 2 * half * reach;
    flower.scale.setScalar(span / this.gateSpan);
    this.blooms[0].baseY = Math.max(2.75, span / 2 + 0.3); // keeps the lowest petals off the ground
    const middle = ((this.gap.top + this.gap.bottom) / 2 + 6) / h;
    this.gatePitch = Math.atan2(this.blooms[0].baseY - s.cam.y, reach) - Math.atan((1 - 2 * middle) * half);
  }

  // The link under the pointer, if a project screen is close enough to read.
  linkAt() {
    this.ray.setFromCamera(this.pointer, this.camera);
    const hit = this.ray.intersectObjects(this.targets, false)[0];
    return hit && hit.distance < 14 ? hit.object.userData.url : null;
  }

  // Scroll position in stops -> distance along the path, lingering at each stop.
  uFor(pos) {
    const st = this.route.stations;
    const i = clamp(Math.floor(pos), 0, st.length - 1);
    if (i === st.length - 1) return st[i].u;
    if (this.reduced) return st[Math.round(pos)].u;
    return lerp(st[i].u, st[i + 1].u, smoothstep(pos - i, 0, 1));
  }

  stationDirection(s, out) {
    // the opening portrait stays beside the name until the window is truly tall
    const t = s.kind === "gate" ? 1 - smoothstep(this.camera.aspect, 0.8, 0.9) : this.tallness;
    const high = s.kind === "project" ? 3.2 : s.kind === "stack" ? DEPTH : 3.6;
    out.set(lerp(s.subject.x * 0.12, s.subject.x, t), lerp(s.kind === "stack" ? DEPTH : s.kind === "gate" ? 3.35 : 2.9, high, t), s.subject.z);
    out.sub(s.cam).normalize();
    if (t) {
      // On tall screens the subject sits in the upper part and copy below it.
      const drop = MathUtils.degToRad(17) * t;
      const flat = Math.hypot(out.x, out.z);
      const pitch = s.kind === "gate" && this.gatePitch !== null ? this.gatePitch : Math.atan2(out.y, flat) - drop;
      out.set((out.x / flat) * Math.cos(pitch), Math.sin(pitch), (out.z / flat) * Math.cos(pitch));
    }
    return out;
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
    this.last = now;
    const { curve, length, stations, hole, exit } = this.route;
    const want = this.uFor(this.target);
    const before = this.u;
    this.u = this.reduced ? want : lerp(this.u, want, 1 - Math.exp(-dt * 6));
    const u = clamp(this.u, 0, 1);
    const walked = (u - before) * length;
    if (!this.reduced) this.uniforms.uTime.value += dt;
    const time = this.uniforms.uTime.value;

    // Position, with a gentle step while moving above ground
    const cam = this.camera;
    curve.getPointAt(u, cam.position);
    const above = smoothstep(cam.position.y, -5, 1);
    this.stride = lerp(this.stride || 0, Math.min(1, Math.abs(walked) / dt / 6), 0.1);
    if (!this.reduced) cam.position.y += Math.abs(Math.sin(u * length * 1.15)) * 0.1 * this.stride * above;

    // Direction: down the path while walking, at the subject when stopped
    const dir = (this.dir ||= new Vector3());
    const face = (this.face ||= new Vector3());
    curve.getPointAt(Math.min(1, u + 4.5 / length), dir).sub(cam.position);
    if (dir.lengthSq() < 0.01) dir.set(0, 0, -1);
    dir.normalize();
    dir.x *= 0.7;
    let near = 0;
    stations.forEach((s, i) => {
      const w = 1 - smoothstep(Math.abs(u - s.u) * length, 1.5, 8.5);
      if (w > 0) dir.lerp(this.stationDirection(s, face), w);
      if (Math.abs(u - s.u) < Math.abs(u - stations[near].u)) near = i;
    });
    dir.normalize();
    this.look.lerp(this.hasPointer && !this.reduced ? this.pointer : { x: 0, y: 0 }, 1 - Math.exp(-dt * 4));
    cam.rotation.x = clamp(Math.asin(dir.y), -1.35, 1.1) + this.look.y * 0.035;
    cam.rotation.y = Math.atan2(-dir.x, -dir.z) - this.look.x * 0.06;

    // Sky colour drifts from stop to stop and falls to ink underground
    let i = 0;
    while (i < stations.length - 2 && u > stations[i + 1].u) i++;
    const f = smoothstep((u - stations[i].u) / (stations[i + 1].u - stations[i].u), 0.2, 0.85);
    const sky = (this.sky ||= new Color()).copy(this.skies[i]).lerp(this.skies[i + 1], f);
    const leaving = cam.position.z < (hole.z + exit.z) / 2;
    const lit = leaving ? smoothstep(cam.position.y, -13, -8) : smoothstep(cam.position.y, -9, -3);
    const white = (this.white ||= new Color("#ffffff"));
    const ink = (this.ink ||= new Color(INK));
    this.sun.material.color.copy(sky).lerp(white, 0.38).lerp(ink, 1 - lit);
    this.sun.position.set(cam.position.x * 0.5 - 7, 13, cam.position.z - 70);
    this.sun.visible = lit > 0.02;
    this.ground.material.color.copy(sky).multiplyScalar(0.8);
    sky.lerp(ink, 1 - lit);
    this.scene.fog.color.copy(sky);
    this.scene.background.copy(sky);
    this.roots.visible = cam.position.y < -3;

    // Keys dip under an unseen guide just ahead, and under the pointer
    const guide = curve.getPointAt(Math.min(1, u + 6.2 / length), (this.guide ||= new Vector3()));
    let hit = null;
    if (this.hasPointer && cam.position.y > 1) {
      this.ray.setFromCamera(this.pointer, cam);
      hit = this.ray.ray.intersectPlane(this.groundPlane, (this.hit ||= new Vector3()));
      if (hit && hit.distanceTo(cam.position) > 26) hit = null;
    }
    if (guide.y < 1) guide.z = 999;
    this.updateKeys(guide, hit, this.reduced ? 1 : 1 - Math.exp(-dt * 14));

    // Flowers open on approach
    // In narrow windows the first project would sit behind the hero copy, so it
    // grows out of the ground once the visitor sets off.
    const first = this.blooms[1].group;
    const grown = cam.aspect > 1.55 ? 1 : smoothstep((u - stations[0].u) * length, 1, 7);
    first.scale.setScalar(Math.max(0.001, grown));
    first.visible = grown > 0;
    for (const b of this.blooms) {
      const d = cam.position.distanceTo(b.station.cam);
      const goal = this.reduced ? 1 : 1 - smoothstep(d, 4, 17);
      b.open = lerp(b.open, goal, 1 - Math.exp(-dt * 5));
      if (d > 60) continue;
      b.flower.position.y = b.baseY + (this.reduced ? 0 : Math.sin(time * 0.9 + b.station.u * 40) * 0.05);
      b.petals.forEach((p, k) => {
        const o = smoothstep(b.open, p.userData.delay, p.userData.delay + 0.6);
        p.scale.setScalar(Math.max(0.001, p.userData.len * (0.12 + 0.88 * o)));
        p.rotation.z = p.userData.spin + (1 - o) * 0.9 + (this.reduced ? 0 : Math.sin(time * 1.3 + k) * 0.02);
      });
    }

    const o = (this.dummy ||= new Object3D());
    const shaft = leaving ? exit : hole;
    if (Math.abs(cam.position.z - shaft.z) < 26) {
      this.tumbleData.forEach((k, n) => {
        o.position.set(shaft.x + k.x, -13 + ((k.y + time * 0.5 * k.s) % 13.6), shaft.z + k.z);
        o.rotation.set(time * 0.5 * k.s + n, time * 0.3 + n * 2, n);
        o.scale.setScalar(k.s);
        o.updateMatrix();
        this.tumble.setMatrixAt(n, o.matrix);
      });
      this.tumble.instanceMatrix.needsUpdate = true;
    }
    if (this.roots.visible) {
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(1);
      this.wires.forEach((w, n) => {
        // data travels both ways: up and down the roots
        let d = (time * w.speed + w.offset) % w.total;
        if (n % 2) d = w.total - d;
        let k = 0;
        while (k < w.lens.length - 1 && d > w.lens[k]) d -= w.lens[k++];
        o.position.copy(w.pts[k]).lerp(w.pts[k + 1], Math.min(1, d / w.lens[k]));
        o.updateMatrix();
        this.pulses.setMatrixAt(n, o.matrix);
      });
      this.pulses.instanceMatrix.needsUpdate = true;
    }

    if (this.pressEnterAt) {
      const t = (now - this.pressEnterAt) / 1000;
      this.enter.position.z = -0.8 * Math.sin(Math.min(1, t * 2.4) * Math.PI);
      if (this.burst.visible) {
        const s = stations.at(-1).subject;
        this.burstData.forEach((p, n) => {
          o.position.set(s.x + p.vx * t, 3.4 + p.vy * t - 3.4 * t * t, s.z + 0.6 + p.vz * t);
          o.rotation.set(p.spin * t, p.spin + t * 2, p.spin * t * 0.6);
          o.scale.setScalar(0.55);
          o.updateMatrix();
          this.burst.setMatrixAt(n, o.matrix);
        });
        this.burst.instanceMatrix.needsUpdate = true;
      }
      if (t > 5) {
        this.burst.visible = false;
        this.pressEnterAt = 0;
      }
    }
    this.renderer.render(this.scene, cam);
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    this.scene.traverse((m) => {
      m.geometry?.dispose();
      m.material?.map?.dispose();
      m.material?.dispose();
    });
    this.renderer.dispose();
  }
}
