import type { RadiatorFoot, RadiatorPaint, RadiatorPose } from "./radiator-model";
import { AXIS, HOLE, PROFILE, SLEEVE, cross, parts, under, unit, type V3 } from "./radiator-parts";

// EDDFA's towel radiator in 3D, drawn by the browser itself (WebGL, no library), from the exact parts of radiator-parts.ts.
// Units are centimetres; the wall is z = 0, x goes to the right, y goes up from the radiator's lower end.
// The light is worked out, not painted on: a small map holds the room (a window high on the left, a narrow one on the right,
// a door, the ceiling and the floor); every point of the metal looks around itself and sees that room, the wall behind it, the
// radiator's own shadow on that wall, the uprights and the tubes next to it. It draws only while something moves.
// How it moves (the user's list, 22 December 2026): a change starts with a small dip the other way (anticipation), goes
// quickly and settles past its mark (follow through), the tubes slide in one after the other, the paint runs down the
// uprights and into the tubes, the valves screw themselves in; every one of these answers something the visitor did.

type Buffers = { vertices: WebGLBuffer; indices: WebGLBuffer; count: number };
/** Colour, metal or not, how rough, and which line of the room's map it mirrors. */
type Metal = { color: V3; metal: number; rough: number; row: number };
const LIGHT = 0.98;
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/* ---------- light ---------- */

