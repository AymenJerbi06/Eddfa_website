import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { locales, messages, products, type Paint } from "../src/lib/content";
import { tubeGroups } from "../src/lib/products";
import { quoteGroups } from "../src/lib/quote";
import { radiatorPose } from "../src/lib/radiator-model";
import { inPaint, sceneOf } from "../src/lib/scenes";
import { confortInstead, electricArticles, electricModel, electricModels, electricPowers, maxUnits, recommend, requiredPower, sizingRanges, type ElectricModel } from "../src/lib/sizing";

// EDDFA's note of 23 December 2026 on « Trouver votre sèche-serviettes »: once electric is chosen, Confort or Classique is
// asked before the surface, because the power and the picture are not the same; and the picture has to change at the right
// powers as the bathroom grows.
const source = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const advice = (model: ElectricModel, power: number) => recommend(electricArticles(products, model), "electric", power).best;
const rooms = () => {
  const list: number[] = [], { surface, ceiling } = sizingRanges;
  for (let s = surface.min; s <= surface.max + 1e-9; s += surface.step) for (let c = ceiling.min; c <= ceiling.max + 1e-9; c += ceiling.step) list.push(requiredPower(s, c));
  return [...new Set(list)].sort((a, b) => a - b);
};

test("Classique or Confort is asked of electric visitors only, between the heating and the bathroom", () => {
  const guide = source("../src/components/guide.tsx");
  assert.ok(guide.includes("const MODEL = 0.5;") && guide.includes('const ahead = step === 0 && range === "eclat" ? MODEL : Math.floor(step) + 1;') && guide.includes('const behind = step === 1 && range === "eclat" ? MODEL : Math.ceil(step) - 1;'), "after the heating, before the surface, and on the way back too");
  assert.ok(guide.indexOf("{step === MODEL && <fieldset") > guide.indexOf("{step === 0 && <fieldset") && guide.indexOf("{step === MODEL && <fieldset") < guide.indexOf("{step === 1 && <fieldset"));
  assert.ok(guide.includes("if (step === MODEL && !electric) return refuse(t.guidePickModel);"), "it needs an answer");
  assert.ok(guide.includes('range === "eclat" && electric ? [[MODEL, modelNames[electric]]'), "the answer stays above the next questions and leads back to this one");
  for (const locale of locales) {
    const t = messages[locale];
    for (const text of [t.guideModel, t.guideElectric, t.guideClassique, t.guideConfort, t.guidePickModel, t.guideNeedConfort, t.guideTryConfort]) assert.ok(text.length > 3, locale);
    assert.ok(t.guidePowers.includes("{from}") && t.guidePowers.includes("{to}") && ["{n}", "{size}", "{power}"].every(part => t.guideOneConfort.includes(part)), locale);
    assert.equal(t.guideSteps.length, 3, "still three steps, as the title says");
  }
  // The same choice where the ECLAT page helps to choose, remembered from one to the other.
  const calculator = source("../src/components/sizing-calculator.tsx");
  assert.ok(calculator.includes("electricArticles(catalog, electric)") && calculator.includes('keep("eddfa-electric", key)') && guide.includes('keep("eddfa-electric", electric)'));
});

test("the powers are EDDFA's own, and each model keeps to its own", () => {
  assert.deepEqual(electricPowers(products, "classique"), [150, 250, 400]);
  assert.deepEqual(electricPowers(products, "confort"), [200, 300, 400, 600]);
  assert.deepEqual(electricArticles(products).map(product => product.id), ["eclat-classic", "eclat-confort"], "NOUNOU is not for bathrooms");
  for (const model of electricModels) for (const product of electricArticles(products, model)) assert.equal(electricModel(product), model);
});

