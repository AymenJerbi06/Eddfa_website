import { colon, messages, type Locale, type ProductVariant } from "./content";

/** The dimensions EDDFA gives, in millimetres; a 0 (a width the brochure does not give) is left out. */
export function dimensionsText(variant: ProductVariant) {
  return `${variant.dimensions.filter(value => value > 0).join(" × ")} mm`;
}

/** The short name of a version, as the version buttons, the quote lines and the forms show it. */
export function variantLabel(variant: ProductVariant) {
  const [height, width] = variant.dimensions;
  if (variant.name && variant.resistance !== undefined) return `${variant.name} · ${variant.resistance} W`;
  if (variant.name) return `${variant.name} · ${dimensionsText(variant)}`;
  if (variant.resistance !== undefined) return `${height} × ${width} mm · ${variant.resistance} W`;
  if (variant.centres !== undefined) return `${width > 0 ? `${height} × ${width}` : height} mm · E ${variant.centres}`;
  return dimensionsText(variant);
}

export function variantSummary(variant: ProductVariant, locale: Locale) {
  const t = messages[locale];
  const c = colon(locale).trimStart();
  return [
    `${t.dimensionsPlain}${c}${dimensionsText(variant)}`,
    variant.centres !== undefined ? `${t.centres}${c}${variant.centres} mm` : null,
    variant.resistance !== undefined ? `${t.resistance}${c}${variant.resistance} W` : null,
    variant.thermalPower > 0 ? `${t.thermalPower}${c}${variant.thermalPower} W` : null,
    variant.weight !== undefined ? `${t.weight}${c}${variant.weight} kg` : null,
    variant.elements !== undefined ? `${t.elements}${c}${variant.elements}` : null,
    variant.totalLoad !== undefined ? `${t.totalLoad}${c}${variant.totalLoad} kg` : null,
  ].filter(Boolean).join("\n");
}

/** Tubes of a version, top group first: its own grouping, the product's, or evenly spaced. */
export function tubeGroups(variant: ProductVariant, product: { tubes?: number; tubeGroups?: number[] }) {
  if (variant.tubeGroups) return variant.tubeGroups;
  if (variant.elements !== undefined) return [variant.elements];
  if (product.tubeGroups) return product.tubeGroups;
  if (product.tubes !== undefined) return [product.tubes];
  return [Math.max(6, Math.round(variant.dimensions[0] / 58))];
}
