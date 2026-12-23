import type { CatalogProduct, Paint, ProductVariant } from "./content";
import { tubeGroups } from "./products";

// EDDFA's towel radiator, exact: measured on its own studio photos through their recovered cameras and checked on the
// drawings of its installation manual (22 December 2026). A tube every 5 cm, the first and the last one 2.5 cm from the
// ends, towel spaces of whole steps between the groups, tubes 2 cm thick between two uprights 3.08 cm wide, flat inside
// and round outside. The site's drawings and its 3D radiator both read this file.
export const tubeStep = 5;
export const collectorWidth = 3.08;
const margin = 2.5;

/** How far each tube is from the top, in centimetres, top first. */
export function tubePlan(groups: number[], height: number) {
  const tubes = groups.reduce((sum, count) => sum + count, 0);
  const steps = Math.round((height - 5) / tubeStep), spaces = groups.length - 1;
  const free = steps - (tubes - groups.length);
  // Between two groups EDDFA leaves two, three or four steps; when they do not fall equal, the wider space is the lower one.
  const fits = spaces > 0 && Math.abs(steps * tubeStep - (height - 5)) < 0.01 && free >= spaces * 2;
  if (!fits) return Array.from({ length: tubes }, (_, index) => margin + (tubes > 1 ? ((height - 5) * index) / (tubes - 1) : 0));
  const rows: number[] = [];
  let at = margin;
  groups.forEach((count, group) => {
    if (group > 0) at += tubeStep * (Math.floor(free / spaces) + (group > spaces - (free % spaces) ? 1 : 0));
    for (let index = 0; index < count; index++) { if (index) at += tubeStep; rows.push(at); }
  });
  return rows;
}

// The tubes that carry the wall brackets, counted from the top. The Classique 100 has three tubes at the top where the
// other 100s have four: its brackets are on the third and the fifteenth.
const bracketTubes: Record<number, [number, number]> = { 60: [2, 9], 80: [3, 11], 100: [4, 14], 120: [6, 18], 150: [5, 21] };
const classique100: [number, number] = [3, 15];

/** What stands under the uprights: two valves on hot water, EDDFA's thermostat or its spiral cable on electricity. */
export type RadiatorFoot = "none" | "valves" | "confort" | "classique";
/** Bare aluminium until a colour is chosen. */
export type RadiatorPaint = "brut" | Paint;
/** `count`: how many of them hang side by side, when the room needs several (one when it is left out). */
export type RadiatorPose = { height: number; width: number; tubes: number[]; brackets: [number, number]; foot: RadiatorFoot; paint: RadiatorPaint; count?: number };

export function radiatorFoot(product: Pick<CatalogProduct, "category">, variant: Pick<ProductVariant, "id">): RadiatorFoot {
  if (product.category === "eden") return "valves";
  if (product.category === "eclat") return variant.id.includes("confort") ? "confort" : "classique";
  return "none";
}

/** An EDEN or ECLAT version as the 3D radiator draws it, in centimetres; null for everything else. */
export function radiatorPose(product: CatalogProduct, variant: ProductVariant, paint: RadiatorPaint): RadiatorPose | null {
  if (product.category !== "eden" && product.category !== "eclat") return null;
  const [height, width] = variant.dimensions.map(value => value / 10);
  if (!(height > 0 && width > 0)) return null;
  const groups = tubeGroups(variant, product), tubes = tubePlan(groups, height);
  const [upper, lower] = height === 100 && groups[0] === 3 ? classique100 : bracketTubes[height] ?? [2, tubes.length - 1];
  return { height, width, tubes, brackets: [tubes[upper - 1] ?? tubes[0], tubes[lower - 1] ?? tubes[tubes.length - 1]], foot: radiatorFoot(product, variant), paint };
}