test("the advice changes at the right powers, for every bathroom of the sliders", () => {
  const written = (model: ElectricModel, power: number) => { const best = advice(model, power); return best && `${best.units}x${best.variant.dimensions[0] / 10}`; };
  // Each step's last watt and the first one after it.
  const steps: Record<ElectricModel, [number, string][]> = {
    classique: [[150, "1x60"], [151, "1x80"], [250, "1x80"], [251, "1x100"], [400, "1x100"], [401, "2x80"], [500, "2x80"], [501, "2x100"], [800, "2x100"], [801, "3x100"], [1200, "3x100"], [1201, "4x100"], [1600, "4x100"]],
    confort: [[200, "1x60"], [201, "1x80"], [300, "1x80"], [301, "1x100"], [400, "1x100"], [401, "1x120"], [600, "1x120"], [601, "2x100"], [800, "2x100"], [801, "2x120"], [1200, "2x120"], [1201, "3x120"], [1800, "3x120"], [1801, "4x120"], [2400, "4x120"]],
  };
  for (const model of electricModels) for (const [power, answer] of steps[model]) assert.equal(written(model, power), answer, `${model} ${power} W`);
  assert.equal(advice("classique", 1601), null);
  // And for each position of the two sliders: enough, never the other model, and nothing smaller or fewer would do.
  for (const model of electricModels) {
    const powers = electricPowers(products, model), largest = powers[powers.length - 1];
    for (const power of rooms()) {
      const best = advice(model, power);
      if (!best) { assert.ok(largest * maxUnits < power, `${model} ${power} W has an answer`); continue; }
      assert.equal(electricModel(best.product), model);
      assert.equal(best.output, best.variant.resistance);
      assert.ok(best.output * best.units >= power, `${model} ${power} W: ${best.units} × ${best.output} W is enough`);
      assert.ok(best.units === 1 || largest * (best.units - 1) < power, `${model} ${power} W: one fewer would not do`);
      assert.ok(!powers.some(smaller => smaller < best.output && smaller * best.units >= power), `${model} ${power} W: a smaller one would not do`);
    }
  }
});

test("where one Confort does the work of several Classique, or Classique is not enough, the guide says so", () => {
  for (const power of rooms()) {
    const instead = confortInstead(products, power), classique = advice("classique", power);
    if (power <= 400) assert.equal(instead, null, `${power} W: Classique alone is enough`);
    else if (power <= 600) assert.ok(instead && instead.units === 1 && instead.output === 600 && classique && classique.units > 1, `${power} W`);
    else if (power <= 1600) assert.equal(instead, null, `${power} W: several of either`);
    else assert.ok(instead && !classique, `${power} W`);
  }
});

test("each size of ECLAT has its own photo, in both colours, in the guide, the calculator and the quote", () => {
  const lines = quoteGroups(products, "fr").find(group => group.key === "eclat")!.lines;
  for (const product of electricArticles(products)) for (const variant of product.variants) {
    for (const paint of ["blanc", "noir"] as Paint[]) {
      const image = inPaint(variant.image ?? product.colors![paint], paint)!, room = sceneOf(image);
      assert.ok(room, `${variant.id}: a room`);
      assert.equal(room.paint, paint);
      assert.equal(room.scene.height, variant.dimensions[0] / 10, `${variant.id}: the radiator in the photo has the version's height`);
      assert.ok(room.name.includes(electricModel(product)), `${variant.id}: and the model's element`);
      assert.ok(existsSync(new URL(`../public${image.replace(".webp", ".optimized.webp")}`, import.meta.url)), image);
      assert.equal(lines.find(line => line.id === `v:${variant.id}`)!.paints![paint], image, `${variant.id}: the quote shows the same`);
    }
  }
  // The pictures' tubes are those of the drawings.
  assert.deepEqual(electricArticles(products).map(product => product.variants.map(variant => tubeGroups(variant, product).join("+"))), [["4+6", "3+3+7", "3+5+9"], ["4+6", "3+3+7", "4+6+6", "3+6+12"]]);
});

test("the wall shows as many radiators as advised, with their power written under them", () => {
  const guide = source("../src/components/guide.tsx"), solid = source("../src/lib/radiator-3d.ts");
  assert.ok(guide.includes("count: step >= 1 ? advised?.units ?? 1 : 1"), "one, two, three or four");
  assert.ok(guide.includes("{formatWhole(wall.output)} W</b>"), "the power under the picture is that of the picture");
  assert.ok(solid.includes("Math.max(1, Math.min(4, Math.round(pose.count ?? 1)))"), "a single one everywhere else");
  for (const product of electricArticles(products)) for (const variant of product.variants) assert.equal(radiatorPose(product, variant, "blanc")!.foot, electricModel(product));
  // The slider keeps its place under the finger whatever is written above it.
  assert.ok(source("../src/app/signature.css").includes(".slider-head { min-height: 48px;") && source("../src/app/signature.css").includes(".slider-head output { flex-shrink: 0; white-space: nowrap; }"));
});
