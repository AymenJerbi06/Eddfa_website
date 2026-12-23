"use client";

import { useId, useState } from "react";
import { centimetres, formatDecimal, formatWhole, weightText } from "@/lib/sizing";
import { edenCentres, messages, type CatalogProduct, type InstallationKind, type Locale, type ProductVariant } from "@/lib/content";
import { tubeGroups } from "@/lib/products";
import { tubePlan } from "@/lib/radiator-model";
import { SegmentedThumb, useTweenedNumber } from "./motion";

// The technical sheet's drawing: the towel radiator seen from the front, at one scale for every model, so a taller
// model is drawn taller (EDEN 150 included). Its height, width and connection centres (entraxe) come from the chosen
// version. The tubes come in the groups counted on EDDFA's photos (EDEN 80: 3, 3 and 7; EDEN 100: 4, 6 and 7;
// EDEN 120 and the ECLAT 1200: 3, 6 and 12; the ECLAT 1000: 3, 5 and 9; the EDEN 150: 5, 8 and 12), each tube at its true
// place (lib/radiator-model.ts), with the wider space between groups where the towels hang. EXTRA's blades keep the
// schematic spacing.
// Shown only for versions whose width EDDFA gives (catalog.tsx).
const SCALE = 0.19; // px per mm: 1 500 mm draws 285 px tall
const BASE = 326;   // where every radiator ends, so models of different heights stand on one line
const LEFT = 104;   // x of the left collector
const GAP = 2.2;    // the space between two groups, in tube spaces
// EDDFA's own profile (22 December 2026): uprights 3.08 cm wide, cut square, the pipes 1.23 cm from their outer edge.
const RAIL = 30.8 * SCALE, PIPE = 12.3 * SCALE;

/** The height of each tube, top first: one space after another, and a wider one after the last tube of a group. */
export function tubeRows(groups: number[], first: number, last: number) {
  const tubes = groups.reduce((sum, count) => sum + count, 0);
  const pitch = tubes > 1 ? (last - first) / (tubes - 1 + (groups.length - 1) * (GAP - 1)) : 0;
  const rows: number[] = [];
  groups.forEach((count, group) => {
    for (let index = 0; index < count; index++) {
      rows.push(rows.length === 0 ? first : rows[rows.length - 1] + (index === 0 && group > 0 ? pitch * GAP : pitch));
    }
  });
  return rows;
}

/** Collectors, tubes and connections of a towel radiator standing on `base`, its left collector at `left`. */
function RadiatorFront({ left, base, height, width, groups, kind, exact = false }: { left: number; base: number; height: number; width: number; groups: number[]; kind: InstallationKind | null; exact?: boolean }) {
  const h = height * SCALE, w = width * SCALE;
  const top = base - h, right = left + w;
  const leftAxis = left + PIPE, rightAxis = right - PIPE;
  return <>
    {[leftAxis, rightAxis].map(x => <rect key={x} className="cap" x={x - 1.9} y={top - 1.5} width={3.8} height={2} rx={0.5} />)}
    <rect className="part" x={left} y={top} width={RAIL} height={h} rx={0.5} />
    <rect className="part" x={right - RAIL} y={top} width={RAIL} height={h} rx={0.5} />
    {(exact ? tubePlan(groups, height / 10).map(row => top + row * 10 * SCALE) : tubeRows(groups, top + 9, base - 9)).map((y, index) => <rect key={index} className="part tube" x={left + RAIL - 1} y={y - 1.9} width={w - 2 * RAIL + 2} height={3.8} rx={0.4} />)}
    {kind === "hydraulic" && [leftAxis, rightAxis].map(x => <g key={x} className="part"><rect x={x - 2} y={base} width={4} height={7} /><rect x={x - 5} y={base + 7} width={10} height={6} rx={1.5} /></g>)}
    {kind === "electric-wall" && <g className="part"><rect x={rightAxis - 4} y={base} width={8} height={15} rx={2} /><path className="cable" d={`M ${rightAxis} ${base + 15} q 0 12 14 14`} /></g>}
  </>;
}

function Arrowed({ x1, x2, y, label, labelY }: { x1: number; x2: number; y: number; label: string; labelY: number }) {
  return <g className="dimension">
    <path d={`M ${x1} ${y - 6} V ${y + 6} M ${x2} ${y - 6} V ${y + 6} M ${x1 + 1} ${y} H ${x2 - 1}`} />
    <path className="arrow" d={`M ${x1 + 7} ${y - 3} L ${x1 + 1} ${y} L ${x1 + 7} ${y + 3} M ${x2 - 7} ${y - 3} L ${x2 - 1} ${y} L ${x2 - 7} ${y + 3}`} />
    <text x={(x1 + x2) / 2} y={labelY} textAnchor="middle">{label}</text>
  </g>;
}

