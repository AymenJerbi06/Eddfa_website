import type { RadiatorFoot } from "./radiator-model";

// The parts of EDDFA's towel radiator, exact, for the live 3D (radiator-3d.ts). Every size was measured on EDDFA's own studio
// photos through their recovered cameras, and checked on the drawings of its installation manual (22 December 2026).
// Centimetres. The wall is z = 0, x goes to the right, y goes up from the radiator's lower end, the tubes' axes are at z = AXIS.
export type V3 = [number, number, number];
export type Shape = { p: number[]; n: number[]; i: number[] };
/** An upright: how wide, how deep, how far its front is flat before it turns, half the flat strip that closes the outside. */
export const PROFILE = { width: 3.08, depth: 2.5, flat: 1.85, strip: 0.49 };
/** The threaded hole, from the inner face: it is centred on the round part, so the pipe centres are the width less 2.46 cm. */
export const HOLE = 1.85;
export const AXIS = 7.1, TUBE = 1, SLEEVE = { length: 2.85, radius: 1.25, gap: 0.8 };

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const shape = (): Shape => ({ p: [], n: [], i: [] });

/** A turned part: an outline [radius, distance] spun around `axis` from `at`. Edges sharper than about 30° stay crisp.
 *  `flat`: the distance of six flats (a nut); the turned outline then only trims its corners. */
export function turned(out: Shape, at: V3, axis: V3, outline: [number, number][], sides = 32, flat = 0, twist = 0) {
  const w = unit(axis), u = unit(cross(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], w)), v = cross(w, u);
  const slope = outline.slice(1).map(([r, h], k) => { const dr = r - outline[k][0], dh = h - outline[k][1], l = Math.hypot(dr, dh) || 1; return [dh / l, -dr / l]; });
  const radius = (r: number, a: number) => { if (!flat) return r; const s = Math.PI / 3, b = ((((a - twist) % s) + s) % s) - s / 2; return Math.min(r, flat / Math.cos(b)); };
  slope.forEach((here, k) => {
    for (let side = 0; side < sides; side++) {
      const base = out.p.length / 3;
      for (const [corner, end] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const a = ((side + corner) / sides) * Math.PI * 2 + twist, [r0, h] = outline[k + end], r = radius(r0, a);
        const next = slope[k + (end ? 1 : -1)], smooth = next && next[0] * here[0] + next[1] * here[1] > 0.86;
        const nr = here[0] + (smooth ? next[0] : 0), nh = here[1] + (smooth ? next[1] : 0);
        // On a flat the metal faces the middle of that flat.
        const s = Math.PI / 3, onFlat = flat && r < r0 - 1e-4, mid = ((side + 0.5) / sides) * Math.PI * 2, face = onFlat ? (Math.floor(mid / s) + 0.5) * s + twist : a;
        const c = Math.cos(a), t = Math.sin(a), nc = Math.cos(face), ns = Math.sin(face);
        for (let q = 0; q < 3; q++) out.p.push(at[q] + w[q] * h + (u[q] * c + v[q] * t) * r);
        out.n.push(...unit([0, 1, 2].map(q => (u[q] * nc + v[q] * ns) * nr + w[q] * nh) as V3));
      }
      out.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  });
}
const rounded = (r: number, from: number, to: number, k = 0.06): [number, number][] => [[0, from], [r - k, from], [r - k * 0.3, from + k * 0.3], [r, from + k], [r, to - k], [r - k * 0.3, to - k * 0.3], [r - k, to], [0, to]];

