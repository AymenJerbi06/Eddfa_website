import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { normalizeTunisianPhone, switchLocalePath } from "../src/lib/inquiry";
import { products, governorates, inspirations, locales } from "../src/lib/content";
import { variantLabel, variantSummary } from "../src/lib/products";

test("Tunisian phones normalize without accepting a different country", () => {
  for (const value of ["31 547 491", "+216 31 547 491", "00216 31547491", "٣١٥٤٧٤٩١"]) assert.equal(normalizeTunisianPhone(value), "+21631547491");
  for (const value of ["123", "+1 604 555 1234", "03154749", "31547491abc"]) assert.equal(normalizeTunisianPhone(value), null);
});
test("locale switching preserves the selected product URL", () => {
  assert.equal(switchLocalePath("/fr/produits/eden-100", "ar"), "/ar/produits/eden-100");
  assert.equal(switchLocalePath("/ar", "fr"), "/fr");
  // English joined on 18 December 2026.
  assert.equal(switchLocalePath("/fr/produits/michelaire", "en"), "/en/produits/michelaire");
  assert.equal(switchLocalePath("/en/devis", "ar"), "/ar/devis");
});
test("EDDFA content is not treated as live priced inventory", () => {
  assert.equal(new Set(products.map(p => p.handle)).size, products.length);
  assert.ok(products.every(p => p.price === null && !p.purchasable && locales.every(locale => p.title[locale] && p.description[locale])));
  assert.equal(governorates.length, 24);
  assert.ok(governorates.every(g => g.fr && g.ar && g.en));
  assert.equal(products.length, 12);
  assert.deepEqual(products.map(p => p.id), ["eden-80", "eden-100", "eden-120", "eden-150", "eclat-classic", "eclat-confort", "eclat-nounou", "extra-michelaire", "eole-confort", "eole-forever", "elan", "eclipse"]);
});

// The client's notes, 18 December 2026: EDEN, four heights and five pipe centres each (weights in kg, powers in W, the
// width is the centres plus 2.5 cm); ECLAT, element power and thermal power for each height; NOUNOU, Classique 150 W
// and Confort 200 W; MICHELAIRE, EOLE and ELAN from EDDFA's brochures and sheets.
test("every version keeps EDDFA's own figures", () => {
  const edenTable: Record<number, [number, number][]> = {
    80: [[3.02, 354], [3.19, 385], [3.37, 417], [3.55, 449], [3.73, 480]],
    100: [[3.79, 455], [4.01, 497], [4.23, 538], [4.46, 579], [4.69, 621]],
    120: [[4.55, 557], [4.83, 608], [5.10, 659], [5.39, 710], [5.66, 761]],
    150: [[5.52, 674], [5.85, 735], [6.18, 796], [6.51, 857], [6.85, 917]],
  };
  const eden = products.filter(p => p.category === "eden").flatMap(p => p.variants.map(v => [v.id, v.dimensions.join("x"), v.centres, v.weight, v.thermalPower]));
  const expectedEden = Object.entries(edenTable).flatMap(([height, rows]) => rows.map(([weight, power], index) => {
    const centres = 400 + index * 50;
    return [`eden-${height}-${centres}`, `${Number(height) * 10}x${centres + 25}x25`, centres, weight, power];
  }));
  assert.deepEqual(eden, expectedEden);
  const electric = products.filter(p => p.category === "eclat").flatMap(p => p.variants.map(v => [v.id, v.dimensions.join("x"), v.resistance, v.thermalPower]));
  assert.deepEqual(electric, [
    ["eclat-classic-600", "600x500x25", 150, 310],
    ["eclat-classic-800", "800x500x25", 250, 420],
    ["eclat-classic-1000", "1000x500x25", 400, 542],
    ["eclat-confort-600", "600x500x25", 200, 317],
    ["eclat-confort-800", "800x500x25", 300, 435],
    ["eclat-confort-1000", "1000x500x25", 400, 544],
    ["eclat-confort-1200", "1200x500x25", 600, 680],
    ["eclat-nounou-classique", "600x500x25", 150, 310],
    ["eclat-nounou-confort", "600x500x25", 200, 317],
  ]);
  const michelaire = products.find(p => p.id === "extra-michelaire")!.variants.map(v => [v.dimensions[0], v.centres, v.elements, v.thermalPower, v.weight]);
  assert.deepEqual(michelaire, [[800, 450, 7, 350, 2.75], [800, 500, 7, 377, 2.9], [1000, 450, 9, 446, 3.2], [1000, 500, 9, 481, 3.4], [1200, 450, 11, 542, 3.9], [1200, 500, 11, 585, 4.2]]);
  const eole = products.filter(p => p.category === "eole").flatMap(p => p.variants.map(v => [v.dimensions.join("x"), v.elements, v.load ?? null, v.totalLoad ?? null]));
  assert.deepEqual(eole.slice(0, 2), [["1000x450x25", 5, 3, 15], ["1200x500x25", 6, 3, 18]]);
  assert.deepEqual(eole[2].slice(0, 2), ["600x400x150", 5]);
  const elan = products.find(p => p.id === "elan")!.variants[0];
  assert.deepEqual([elan.dimensions.join("x"), elan.weight, elan.totalLoad], ["600x320x160", 1.5, 15]);
  const ids = products.flatMap(p => p.variants.map(v => v.id));
  assert.equal(new Set(ids).size, ids.length);
});

test("active image records only use existing EDDFA renditions", () => {
  const paths = [...products.flatMap(p => [p.image, ...p.gallery].filter(Boolean)), ...inspirations.map(i => i.image)];
  for (const path of paths) {
    assert.ok(path.startsWith("/eddfa/"));
    assert.ok(existsSync(new URL(`../public${path.replace(/\.webp$/, ".optimized.webp")}`, import.meta.url)), path);
  }
  // 18 December 2026 (evening): the scenes made from EDDFA's photos of each article, two of them landscape. Five more on
  // 22 December 2026: EDEN 150 and ECLAT NOUNOU in their two colours, and ECLIPSE's broom screwing on.
  assert.equal(inspirations.length, 27);
  assert.equal(inspirations.filter(i => i.wide).length, 2);
  for (const document of products.flatMap(p => p.documents ?? [])) assert.ok(existsSync(new URL(`../public${document.href}`, import.meta.url)), document.href);
  assert.ok(existsSync(new URL("../public/eddfa/certificat-veritas-en442.pdf", import.meta.url)));
});

test("quote variant descriptions distinguish electrical and thermal power", () => {
  const variant = products.find(p => p.id === "eclat-confort")!.variants[3];
  assert.equal(variantLabel(variant), "120 × 50 cm", "no watts without their name (25 December 2026)");
  assert.match(variantSummary(variant, "fr"), /Puissance de la résistance: 600 W/);
  assert.match(variantSummary(variant, "fr"), /Puissance thermique: 680 W/);
  assert.match(variantSummary(variant, "ar"), /600 W/);
  assert.match(variantSummary(variant, "ar"), /120 × 50 × 2.5 cm/);
  assert.match(variantSummary(variant, "en"), /Element power: 600 W/);
  const nounou = products.find(p => p.id === "eclat-nounou")!.variants[1];
  assert.equal(variantLabel(nounou), "Confort");
  const michelaire = products.find(p => p.id === "extra-michelaire")!.variants[0];
  assert.equal(variantLabel(michelaire), "80 cm · E 45", "no width where EDDFA gives none");
});
