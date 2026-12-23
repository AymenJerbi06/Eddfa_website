import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { asset, families, heroSlides, inspirations, locales, messages, products, type Paint } from "../src/lib/content";
import { AXIS, HOLE, parts, PROFILE, TUBE } from "../src/lib/radiator-parts";
import { inPaint, photosIn, sceneOf, scenes, titleIn } from "../src/lib/scenes";

// The user, 22 December 2026 (afternoon): « I like the idea of the colours changing like that, but I want the shape and the image
// of the background to be the same », on every product that comes in colours; and Abbas: « exactly the shape ».
const source = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const file = (name: string) => new URL(`../public/eddfa/${name}.optimized.webp`, import.meta.url);
// The size written at the start of a WebP file (lossy pictures only, which these all are).
const size = (name: string) => { const bytes = readFileSync(file(name)); assert.equal(bytes.toString("latin1", 12, 16), "VP8 ", name); return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff]; };
const place = (plane: number[], u: number, v: number) => { const [x, y, w] = [0, 3, 6].map(row => plane[row] * u + plane[row + 1] * v + plane[row + 2]); return [x / w, y / w]; };

test("each room exists in every colour its article is sold in, the same picture but for the metal", () => {
  assert.ok(Object.keys(scenes).length >= 25);
  for (const [name, scene] of Object.entries(scenes)) {
    assert.deepEqual([...scene.paints].sort(), name.includes("nounou") ? ["rose", "turquoise"] : ["blanc", "noir"], name);
    for (const paint of scene.paints) assert.ok(existsSync(file(`${name}-${paint}`)), `${name}-${paint}`);
    const [one, two] = scene.paints.map(paint => size(`${name}-${paint}`));
    assert.deepEqual(one, two, `${name}: both pictures have one size`);
  }
});

test("the paint knows where the radiator stands in each room", () => {
  for (const [name, { plane, inner, height, box }] of Object.entries(scenes)) {
    const [x0, y0, x1, y1] = box;
    assert.ok(x0 >= 0 && y0 >= 0 && x1 <= 1 && y1 <= 1 && x1 > x0 && y1 > y0, name);
    if (name.endsWith("-pres")) continue; // the close-up shows one corner of it
    const middle = place(plane, (x0 + x1) / 2, (y0 + y1) / 2), top = place(plane, (x0 + x1) / 2, y0), left = place(plane, x0, (y0 + y1) / 2), right = place(plane, x1, (y0 + y1) / 2);
    assert.ok(Math.abs(middle[0]) < inner && middle[1] > height * 0.2 && middle[1] < height * 0.8, `${name}: its middle, ${middle}`);
    assert.ok(top[1] > -height * 0.12 && top[1] < height * 0.05, `${name}: its top at ${top[1]}`);
    assert.ok(left[0] < -inner && right[0] > inner && right[0] - left[0] < inner * 2 + 32, `${name}: its sides, ${left[0]} and ${right[0]}`);
  }
});

test("a colour changes the photo, its name on the site and nothing else", () => {
  assert.equal(inPaint(asset("scene-eden-100-paris-blanc"), "noir"), asset("scene-eden-100-paris-noir"));
  assert.equal(inPaint(asset("scene-eden-100-paris-blanc"), "rose"), asset("scene-eden-100-paris-blanc"), "never a colour it is not sold in");
  assert.equal(inPaint(asset("scene-elan-garage"), "noir"), asset("scene-elan-garage"), "an article with one finish keeps its photo");
  assert.equal(titleIn("EDEN 100 blanc", asset("scene-eden-100-paris-blanc"), "noir", "fr"), "EDEN 100 noir");
  assert.equal(sceneOf(asset("photo-eden-80-noir")), null, "EDDFA's own studio photos are never repainted");
  for (const product of products.filter(item => item.colors)) for (const paint of Object.keys(product.colors!) as Paint[]) {
    const shown = photosIn(product.gallery, paint);
    assert.ok(shown.length >= 1 && shown[0].endsWith(`-${paint}.webp`), `${product.id} opens on its ${paint} radiator`);
    assert.ok(!shown.some(image => (["blanc", "noir", "rose", "turquoise"] as Paint[]).some(other => other !== paint && new RegExp(`-${other}(-|\\.)`).test(image))), `${product.id}: only ${paint} pictures`);
  }
});