export function TechDrawing({ locale, product, variant, kind }: { locale: Locale; product: CatalogProduct; variant: ProductVariant; kind: InstallationKind | null }) {
  const t = messages[locale];
  const [height, width] = variant.dimensions;
  const h = height * SCALE, w = width * SCALE;
  const top = BASE - h, right = LEFT + w;
  const centres = variant.centres;
  const leftAxis = LEFT + PIPE, rightAxis = right - PIPE;
  const label = [`${t.height} ${centimetres(height, locale)} cm`, `${t.width} ${centimetres(width, locale)} cm`, ...(centres !== undefined ? [`${t.centres} ${centimetres(centres, locale)} cm`] : [])].join(", ");
  return <svg className="tech-drawing" viewBox="0 0 300 384" role="img" aria-label={`${product.title[locale]} · ${label}`}>
    <g className="drawing-body" key={variant.id}><RadiatorFront left={LEFT} base={BASE} height={height} width={width} groups={tubeGroups(variant, product)} kind={kind} exact={product.category === "eden" || product.category === "eclat"} /></g>
    <g className="dimension">
      <path d={`M ${LEFT - 24} ${top} H ${LEFT - 6} M ${LEFT - 24} ${BASE} H ${LEFT - 6} M ${LEFT - 18} ${top + 1} V ${BASE - 1}`} />
      <path className="arrow" d={`M ${LEFT - 21} ${top + 7} L ${LEFT - 18} ${top + 1} L ${LEFT - 15} ${top + 7} M ${LEFT - 21} ${BASE - 7} L ${LEFT - 18} ${BASE - 1} L ${LEFT - 15} ${BASE - 7}`} />
      <text x={LEFT - 28} y={top + h / 2} transform={`rotate(-90 ${LEFT - 28} ${top + h / 2})`} textAnchor="middle">{`H ${centimetres(height, locale)}`}</text>
    </g>
    <Arrowed x1={LEFT} x2={right} y={top - 20} label={`L ${centimetres(width, locale)}`} labelY={top - 27} />
    {kind === "hydraulic" && centres !== undefined && <Arrowed x1={leftAxis} x2={rightAxis} y={BASE + 28} label={`E ${centimetres(centres, locale)}`} labelY={BASE + 46} />}
  </svg>;
}

// « Rubrique Echelle » on the EDEN page (the client's notes, 18 December 2026): the four heights side by side at one
// scale, standing on one line, with L and E drawn on each, and under each one its centres (E = 40 to 60 cm), its
// widths (L = E + 2.5 cm) and its number of tubes. Since 22 December 2026 the visitor picks their own E: the four
// radiators widen or narrow together, and each one gives its width, heat and weight at that E.
function LineupModel({ locale, product, centres }: { locale: Locale; product: CatalogProduct; centres: number }) {
  const t = messages[locale];
  const variant = product.variants.find(item => item.centres === centres) ?? product.variants[0];
  const height = variant.dimensions[0];
  const width = useTweenedNumber(variant.dimensions[1], 560), heat = useTweenedNumber(variant.thermalPower, 560);
  const base = 316, left = 100 - (width * SCALE) / 2 - 8, right = left + width * SCALE, top = base - height * SCALE;
  const groups = tubeGroups(variant, product);
  const tubes = groups.reduce((sum, count) => sum + count, 0);
  const list = (values: number[], chosen: number) => values.map((value, index) => <span key={value}>{index > 0 && " / "}{value === chosen ? <b>{formatDecimal(value / 10, locale)}</b> : formatDecimal(value / 10, locale)}</span>);
  return <li className="lineup-item">
    <svg className="tech-drawing lineup-drawing" viewBox="0 0 200 372" role="img" aria-label={`${product.title[locale]} · ${t.height} ${centimetres(height, locale)} cm · ${t.width} ${centimetres(variant.dimensions[1], locale)} cm · ${tubes} ${t.lineupTubes}`}>
      <g className="drawing-body"><RadiatorFront left={left} base={base} height={height} width={width} groups={groups} kind="hydraulic" exact /></g>
      <Arrowed x1={left} x2={right} y={top - 16} label={`L ${centimetres(variant.dimensions[1], locale)}`} labelY={top - 23} />
      <Arrowed x1={left + PIPE} x2={right - PIPE} y={base + 26} label={`E ${centimetres(centres, locale)}`} labelY={base + 44} />
      <text className="lineup-height" x={right + 12} y={top + (base - top) / 2} textAnchor="start" dominantBaseline="middle">{`H ${centimetres(height, locale)}`}</text>
    </svg>
    <div className="lineup-copy">
      <h3><bdi>{product.title[locale]}</bdi></h3>
      <dl>
        <div><dt>E =</dt><dd dir="ltr">{list(edenCentres, centres)}</dd></div>
        <div><dt>L =</dt><dd dir="ltr">{list(edenCentres.map(value => value + 25), centres + 25)}</dd></div>
      </dl>
      <p className="lineup-tubes"><strong dir="ltr">{tubes}</strong> {t.lineupTubes}</p>
      <p className="lineup-live"><span>{t.resultPower} <strong dir="ltr">{formatWhole(heat)} W</strong></span>{variant.weight !== undefined && <span>{t.weight} <strong dir="ltr">{weightText(variant.weight, locale)}</strong></span>}</p>
    </div>
  </li>;
}

export function EdenLineup({ locale, products }: { locale: Locale; products: CatalogProduct[] }) {
  const t = messages[locale];
  const id = useId();
  const [centres, setCentres] = useState(500);
  const index = edenCentres.indexOf(centres);
  const models = products.filter(product => product.category === "eden" && product.variants.length).sort((a, b) => a.variants[0].dimensions[0] - b.variants[0].dimensions[0]);
  return <figure className="eden-lineup">
    <fieldset className="segmented centres lineup-centres" style={{ "--index": index, "--count": edenCentres.length } as React.CSSProperties}>
      <legend>{t.guideCentres}</legend>
      <div className="segmented-track"><SegmentedThumb index={index} />{edenCentres.map(value => <label key={value} className={centres === value ? "active" : undefined}><input type="radio" name={`${id}-lineup`} value={value} checked={centres === value} onChange={() => setCentres(value)} /><span dir="ltr">{centimetres(value, locale)} cm</span></label>)}</div>
    </fieldset>
    <ol className="lineup-row">{models.map(product => <LineupModel key={product.id} locale={locale} product={product} centres={centres} />)}</ol>
    <figcaption className="specification-note"><span>{t.lineupCentres} · {t.lineupWidth}</span> {t.lineupNote}</figcaption>
  </figure>;
}
