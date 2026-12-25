import { colon, messages, type Locale, type ProductVariant } from "./content";
import { centimetres, weightText } from "./sizing";

// Every size on the site is written in centimetres (EDDFA, 22 December 2026: « wherever you find yourself working in
// millimetres, turn everything into centimetres »). The catalogue keeps its figures in millimetres; they are turned into
// centimetres here and nowhere else.
/** The dimensions EDDFA gives, in centimetres; a 0 (a width the brochure does not give) is left out. */
export function dimensionsText(variant: ProductVariant, locale: Locale = "fr") {
  return `${variant.dimensions.filter(value => value > 0).map(value => centimetres(value, locale)).join(" × ")} cm`;
}

/** The distance between the two water connections, « 42,5 cm ». */
export const centresText = (centres: number, locale: Locale = "fr") => `${centimetres(centres, locale)} cm`;

/** The short name of a version, as the version buttons, the quote lines and the forms show it. An electric version goes by its
 *  size: its two powers, the heat it gives and its element's, are never written without their names (EDDFA, 25 December 2026). */
export function variantLabel(variant: ProductVariant, locale: Locale = "fr") {
  const [height, width] = variant.dimensions.map(value => centimetres(value, locale));
  if (variant.name && variant.resistance !== undefined) return variant.name;
  if (variant.name) return `${variant.name} · ${dimensionsText(variant, locale)}`;
  if (variant.resistance !== undefined) return `${height} × ${width} cm`;
  if (variant.centres !== undefined) return `${variant.dimensions[1] > 0 ? `${height} × ${width}` : height} cm · E ${centimetres(variant.centres, locale)}`;
  return dimensionsText(variant, locale);
}

export function variantSummary(variant: ProductVariant, locale: Locale) {
  const t = messages[locale];
  const c = colon(locale).trimStart();
  return [
    `${t.dimensionsPlain}${c}${dimensionsText(variant, locale)}`,
    variant.centres !== undefined ? `${t.centres}${c}${centresText(variant.centres, locale)}` : null,
    variant.resistance !== undefined ? `${t.resistance}${c}${variant.resistance} W` : null,
    variant.thermalPower > 0 ? `${t.thermalPower}${c}${variant.thermalPower} W` : null,
    variant.weight !== undefined ? `${t.weight}${c}${weightText(variant.weight, locale)}` : null,
    variant.elements !== undefined ? `${t.elements}${c}${variant.elements}` : null,
    variant.totalLoad !== undefined ? `${t.totalLoad}${c}${variant.totalLoad} kg` : null,
  ].filter(Boolean).join("\n");
}

// How the tubes are grouped at each height, where EDDFA has not photographed the version itself: the ECLAT 60 like the
// ECLAT NOUNOU of its brochure, the ECLAT 80 like the EDEN 80. For drawings only; the site never prints it as a count.
const groupsByHeight: Record<number, number[]> = { 600: [4, 6], 800: [3, 3, 7] };

/** Tubes of a version, top group first: its own grouping, the product's, its height's, or evenly spaced. */
export function tubeGroups(variant: ProductVariant, product: { tubes?: number; tubeGroups?: number[] }) {
  if (variant.tubeGroups) return variant.tubeGroups;
  if (variant.elements !== undefined) return [variant.elements];
  if (product.tubeGroups) return product.tubeGroups;
  if (product.tubes !== undefined) return [product.tubes];
  if (variant.resistance !== undefined && groupsByHeight[variant.dimensions[0]]) return groupsByHeight[variant.dimensions[0]];
  return [Math.max(6, Math.round(variant.dimensions[0] / 58))];
}