const SKY = { width: 128, height: 64, rows: 5 }, SHADE = { width: 144, height: 208 };
const common = `
precision highp float;
#define PI 3.14159265
#define WALL vec3(0.752, 0.735, 0.70)
float band(float v, float a, float b, float s) { return smoothstep(a - s, a + s, v) * (1.0 - smoothstep(b - s, b + s, v)); }
vec2 skyAt(vec3 d, float row) { return vec2(atan(d.x, d.z) / (2.0 * PI) + 0.5, (row + clamp(asin(clamp(d.y, -1.0, 1.0)) / PI + 0.5, 0.008, 0.992)) / 5.0); }
vec3 open(vec4 c) { return c.rgb * c.rgb * c.a * 8.0; }
`;
const screen = `attribute vec3 aP; void main() { gl_Position = vec4(aP.xy, 0.0, 1.0); }`;
// The room, blurred once for each roughness: glass, chrome, plastic, paint, and last the light a matt surface gathers.
const skyShader = [screen, `${common}
vec3 room(vec3 d) {
  float az = degrees(atan(d.x, d.z)), el = degrees(asin(clamp(d.y, -1.0, 1.0)));
  float b = 0.56 + 0.42 * smoothstep(8.0, 70.0, el) - 0.27 * smoothstep(8.0, 55.0, -el);
  b *= 1.0 - 0.42 * band(az, -18.0, 15.0, 7.0) * band(el, -60.0, 22.0, 9.0);
  b *= 1.0 - 0.62 * band(az, 21.0, 45.0, 2.5) * band(el, -55.0, 17.0, 2.5);
  vec3 c = vec3(1.0, 0.985, 0.965) * b;
  float bars = 1.0 - 0.8 * min(1.0, band(az, -44.4, -41.6, 0.7) + band(el, 30.6, 33.4, 0.7));
  c += vec3(1.0, 0.972, 0.925) * 5.6 * band(az, -62.0, -24.0, 2.0) * band(el, 12.0, 52.0, 2.0) * bars;
  c += vec3(0.93, 0.97, 1.0) * 2.3 * band(az, 57.0, 74.0, 2.0) * band(el, -14.0, 46.0, 2.0);
  return mix(c, vec3(0.78, 0.772, 0.76), 1.0 - smoothstep(-0.05, 0.03, d.z));
}
void main() {
  float row = floor(gl_FragCoord.y / 64.0);
  float az = (gl_FragCoord.x / 128.0 - 0.5) * 2.0 * PI, el = (fract(gl_FragCoord.y / 64.0) - 0.5) * PI;
  vec3 n = vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el)), t = normalize(cross(abs(n.y) > 0.98 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), n)), u = cross(n, t);
  float a = row < 0.5 ? 0.006 : row < 1.5 ? 0.02 : row < 2.5 ? 0.085 : 0.17;
  vec3 sum = vec3(0.0); float weight = 0.0;
  for (int k = 0; k < 220; k++) {
    float i = float(k), r = (i + 0.5) / 220.0, f = 2.0 * PI * fract(i * 0.61803399);
    if (row > 3.5) { float s = sqrt(r); sum += room(normalize(t * cos(f) * s + u * sin(f) * s + n * sqrt(1.0 - r))); weight += 1.0; }
    else {
      float c = sqrt((1.0 - r) / (1.0 + (a * a - 1.0) * r)), s = sqrt(max(0.0, 1.0 - c * c));
      vec3 h = t * cos(f) * s + u * sin(f) * s + n * c, l = 2.0 * dot(n, h) * h - n; float w = max(dot(n, l), 0.0);
      sum += room(l) * w; weight += w;
    }
  }
  sum /= weight; float m = clamp(max(sum.r, max(sum.g, sum.b)) / 8.0, 1.0 / 255.0, 1.0); m = ceil(m * 255.0) / 255.0;
  gl_FragColor = vec4(sqrt(sum / (8.0 * m)), m);
}`];
// How much light reaches each point of the wall. The room is far away, so the shadow is the radiator's outline softened by the
// shape of the light (worked out exactly for this room, then written as four soft copies: share, offset, softness in cm).
const shadeShader = [screen, `${common}
uniform vec2 uTubes[30]; uniform vec4 uBoxes[4]; uniform vec4 uPlace; uniform vec4 uBody; uniform float uCount;
float rise(float v) { return 1.0 / (1.0 + exp(clamp(-1.7 * v, -40.0, 40.0))); }
float across(float v, float reach, float s) { return rise((v + reach) / s) - rise((v - reach) / s); }
float cover(vec2 p, vec2 s) {
  float sum = 0.0;
  for (int k = 0; k < 30; k++) { if (float(k) >= uCount) break; sum += across(p.y - uTubes[k].x, 1.0, s.y) * uTubes[k].y; }
  sum *= across(p.x, uBody.x, s.x);
  float tall = across(p.y - uBody.z * 0.5, uBody.z * 0.5, s.y);
  sum += (across(p.x - uBody.y, 1.54, s.x) + across(p.x + uBody.y, 1.54, s.x)) * tall;
  for (int k = 0; k < 4; k++) sum += across(p.x - uBoxes[k].x, uBoxes[k].z, s.x) * across(p.y - uBoxes[k].y, uBoxes[k].w, s.y);
  return min(sum, 1.0);
}
void main() {
  vec2 p = uPlace.xy + (gl_FragCoord.xy / vec2(${SHADE.width.toFixed(1)}, ${SHADE.height.toFixed(1)}) * 2.0 - 1.0) * uPlace.zw;
  float dark = 0.15 * cover(p - vec2(4.3, -6.5), vec2(0.9, 2.5)) + 0.20 * cover(p - vec2(6.8, -3.3), vec2(2.9, 1.2)) + 0.67 * cover(p - vec2(3.2, -4.2), vec2(6.7, 6.6)) + 0.16 * cover(p - vec2(-13.7, -1.8), vec2(5.5, 6.1));
  gl_FragColor = vec4(vec3(1.0 - dark), 1.0);
}`];
// A painted wall under light from the side: the grain of the roller and the wall's own unevenness, drawn once.
const plasterShader = [screen, `${common}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float height(vec2 p) { return 0.55 * noise(p * 0.55) + 0.42 * noise(p * 1.15 + 5.0) + 0.34 * noise(p * 2.2 + 9.0); }
void main() {
  vec2 p = gl_FragCoord.xy / 512.0 * 100.0, d = vec2(0.16, -0.11), w = p + 9.0 * vec2(noise(p * 0.05), noise(p * 0.05 + 31.0));
  float slope = height(p - d) - height(p + d), tone = noise(w * 0.035 + 7.0) + 0.6 * noise(w * 0.09 + 3.0) + 0.3 * noise(w * 0.21) - 0.95;
  gl_FragColor = vec4(vec3(clamp(0.5 + slope * 0.42 + tone * 0.24, 0.0, 1.0)), 1.0);
}`];
const metalShader = [`${common}
attribute vec3 aP; attribute vec3 aN;
uniform mat4 uView, uModel; uniform float uKind, uRow, uInner, uFull, uLift; uniform vec4 uNear, uPlace; uniform vec2 uSpan;
uniform sampler2D uSky, uShade;
varying vec3 vP, vN, vE; varying float vB;
// A neighbouring tube seen from a point of this one: how much of it stands in the way.
float tubeIn(vec2 p, vec2 d, float at) { vec2 m = vec2(at, 0.0) - p; float l = max(length(d), 1e-3), along = dot(m, d) / l, off = abs(m.x * d.y - m.y * d.x) / l; return (1.0 - smoothstep(0.7, 1.3, off)) * step(0.0, along); }
void main() {
  vec3 p, n;
  if (uKind > 0.5 && uKind < 1.5) {
    float away = min(abs(aP.x), (uSpan.y - uSpan.x) * 0.5);
    p = vec3(aP.x < 0.0 ? uSpan.x + away : uSpan.y - away, aP.y + uRow, aP.z + ${AXIS.toFixed(1)}); n = aN;
  } else { p = (uModel * vec4(aP, 1.0)).xyz; n = normalize((uModel * vec4(aN, 0.0)).xyz); }
  vP = p; vN = n; vE = vec3(0.0); vB = 0.0;
  if (uKind > 0.5) {
    vec3 t = uKind < 2.5 && uKind > 1.5 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    if (abs(dot(t, n)) > 0.95) t = vec3(0.0, 0.0, 1.0);
    vec3 u = normalize(cross(n, t)); t = cross(u, n);
    vec2 q = vec2(p.y - uRow, p.z - ${AXIS.toFixed(1)}); float side = sign(p.x);
    for (int i = 0; i < 6; i++) for (int j = 0; j < 7; j++) {
      float r = sqrt((float(i) + 0.5) / 6.0), a = (float(j) + 0.5 * mod(float(i), 2.0)) * 0.8975979;
      vec3 d = normalize(t * r * cos(a) + u * r * sin(a) + n * sqrt(1.0 - r * r)); float hid = 0.0;
      if (uKind < 1.5 || uKind > 2.5) {
        hid = max(max(tubeIn(q, d.yz, uNear.x), tubeIn(q, d.yz, -uNear.y)), max(tubeIn(q, d.yz, uNear.z), tubeIn(q, d.yz, -uNear.w)));
        float s = d.x < 0.0 ? -1.0 : 1.0, far = (s * uInner - p.x) / (abs(d.x) < 1e-3 ? 1e-3 * s : d.x);
        hid = max(hid, 1.0 - smoothstep(1.0, 1.6, abs(q.y + d.z * max(far, 0.0))));
      } else if (d.x * side < 0.0) {
        // From an upright towards the inside: the tubes, one above the other, then the other upright.
        float out_ = (d.z > 0.0 ? 1.0 - q.y : 1.0 + q.y) / max(abs(d.z), 1e-3), far = (uInner + abs(p.x)) / max(abs(d.x), 1e-3);
        if (out_ > 0.0) hid = clamp(0.36 + abs(d.y) * out_ / 5.5, 0.0, 1.0) * uFull;
        hid = max(hid, 1.0 - smoothstep(1.0, 1.6, abs(q.y + d.z * far)));
      }
      vec3 seen;
      if (d.z < 0.0) { vec2 hit = p.xy + d.xy * (p.z / -d.z); vec2 at = (hit - uPlace.xy) / uPlace.zw * 0.5 + 0.5; seen = WALL * (1.0 - uLift * (1.0 - texture2DLod(uShade, clamp(at, 0.002, 0.998), 0.0).r)); }
      else seen = open(texture2DLod(uSky, skyAt(d, 3.0), 0.0));
      vE += seen * (1.0 - hid); vB += hid;
    }
    vE /= 42.0; vB /= 42.0;
  }
  gl_Position = uView * vec4(p, 1.0);
}`, `${common}
varying vec3 vP, vN, vE; varying float vB;
uniform vec3 uEye, uOld, uNew, uOldMetal, uNewMetal, uFit; uniform float uFlow, uHeat, uKind, uRow, uInner, uTall, uLight, uCount, uLift; uniform vec4 uNear, uPlace; uniform vec2 uTubes[30];
uniform sampler2D uSky, uShade;
float tubeIn(vec2 p, vec2 d, float at, float s) { vec2 m = vec2(at, 0.0) - p; float l = max(length(d), 1e-3), along = dot(m, d) / l, off = abs(m.x * d.y - m.y * d.x) / l, w = 0.12 + s * abs(at); return (1.0 - smoothstep(1.0 - w, 1.0 + w, off)) * smoothstep(-0.2 - s, 0.3 + s, along / abs(at)); }
vec3 base0() { return mix(uOld, uNew, 1.0); }
// Another part of a fitting in the way of what the chrome mirrors: a rod around q along a, between s0 and s1.
float rod(vec3 p, vec3 d, vec3 q, vec3 a, float radius, float s0, float s1, inout float best, out vec3 n) {
  vec3 w = p - q; float da = dot(d, a), wa = dot(w, a); vec3 e = d - a * da, f = w - a * wa; float A = dot(e, e), B = dot(e, f), D = B * B - A * (dot(f, f) - radius * radius); n = a;
  if (A < 1e-4 || D <= 0.0) return 0.0;
  float t = (-B - sqrt(D)) / A, s = wa + t * da;
  if (t < 0.12 || t > best || s < s0 || s > s1) return 0.0;
  best = t; n = normalize(f + e * t); return clamp(D / (A * radius * radius * 0.4), 0.0, 1.0);
}
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vP);
  float side_ = dot(n, v); if (side_ < 0.07) n = normalize(n + v * (0.07 - side_));   // round the edge of a tube, never past it
  // The paint runs down the uprights and turns into the tubes, from both ends to the middle.
  bool body = uKind > 0.5; bool tube = uKind < 1.5 || uKind > 2.5;
  float way = uTall - vP.y + (body && tube ? uInner - abs(vP.x) : 0.0), wet = body ? exp(-pow((way - uFlow + 1.4) / 1.7, 2.0)) : 0.0;
  float done = 1.0 - smoothstep(uFlow - 0.7, uFlow + 0.7, way);
  vec3 base = mix(uOld, uNew, done), m = mix(uOldMetal, uNewMetal, done);
  float nv = max(dot(n, v), 0.07);
  vec3 r = reflect(-v, n);
  // What it gathers.
  vec3 light;
  if (body) light = vE + vB * (base * (1.0 - m.x) * 0.80 + 0.015);
  else { light = open(texture2D(uSky, skyAt(n, 4.0))); light *= mix(0.55, 1.0, smoothstep(0.0, 6.5, vP.z)); }
  float shut = 1.0;
  if (uKind > 1.5 && uKind < 2.5 && abs(vN.x) > 0.9 && abs(vP.x) < uInner + 0.02)   // the foot of each tube on the inner face
    for (int k = 0; k < 30; k++) { if (float(k) >= uCount) break; vec2 q = vec2(vP.y - uTubes[k].x, vP.z - ${AXIS.toFixed(1)}); shut = min(shut, 1.0 - uTubes[k].y * 0.5 / max(dot(q, q), 1.0)); }
  shut /= 1.0 - base.g * (1.0 - m.x) * (1.0 - shut);   // white paint lights its own corners
  // What it mirrors: the room, the wall with the radiator's shadow, its own parts.
  float rough = m.y, hid = 0.0;
  if (body && tube) {
    vec2 q = vec2(vP.y - uRow, vP.z - ${AXIS.toFixed(1)}); float s = rough * 0.55;
    hid = max(max(tubeIn(q, r.yz, uNear.x, s), tubeIn(q, r.yz, -uNear.y, s)), max(tubeIn(q, r.yz, uNear.z, s), tubeIn(q, r.yz, -uNear.w, s)));
    float side = r.x < 0.0 ? -1.0 : 1.0, far = (side * uInner - vP.x) / (abs(r.x) < 1e-3 ? 1e-3 * side : r.x), w = 0.15 + rough * 0.5 * min(far, 4.0);
    hid = max(hid, 1.0 - smoothstep(1.25 - w, 1.25 + w, abs(q.y + r.z * max(far, 0.0))));
  }
  vec2 hit = vP.xy + r.xy * (vP.z / max(-r.z, 0.08)); float back = 1.0 - smoothstep(-0.30 * rough - 0.02, 0.30 * rough + 0.02, r.z);
  vec3 wall = WALL * (1.0 - uLift * (1.0 - texture2D(uShade, clamp((hit - uPlace.xy) / uPlace.zw * 0.5 + 0.5, 0.002, 0.998)).r)) * mix(1.0, 0.88, body ? 0.0 : 1.0);
  vec3 seen = mix(open(texture2D(uSky, skyAt(r, m.z))), wall, back);
  if (uFit.z > 0.0 && m.x > 0.5) {
    // Chrome under the uprights mirrors its own parts and the paint above it.
    vec3 q = (vP - vec3(uFit.xy, 0.0)) / uFit.z, o = vec3(0.0); float best = 40.0, hits = 0.0, c1; vec3 k1, colour = vec3(0.0);
    c1 = rod(q, r, vec3(0.0, 0.0, ${AXIS.toFixed(1)}), vec3(0.0, 1.0, 0.0), 1.62, -2.42, -0.62, best, k1); if (c1 > 0.0) { hits = c1; colour = open(texture2D(uSky, skyAt(reflect(r, k1), 2.0))) * 0.74 * (0.35 + 0.65 * smoothstep(-0.6, 0.5, reflect(r, k1).z)); }
    c1 = rod(q, r, vec3(0.0, -4.15, 0.0), vec3(0.0, 0.0, 1.0), 1.12, 0.0, 8.8, best, k1); if (c1 > 0.0) { hits = c1; colour = open(texture2D(uSky, skyAt(reflect(r, k1), 2.0))) * 0.74 * (0.35 + 0.65 * smoothstep(-0.6, 0.5, reflect(r, k1).z)); }
    c1 = rod(q, r, vec3(0.0, -4.15, 0.0), vec3(0.0, 0.0, 1.0), 1.68, 8.7, 13.0, best, k1); if (c1 > 0.0) { hits = c1; colour = vec3(0.86, 0.85, 0.825) * open(texture2D(uSky, skyAt(k1, 4.0))) * 0.8; }
    vec3 low = vec3(sign(vP.x) * -0.31 - 1.54, 0.0, ${(AXIS - 1.25).toFixed(2)}), high = low + vec3(3.08, 100.0, 2.5), inv = 1.0 / (abs(r) + 1e-4) * mix(vec3(-1.0), vec3(1.0), step(0.0, r)), ta = (low - q) * inv, tb = (high - q) * inv, near = min(ta, tb), away = max(ta, tb);
    float t0 = max(near.x, max(near.y, near.z)), t1 = min(away.x, min(away.y, away.z));
    if (t1 > t0 && t0 > 0.05 && t0 < best) { float on = clamp((t1 - t0) * 1.2, 0.0, 1.0); colour = mix(colour, base0() * mix(0.35, 0.85, step(t0, near.z + 1e-3) * step(near.z, t0 + 1e-3)) + 0.02, on); hits = max(hits, on); }
    seen = mix(seen, colour, hits);
  }
  seen = mix(seen, base * (1.0 - m.x) * 0.45 + 0.03, hid);
  vec3 f0 = mix(vec3(0.04), base, m.x); float gloss = rough * (1.0 - 0.55 * wet);
  vec4 k = gloss * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); float edge = min(k.x * k.x, exp2(-9.28 * nv)) * k.x + k.y; vec2 ab = vec2(-1.04, 1.04) * edge + k.zw;
  vec3 c = (base * (1.0 - m.x) * light * shut + seen * (f0 * ab.x + ab.y) * mix(1.0, shut, 0.7)) * uLight;
  c += wet * (0.05 + 0.10 * max(dot(n, normalize(vec3(-0.45, 0.45, 0.8))), 0.0)) * step(0.001, uFlow) * step(uFlow, uTall + uInner + 6.0);
  // The toe of a photo: black paint stays as black as on EDDFA's own photos, its highlights stay.
  c = mix(c, c * (c + 0.005) / (c + 0.030), (1.0 - smoothstep(0.012, 0.05, base.g)) * (1.0 - m.x));
  c = mix(c, c * 0.5 + vec3(0.95, 0.36, 0.09) * (0.35 + 0.55 * nv), uHeat * 0.62);
  // The shoulder of a photo, then its curve; a grain too fine to see keeps the slopes of light smooth.
  c = mix(c, 0.80 + 0.20 * (1.0 - exp(-(c - 0.80) / 0.20)), step(0.80, c));
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  gl_FragColor = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 200.0, 1.0);
}`];
// The wall. On the page's own wall only what falls on it is drawn, the soft shadow and a little warmth while it heats; as a
// picture of its own (`room`) the plaster and its daylight are drawn too.
const wallShader = [`${common}
attribute vec3 aP; uniform mat4 uView; uniform vec4 uPlace; uniform float uRoom, uReach; varying vec2 vP;
void main() { vP = uPlace.xy + aP.xy * mix(vec2(uPlace.z + uReach, uPlace.w), vec2(520.0), uRoom); gl_Position = uView * vec4(vP, 0.0, 1.0); }`, `${common}
varying vec2 vP; uniform sampler2D uShade, uPlaster; uniform float uWarm, uRoom, uLift, uLight; uniform vec4 uPlace, uBody, uAt;
void main() {
  vec2 p = vP; float clear = 1.0, warm = 0.0;
  // One soft shadow for each radiator on the wall (uAt: where each one hangs, far away when it is not there).
  for (int k = 0; k < 4; k++) {
    float x = k == 0 ? uAt.x : k == 1 ? uAt.y : k == 2 ? uAt.z : uAt.w;
    if (x > 5000.0) continue;
    vec2 q = p - vec2(x, 0.0), v = (q - uPlace.xy) / uPlace.zw, e = abs(v);
    clear *= 1.0 - uLift * (1.0 - texture2D(uShade, clamp(v * 0.5 + 0.5, 0.0, 1.0)).r) * (1.0 - smoothstep(0.70, 0.99, e.x)) * (1.0 - smoothstep(0.80, 0.99, e.y));
    vec2 off = max(abs(q - vec2(0.0, uBody.z * 0.5)) - vec2(uBody.y, uBody.z * 0.5) + 6.0, 0.0); warm += uWarm * exp(-dot(off, off) / 190.0);
  }
  float dark = 1.0 - clear, grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  if (uRoom > 0.5) {
    // Daylight from the upper left, falling off across the wall; the shadow is a little cooler than the light.
    float day = 1.0 - 0.0013 * (p.x + 20.0) + 0.0007 * (p.y - uBody.z * 0.5), far = length(vec2(p.x, (p.y - uBody.z * 0.5) * 0.8)); day *= 1.0 - 0.10 * smoothstep(60.0, 210.0, far);
    vec3 c = WALL * uLight * clamp(day, 0.5, 1.12) * (1.0 + (texture2D(uPlaster, p / 100.0).r - 0.5) * 0.11) * (1.0 - dark * vec3(1.02, 1.0, 0.965)) + vec3(0.95, 0.42, 0.10) * warm * 0.16;
    c = mix(c, 0.80 + 0.20 * (1.0 - exp(-(c - 0.80) / 0.20)), step(0.80, c));
    c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    gl_FragColor = vec4(c + grain / 170.0, 1.0);
    return;
  }
  float a = clamp(0.80 * dark + (dark > 0.004 ? grain / 160.0 : 0.0), 0.0, 1.0);
  gl_FragColor = vec4(vec3(0.115, 0.096, 0.082) * a + vec3(0.80, 0.42, 0.13) * warm * 0.20, a);
}`];

