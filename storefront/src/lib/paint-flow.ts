import type { Scene } from "./scenes";

// The paint that runs down a photo (the user, 22 December 2026: « changing colours like the 3D, but the background and the
// shape stay the same »). A room is photographed once and its radiator exists in each of its colours, so only the metal
// differs between two pictures. Going from one to the other, the new colour starts at the top, runs down the uprights and
// turns into the tubes from both ends to the middle, wet and shining at its edge: the same movement as on the 3D radiator,
// worked out in the radiator's own centimetres (`scene.plane` says where each point of the picture is on it).
// One small WebGL canvas, shared by the whole page and drawn only while paint runs, does the work; each photo has a plain
// canvas over it that shows only the metal. A visitor who changes their mind pours again at once: the new colour runs down
// behind the first one.
// The radiator can also be touched (the same evening: no button over the first section's picture, the radiator itself
// answers). Where the pointer or a finger rests on the metal, the other colour shows, wet, and follows it along the tubes a
// little behind; it dries when the hand leaves. A click or a tap lets it run from that very spot: along the tubes it covers,
// up and down the uprights, and into all the other tubes.
export type Side = 0 | 1;
/** A spot on the radiator, in its own centimetres: across from its middle, down from its top. `reach`: how far around it a hand covers. */
export type Spot = { x: number; y: number; reach: number };
export type Pour = {
  /** The new colour runs over the whole radiator, from the top or from the spot touched. */
  to(side: Side, from?: Spot | null): void;
  /** A hand on the metal, or gone (null). */
  touch(spot: Spot | null): void;
  /** The photo has changed by itself, without paint. */
  set(side: Side): void;
  /** The photo under the canvas shows the colour that has just run: the canvas can go. */
  clear(): void;
  end(): void;
};
type Front = { side: Side; at: number; run: number; from: Spot | null; start: number; end: number };
type Hand = { to: Spot | null; trail: { x: number; y: number; vx: number; vy: number }[]; reach: number; r: number; vr: number; at: number; done: Spot | null };
type Job = { canvas: HTMLCanvasElement; pen: CanvasRenderingContext2D; area: number[]; pictures: [WebGLTexture, WebGLTexture]; scene: Scene; base: Side; told: Side; aim: Side; cover: boolean; settling: boolean; fronts: Front[]; hand: Hand; rest: (side: Side) => void };