test("every product that comes in colours can be painted: first section, range cards, range pages, article cards and pages, the Photos page", () => {
  for (const id of ["eden", "eclat", "extra"]) {
    assert.ok(sceneOf(heroSlides.find(slide => slide.family === id)!.wide) && sceneOf(heroSlides.find(slide => slide.family === id)!.tall), `${id}: first section`);
    assert.ok(sceneOf(families.find(family => family.id === id)!.room), `${id}: its card on the home page`);
  }
  for (const product of products.filter(item => item.colors)) assert.ok(sceneOf(product.image), `${product.id}: its card and its page`);
  assert.ok(inspirations.filter(photo => photo.category).every(photo => sceneOf(photo.image) || photo.image.includes("/photo-")), "the Photos page");
  const uses: [string, string][] = [["hero-slides", "<PaintedHero "], ["range-room", "<PaintedHero "], ["quick-view", "<PaintedPhoto "], ["catalog", "<PaintedPhoto "], ["galleries", "<PaintedPhoto "], ["compare", "<PaintedPhoto "], ["details", "<PaintedPhoto "]];
  for (const [name, use] of uses) assert.ok(source(`../src/components/${name}.tsx`).includes(use), `${name} paints its photo`);
  for (const name of ["quick-view", "catalog", "galleries", "compare", "details"]) assert.ok(source(`../src/components/${name}.tsx`).includes("<PaintDots "), `${name}: the colours are on it`);
});

test("the paint: only when the visitor asks, at once for reduced motion, a fade without WebGL, dots a finger wide", () => {
  const paint = source("../src/components/paint.tsx"), flow = source("../src/lib/paint-flow.ts"), css = source("../src/app/signature.css");
  assert.ok(paint.includes("live && performance.now() - picked < 2500 && !reducedMotion() && inView(canvas.current)"), "painted after a tap, on screen, never for reduced motion");
  assert.ok(paint.includes("if (ready) ready.to(paints.indexOf(paint) as Side, spot); else settle(true);"), "without WebGL one photo fades into the other");
  assert.ok(flow.includes("if (jobs.size) frame = requestAnimationFrame(tick);"), "nothing is drawn once the paint is dry");
  assert.match(css, /\.paint-dots label \{[^}]*width: 44px; height: 44px;/, "44 px, a finger");
  assert.ok(paint.includes('<div role="radiogroup" aria-label={messages[locale].resultColor}') && paint.includes('<input type="radio"'), "a plain choice for the keyboard and screen readers");
  assert.ok(paint.includes("eager={rush && item !== loaded[0]}"), "the other colour loads only once it is wanted");
  for (const locale of locales) assert.ok(families.every(family => family.name) && locale, locale);
});

// The user, 22 December 2026, evening: « Remove the button in the first section where you can switch the color … it's not integrated ».
test("in the first section and at the top of the ranges' pages, the radiator itself is what the visitor touches", () => {
  const paint = source("../src/components/paint.tsx"), flow = source("../src/lib/paint-flow.ts"), css = source("../src/app/signature.css") + source("../src/app/globals.css");
  for (const name of ["hero-slides", "range-room"]) { const file = source(`../src/components/${name}.tsx`); assert.ok(file.includes("<RadiatorTouch ") && !file.includes("PaintDots"), `${name}: no dots over the picture`); }
  assert.ok(!/hero-dots|hero-paints-place|banner-paints|is-tall/.test(css + paint), "nothing is left of them");
  assert.match(css, /\.radiator-touch \{[^}]*background: none; cursor: pointer; touch-action: pan-y;/, "nothing is drawn; a swipe that starts on it still turns the picture");
  assert.ok(css.includes(".hero-actions { position: relative; z-index: 2; }"), "the buttons stay above it where they meet on a small phone");
  for (const locale of locales) for (const part of ["{range}", "{paint}", "{other}"]) assert.ok(messages[locale].touchPaint.includes(part), `${locale}: its name says ${part}`);
  assert.ok(paint.includes("start = { room: room.name, spot: byHand ? last.current : null };") && flow.includes("to(side, from = null) {"), "the paint runs from the spot touched; from the top for the keyboard");
  assert.ok(paint.includes("if (reducedMotion()) return;"), "no patch under the hand for visitors who ask for less motion");
  assert.ok(flow.includes("if (!felt) jobs.delete(job);"), "nothing is drawn once the hand rests or has gone");
});

// The user, 22 December 2026, late evening: « just like an indication of click on it … permanent … like the fabricant tunisien thing …
// it should change automatically if nothing happens », then « bottom right, at the edge of every product ».
test("a small cue at the lower right edge of the radiator invites the visitor to touch it, in the first section's own style", () => {
  const cue = source("../src/components/touch-cue.tsx"), slides = source("../src/components/hero-slides.tsx"), css = source("../src/app/globals.css");
  assert.ok(slides.includes("{seen && <TouchCue locale={locale} calls={!done} />}</RadiatorTouch>"), "part of the radiator's own button; it stays there after a click");
  assert.ok(css.includes(".touch-cue { --cue: 0; position: absolute; left: calc(100% + 12px); bottom: 14px;") && css.includes("  .touch-cue { left: calc(100% - 6px); bottom: 9px; }"), "at its lower right edge");
  assert.deepEqual([messages.fr.touchCue, messages.ar.touchCue, messages.en.touchCue], [{ mouse: "CLIQUEZ", finger: "TOUCHEZ" }, { mouse: "انقر", finger: "المسه" }, { mouse: "CLICK", finger: "TAP" }]);
  assert.ok(cue.includes('<span className="cue-ring">') && css.includes(".touch-cue.is-calling .cue-ring { animation: touch-call 1.8s infinite; }"), "the ring of « Fabricant tunisien », calling at the same pace");
  assert.ok(cue.includes('aria-hidden="true"') && css.includes("@media (prefers-reduced-motion: reduce) { .touch-cue, .touch-cue .cue-ring { animation: none !important; } }"));
  assert.ok(slides.includes("const POUR_MS = 2000, SHOW_MS"), "the colour still changes by itself while nobody has clicked");
});