const linear = (r: number, g: number, b: number): V3 => [r, g, b].map(value => { const c = value / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as V3;
const paints: Record<RadiatorPaint, Metal> = {
  brut: { color: linear(206, 208, 210), metal: 0.55, rough: 0.4, row: 3 },
  blanc: { color: linear(239, 239, 237), metal: 0, rough: 0.42, row: 3 },
  noir: { color: linear(20, 20, 21), metal: 0, rough: 0.4, row: 3 },
  rose: { color: linear(237, 184, 200), metal: 0, rough: 0.42, row: 3 },
  turquoise: { color: linear(157, 213, 218), metal: 0, rough: 0.42, row: 3 },
};
const nickel: Metal = { color: linear(206, 200, 190), metal: 1, rough: 0.13, row: 1 }, chrome: Metal = { color: linear(214, 216, 219), metal: 1, rough: 0.12, row: 1 };
const plastic: Metal = { color: linear(240, 239, 235), metal: 0, rough: 0.28, row: 2 }, rubber: Metal = { color: linear(14, 14, 15), metal: 0, rough: 0.5, row: 3 };
const glass: Metal = { color: linear(5, 5, 6), metal: 0, rough: 0.07, row: 0 }, cream: Metal = { color: linear(229, 219, 199), metal: 0, rough: 0.42, row: 3 };
const print: Metal = { color: linear(178, 180, 183), metal: 0, rough: 0.5, row: 3 };

/* ---------- movement ---------- */

class Spring {
  v = 0;
  wait = 0;
  constructor(public x: number, public to = x, private k = 130, private c = 14.5) {}
  step(dt: number) {
    if (this.wait > 0) { this.wait -= dt; return; }
    this.v += (this.k * (this.to - this.x) - this.c * this.v) * dt;
    this.x += this.v * dt;
  }
  get still() { return this.wait <= 0 && Math.abs(this.to - this.x) < 0.002 && Math.abs(this.v) < 0.01; }
  rest() { this.x = this.to; this.v = 0; this.wait = 0; }
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const REST = { yaw: -0.46, pitch: 0.1 }, LIMIT = 1.02;

export type Projection = (x: number, y: number, z?: number) => [number, number];
export type RadiatorFrame = { project: Projection; height: number; width: number; yaw: number };
export type RadiatorView = {
  pose(next: RadiatorPose, moving: boolean): void;
  /** The tubes slide into the uprights one after the other, from the bottom up (it starts `bare`, without them). */
  assemble(): void;
  heat(): void;
  grab(): void; drag(dx: number, dy: number): void; release(): void; turn(by: number): void; flip(): void;
  /** `pad`: pixels at the foot of the canvas kept free for the button. */
  resize(width: number, height: number, ratio: number, pad?: number): void;
  sleep(asleep: boolean): void;
  dispose(): void;
};

export function createRadiator(canvas: HTMLCanvasElement, first: RadiatorPose, options: { still: boolean; bare?: boolean; room?: boolean; margin?: number; onFrame?: (frame: RadiatorFrame) => void }): RadiatorView | null {
  const wish: WebGLContextAttributes = { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" };
  const gl = (canvas.getContext("webgl2", wish) ?? canvas.getContext("webgl", wish)) as WebGLRenderingContext | null;
  // The metal reads the room from its corners too: a very old phone that cannot gets the drawing instead.
  if (!gl || gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 2 || gl.isContextLost()) return null;
  const attributes = { aP: 0, aN: 1 };
  const program = ([vertex, fragment]: string[], names: string[]) => {
    const made = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const part = gl.createShader(type);
      if (!part || !made) return null;
      gl.shaderSource(part, source); gl.compileShader(part); gl.attachShader(made, part);
    }
    if (!made) return null;
    for (const [name, index] of Object.entries(attributes)) gl.bindAttribLocation(made, index, name);
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) return null;
    return { made, at: Object.fromEntries(names.map(name => [name, gl.getUniformLocation(made, name)])) as Record<string, WebGLUniformLocation | null> };
  };
  type Program = NonNullable<ReturnType<typeof program>>;
  let metal: Program | null = null, wall: Program | null = null, shader: Program | null = null;
  type Target = { texture: WebGLTexture; buffer: WebGLFramebuffer };
  let sky: Target | null = null, shade: Target | null = null, plaster: Target | null = null, shadeKey = "";
  const target = (width: number, height: number): Target | null => {
    const texture = gl.createTexture(), buffer = gl.createFramebuffer();
    if (!texture || !buffer) return null;
    gl.bindTexture(gl.TEXTURE_2D, texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, buffer };
  };
  let meshes: Record<string, Buffers> = {};
  const bind = (mesh: Buffers) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vertices); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indices);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  };
  const build = () => {
    metal = program(metalShader, ["uView", "uModel", "uKind", "uRow", "uInner", "uFull", "uNear", "uPlace", "uSpan", "uSky", "uShade", "uEye", "uOld", "uNew", "uOldMetal", "uNewMetal", "uFlow", "uHeat", "uTall", "uLight", "uTubes", "uCount", "uLift", "uFit"]);
    wall = program(wallShader, ["uView", "uPlace", "uShade", "uPlaster", "uWarm", "uBody", "uRoom", "uLift", "uLight", "uAt", "uReach"]);
    shader = program(shadeShader, ["uTubes", "uBoxes", "uPlace", "uBody", "uCount"]);
    meshes = {};
    for (const [name, part] of Object.entries(parts())) {
      const vertices = gl.createBuffer(), indices = gl.createBuffer();
      if (!vertices || !indices) return false;
      const mixed = new Float32Array(part.p.length * 2);
      for (let k = 0; k < part.p.length / 3; k++) { mixed.set(part.p.slice(k * 3, k * 3 + 3), k * 6); mixed.set(part.n.slice(k * 3, k * 3 + 3), k * 6 + 3); }
      gl.bindBuffer(gl.ARRAY_BUFFER, vertices); gl.bufferData(gl.ARRAY_BUFFER, mixed, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(part.i), gl.STATIC_DRAW);
      meshes[name] = { vertices, indices, count: part.i.length };
    }
    // The room is worked out once, on the visitor's own graphics chip.
    const blur = program(skyShader, []);
    sky = target(SKY.width, SKY.height * SKY.rows); shade = target(SHADE.width, SHADE.height); shadeKey = "";
    if (!metal || !wall || !shader || !blur || !sky || !shade) return false;
    gl.bindFramebuffer(gl.FRAMEBUFFER, sky.buffer); gl.viewport(0, 0, SKY.width, SKY.height * SKY.rows); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(blur.made); bind(meshes.wall); gl.drawElements(gl.TRIANGLES, meshes.wall.count, gl.UNSIGNED_SHORT, 0);
    gl.deleteProgram(blur.made);
    if (options.room) {
      const trowel = program(plasterShader, []);
      plaster = target(512, 512);
      if (!trowel || !plaster) return false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, plaster.buffer); gl.viewport(0, 0, 512, 512);
      gl.useProgram(trowel.made); bind(meshes.wall); gl.drawElements(gl.TRIANGLES, meshes.wall.count, gl.UNSIGNED_SHORT, 0);
      gl.bindTexture(gl.TEXTURE_2D, plaster.texture); gl.generateMipmap(gl.TEXTURE_2D);
      for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
      gl.deleteProgram(trowel.made);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return true;
  };
  if (!build()) return null;

  const { onFrame } = options;
  let still = options.still, asleep = false, held = false, gone = false, pull = 0, pushed = 0, pushedUp = 0;
  const height = new Spring(first.height), width = new Spring(first.width), yaw = new Spring(REST.yaw, REST.yaw, 70, 10.5), pitch = new Spring(REST.pitch, REST.pitch, 70, 12);
  const upper = new Spring(first.height - first.brackets[0]), lower = new Spring(first.height - first.brackets[1]);
  // A room that needs several gets several: they hang side by side, a little apart, and come in from the right.
  const crowd = (pose: RadiatorPose) => Math.max(1, Math.min(4, Math.round(pose.count ?? 1))), GAP = 15;
  const many = new Spring(crowd(first), crowd(first), 60, 12.5);
  const spots = () => Array.from({ length: Math.max(many.to, Math.ceil(many.x - 0.02)) }, (_, k) => (k - (many.x - 1) / 2) * (width.x + GAP) + (k ? (1 - Math.max(0, Math.min(1, many.x - k))) * 160 : 0));
  const feet = { valves: new Spring(0, 0, 110, 13), confort: new Spring(0, 0, 110, 13), classique: new Spring(0, 0, 110, 13) };
  type Foot = keyof typeof feet;
  const footList = Object.keys(feet) as Foot[];
  // The tubes are counted from the bottom, so a taller radiator keeps its lower tubes and gets new ones on top.
  const tubes = [...first.tubes].reverse().map(row => ({ y: new Spring(first.height - row), here: new Spring(options.bare && !options.still ? 0 : 1, 1, 170, 26), heat: 0 }));
  let waiting = Boolean(options.bare) && !options.still;
  if (first.foot !== "none") { feet[first.foot].x = feet[first.foot].to = 1; }
  let foot: RadiatorFoot = first.foot, paint = first.paint, before = first.paint, flow = 1, heat = 0;
  let frame = 0, last = 0, w = 1, h = 1, ratio = 1, pad = 0;

  const identity = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, spin = 0) => {
    const c = Math.cos(spin), s = Math.sin(spin);
    return new Float32Array([c * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, c * sz, 0, x, y, z, 1]);
  };
  function camera() {
    const low = under.none + footList.reduce((sum, name) => sum + (under[name] - under.none) * feet[name].x, 0) + 3;
    // Room for the dimension lines around it, except on a stage too small to show them.
    // On a phone's low stage the tall ones stand a little further back: their width stays readable above them.
    const further = h < 480 ? Math.max(0, height.x - 90) / 60 * 34 / h : 0;
    const free = h - pad, margin = w < 210 ? 1.1 : Math.min(options.margin ?? 1.2, w < 480 ? 1.2 : 2) + further, tall = Math.max(height.x, 62), aspect = w / free;
    // Taller models look taller, without the small ones getting lost: the frame follows only part of the way.
    // Several side by side go closer to the edges of the stage than one alone, so that they stay easy to see.
    const more = Math.max(0, Math.min(1, many.x - 1)), wide = width.x + (Math.max(1, many.x) - 1) * (width.x + GAP) + 9;
    const seen = Math.max((tall * 0.62 + 150 * 0.38 + low * 0.6) * margin, (wide * (margin * 1.06 * (1 - more) + Math.min(margin * 1.06, 1.13) * more)) / aspect);
    const view = 0.36, far = seen / 2 / Math.tan(view / 2);
    const middle = (height.x - low * 0.72) / 2;
    // Turned to the side, the near end of a row looks longer than the far one: the picture is centred on what is seen.
    const aim: V3 = [-Math.sign(yaw.x) * Math.min(1, Math.abs(yaw.x) / Math.max(0.01, Math.abs(REST.yaw))) * more * wide * -0.045, middle, AXIS * 0.7], cp = Math.cos(pitch.x);
    const eye: V3 = [aim[0] + Math.sin(yaw.x) * cp * far, aim[1] + Math.sin(pitch.x) * far, aim[2] + Math.cos(yaw.x) * cp * far];
    const back = unit(sub(eye, aim)), right = unit(cross([0, 1, 0], back)), up = cross(back, right);
    const near = far * 0.4, end = far * 2, f = 1 / Math.tan(view / 2);
    const dot = (a: V3) => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]);
    // `pad` pixels at the foot of the canvas show only wall: the picture is drawn a little smaller and higher.
    const a = f / aspect, g = (f * free) / h, lift = pad / h, b = (end + near) / (near - end), d = (2 * end * near) / (near - end);
    const matrix = new Float32Array([
      right[0] * a, up[0] * g - back[0] * lift, back[0] * b, -back[0], right[1] * a, up[1] * g - back[1] * lift, back[1] * b, -back[1], right[2] * a, up[2] * g - back[2] * lift, back[2] * b, -back[2],
      dot(right) * a, dot(up) * g - dot(back) * lift, dot(back) * b + d, -dot(back),
    ]);
    const project: Projection = (x, y, z = AXIS) => {
      const q = [0, 1, 3].map(row => matrix[row] * x + matrix[4 + row] * y + matrix[8 + row] * z + matrix[12 + row]);
      return [((q[0] / q[2]) * 0.5 + 0.5) * w, (0.5 - (q[1] / q[2]) * 0.5) * h];
    };
    return { matrix, eye, project, middle, seen };
  }

  function draw() {
    if (!metal || !wall || !shader || !sky || !shade || gone) return;
    const { matrix, eye, project, middle, seen } = camera();
    const H = height.x, W = width.x, inner = W / 2 - PROFILE.width, axis = inner + PROFILE.width / 2, hole = inner + HOLE;
    const dial = feet.confort.x, coil = feet.classique.x, valve = feet.valves.x, shown = Math.min(30, tubes.length);
    const rows = new Float32Array(60), boxes = new Float32Array(16), place = [2, middle - 2, Math.max(W * 0.5 + 36, seen * 0.45), H / 2 + 46], body = [inner, axis, H, 0];
    tubes.slice(0, 30).forEach((tube, k) => { rows[k * 2] = tube.y.x; rows[k * 2 + 1] = Math.max(0, Math.min(1, tube.here.x)); });
    if (valve > 0.01) boxes.set([-hole, -3, 1.6 * valve, 2.8, hole, -3, 1.8 * valve, 2.8], 0);
    else if (dial > 0.01) boxes.set([-hole, -4.6, 2.4 * dial, 3], 0);
    else if (coil > 0.01) boxes.set([hole, -11, 4.6 * coil, 4.6], 0);
    // The light on the wall is worked out again only when the radiator itself changes, not while it turns.
    // A white radiator sends part of the light back into its own shadow, a black one keeps it.
    const glow = (item: RadiatorPaint) => 1 - 0.56 * paints[item].color[1] * (1 - paints[item].metal * 0.4), run = ease(flow), lift = glow(before) * (1 - run) + glow(paint) * run;
    const key = [H, W, valve, dial, coil, seen, ...rows].map(value => value.toFixed(2)).join();
    gl!.disable(gl!.DEPTH_TEST); gl!.disable(gl!.BLEND);
    if (key !== shadeKey) {
      shadeKey = key;
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, shade.buffer); gl!.viewport(0, 0, SHADE.width, SHADE.height); gl!.useProgram(shader.made);
      gl!.uniform2fv(shader.at.uTubes, rows); gl!.uniform4fv(shader.at.uBoxes, boxes); gl!.uniform4fv(shader.at.uPlace, place); gl!.uniform4fv(shader.at.uBody, body); gl!.uniform1f(shader.at.uCount, shown);
      bind(meshes.wall); gl!.drawElements(gl!.TRIANGLES, meshes.wall.count, gl!.UNSIGNED_SHORT, 0);
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    }
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clearColor(0, 0, 0, 0); gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    if (plaster) { gl!.activeTexture(gl!.TEXTURE2); gl!.bindTexture(gl!.TEXTURE_2D, plaster.texture); }
    gl!.activeTexture(gl!.TEXTURE1); gl!.bindTexture(gl!.TEXTURE_2D, shade.texture); gl!.activeTexture(gl!.TEXTURE0); gl!.bindTexture(gl!.TEXTURE_2D, sky.texture);
    const where = spots(), each = [0, 1, 2, 3].map(k => where[k] ?? 1e4);
    // The shadows first, on the wall.
    gl!.enable(gl!.BLEND); gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
    gl!.useProgram(wall.made);
    gl!.uniformMatrix4fv(wall.at.uView, false, matrix); gl!.uniform4fv(wall.at.uPlace, place); gl!.uniform4fv(wall.at.uBody, body); gl!.uniform1i(wall.at.uShade, 1); gl!.uniform1i(wall.at.uPlaster, 2);
    gl!.uniform1f(wall.at.uRoom, plaster ? 1 : 0); gl!.uniform1f(wall.at.uLift, lift); gl!.uniform1f(wall.at.uLight, LIGHT);
    gl!.uniform1f(wall.at.uWarm, heat > 0 ? Math.sin(Math.PI * Math.min(1, heat)) : 0);
    gl!.uniform4fv(wall.at.uAt, each); gl!.uniform1f(wall.at.uReach, Math.max(...where.map(Math.abs)));
    bind(meshes.wall); gl!.drawElements(gl!.TRIANGLES, meshes.wall.count, gl!.UNSIGNED_SHORT, 0);
    // Then the radiators.
    gl!.disable(gl!.BLEND); gl!.enable(gl!.DEPTH_TEST);
    gl!.useProgram(metal.made);
    const at = metal.at;
    gl!.uniform1i(at.uSky, 0); gl!.uniform1i(at.uShade, 1);
    gl!.uniform4fv(at.uPlace, place); gl!.uniform1f(at.uInner, inner); gl!.uniform1f(at.uTall, H); gl!.uniform1f(at.uLight, LIGHT); gl!.uniform1f(at.uLift, lift); gl!.uniform3f(at.uFit, 0, 0, 0);
    gl!.uniform2fv(at.uTubes, rows); gl!.uniform1f(at.uCount, shown); gl!.uniform1f(at.uFull, tubes.length ? tubes.reduce((sum, tube) => sum + Math.max(0, Math.min(1, tube.here.x)), 0) / tubes.length : 0);
    gl!.uniform4f(at.uNear, 99, 99, 99, 99); gl!.uniform1f(at.uRow, 0); gl!.uniform2f(at.uSpan, -inner, inner);
    const front = flow >= 1 ? 1e4 : ease(flow) * (H + inner + 6) - 2;
    const dress = (a: Metal, b: Metal, line: number, kind = 0) => {
      gl!.uniform3fv(at.uOld, a.color); gl!.uniform3fv(at.uNew, b.color);
      gl!.uniform3f(at.uOldMetal, a.metal, a.rough, a.row); gl!.uniform3f(at.uNewMetal, b.metal, b.rough, b.row);
      gl!.uniform1f(at.uFlow, line); gl!.uniform1f(at.uKind, kind); gl!.uniform1f(at.uHeat, 0);
    };
    const put = (name: string, model: Float32Array) => { const mesh = meshes[name]; bind(mesh); gl!.uniformMatrix4fv(at.uModel, false, model); gl!.drawElements(gl!.TRIANGLES, mesh.count, gl!.UNSIGNED_SHORT, 0); };
    const from = paints[before], to = paints[paint], still_ = identity(0, 0, 0);
    // Each radiator is drawn where it hangs: the camera steps aside by as much, so that its light stays its own.
    for (const x of where) {
      const seat = matrix.slice(); for (const row of [0, 1, 2, 3]) seat[12 + row] += matrix[row] * x;
      gl!.uniformMatrix4fv(at.uView, false, seat); gl!.uniform3fv(at.uEye, [eye[0] - x, eye[1], eye[2]]);
      dress(from, to, front, 2);
      for (const side of [-1, 1]) put("upright", identity(side * inner, 0.05, AXIS, side, H - 0.1));
      dress(from, to, front);
      for (const side of [-1, 1]) { put("end", identity(side * inner, H - 0.05, AXIS, side)); put("end", identity(side * inner, 0.05, AXIS, side, -1)); }
      // The tubes, each with what stands above and below it.
      const list = tubes.filter(tube => tube.here.x > 0.004).sort((a, b) => a.y.x - b.y.x);
      const near = (k: number) => { const y = list[k].y.x, gap = (n: number) => (list[n] ? Math.abs(list[n].y.x - y) : 99); gl!.uniform4f(at.uNear, gap(k + 1), gap(k - 1), gap(k + 2), gap(k - 2)); gl!.uniform1f(at.uRow, y); };
      dress(from, to, front, 1);
      bind(meshes.tube); gl!.uniformMatrix4fv(at.uModel, false, still_);
      list.forEach((tube, k) => {
        near(k); gl!.uniform1f(at.uHeat, tube.heat); gl!.uniform2f(at.uSpan, -inner, -inner + inner * 2 * Math.min(1, tube.here.x));
        gl!.drawElements(gl!.TRIANGLES, meshes.tube.count, gl!.UNSIGNED_SHORT, 0);
      });
      // A bracket comes with the tube it holds: on the side the tube starts from, then where it arrives.
      const shine = (a: Metal): Metal => ({ ...a, rough: a.metal ? a.rough : 0.27, row: a.metal ? a.row : 2 });
      for (const y of [upper.x, lower.x]) {
        let k = -1; list.forEach((tube, n) => { if (k < 0 || Math.abs(tube.y.x - y) < Math.abs(list[k].y.x - y)) k = n; });
        if (k < 0) continue;
        for (const side of [-1, 1]) {
          if (list[k].here.x <= (side < 0 ? 0.14 : 0.92)) continue;
          const model = identity(side * (inner - SLEEVE.gap - SLEEVE.length / 2), list[k].y.x, 0);
          dress(shine(from), shine(to), front); put("stem", model);
          dress(shine(from), shine(to), front, 3); near(k); put("sleeve", identity(side * (inner - SLEEVE.gap - SLEEVE.length / 2), list[k].y.x, AXIS));
        }
      }
      const plain = (material: Metal) => dress(material, material, 1e4);
      plain(rubber); for (const side of [-1, 1]) put("plugSeal", identity(side * hole, H, 0));
      plain(nickel); for (const side of [-1, 1]) put("plug", identity(side * hole, H, 0));
      // What stands under it comes up from below, turning as it screws in.
      const rise = (value: number) => -(1 - value) * 15, spin = (value: number) => (1 - value) * 7;
      const plugUnder = (x: number, value: number) => { const y = rise(value) * 0.4; plain(rubber); put("plugSeal", identity(x, y, 0, 1, -1)); plain(nickel); put("plug", identity(x, y, 0, 1, -1)); };
      if (valve > 0.01) for (const side of [-1, 1]) {
        const size = Math.min(1, valve * 1.6), model = identity(side * hole, rise(valve), 0, size, size);
        plain(chrome); gl!.uniform3fv(at.uNew, to.color); gl!.uniform3fv(at.uOld, chrome.color); gl!.uniform1f(at.uFlow, -1e4); gl!.uniform3f(at.uFit, side * hole, rise(valve), size); put("valve", model); gl!.uniform3f(at.uFit, 0, 0, 0);
        plain(plastic); put(side > 0 ? "head" : "cap", model); plain(rubber); put("valveSeal", model);
      }
      if (dial > 0.01) {
        const size = Math.min(1, dial * 1.6), model = identity(-hole, rise(dial), 0, size, size);
        plain(chrome); put("neck", model); plain(rubber); put("joint", model); plain(plastic); put("dial", model); put("lead", model); plain(glass); put("glass", model); plain(print); put("symbols", model); plain(rubber); put("signs", model);
        plugUnder(hole, dial);
      }
      if (coil > 0.01) {
        const size = Math.min(1, coil * 1.6), y = rise(coil);
        // The spiral cable swings round as the element screws in.
        const c = Math.cos(spin(coil)), s = Math.sin(spin(coil)), turnedRound = new Float32Array([c * size, 0, -s * size, 0, 0, size, 0, 0, s * size, 0, c * size, 0, hole - s * AXIS * size, y, AXIS - c * AXIS * size, 1]);
        plain(rubber); put("joint", identity(hole, y + 0.1, 0, size, size)); plain(chrome); put("collar", identity(hole, y, 0, size, size)); plain(cream); put("coil", turnedRound);
        plugUnder(-hole, coil);
      }
    }
    // The dimension lines belong to the first one.
    onFrame?.({ project: (x, y, z) => project(x + where[0], y, z), height: H, width: W, yaw: yaw.x });
  }

  const springs = () => [height, width, yaw, pitch, upper, lower, many, ...footList.map(name => feet[name]), ...tubes.flatMap(tube => [tube.y, tube.here])];
  function tick(now: number) {
    frame = 0;
    if (gone || asleep) { last = 0; return; }
    if (waiting) { last = 0; draw(); return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    for (let left = dt; left > 0; left -= 1 / 180) { const part = Math.min(left, 1 / 180); for (const spring of springs()) if (!(held && (spring === yaw || spring === pitch))) spring.step(part); }
    if (held) pull *= 0.8;
    if (flow < 1) flow = Math.min(1, flow + dt / 1.25);
    if (heat > 0) { heat += dt / 1.7; if (heat >= 1.25) heat = 0; }
    tubes.forEach((tube, k) => { const t = heat > 0 ? (heat - (k / Math.max(1, tubes.length)) * 0.62) / 0.5 : -1; tube.heat = t > 0 && t < 1 ? Math.sin(Math.PI * t) ** 1.5 : 0; });
    for (let k = tubes.length - 1; k >= 0 && tubes[k].here.to === 0 && tubes[k].here.x < 0.01; k--) tubes.pop();
    draw();
    const moving = held || flow < 1 || heat > 0 || springs().some(spring => !spring.still);
    if (moving) frame = requestAnimationFrame(tick); else last = 0;
  }
  const wake = () => { if (!frame && !asleep && !gone) frame = requestAnimationFrame(tick); };
  const settle = () => { springs().forEach(spring => spring.rest()); flow = 1; heat = 0; tubes.forEach(tube => { tube.heat = 0; }); while (tubes.length && tubes[tubes.length - 1].here.to === 0) tubes.pop(); };
  const now = () => { if (!frame) draw(); };
  // Anticipation: before a part goes one way it dips a little the other way.
  const send = (spring: Spring, to: number, kick = 1.1) => { if (Math.abs(to - spring.to) > 0.01) { spring.v -= (to - spring.x) * kick; spring.to = to; } };
  const clampYaw = (value: number) => Math.max(-LIMIT, Math.min(LIMIT, value));

  const lost = (event: Event) => { event.preventDefault(); cancelAnimationFrame(frame); frame = 0; metal = null; sky = shade = plaster = null; };
  const back = () => { if (build()) { last = 0; draw(); } };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);

  return {
    pose(next, moving) {
      const move = moving && !still;
      send(height, next.height); send(width, next.width); send(many, crowd(next), 0);
      send(upper, next.height - next.brackets[0], 0); send(lower, next.height - next.brackets[1], 0);
      const rows = [...next.tubes].reverse().map(row => next.height - row);
      let late = 0;
      rows.forEach((y, k) => {
        if (tubes[k]) { tubes[k].y.to = y; if (tubes[k].here.to === 0) { tubes[k].here.to = 1; tubes[k].here.wait = late++ * 0.05; } return; }
        const here = new Spring(0, 1, 170, 26);
        here.wait = 0.12 + late++ * 0.055;
        tubes.push({ y: new Spring(y), here, heat: 0 });
      });
      tubes.slice(rows.length).reverse().forEach((tube, k) => { tube.here.to = 0; tube.here.wait = k * 0.03; tube.y.to = Math.min(tube.y.to, next.height - 1.5); });
      if (next.foot !== foot) {
        for (const name of footList) { const spring = feet[name]; const to = name === next.foot ? 1 : 0; if (spring.to !== to) { spring.to = to; spring.wait = to && foot !== "none" ? 0.18 : 0; } }
        // Exaggerated feedback: the whole radiator answers with a small turn.
        if (move && !held) yaw.v += 1.5;
        foot = next.foot;
      }
      if (next.paint !== paint) { before = paint; paint = next.paint; flow = 0; if (move && !held) yaw.v -= 1.2; }
      if (!move) { settle(); now(); } else wake();
    },
    assemble() {
      if (!waiting) return;
      waiting = false;
      tubes.forEach((tube, k) => { tube.here.wait = 0.15 + k * 0.05; });
      yaw.v += 1.1;
      wake();
    },
    heat() { if (still) return; heat = 0.0001; wake(); },
    grab() { held = true; pull = 0; pushed = yaw.x; pushedUp = pitch.x; wake(); },
    drag(dx, dy) {
      pushed -= dx; pushedUp += dy;
      // Past its limit it resists, like a door at the end of its hinge.
      const over = Math.abs(pushed) - LIMIT, soft = over > 0 ? Math.sign(pushed) * (LIMIT + 0.32 * (1 - Math.exp(-over * 1.6))) : pushed;
      pull = pull * 0.5 + (soft - yaw.x) * 0.5 * 60;
      yaw.x = yaw.to = soft; yaw.v = 0;
      pitch.x = pitch.to = Math.max(-0.12, Math.min(0.5, pushedUp)); pitch.v = 0;
      if (still) now(); else wake();
    },
    release() {
      if (!held) return;
      held = false;
      // Follow through: it carries on a little the way it was going, then settles.
      yaw.to = clampYaw(yaw.x + (still ? 0 : pull * 0.16)); yaw.v = still ? 0 : pull * 0.9;
      pitch.to = Math.max(0, Math.min(0.34, pitch.x));
      if (still) { yaw.rest(); pitch.rest(); now(); } else wake();
    },
    turn(by) { yaw.to = clampYaw(yaw.to + by); if (still) { yaw.rest(); now(); } else wake(); },
    flip() { const to = yaw.to < 0.02 ? -REST.yaw : REST.yaw; if (still) { yaw.to = to; yaw.rest(); now(); } else { yaw.v -= (to - yaw.x) * 1.4; yaw.to = to; wake(); } },
    resize(nextWidth, nextHeight, nextRatio, nextPad = 0) {
      if (nextWidth === w && nextHeight === h && nextRatio === ratio && nextPad === pad) return;
      w = Math.max(1, nextWidth); h = Math.max(1, nextHeight); ratio = nextRatio; pad = Math.min(nextPad, h * 0.4);
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
      draw();
    },
    sleep(value) { asleep = value; if (!asleep) { last = 0; wake(); } },
    dispose() {
      gone = true; still = true; cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", back);
      for (const mesh of Object.values(meshes)) { gl.deleteBuffer(mesh.vertices); gl.deleteBuffer(mesh.indices); }
      for (const made of [metal, wall, shader]) if (made) gl.deleteProgram(made.made);
      for (const made of [sky, shade, plaster]) if (made) { gl.deleteTexture(made.texture); gl.deleteFramebuffer(made.buffer); }
    },
  };
}