const RUN = 1250, SPOT_RUN = 1200, MOST = 4, MOST_PIXELS = 2.6e6;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const vertex = `attribute vec2 p; varying vec2 v; void main() { v = p; gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0); }`;
const fragment = `precision highp float;
varying vec2 v; uniform sampler2D uOne, uTwo; uniform vec4 uArea; uniform mat3 uPlane; uniform float uInner, uBase; uniform float uFront[4]; uniform float uSide[4];
uniform vec3 uFrom[4]; uniform vec3 uHand[3]; uniform vec3 uTouch;
// How far paint runs to get here from a spot on the metal: straight along what the hand covers; for the rest, to an upright,
// up or down it, then into the tube from its end.
float from(vec2 c, vec2 p, float reach) {
  vec2 d = abs(c - p);
  // Paint goes further along a tube than from one to the next, and not as far on each: a brush's mark, not a disc.
  float here = length(vec2(d.x * 0.74, d.y * 1.12)) + (1.0 - smoothstep(uInner - 1.0, uInner, abs(c.x))) * min(1.0, d.x * 0.25) * 1.5 * sin(c.y * 0.93 + sign(c.x - p.x) * 1.2) + 60.0 * smoothstep(reach, reach * 1.5 + 1.0, d.y);
  float left = abs(p.x + uInner) + d.y + max(0.0, uInner + c.x), right = abs(p.x - uInner) + d.y + max(0.0, uInner - c.x);
  return min(here, min(left, right));
}
void main() {
  vec3 one = texture2D(uOne, v).rgb, two = texture2D(uTwo, v).rgb, gap = abs(one - two);
  float metal = smoothstep(0.015, 0.06, max(gap.r, max(gap.g, gap.b)));
  if (metal <= 0.0) { gl_FragColor = vec4(0.0); return; }
  vec3 q = uPlane * vec3(uArea.xy + v * uArea.zw, 1.0); vec2 c = q.xy / q.z;
  float aside = abs(c.x), on = clamp((aside - uInner) / 3.08, 0.0, 1.0);
  // Down the upright, then along the tube; on the upright the paint hangs in a drop, and it never runs quite evenly.
  float drop = 1.5 * sin(3.14159 * on) - 0.35 * sin(c.y * 0.9 + sign(c.x) * 1.7 + c.x * 0.4), down = c.y + max(0.0, uInner - aside) - drop;
  float side = uBase, shine = 0.0, lip = 0.0, seen = uTouch.z;
  for (int k = 0; k < 4; k++) {
    if (uFront[k] < -900.0) continue;
    float d = (uFrom[k].z > 0.0 ? from(c, uFrom[k].xy, uFrom[k].z) - drop : down) - uFront[k], in_ = 1.0 - smoothstep(-0.45, 0.45, d);
    side = mix(side, uSide[k], in_);
    float wet = exp(-(d + 1.7) * (d + 1.7) / 2.2) + 0.35 * exp(-(d + 4.5) * (d + 4.5) / 14.0);
    shine = mix(shine, 0.0, in_) + wet; lip = max(lip, exp(-(d - 0.35) * (d - 0.35) / 0.22));
  }
  if (uHand[0].z > 0.0) {
    // The hand: the other colour around it, and around where it was a moment ago.
    float d = 1e3;
    for (int k = 0; k < 3; k++) d = min(d, from(c, uHand[k].xy, uTouch.x) - uHand[k].z);
    d -= drop * 0.5;
    float in_ = 1.0 - smoothstep(-0.6, 0.6, d), fresh = 0.55 * smoothstep(0.0, 4.0, uHand[0].z);
    side = mix(side, uTouch.y, in_);
    shine = mix(shine, 0.0, in_) + fresh * (exp(-(d + 1.7) * (d + 1.7) / 2.2) + 0.35 * exp(-(d + 4.5) * (d + 4.5) / 14.0));
    lip = max(lip * (1.0 - in_), fresh * exp(-(d - 0.35) * (d - 0.35) / 0.22)); seen = max(seen, 1.0 - smoothstep(0.9, 1.9, d));
  }
  vec3 color = mix(one, two, side);
  color = mix(color, color * color * (3.0 - 2.0 * color), 0.35 * min(shine, 1.0)) + vec3(1.0, 0.985, 0.96) * 0.15 * min(shine, 1.0);
  color *= 1.0 - 0.22 * lip;
  gl_FragColor = vec4(color, 1.0) * metal * seen;
}`;

type Stage = { gl: WebGLRenderingContext; canvas: HTMLCanvasElement; at: Record<string, WebGLUniformLocation | null> };
let stage: Stage | null | undefined;
const jobs = new Set<Job>();
let frame = 0;

function open(): Stage | null {
  if (stage !== undefined) return stage;
  stage = null;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const part = gl.createShader(type);
    if (!part) return null;
    gl.shaderSource(part, source); gl.compileShader(part); gl.attachShader(program, part);
  }
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(["uOne", "uTwo", "uArea", "uPlane", "uInner", "uBase", "uFront", "uSide", "uFrom", "uHand", "uTouch"].map(name => [name, gl.getUniformLocation(program, name)]));
  gl.uniform1i(at.uOne, 0); gl.uniform1i(at.uTwo, 1);
  // The browser may take the graphics chip back (a phone put away): the photos simply show their new colour.
  canvas.addEventListener("webglcontextlost", () => { stage = undefined; cancelAnimationFrame(frame); frame = 0; const cut = [...jobs]; jobs.clear(); cut.forEach(job => { job.fronts = []; job.hand.to = null; job.hand.r = 0; job.rest(job.aim); }); });
  stage = { gl, canvas, at };
  return stage;
}

// The hand's patch of paint: it follows the hand a little behind (three spots, each one after the last), opens a hair past its
// size and settles, and dries from its edge once the hand has gone. True while there is something of it to draw. It keeps real time
// on a slow phone too: a long frame is worked out in several short steps.
function follow(hand: Hand, now: number) {
  let left = Math.min(0.14, Math.max(0.001, (now - hand.at) / 1000)), alive = false;
  hand.at = now;
  while (left > 0) { const dt = Math.min(0.017, left); left -= dt; alive = move(hand, dt); }
  return alive;
}
function move(hand: Hand, dt: number) {
  let moving = 0;
  hand.trail.forEach((spot, k) => {
    const to = k ? hand.trail[k - 1] : hand.to ?? spot, stiff = [420, 230, 150][k], soft = 1.8 * Math.sqrt(stiff);
    spot.vx += (stiff * (to.x - spot.x) - soft * spot.vx) * dt; spot.vy += (stiff * (to.y - spot.y) - soft * spot.vy) * dt;
    spot.x += spot.vx * dt; spot.y += spot.vy * dt;
    moving = Math.max(moving, Math.abs(spot.vx) + Math.abs(spot.vy), Math.hypot(to.x - spot.x, to.y - spot.y));
  });
  const size = hand.to ? hand.reach : 0, stiff = hand.to ? 260 : 90;
  hand.vr += (stiff * (size - hand.r) - (hand.to ? 1.35 : 2) * Math.sqrt(stiff) * hand.vr) * dt;
  hand.r = Math.max(0, hand.r + hand.vr * dt);
  if (!hand.to && hand.r < 0.2) { hand.r = 0; hand.vr = 0; }
  return hand.to ? moving > 0.05 || Math.abs(size - hand.r) > 0.05 || Math.abs(hand.vr) > 0.1 : hand.r > 0;
}

