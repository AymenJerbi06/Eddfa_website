import type { CatalogProduct, Locale, ProductVariant, SizingBasis } from "./content";

// The client's rule (18 December 2026): no insulation question, the insulation is always taken as correct, with a
// coefficient of 40 W per m³.
export const coefficient = 40;
// « Quelle est la surface de votre salle de bain ? » from 1.5 m² to « plus de 15 m² » (the slider's last notch), and the
// bathroom's height in the same step.
export const sizingRanges = {
  surface: { min: 1.5, max: 15, step: 0.5, initial: 5 },
  ceiling: { min: 2, max: 4, step: 0.05, initial: 2.6 },
} as const;
export const maxUnits = 4;

export function requiredPower(surface: number, ceiling: number) {
  return Math.round(surface * ceiling * coefficient);
}

/** What a version gives to the bathroom: the « puissance thermique » of EDDFA's own tables, for hot water and for electricity
 *  alike. The power of an electric model's element has nothing to do with the choice (EDDFA, 25 December 2026); it is written
 *  by its name once the model is chosen. */
export const variantOutput = (variant: ProductVariant) => variant.thermalPower;

// ECLAT comes as two models with their own powers, EDDFA's own table: Classique 310, 420 and 542 W, Confort 317, 435, 544
// and 680 W. The visitor chooses one before the bathroom (EDDFA's note of 23 December 2026: Confort or Classique comes
// before the surface, since the power and the picture are not the same), so an advice never mixes them.
export type ElectricModel = "classique" | "confort";
export const electricModels: ElectricModel[] = ["classique", "confort"];
export const electricModel = (product: Pick<CatalogProduct, "id">): ElectricModel => product.id.includes("confort") ? "confort" : "classique";
/** The electric articles the sizing tools advise, one model or both. */
export const electricArticles = (products: CatalogProduct[], model?: ElectricModel | null) => products.filter(product => product.category === "eclat" && !product.noSizing && (!model || electricModel(product) === model));
/** The heat a model comes in, smallest first: [310, 420, 542]. */
export const electricPowers = (products: CatalogProduct[], model: ElectricModel) => [...new Set(electricArticles(products, model).flatMap(product => product.variants.map(variantOutput)))].filter(power => power > 0).sort((a, b) => a - b);

export type SizingOption = { product: CatalogProduct; variant: ProductVariant; output: number; units: number };
export type SizingResult = { best: SizingOption | null; alternatives: SizingOption[] };

// The smallest version that covers the need; for EDEN only the versions with the visitor's pipe centres (they are set
// by the existing installation). When no single one is enough: on hot water, several of the largest; on electricity, several
// of the smallest version that covers the need together, so that the power stays the closest one (23 December 2026).
export function recommend(products: CatalogProduct[], basis: SizingBasis, power: number, centres?: number): SizingResult {
  const options = products
    .filter(product => product.category !== "bundle" && !product.noSizing)
    .flatMap(product => product.variants.map(variant => ({ product, variant, output: variantOutput(variant), units: 1 })))
    .filter(option => option.output > 0 && (centres === undefined || option.variant.centres === centres))
    .sort((a, b) => a.output - b.output || a.variant.dimensions[0] - b.variant.dimensions[0]);
  if (!options.length || power <= 0) return { best: null, alternatives: [] };
  const single = options.filter(option => option.output >= power);
  if (single.length) return { best: single[0], alternatives: single.slice(1, 4) };
  const largest = options[options.length - 1];
  for (let units = 2; units <= maxUnits; units++) {
    const enough = basis === "electric" ? options.find(option => option.output * units >= power) : largest.output * units >= power ? largest : undefined;
    if (enough) return { best: { ...enough, units }, alternatives: [] };
  }
  return { best: null, alternatives: [] };
}

/** With Classique chosen, the Confort that does better: alone where Classique has to be several, or where four Classique are
 *  not enough. Null everywhere else: the visitor's choice stands. */
export function confortInstead(products: CatalogProduct[], power: number): SizingOption | null {
  const classique = recommend(electricArticles(products, "classique"), "electric", power).best;
  const confort = recommend(electricArticles(products, "confort"), "electric", power).best;
  return confort && (!classique || (classique.units > 1 && confort.units === 1)) ? confort : null;
}

// A whole number with its thousands set apart by a thin space (Miller's law: « 1 248 W » reads in two chunks, « 1248 W »
// in four digits). Latin digits on every side of the site, as everywhere else in the figures.
export function formatWhole(value: number) {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0, useGrouping: true }).format(Math.round(value));
}

/** Short decimal display: "2,6" in French, "2.6" in Arabic and English (the site writes Latin digits everywhere). */
export function formatDecimal(value: number, locale: Locale, digits = 1) {
  const factor = 10 ** digits;
  const text = String(Math.round(value * factor) / factor);
  return locale === "fr" ? text.replace(".", ",") : text;
}

/** Centimetres from millimetres, the way the client writes them (« 42,5 »). */
export function centimetres(mm: number, locale: Locale) {
  return formatDecimal(mm / 10, locale, 1);
}

/** A weight as the visitor's language writes it, « 5,52 kg ». */
export const weightText = (kg: number, locale: Locale) => `${formatDecimal(kg, locale, 2)} kg`;

/** Height and width of a version, « 80 × 42,5 cm » (the sizing tools' answer). */
export function sizeText(variant: Pick<ProductVariant, "dimensions">, locale: Locale) {
  return `${centimetres(variant.dimensions[0], locale)} × ${centimetres(variant.dimensions[1], locale)}\u00a0cm`;
}
