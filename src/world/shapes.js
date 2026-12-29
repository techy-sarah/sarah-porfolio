import {
  BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, ExtrudeGeometry,
  RingGeometry, Shape, ShapeGeometry, SRGBColorSpace,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Flat paper-cut geometry. Everything here lives in the XY plane.
const flat = (g) => {
  const n = g.index ? g.toNonIndexed() : g;
  n.deleteAttribute("normal");
  n.deleteAttribute("uv");
  return n;
};
export const merge = (list) => mergeGeometries(list.map(flat));

export function ribbon(points, w0, w1 = w0) {
  const v = [];
  const edge = points.map(([x, y], i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const w = (w0 + ((w1 - w0) * i) / (points.length - 1)) / 2;
    return [x - (dy / l) * w, y + (dx / l) * w, x + (dy / l) * w, y - (dx / l) * w];
  });
  for (let i = 1; i < edge.length; i++) {
    const [ax, ay, bx, by] = edge[i - 1];
    const [cx, cy, dx, dy] = edge[i];
    v.push(ax, ay, 0, bx, by, 0, cx, cy, 0, bx, by, 0, dx, dy, 0, cx, cy, 0);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(v), 3));
  return g;
}

export function leafShape(len, w, tip = 0.62) {
  const s = new Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-w, len * 0.25, -w * 0.9, len * tip, 0, len);
  s.bezierCurveTo(w * 0.9, len * tip, w, len * 0.25, 0, 0);
  return s;
}
const leaf = (x, y, angle, len, w, z = 0) =>
  new ShapeGeometry(leafShape(len, w), 6).rotateZ(angle).translate(x, y, z);
const ring = (x, y, r) => new RingGeometry(r * 0.45, r, 16).translate(x, y, 0);

const curveStem = (h, bend, n = 10) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [Math.sin(t * 1.8) * bend, t * h];
  });

// Plants are about one unit tall, so instance scale reads as height.
export function plantKinds() {
  const sprig = [];
  const stem = curveStem(1, 0.1);
  sprig.push(ribbon(stem, 0.022, 0.006));
  for (let i = 2; i < 10; i++) {
    const [x, y] = stem[i];
    const l = 0.3 - i * 0.018;
    sprig.push(leaf(x, y, i % 2 ? 0.95 : -0.95, l, 0.055));
  }
  sprig.push(leaf(stem[10][0], 0.98, -0.1, 0.16, 0.04));

  // A tree that branches like the traces on a circuit board.
  const tree = [ribbon([[0, 0], [0, 0.92]], 0.03, 0.016), ring(0, 0.95, 0.035)];
  const branch = (y, dx, up) => {
    const d = Math.abs(dx);
    const s = Math.sign(dx);
    tree.push(ribbon([[0, y], [s * d * 0.99, y + d], [dx, y + d + 0.001], [dx, y + d + up]], 0.014));
    tree.push(ring(dx, y + d + up + 0.028, 0.03));
  };
  branch(0.3, -0.24, 0.12);
  branch(0.38, 0.2, 0.2);
  branch(0.5, -0.13, 0.16);
  branch(0.56, 0.1, 0.14);
  branch(0.22, 0.3, 0.06);
  tree.push(leaf(0, 0.12, 1, 0.2, 0.05), leaf(0, 0.16, -1, 0.2, 0.05));

  const stalk = curveStem(0.8, -0.07);
  const top = stalk[10];
  const flower = [
    ribbon(stalk, 0.022, 0.014),
    leaf(stalk[3][0], stalk[3][1], 0.8, 0.34, 0.07),
    leaf(stalk[5][0], stalk[5][1], -0.85, 0.3, 0.06),
    new CircleGeometry(0.05, 18).translate(top[0], top[1], 0.02),
  ];
  const head = Array.from({ length: 9 }, (_, i) => leaf(top[0], top[1], (i / 9) * Math.PI * 2, 0.2, 0.062, 0.01));

  const fan = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8 - 0.5) * 2.5;
    return leaf(0, 0, a, 1 - Math.abs(a) * 0.28, 0.085);
  });
  const grass = Array.from({ length: 7 }, (_, i) =>
    leaf((i - 3) * 0.07, 0, -(i - 3) * 0.13, 1 - Math.abs(i - 3) * 0.14, 0.035)
  );
  return {
    sprig: [merge(sprig)],
    tree: [merge(tree)],
    flower: [merge(flower), merge(head)],
    fan: [merge(fan)],
    grass: [merge(grass)],
  };
}

export function petalGeometry() {
  return new ShapeGeometry(leafShape(1, 0.34, 0.8), 10);
}

// Bakes simple top/front/side shading so solids need no lights.
export function bakeShade(g) {
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.normal;
  const c = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) {
    const v = 0.74 + 0.26 * Math.max(0, n.getY(i)) + 0.12 * Math.max(0, n.getZ(i)) - 0.16 * Math.max(0, n.getX(i));
    c.fill(Math.min(1, v), i * 3, i * 3 + 3);
  }
  g.setAttribute("color", new BufferAttribute(c, 3));
  return g;
}

export function enterKeyGeometry() {
  const s = new Shape();
  // ISO enter: a wide top with a narrower leg.
  s.moveTo(-1.7, 2.4);
  s.lineTo(2.2, 2.4);
  s.lineTo(2.2, -2.4);
  s.lineTo(-1, -2.4);
  s.lineTo(-1, 0.1);
  s.lineTo(-1.7, 0.1);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: 1, bevelSize: 0.28, bevelThickness: 0.28, bevelSegments: 4 });
  return bakeShade(g);
}

export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ{}/<>;";
export function letterAtlas() {
  const cell = 128;
  const c = document.createElement("canvas");
  c.width = cell * 8;
  c.height = cell * 4;
  const x = c.getContext("2d");
  x.fillStyle = "#17110a";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `${cell * 0.62}px "Dela Gothic One", sans-serif`;
  [...ALPHABET].forEach((ch, i) => {
    x.save();
    x.translate(((i % 8) + 0.5) * cell, (Math.floor(i / 8) + 0.53) * cell);
    x.scale(1, 1.25);
    x.fillText(ch, 0, 0);
    x.restore();
  });
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function labelTexture(lines, color) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d");
  x.fillStyle = color;
  x.strokeStyle = color;
  x.textAlign = "center";
  x.font = '104px "Dela Gothic One", sans-serif';
  lines.forEach((l, i) => x.fillText(l, 256, 130 + i * 112));
  // return arrow
  x.lineWidth = 26;
  x.lineJoin = x.lineCap = "round";
  x.beginPath();
  x.moveTo(360, 320);
  x.lineTo(360, 410);
  x.lineTo(160, 410);
  x.moveTo(215, 355);
  x.lineTo(160, 410);
  x.lineTo(215, 465);
  x.stroke();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const mix = (a, b, t) => new Color(a).lerp(new Color(b), t);