// A cable: a round section carried along a path.
function cable(out: Shape, path: V3[], r: number, sides = 10) {
  let up: V3 = [0, 0, 1]; const first = out.p.length / 3;
  path.forEach((at, k) => {
    const along = unit(sub(path[Math.min(k + 1, path.length - 1)], path[Math.max(k - 1, 0)])), u = unit(cross(up, along)), v = cross(along, u);
    up = v;
    for (let side = 0; side <= sides; side++) {
      const angle = (side / sides) * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle), n = [0, 1, 2].map(q => u[q] * c + v[q] * s);
      out.p.push(at[0] + n[0] * r, at[1] + n[1] * r, at[2] + n[2] * r); out.n.push(...n);
      if (k && side) { const e = first + k * (sides + 1) + side, w = sides + 1; out.i.push(e, e - 1, e - w - 1, e, e - w - 1, e - w); }
    }
  });
}
function smoothPath(points: V3[], steps = 12): V3[] {
  const path: V3[] = [];
  for (let k = 0; k < points.length - 1; k++) {
    const [a, b, c, d] = [points[Math.max(k - 1, 0)], points[k], points[k + 1], points[Math.min(k + 2, points.length - 1)]];
    for (let s = 0; s < steps; s++) { const t = s / steps; path.push([0, 1, 2].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)) as V3); }
  }
  path.push(points[points.length - 1]);
  return path;
}
// A flat outline facing the room (the thermostat's symbols).
function flatShape(out: Shape, points: [number, number][], z: number) {
  const base = out.p.length / 3;
  for (const [x, y] of points) { out.p.push(x, y, z); out.n.push(0, 0, 1); }
  for (let k = 1; k < points.length - 1; k++) out.i.push(base, base + k, base + k + 1);
}
const disc = (x: number, y: number, r: number, from = 0, to = Math.PI * 2, n = 40): [number, number][] => Array.from({ length: n + 1 }, (_, k) => { const a = from + ((to - from) * k) / n; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
const bar = (x: number, y: number, w: number, h: number, turn = 0): [number, number][] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([a, b]) => [x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn)]);

// The upright seen from above, right-hand side, its inner face at x = 0: flat where the tubes enter, a crisp corner, a flat
// front that turns towards the outside, then a sharp edge and a narrow flat strip. Points come twice where the edge is sharp.
export const section = (() => {
  const { width, depth, flat, strip } = PROFILE, h = depth / 2, e = width - flat, d = h - strip, r = (e * e + d * d) / (2 * d), end = Math.atan2(e, r - d), k = 0.05;
  const front: { x: number; z: number; nx: number; nz: number }[] = [];
  const add = (x: number, z: number, angle: number) => front.push({ x, z, nx: Math.sin(angle), nz: Math.cos(angle) });
  add(0, 0, -Math.PI / 2); add(0, h - k, -Math.PI / 2);
  for (let s = 1; s <= 3; s++) { const a = -Math.PI / 2 + (Math.PI / 2) * (s / 3); add(k + k * Math.sin(a), h - k + k * Math.cos(a), a); }
  for (let s = 0; s <= 10; s++) { const a = (end * s) / 10; add(flat + r * Math.sin(a), h - r + r * Math.cos(a), a); }
  add(width - 0.012, strip - 0.02, (end + Math.PI / 2) / 2); add(width, strip - 0.045, Math.PI / 2); add(width, 0, Math.PI / 2);
  return [...front, ...front.slice(1, -1).reverse().map(q => ({ x: q.x, z: -q.z, nx: q.nx, nz: -q.nz }))];
})();
function upright(): Shape {   // one unit tall
  const out = shape(), n = section.length;
  for (const y of [0, 1]) for (const q of section) { out.p.push(q.x, y, q.z); out.n.push(q.nx, 0, q.nz); }
  for (let k = 0; k < n; k++) { const e = (k + 1) % n; out.i.push(k, e, n + e, k, n + e, n + k); }
  return out;
}
function uprightEnd(): Shape {
  const out = shape(), n = section.length, b = 0.05;
  for (const [inset, y, up] of [[0, 0, 0.5], [b, b, 1.6]]) for (const q of section) { out.p.push(q.x - q.nx * inset, y, q.z - q.nz * inset); out.n.push(...unit([q.nx, up, q.nz])); }
  for (let k = 0; k < n; k++) { const e = (k + 1) % n; out.i.push(k, e, n + e, k, n + e, n + k); }
  const top = out.p.length / 3; out.p.push(1.5, b, 0); out.n.push(0, 1, 0);
  for (const q of section) { out.p.push(q.x - q.nx * b, b, q.z - q.nz * b); out.n.push(0, 1, 0); }
  for (let k = 0; k < n; k++) out.i.push(top, top + 1 + k, top + 1 + ((k + 1) % n));
  return out;
}
// A tube. x holds the distance from the end it belongs to (left ends negative): only the length between them changes.
function tube(): Shape {
  const out = shape(), sides = 40, near: [number, number, number][] = [[0, 1.07, 1.5], [0.025, 1.031, 0.95], [0.063, 1.008, 0.36], [0.12, 1, 0.06], [0.25, 1, 0], [0.45, 1, 0], [0.85, 1, 0], [1.4, 1, 0], [2.2, 1, 0], [3.4, 1, 0], [5.4, 1, 0], [9, 1, 0], [15, 1, 0]];
  // The small collar of paint where it meets the upright, then the tube.
  const rings = [...near.map(([d, r, lean]) => [-d - 1e-3, r, -lean]), ...near.slice().reverse().map(([d, r, lean]) => [d + 1e-3, r, lean])];
  for (const [x, r, lean] of rings) for (let s = 0; s <= sides; s++) { const a = (s / sides) * Math.PI * 2, c = Math.cos(a), t = Math.sin(a); out.p.push(x, c * r, t * r); out.n.push(...unit([-lean, c, t])); }
  for (let k = 1; k < rings.length; k++) for (let s = 1; s <= sides; s++) { const e = k * (sides + 1) + s, w = sides + 1; out.i.push(e, e - 1, e - w - 1, e, e - w - 1, e - w); }
  // The open end, seen while it slides in.
  const cap = out.p.length / 3; out.p.push(1e-3, 0, 0); out.n.push(1, 0, 0);
  for (let s = 0; s <= sides; s++) { const a = (s / sides) * Math.PI * 2; out.p.push(1e-3, Math.cos(a), Math.sin(a)); out.n.push(1, 0, 0); if (s) out.i.push(cap, cap + s, cap + s + 1); }
  return out;
}