// The user, once it was online: « there's a glitch when I click on changing the color the sliding part that changes the products stops ».
// A click made the picture wait seven seconds, a mouse left on the radiator held it for good, and the line went on filling meanwhile.
test("neither a hand on the radiator nor a click stops the first section's loop, and its line ends with the picture", () => {
  const slides = source("../src/components/hero-slides.tsx"), paint = source("../src/components/paint.tsx"), css = source("../src/app/globals.css");
  const touch = paint.slice(paint.indexOf("export function RadiatorTouch"), paint.indexOf("export function PaintDots"));
  assert.ok(touch.includes("onPointerEnter={() => onNear?.()}") && touch.includes("onPointerLeave={() => feel(null)}"), "a mouse on the metal holds nothing");
  assert.ok(touch.includes('if (event.target.matches(":focus-visible")) hold(true); }} onBlur={() => hold(false)}') && touch.includes("useEffect(() => () => letGo.current(false), []);"), "only the keyboard's focus does, until it leaves");
  assert.ok(slides.includes("inColour(picked); choosePaint(picked, true); stay(SHOW_MS);") && slides.includes("if (slot.ms < least) endWith(box.current, slot.ms = least);"), "a picture painted in its last moments stays until its colour has been seen, no longer");
  assert.ok(slides.includes('hero.addEventListener("pointerdown", press);'), "and one that has just been pressed stays under the finger");
  const line = css.indexOf(".hero-timer.is-running .hero-timer-tube.is-now .hero-timer-heat {"), rest = css.indexOf(".hero-timer.is-running.is-held .hero-timer-tube.is-now .hero-timer-heat { animation-play-state: paused; }");
  assert.ok(line > 0 && rest > line, "the line waits when the loop does: this rule must come after, and be as strong as, the one that sets it running");
});

test("the live 3D radiator is built from EDDFA's own measures", () => {
  assert.deepEqual([PROFILE.width, PROFILE.depth, PROFILE.flat, HOLE, AXIS, TUBE * 2], [3.08, 2.5, 1.85, 1.85, 7.1, 2], "measured on EDDFA's studio photos (ASSET-PROVENANCE.md)");
  const made = parts(), span = (name: string, axis: 0 | 1 | 2) => { const points = made[name].p, values: number[] = []; for (let index = axis; index < points.length; index += 3) values.push(points[index]); return Math.max(...values) - Math.min(...values); };
  assert.ok(Math.abs(span("upright", 0) - 3.08) < 0.03 && Math.abs(span("upright", 2) - 2.5) < 0.05, `the upright itself: ${span("upright", 0)} by ${span("upright", 2)} cm`);
  assert.ok(Math.abs(span("sleeve", 0) - 2.85) < 0.03 && Math.abs(span("sleeve", 1) - 2.5) < 0.05, "the bracket's sleeve");
  assert.ok(source("../src/lib/radiator-3d.ts").includes("c = mix(c, c * (c + 0.005) / (c + 0.030)"), "its black is the black of EDDFA's own photos");
  assert.ok(source("../src/app/signature.css").includes(".radiator-3d canvas { rotate: 0.002deg; }"), "Chrome keeps the whole picture when it is half slid under the header");
});

test("on phones two targets never share one place: the way up steps aside, the guide's last button stays on one line", () => {
  const shell = source("../src/components/site-shell.tsx"), css = source("../src/app/signature.css"), layers = source("../src/app/layers.css");
  assert.ok(shell.includes("document.elementsFromPoint(x + dx, y + dy).some(node => {") && shell.includes('className={`back-to-top icon-button${aside ? " is-aside" : ""}`}'), "it looks at what lies under it once the page rests");
  assert.ok(shell.includes("return rect.height <= 72 && y + dy >= rect.top"), "a card that can be pressed as a whole does not send it away");
  assert.ok(layers.includes(".back-to-top.is-aside { visibility: hidden;"), "and it cannot be pressed or tabbed to meanwhile");
  assert.ok(css.includes(".guide-nav .guide-next[data-last] { padding-inline: 12px;") && css.includes(".guide-nav:has(.guide-next[data-last]) .guide-back span { position: absolute;"), "« Voir mon sèche-serviettes » on one line, « Retour » still read out");
});
