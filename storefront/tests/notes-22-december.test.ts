import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { asset, heroSlides, inspirations, locales, messages, products } from "../src/lib/content";
import { parsePaints } from "../src/lib/basket";
import { normalizeTaxNumber } from "../src/lib/inquiry";
import { dimensionsText, tubeGroups, variantLabel, variantSummary } from "../src/lib/products";
import { quoteDraft, quoteGroups, selectedLines } from "../src/lib/quote";
import { radiatorPose, tubePlan } from "../src/lib/radiator-model";

// EDDFA's voice notes and the user's request for more interaction, 22 December 2026.
const source = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const product = (id: string) => products.find(item => item.id === id)!;

test("the first section says what is on screen, in the three languages, and its words never move the buttons", () => {
  for (const slide of heroSlides) for (const locale of locales) {
    assert.ok(slide.title[locale].length > 5 && slide.text[locale].includes(slide.family.toUpperCase()), `${slide.id} ${locale}`);
  }
  const eclipse = heroSlides.find(slide => slide.id === "eclipse")!;
  assert.doesNotMatch(eclipse.title.fr + eclipse.text.fr, /serviette/i, "no towel radiator beside the broom handle");
  assert.ok(source("../src/app/globals.css").includes(".hero-say { grid-area: 1 / 1;"), "every slide's words share one place");
});

test("sizes are written in centimetres everywhere, millimetres nowhere", () => {
  for (const item of products) for (const variant of item.variants) for (const locale of locales) {
    for (const text of [dimensionsText(variant, locale), variantLabel(variant, locale), variantSummary(variant, locale)]) assert.doesNotMatch(text, /\bmm\b|مم/, `${variant.id} ${locale}: ${text}`);
  }
  const texts = JSON.stringify({ products, messages });
  assert.doesNotMatch(texts, /\d\s?mm\b|\d\s?مم|millim|بالمليمتر/, "no millimetre in the texts");
  for (const file of ["catalog", "quick-view", "spec-table", "tech-drawing", "sizing-calculator", "guide"]) assert.doesNotMatch(source(`../src/components/${file}.tsx`), /\} mm|"mm"/, file);
  assert.equal(dimensionsText(product("eden-80").variants[0], "fr"), "80 × 42,5 × 2,5 cm");
  assert.equal(dimensionsText(product("eden-80").variants[0], "en"), "80 × 42.5 × 2.5 cm");
});

test("the power's calculation is no longer shown", () => {
  for (const locale of locales) assert.ok(!("howCalculated" in messages[locale]) && !("formula" in messages[locale]) && !("method" in messages[locale]));
  assert.doesNotMatch(source("../src/components/sizing-calculator.tsx"), /sizing-formula|W\/m³|m³<\/bdi>/);
});

test("EDEN 150: 25 tubes, 5, 8 and 12, with pictures; EOLE FOREVER: 2 kg, 3 kg a bar, 15 kg; ECLAT NOUNOU in pink and turquoise", () => {
  const eden = product("eden-150");
  assert.deepEqual(eden.tubeGroups, [5, 8, 12]);
  assert.equal(eden.tubeGroups!.reduce((sum, count) => sum + count, 0), 25);
  assert.deepEqual(eden.colors, { noir: asset("scene-eden-150-pierre-noir"), blanc: asset("scene-eden-150-pierre-blanc") }, "one room, both colours (the user, that afternoon)");
  const forever = product("eole-forever").variants[0];
  assert.deepEqual([forever.weight, forever.load, forever.elements, forever.totalLoad], [2, 3, 5, 15]);
  assert.equal(forever.load! * forever.elements!, forever.totalLoad);
  const nounou = product("eclat-nounou");
  assert.deepEqual(Object.keys(nounou.colors!), ["rose", "turquoise"]);
  for (const variant of nounou.variants) assert.deepEqual(variant.dimensions.slice(0, 2), [600, 500]);
  for (const id of ["eden-150-noir", "eden-150-blanc", "eclat-nounou-rose", "eclat-nounou-turquoise"]) assert.ok(inspirations.some(item => item.id === id), `${id} on the Photos page`);
});

test("a professional gives the company's tax number, written any way and shown back the usual one", () => {
  for (const text of ["1234567/A/B/M/000", "1234567 a b m 000", "1234567ABM000", "1234567-A-B-M-000", "١٢٣٤٥٦٧/a/b/m/000"]) assert.equal(normalizeTaxNumber(text), "1234567/A/B/M/000", text);
  assert.equal(normalizeTaxNumber("1234567A"), "1234567/A", "the first part alone is enough");
  for (const text of ["", "12", "ABC", "1234567", "12345678/A/B/M/000"]) assert.equal(normalizeTaxNumber(text), null, text);
  const builder = source("../src/components/quote-builder.tsx");
  assert.ok(builder.includes('name="tax"') && builder.includes("tidyTax(event.currentTarget)") && builder.includes('{customerType === "professional" && <fieldset className="company-fields">'), "asked of professionals only");
  for (const locale of locales) assert.ok(messages[locale].companyTax && messages[locale].invalidTax);
});