export function parts(): Record<string, Shape> {
  const all: Record<string, Shape> = { upright: upright(), end: uprightEnd(), tube: tube() };
  const make = (name: string, build: (out: Shape) => void) => { const out = shape(); build(out); all[name] = out; };
  const at: V3 = [0, 0, AXIS], up: V3 = [0, 1, 0], down: V3 = [0, -1, 0], room: V3 = [0, 0, 1], wall: V3 = [0, 0, -1];
  // The bracket: a sleeve around its tube (drawn on the tube's axis) and a straight stem to the wall.
  const l = SLEEVE.length / 2, r = SLEEVE.radius;
  make("sleeve", out => turned(out, [0, 0, 0], [1, 0, 0], [[1.02, -l + 0.2], [1.02, -l + 0.03], [1.05, -l], [r - 0.07, -l], [r - 0.02, -l + 0.02], [r, -l + 0.07], [r, l - 0.07], [r - 0.02, l - 0.02], [r - 0.07, l], [1.05, l], [1.02, l - 0.03], [1.02, l - 0.2]], 40));
  make("stem", out => turned(out, [0, 0, AXIS - 0.6], wall, [[1.285, 0], [1.285, AXIS - 0.75], [1.18, AXIS - 0.7], [1.18, AXIS - 0.6]], 32));
  // What closes an end: a black seal, a round flange, six flats with a turned top.
  make("plugSeal", out => turned(out, at, up, rounded(1.2, -0.02, 0.13, 0.04), 36));
  make("plug", out => { turned(out, at, up, rounded(1.25, 0.12, 0.34, 0.05), 40); turned(out, at, up, [[1.25, 0.3], [1.25, 0.64], [1.2, 0.71], [1.08, 0.78], [0.95, 0.8], [0, 0.82]], 48, 1.1, 0.35); });
  // Hot water: union nut, angle body, its outlet to the wall; a small cap on the left, the large head on the right.
  const y = -4.15, body: V3 = [0, y, AXIS];
  make("valve", out => {
    turned(out, at, down, [[1.05, -0.05], [1.05, 1.3]], 28);
    turned(out, at, down, [[1.18, 0.62], [1.5, 0.66], [1.72, 0.88], [1.74, 1], [1.74, 2.1], [1.72, 2.2], [1.5, 2.4], [1.05, 2.42]], 48, 1.5, 0.2);
    turned(out, at, down, [[1, 2.3], [0.93, 2.6], [0.93, 3.6], [1, 4.2]], 28);
    turned(out, body, wall, [[0, -1.75], [1.02, -1.75], [1.08, -1.65], [1.08, 0.7], [1.22, 0.85], [1.22, 2.1], [0.98, 2.15], [0.98, AXIS]], 32);
    turned(out, body, wall, [[1.05, 2.2], [1.42, 2.25], [1.45, 2.4], [1.45, 3.3], [1.38, 3.45], [0.98, 3.5]], 48, 1.3);
    turned(out, body, wall, [[0.99, AXIS - 0.75], [1.25, AXIS - 0.72], [2, AXIS - 0.48], [2.5, AXIS - 0.2], [2.62, AXIS - 0.06], [2.62, AXIS]], 48);
  });
  make("valveSeal", out => turned(out, at, down, rounded(1.18, -0.02, 0.12, 0.04), 32));
  make("head", out => turned(out, body, room, [[0, 1.6], [1.24, 1.6], [1.32, 1.68], [1.5, 2.6], [1.7, 3.7], [1.86, 4.75], [1.88, 4.86], [1.84, 4.9], [1.84, 4.94], [1.9, 4.98], [1.94, 5.3], [1.9, 5.62], [1.78, 5.84], [1.55, 5.98], [0.9, 6.05], [0.36, 6.07], [0.33, 6.02], [0, 6.02]], 44));
  make("cap", out => turned(out, body, room, [[0, 1.6], [1.4, 1.6], [1.46, 1.66], [1.46, 1.88], [1.4, 1.94], [1.36, 2], [1.3, 3.2], [1.24, 3.55], [1.08, 3.72], [0.85, 3.78], [0.34, 3.8], [0.31, 3.75], [0, 3.75]], 44));
  // Electricity, Confort: EDDFA's thermostat. Its black face is cut flat at the bottom and carries four symbols.
  const cy = -5.2, face = AXIS + 1.95, cut = Math.asin(-2.6 / 2.68);
  make("neck", out => { turned(out, at, down, [[0.97, -0.05], [0.97, 0.5]], 28); turned(out, at, down, [[1.02, 0.7], [1.14, 0.7], [1.18, 0.74], [1.18, 1.98], [1.14, 2.03], [0, 2.03]], 40); });
  make("joint", out => turned(out, at, down, rounded(1.06, 0.12, 0.75, 0.07), 32));
  make("dial", out => {
    turned(out, [0, cy, AXIS], room, [[0, -1.62], [1.6, -1.6], [2.15, -1.45], [2.52, -1.12], [2.7, -0.7], [2.78, -0.1], [2.78, 1.55], [2.75, 1.72], [2.68, 1.8], [0, 1.8]], 60);
    turned(out, at, down, [[1.16, 2.02], [1.2, 2.3], [1.32, 2.6], [1.6, 3.1], [1.6, 3.6]], 36);
  });
  make("glass", out => {
    const rim = disc(0, cy, 2.68, cut, Math.PI - cut, 72), base = out.p.length / 3;
    rim.forEach(([x, q], k) => { const [ax, ay] = rim[Math.max(k - 1, 0)], [bx, by] = rim[Math.min(k + 1, rim.length - 1)], n = unit([by - ay, ax - bx, 0]); out.p.push(x, q, face - 0.16, x, q, face - 0.03, x - n[0] * 0.03, q - n[1] * 0.03, face); out.n.push(...n, ...n, ...unit([n[0], n[1], 1])); });
    for (let k = 1; k <= rim.length; k++) { const a = base + ((k - 1) % rim.length) * 3, b = base + (k % rim.length) * 3; out.i.push(a, b, b + 1, a, b + 1, a + 1, a + 1, b + 1, b + 2, a + 1, b + 2, a + 2); }
    flatShape(out, rim.map(([x, q]) => [x * 0.989, cy + (q - cy) * 0.989]), face);
  });
  const symbols: [number, number, string][] = [[0, cy + 2.07, "power"], [-2.05, cy - 0.22, "minus"], [2.05, cy - 0.22, "plus"], [0, cy - 2.12, "clock"]];
  make("symbols", out => { for (const [x, q] of symbols) flatShape(out, disc(x, q, 0.285, 0, Math.PI * 2, 24), face + 0.012); });
  make("signs", out => {
    const z = face + 0.024;
    for (const [x, q, name] of symbols) {
      if (name === "power") { for (let k = 0; k < 16; k++) { const a = ((125 + (290 * k) / 16) * Math.PI) / 180, b = ((125 + (290 * (k + 1)) / 16) * Math.PI) / 180; flatShape(out, [[x + 0.115 * Math.cos(a), q + 0.115 * Math.sin(a)], [x + 0.165 * Math.cos(a), q + 0.165 * Math.sin(a)], [x + 0.165 * Math.cos(b), q + 0.165 * Math.sin(b)], [x + 0.115 * Math.cos(b), q + 0.115 * Math.sin(b)]], z); } flatShape(out, bar(x, q + 0.1, 0.05, 0.17), z); }
      if (name === "minus" || name === "plus") flatShape(out, bar(x, q, 0.27, 0.055), z);
      if (name === "plus") flatShape(out, bar(x, q, 0.055, 0.27), z);
      if (name === "clock") { flatShape(out, bar(x, q + 0.06, 0.05, 0.17), z); flatShape(out, bar(x + 0.055, q - 0.035, 0.05, 0.14, Math.PI / 3), z); }
    }
  });
  make("lead", out => {   // its cable, to a socket on the wall under the radiator (drawn for the left-hand upright)
    cable(out, smoothPath([[0, cy - 2.3, AXIS - 0.6], [0.2, cy - 5, AXIS - 1.2], [2, cy - 8.2, AXIS - 3], [6.2, cy - 7.9, AXIS - 3.8], [9.2, cy - 4.4, AXIS - 3.2], [9.8, -7.6, 3.4]]), 0.33);
    turned(out, [9.8, -7, 1], room, rounded(1.6, 0, 2.2, 0.2), 32); turned(out, [9.8, -7, 0], room, rounded(3.9, 0, 0.95, 0.25), 40);
  });
  // Electricity, Classique: a chrome collar and its coiled cable, hung as EDDFA shows it.
  make("collar", out => turned(out, at, down, [[1.1, 0.3], [1.4, 0.32], [1.46, 0.4], [1.46, 2.3], [1.4, 2.42], [0, 2.42]], 44));
  make("coil", out => {
    const turns = 27, steps = turns * 14, a = 5.3, b = 4.4, c = 1.5, middle = -2.42 - 3 - b - c + 0.5;
    turned(out, at, down, [[0.5, 2.3], [0.46, 2.6], [0.42, 6.2]], 18);
    cable(out, Array.from({ length: steps + 1 }, (_, k) => { const t = (k / steps) * Math.PI * 1.93 + Math.PI * 0.035, q = turns * 2 * Math.PI * (k / steps), w = c * Math.cos(q); return [(a + w) * Math.sin(t), middle + (b + w) * Math.cos(t), AXIS + c * 0.92 * Math.sin(q)] as V3; }), 0.43, 8);
  });
  make("wall", out => { out.p.push(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0); out.n.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1); out.i.push(0, 1, 2, 0, 2, 3); });
  return all;
}
/** How far what stands under the uprights reaches below them. */
export const under: Record<RadiatorFoot, number> = { none: 1, valves: 6.2, confort: 14, classique: 17.4 };