function draw(job: Job, now: number) {
  const { gl, canvas, at } = stage!;
  const [x, y, w, h] = job.area, { hand } = job;
  while (job.fronts.length && now - job.fronts[0].at >= job.fronts[0].run) job.base = job.fronts.shift()!.side;
  if (canvas.width < w || canvas.height < h) { canvas.width = Math.max(canvas.width, w); canvas.height = Math.max(canvas.height, h); }
  gl.viewport(0, canvas.height - h, w, h);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, job.pictures[0]);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, job.pictures[1]);
  gl.uniform4f(at.uArea, x / job.canvas.width, y / job.canvas.height, w / job.canvas.width, h / job.canvas.height);
  const m = job.scene.plane;
  gl.uniformMatrix3fv(at.uPlane, false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
  gl.uniform1f(at.uInner, job.scene.inner); gl.uniform1f(at.uBase, job.base);
  const fronts = Array.from({ length: MOST }, (_, k) => job.fronts[k]);
  // From the top the paint gathers, runs and slows down; from a hand it is off at once.
  gl.uniform1fv(at.uFront, fronts.map(front => { if (!front) return -1e3; const t = Math.min(1, Math.max(0, now - front.at) / front.run); return front.start + (front.end - front.start) * (front.from ? 1 - (1 - t) ** 1.9 : ease(t)); }));
  gl.uniform1fv(at.uSide, fronts.map(front => front?.side ?? 0));
  gl.uniform3fv(at.uFrom, fronts.flatMap(front => front?.from ? [front.from.x, front.from.y, front.from.reach] : [0, 0, 0]));
  gl.uniform3fv(at.uHand, hand.trail.flatMap((spot, k) => [spot.x, spot.y, hand.r * [1, 0.82, 0.6][k]]));
  gl.uniform3f(at.uTouch, hand.reach, 1 - job.aim, job.cover ? 1 : 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  job.pen.globalCompositeOperation = "copy";
  job.pen.drawImage(canvas, 0, 0, w, h, x, y, w, h);
}

function tick(now: number) {
  frame = 0;
  for (const job of [...jobs]) {
    const felt = follow(job.hand, now);
    draw(job, now);
    if (job.fronts.length) continue;
    // The paint has run: the photo under it changes, then asks for the canvas to go (`clear`). Poured back to where it was, there is
    // nothing to change.
    if (job.told !== job.base) { job.told = job.base; job.settling = true; job.rest(job.base); }
    else if (job.cover && !job.settling) bare(job);
    if (!felt) jobs.delete(job);
  }
  if (jobs.size) frame = requestAnimationFrame(tick);
}
// Nothing but the hand's patch stays on the canvas.
function bare(job: Job) {
  job.cover = false;
  if (job.hand.r <= 0) job.pen.clearRect(0, 0, job.canvas.width, job.canvas.height);
}
function wake(job: Job) {
  if (!jobs.has(job)) job.hand.at = performance.now();
  jobs.add(job);
  if (!frame) frame = requestAnimationFrame(tick);
}

// The metal's part of a picture. Both pictures are read at the same size, the larger of the two the browser has (it chooses each one's
// `srcset` size by itself, and sometimes not the same).
async function load(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
async function cut(image: HTMLImageElement, box: Scene["box"], [W, H]: number[]) {
  const x = Math.floor(box[0] * W), y = Math.floor(box[1] * H), w = Math.ceil(box[2] * W) - x, h = Math.ceil(box[3] * H) - y;
  const across = image.naturalWidth / W, down = image.naturalHeight / H, from = [x * across, y * down, w * across, h * down] as const;
  let part: TexImageSource;
  if (across === 1 && down === 1 && "createImageBitmap" in window) part = await createImageBitmap(image, ...from);
  else {
    const copy = document.createElement("canvas");
    copy.width = w; copy.height = h;
    const pen = copy.getContext("2d");
    if (pen) { pen.imageSmoothingQuality = "high"; pen.drawImage(image, ...from, 0, 0, w, h); }
    part = copy;
  }
  return { part, area: [x, y, w, h] };
}

/** Gets a photo ready to be repainted: its two pictures, the canvas over it, and what to do when the paint has settled.
 *  Null where the browser cannot do it; the photo then just changes. */
export async function pourOver(canvas: HTMLCanvasElement, sources: [string, string], scene: Scene, base: Side, rest: (side: Side) => void): Promise<Pour | null> {
  const ready = open(), pen = canvas.getContext("2d");
  if (!ready || !pen) return null;
  const { gl } = ready;
  const images = await Promise.all(sources.map(load)), large = images[0].naturalWidth >= images[1].naturalWidth ? images[0] : images[1];
  const scale = Math.min(1, Math.sqrt(MOST_PIXELS / (large.naturalWidth * large.naturalHeight))), size = [large.naturalWidth, large.naturalHeight].map(length => Math.round(length * scale));
  const [one, two] = await Promise.all(images.map(image => cut(image, scene.box, size)));
  if (stage !== ready) return null;
  const pictures = [one, two].map(({ part }, k) => {
    const texture = gl.createTexture();
    gl.activeTexture(k ? gl.TEXTURE1 : gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, part);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    if ("close" in part) part.close();
    return texture;
  }) as [WebGLTexture, WebGLTexture];
  [canvas.width, canvas.height] = size;
  const hand: Hand = { to: null, trail: [0, 1, 2].map(() => ({ x: 0, y: 0, vx: 0, vy: 0 })), reach: 9, r: 0, vr: 0, at: 0, done: null };
  const job: Job = { canvas, pen, area: one.area, pictures, scene, base, told: base, aim: base, cover: false, settling: false, fronts: [], hand, rest };
  return {
    to(side, from = null) {
      // Already on its way there: a hand can still join in, and the paint runs from it too.
      if (job.aim === side && !(from && job.fronts.length)) return;
      // Poured by the page itself while a hand's patch is on the metal: it runs from there.
      if (!from && hand.to && hand.r > 1) from = { x: hand.trail[0].x, y: hand.trail[0].y, reach: hand.reach };
      job.aim = side;
      if (stage !== ready) { job.base = job.told = side; rest(side); return; }
      if (job.fronts.length === MOST) job.base = job.fronts.shift()!.side;
      const { height, inner } = scene, now = performance.now();
      // From a hand, the patch already there simply goes on growing. From the top, the first drop falls at once: the start of
      // a run is slow, a tap is not.
      if (from) job.fronts.push({ side, at: now, run: SPOT_RUN, from: hand.r > 1 ? { ...hand.trail[0], reach: hand.reach } : from, start: hand.r, end: Math.max(from.y, height - from.y) + 2 * inner + 8 });
      else job.fronts.push({ side, at: now - RUN * 0.12, run: RUN, from: null, start: -5, end: height + inner + 6 });
      job.cover = true;
      hand.to = null; hand.r = hand.vr = 0; hand.done = from;
      wake(job);
    },
    touch(spot) {
      if (stage !== ready) return;
      // Just after a click the hand is still there: it shows the next colour only once it has moved on.
      if (!spot) hand.done = null;
      else if (hand.done && (job.fronts.length || Math.hypot(spot.x - hand.done.x, spot.y - hand.done.y) < 6)) return;
      else hand.done = null;
      if (!spot && !hand.to) return;
      if (spot && hand.r < 0.5) hand.trail.forEach(item => { item.x = spot.x; item.y = spot.y; item.vx = item.vy = 0; });
      hand.to = spot;
      if (spot) hand.reach = spot.reach;
      wake(job);
    },
    set(side) { job.fronts = []; job.base = job.told = job.aim = side; job.settling = false; bare(job); if (hand.r > 0) wake(job); },
    clear() {
      job.settling = false;
      if (job.fronts.length) return;
      bare(job);
      if (hand.r > 0) wake(job);
    },
    end() { jobs.delete(job); job.fronts = []; if (stage === ready) pictures.forEach(texture => gl.deleteTexture(texture)); canvas.width = canvas.height = 1; },
  };
}
