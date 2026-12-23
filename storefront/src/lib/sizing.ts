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

/** Heat an appliance can deliver: announced thermal output for hot water, element power for electric models. */
export function variantOutput(variant: ProductVariant, basis: SizingBasis) {
  return basis === "electric" ? variant.resistance ?? 0 : variant.thermalPower;
}

export type SizingOption = { product: CatalogProduct; variant: ProductVariant; output: number; units: number };
export type SizingResult = { best: SizingOption | null; alternatives: SizingOption[] };

// The smallest version that covers the need; for EDEN only the versions with the visitor's pipe centres (they are set
// by the existing installation). When no single one is enough, several of the largest.
export function recommend(products: CatalogProduct[], basis: SizingBasis, power: number, centres?: number): SizingResult {
  const options = products
    .filter(product => product.category !== "bundle" && !product.noSizing)
    .flatMap(product => product.variants.map(variant => ({ product, variant, output: variantOutput(variant, basis), units: 1 })))
    .filter(option => option.output > 0 && (centres === undefined || option.variant.centres === centres))
    .sort((a, b) => a.output - b.output || a.variant.dimensions[0] - b.variant.dimensions[0]);
  if (!options.length || power <= 0) return { best: null, alternatives: [] };
  const single = options.filter(option => option.output >= power);
  if (single.length) return { best: single[0], alternatives: single.slice(1, 4) };
  const largest = options[options.length - 1];
  for (let units = 2; units <= maxUnits; units++) {
    if (largest.output * units >= power) return { best: { ...largest, units }, alternatives: [] };
  }
  return { best: null, alternatives: [] };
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