test("the colour chosen in the guide or on an article's page reaches the request", () => {
  assert.deepEqual(parsePaints('{"v:eden-80-400":"noir","v:x":"red","bad":"noir"}'), { "v:eden-80-400": "noir" });
  const groups = quoteGroups(products, "fr"), selection = { "v:eden-80-400": 2, "v:eclipse-175": 1 };
  assert.equal(selectedLines(groups, selection, { "v:eden-80-400": "noir" })[0].paint, "noir");
  const draft = quoteDraft("fr", { name: "Test", phone: "+21631547491", email: "", region: "Sfax", customerType: "Particulier", details: "" }, groups, selection, { "v:eden-80-400": "noir", "v:eclipse-175": "noir" });
  assert.match(draft, /- 2 × EDEN 80 · 80 × 42,5 cm · E 40 · Noir/);
  assert.match(draft, /- 1 × ECLIPSE · 175 cm(\n|$)/, "no colour where there is no choice");
});

// Measured again on EDDFA's studio photos the same afternoon (Abbas: « exactly the shape »): the first and the last tube both stand
// 2.5 cm from the ends (the morning's 3 and 2 were a reading of perspective photos).
test("the 3D radiator has EDDFA's exact shape: a tube every 5 cm, 2.5 cm from both ends", () => {
  assert.deepEqual(tubePlan([5, 8, 12], 150).slice(0, 7), [2.5, 7.5, 12.5, 17.5, 22.5, 37.5, 42.5], "EDEN 150: three steps after the first group");
  for (const item of products.filter(entry => entry.category === "eden" || entry.category === "eclat")) for (const variant of item.variants) {
    const pose = radiatorPose(item, variant, "brut")!;
    const height = variant.dimensions[0] / 10, rows = pose.tubes;
    assert.equal(rows.length, tubeGroups(variant, item).reduce((sum, count) => sum + count, 0), variant.id);
    assert.equal(rows[0], 2.5, variant.id);
    assert.ok(Math.abs(rows[rows.length - 1] - (height - 2.5)) < 0.01, `${variant.id}: last tube at ${rows[rows.length - 1]} of ${height}`);
    for (let index = 1; index < rows.length; index++) assert.ok(Math.abs((rows[index] - rows[index - 1]) % 5) < 0.01, `${variant.id}: whole steps of 5 cm`);
    assert.equal(pose.foot, item.category === "eden" ? "valves" : variant.id.includes("confort") ? "confort" : "classique", variant.id);
  }
  assert.equal(radiatorPose(product("extra-michelaire"), product("extra-michelaire").variants[0], "noir"), null, "MICHELAIRE's blades keep their photos");
});

test("the 3D radiator asks for no new package, loads when it is near, rests when still, and never needs a drag", () => {
  const packages = Object.keys((JSON.parse(source("../package.json")) as { dependencies: Record<string, string> }).dependencies);
  assert.ok(!packages.some(name => /three|babylon|react-three/.test(name)));
  const component = source("../src/components/radiator-3d.tsx"), engine = source("../src/lib/radiator-3d.ts");
  assert.ok(component.includes('await import("@/lib/radiator-3d")') && component.includes('rootMargin: "320px"'), "loaded only when the visitor comes near");
  assert.ok(engine.includes("if (moving) frame = requestAnimationFrame(tick); else last = 0;"), "nothing is drawn while nothing moves");
  assert.ok(component.includes("still: reducedMotion()") && engine.includes("const move = moving && !still;"), "changes at once for visitors who ask for less motion");
  assert.ok(component.includes('<button type="button" className={`radiator-turn') && component.includes('event.key === "ArrowLeft"'), "a button and the arrow keys turn it too");
  assert.ok(component.includes("if (!made) { failed.current?.(); return; }") && source("../src/components/guide.tsx").includes(": model ? <TechDrawing"), "the drawing takes its place without WebGL");
  assert.ok(source("../src/app/signature.css").includes("touch-action: pan-y;"), "a finger moving up or down still scrolls the page");
});

test("today's pictures are in place, EDDFA's uprights all D-shaped", () => {
  for (const name of ["scene-eden-150-pierre-noir", "scene-eden-150-tadelakt-blanc", "scene-eclat-nounou-confort-rose", "scene-eclat-nounou-classique-turquoise", "scene-eclat-confort-noyer-blanc", "scene-eclat-confort-bain-blanc", "scene-eclipse-raclette", "scene-eclipse-entree-balai", "hero-eclipse-balai", "hero-eclipse-balai-rtl", "hero-eclipse-balai-phone", "hero-eclipse-balai-phone-rtl", "hero-tile-eclipse-balai"]) {
    assert.ok(existsSync(new URL(`../public/eddfa/${name}.optimized.webp`, import.meta.url)), name);
  }
});
