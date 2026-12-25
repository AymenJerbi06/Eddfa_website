import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { locales, messages, products } from "../src/lib/content";
import { variantLabel } from "../src/lib/products";
import { quoteGroups } from "../src/lib/quote";
import { electricArticles, electricModels, recommend, requiredPower, variantOutput, type ElectricModel } from "../src/lib/sizing";

// EDDFA's note of 25 December 2026: the finder worked with the power of the electric models' elements, so an ECLAT of 100 cm
// was asked for at 3.5 m² and one of 120 cm right after. A towel radiator is chosen by its « puissance thermique », the other
// column of EDDFA's table; the element's power has nothing to do with the choice, and only shows once the model is chosen.
const source = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const advice = (model: ElectricModel, surface: number, ceiling = 2.6) => {
  const best = recommend(electricArticles(products, model), "electric", requiredPower(surface, ceiling)).best;
  return best && `${best.units} x ${best.variant.dimensions[0] / 10} cm, ${best.output} W`;
};

test("electric models are chosen by the heat they give, never by their element", () => {
  for (const product of products) for (const variant of product.variants) assert.equal(variantOutput(variant), variant.thermalPower, variant.id);
  assert.ok(!/resistance/.test(source("../src/lib/sizing.ts")), "the element's power is not even read where the choice is made");
  // The same bathroom gets the same answer whatever the elements are.
  const other = products.map(product => ({ ...product, variants: product.variants.map(variant => variant.resistance === undefined ? variant : { ...variant, resistance: 1 }) }));
  for (const model of electricModels) for (let need = 50; need <= 2400; need += 25) {
    const pick = (list: typeof products) => { const best = recommend(electricArticles(list, model), "electric", need).best; return best && `${best.units} ${best.variant.id}`; };
    assert.equal(pick(other), pick(products), `${model} ${need} W`);
  }
});

test("under a ceiling of 2.6 m, each size comes at the bathroom it heats", () => {
  const rooms: Record<ElectricModel, [number, string][]> = {
    classique: [[1.5, "1 x 60 cm, 310 W"], [2.5, "1 x 60 cm, 310 W"], [3, "1 x 80 cm, 420 W"], [4, "1 x 80 cm, 420 W"], [4.5, "1 x 100 cm, 542 W"], [5, "1 x 100 cm, 542 W"], [5.5, "2 x 60 cm, 310 W"], [6, "2 x 80 cm, 420 W"], [8, "2 x 80 cm, 420 W"], [10, "2 x 100 cm, 542 W"], [15, "3 x 100 cm, 542 W"]],
    confort: [[1.5, "1 x 60 cm, 317 W"], [3, "1 x 60 cm, 317 W"], [3.5, "1 x 80 cm, 435 W"], [4, "1 x 80 cm, 435 W"], [4.5, "1 x 100 cm, 544 W"], [5, "1 x 100 cm, 544 W"], [5.5, "1 x 120 cm, 680 W"], [6.5, "1 x 120 cm, 680 W"], [7, "2 x 80 cm, 435 W"], [10, "2 x 100 cm, 544 W"], [13, "2 x 120 cm, 680 W"], [15, "3 x 100 cm, 544 W"]],
  };
  for (const model of electricModels) for (const [surface, answer] of rooms[model]) assert.equal(advice(model, surface), answer, `${model}, ${surface} m²`);
});

test("the element's power shows after the choice, by its name, beside the heat given", () => {
  const guide = source("../src/components/guide.tsx"), calculator = source("../src/components/sizing-calculator.tsx"), quick = source("../src/components/quick-view.tsx");
  // The summary of the guide: the heat, then the element.
  assert.ok(guide.indexOf("<dt>{t.thermalPower}</dt>") > 0 && guide.indexOf("<dt>{t.resistance}</dt>") > guide.indexOf("<dt>{t.thermalPower}</dt>"));
  assert.equal(guide.match(/resistance/g)?.length, 3, "nowhere else in the guide: the question, the wall and the need never show it");
  assert.ok(calculator.includes("<span>{t.thermalPower}</span>") && calculator.includes("<span>{t.resistance}</span>"));
  assert.ok(quick.includes("[t.resistance, variant?.resistance], [t.thermalPower, variant?.thermalPower]"));
  for (const locale of locales) {
    const t = messages[locale];
    assert.notEqual(t.thermalPower, t.resistance);
    assert.ok(t.quoteElement.includes("{power}"), locale);
    for (const line of quoteGroups(products, locale).find(group => group.key === "eclat")!.lines) {
      const variant = products.flatMap(product => product.variants).find(item => `v:${item.id}` === line.id)!;
      assert.equal(line.detail, `${variantLabel(variant, locale)} · ${t.quoteElement.replace("{power}", String(variant.resistance))}`);
      assert.doesNotMatch(variantLabel(variant, locale), /W/, "a version is named by its size");
    }
  }
});
