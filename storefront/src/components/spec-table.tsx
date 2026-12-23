import Link from "next/link";
import { messages, type CatalogProduct, type Locale, type ProductVariant } from "@/lib/content";
import { centresText, dimensionsText } from "@/lib/products";
import { weightText } from "@/lib/sizing";

// Technical sheet for every version: one row per version, columns only for values EDDFA supplied. On an article's page
// the rows also choose the version: a click on a row (or on its size, from the keyboard) picks it, and the drawing,
// the figures and « Ajouter au devis » follow.
export function SpecTable({ locale, rows, linkModels = false, caption, selected, onSelect }: { locale: Locale; rows: { product: CatalogProduct; variant: ProductVariant }[]; linkModels?: boolean; caption: string; selected?: string; onSelect?: (variantId: string) => void }) {
  const t = messages[locale];
  const has = (pick: (variant: ProductVariant) => unknown) => rows.some(({ variant }) => pick(variant) !== undefined && pick(variant) !== null);
  const showModel = new Set(rows.map(row => row.product.id)).size > 1;
  const columns: { label: string; value: (variant: ProductVariant) => string }[] = [
    ...(has(variant => variant.name) ? [{ label: t.variant, value: (variant: ProductVariant) => variant.name ?? "–" }] : []),
    // « H × L × P » only where every version has its three figures (EOLE and ELAN are measured differently, and
    // EDDFA gives no width for MICHELAIRE).
    { label: rows.every(({ product, variant }) => ["eden", "eclat"].includes(product.category) && variant.dimensions.every(value => value > 0)) ? t.dimensions : t.dimensionsPlain, value: variant => dimensionsText(variant, locale) },
    ...(has(variant => variant.centres) ? [{ label: t.centres, value: (variant: ProductVariant) => variant.centres !== undefined ? centresText(variant.centres, locale) : "–" }] : []),
    ...(has(variant => variant.resistance) ? [{ label: t.resistance, value: (variant: ProductVariant) => variant.resistance !== undefined ? `${variant.resistance} W` : "–" }] : []),
    ...(has(variant => variant.thermalPower || undefined) ? [{ label: t.thermalPower, value: (variant: ProductVariant) => variant.thermalPower > 0 ? `${variant.thermalPower} W` : "–" }] : []),
    ...(has(variant => variant.weight) ? [{ label: t.weight, value: (variant: ProductVariant) => variant.weight !== undefined ? weightText(variant.weight, locale) : "–" }] : []),
    // EXTRA's blades, EOLE's drying bars and what they carry, from EDDFA's brochures (18 December 2026).
    ...(has(variant => variant.elements) ? [{ label: t.elements, value: (variant: ProductVariant) => variant.elements !== undefined ? `${variant.elements}` : "–" }] : []),
    ...(has(variant => variant.load) ? [{ label: t.load, value: (variant: ProductVariant) => variant.load !== undefined ? `${variant.load} kg` : "–" }] : []),
    ...(has(variant => variant.totalLoad) ? [{ label: t.totalLoad, value: (variant: ProductVariant) => variant.totalLoad !== undefined ? `${variant.totalLoad} kg` : "–" }] : []),
  ];
  const choosing = Boolean(onSelect) && rows.length > 1;
  return <div className={`spec-table-wrap${choosing ? " choosing" : ""}`} role="region" aria-label={caption} tabIndex={0}><table className="spec-table">
    <caption className="sr-only">{caption}</caption>
    <thead><tr>{showModel && <th scope="col">{t.product}</th>}{columns.map(column => <th key={column.label} scope="col">{column.label}</th>)}</tr></thead>
    <tbody>{rows.map(({ product, variant }) => <tr key={variant.id} className={choosing && selected === variant.id ? "selected" : undefined} onClick={choosing ? () => onSelect?.(variant.id) : undefined}>
      {showModel && <th scope="row">{linkModels ? <Link href={`/${locale}/produits/${product.handle}`}><bdi>{product.title[locale]}</bdi></Link> : <bdi>{product.title[locale]}</bdi>}</th>}
      {columns.map((column, index) => <td key={column.label} data-label={column.label} dir="ltr">{choosing && index === 0
        ? <button type="button" className="spec-pick" aria-pressed={selected === variant.id} onClick={event => { event.stopPropagation(); onSelect?.(variant.id); }}>{column.value(variant)}</button>
        : column.value(variant)}</td>)}
    </tr>)}</tbody>
  </table></div>;
}
