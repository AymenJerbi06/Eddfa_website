"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { ChevronRight } from "lucide-react";
import { edenCentres, messages, type Locale, type ProductFamily, type ProductVariant } from "@/lib/content";
import { centimetres, confortInstead, electricArticles, electricModels, electricPowers, formatDecimal, formatWhole, recommend, requiredPower, sizeText, sizingRanges, type ElectricModel } from "@/lib/sizing";
import { useCatalog } from "./catalog-context";
import { keep, remember, SegmentedThumb, useTweenedNumber } from "./motion";
import { Photo } from "./media";
import { AddToQuote } from "./basket";

const fill = (value: number, range: { min: number; max: number }) => ({ "--fill": `${((value - range.min) / (range.max - range.min)) * 100}%` }) as React.CSSProperties;

// The signature touch: EDDFA's radiator, drawn from the logo, warms up bar by bar (bottom first) each time the advice
// changes. The bars that stay cool show the heat to spare; two radiators are drawn when two are needed.
const barRows = [153, 137, 96, 80, 31, 16];
function WarmRadiators({ units, load }: { units: number; load: number }) {
  const warm = Math.max(1, Math.min(barRows.length, Math.round(load * barRows.length)));
  return <div className="warm-radiators" data-units={units} aria-hidden="true">{Array.from({ length: units }, (_, unit) => <svg key={unit} className="warm-radiator" viewBox="0 0 164 175" focusable="false">
    <rect className="rail" x="2" y="2" width="23" height="171" rx="11.5" /><rect className="rail" x="140" y="2" width="22" height="171" rx="11" />
    {barRows.map((y, index) => <rect key={y} className={index < warm ? "bar warm" : "bar"} style={{ "--n": index } as React.CSSProperties} x="14" y={y} width="115" height="10.5" rx="5.25" />)}
  </svg>)}</div>;
}

// "Choisir son sèche-serviettes": on the EDEN and ECLAT pages only, as the client asked. Since 18 December 2026 it
// follows the client's notes like the home page's guide: no insulation question (the insulation is taken as correct,
// 40 W per m³), the surface from 1.5 m² to « plus de 15 m² », and on EDEN the pipe centres of the visitor's installation
// (40 to 60 cm), which decide the radiator's width; on ECLAT, first Classique or Confort (EDDFA, 23 December 2026), so that
// the advice, its power and its photo stay with one model, chosen by the heat it gives; its element's power is written beside
// it, by its name (EDDFA, 25 December 2026). How the power is worked out is not shown (EDDFA, 22 December 2026:
// « we don't have to show how the calculation is done »): the answer, and a line saying the team confirms it.
export function SizingCalculator({ locale, family }: { locale: Locale; family: ProductFamily }) {
  const t = messages[locale];
  const id = useId();
  const catalog = useCatalog();
  const [surface, setSurface] = useState<number>(sizingRanges.surface.initial);
  const [ceiling, setCeiling] = useState<number>(sizingRanges.ceiling.initial);
  const [centres, setCentres] = useState<number | null>(null);
  const [electric, setElectric] = useState<ElectricModel>("confort");
  // Frequency of use: the visitor's last room is kept for the visit, so coming back to the tool does not start again.
  useEffect(() => {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem("eddfa-room") ?? "null") as { surface?: number; ceiling?: number } | null;
      if (saved && typeof saved.surface === "number" && saved.surface >= sizingRanges.surface.min && saved.surface <= sizingRanges.surface.max) setSurface(saved.surface);
      if (saved && typeof saved.ceiling === "number" && saved.ceiling >= sizingRanges.ceiling.min && saved.ceiling <= sizingRanges.ceiling.max) setCeiling(saved.ceiling);
    } catch { /* private mode or a damaged entry: the defaults stay */ }
    const savedCentres = remember<number | null>("eddfa-centres", null);
    if (savedCentres !== null && edenCentres.includes(savedCentres)) setCentres(savedCentres);
    const savedModel = remember<string | null>("eddfa-electric", null);
    if (savedModel === "classique" || savedModel === "confort") setElectric(savedModel);
  }, []);
  useEffect(() => {
    try { window.sessionStorage.setItem("eddfa-room", JSON.stringify({ surface, ceiling })); } catch { /* storage unavailable */ }
  }, [surface, ceiling]);
  useEffect(() => { if (centres !== null) keep("eddfa-centres", centres); }, [centres]);
  const power = requiredPower(surface, ceiling);
  const shownPower = useTweenedNumber(power);
  if (!family.sizing) return null;
  const eden = family.id === "eden";
  const { best, alternatives } = recommend(eden ? catalog.filter(product => product.category === family.id) : electricArticles(catalog, electric), family.sizing, power, eden && centres !== null ? centres : undefined);
  const powers = eden ? [] : electricPowers(catalog, electric);
  const instead = eden || electric !== "classique" ? null : confortInstead(catalog, power);
  const tryConfort = instead && <button type="button" onClick={() => { setElectric("confort"); keep("eddfa-electric", "confort"); }}>{t.guideTryConfort}</button>;
  const photo = best && (best.variant.image ?? best.product.image);
  const other = eden ? { href: `/${locale}/produits/eclat#choisir`, label: t.switchToEclat } : { href: `/${locale}/produits/eden#choisir`, label: t.switchToEden };
  const pickName = best ? `${best.units > 1 ? `${best.units} × ` : ""}${best.product.title[locale]}` : "";
  const large = surface >= sizingRanges.surface.max;
  const surfaceText = large ? t.surfaceMore : `${formatDecimal(surface, locale)} m²`;
  const watts = (value: number) => `${best && best.units > 1 ? `${best.units} × ` : ""}${formatWhole(value)} W`;
  const spec = (variant: ProductVariant) => `${sizeText(variant, locale)}${variant.centres !== undefined ? ` · E ${centimetres(variant.centres, locale)} cm` : ""}`;
  return <section id="choisir" className="section plate sizing-section"><div className="container">
    <div className="section-heading"><span className="eyebrow">{t.sizingEyebrow}</span><h2>{t.sizingTitle}</h2><p>{t.sizingText}</p></div>
    <div className="sizing-panel">
      <div className="sizing-controls">
        {!eden && <fieldset className="segmented models" style={{ "--index": electricModels.indexOf(electric), "--count": electricModels.length } as React.CSSProperties}>
          <legend>{t.guideElectric}</legend>
          <div className="segmented-track"><SegmentedThumb index={electricModels.indexOf(electric)} />{electricModels.map(key => <label key={key} className={electric === key ? "active" : undefined}><input type="radio" name={`${id}-model`} value={key} checked={electric === key} onChange={() => { setElectric(key); keep("eddfa-electric", key); }} /><bdi>{key === "confort" ? "Confort" : "Classique"}</bdi></label>)}</div>
          <p className="segmented-hint">{electric === "confort" ? t.guideConfort : t.guideClassique}{powers.length > 0 && ` · ${t.thermalPower} ${t.guidePowers.replace("{from}", String(powers[0])).replace("{to}", String(powers[powers.length - 1]))}`}</p>
        </fieldset>}
        <div className="slider-field">
          <div className="slider-head"><label htmlFor={`${id}-surface`}>{t.surface}</label><output htmlFor={`${id}-surface`} dir="ltr">{surfaceText}</output></div>
          <input id={`${id}-surface`} type="range" aria-valuetext={surfaceText} min={sizingRanges.surface.min} max={sizingRanges.surface.max} step={sizingRanges.surface.step} value={surface} style={fill(surface, sizingRanges.surface)} onChange={event => setSurface(Number(event.target.value))} />
        </div>
        <div className="slider-field">
          <div className="slider-head"><label htmlFor={`${id}-ceiling`}>{t.ceiling}</label><output htmlFor={`${id}-ceiling`} dir="ltr">{formatDecimal(ceiling, locale, 2)} m</output></div>
          <input id={`${id}-ceiling`} type="range" min={sizingRanges.ceiling.min} max={sizingRanges.ceiling.max} step={sizingRanges.ceiling.step} value={ceiling} style={fill(ceiling, sizingRanges.ceiling)} onChange={event => setCeiling(Number(event.target.value))} />
        </div>
        {eden && <fieldset className="segmented centres" style={{ "--index": centres === null ? -1 : edenCentres.indexOf(centres), "--count": edenCentres.length } as React.CSSProperties}>
          <legend>{t.guideCentres}</legend>
          <div className="segmented-track">{centres !== null && <SegmentedThumb index={edenCentres.indexOf(centres)} />}{edenCentres.map(value => <label key={value} className={centres === value ? "active" : undefined}><input type="radio" name={`${id}-centres`} value={value} checked={centres === value} onChange={() => setCentres(value)} /><span dir="ltr">{centimetres(value, locale)} cm</span></label>)}</div>
          <p className="segmented-hint">{t.guideCentresHint}</p>
        </fieldset>}
        <Link className="text-link" href={other.href}><span>{other.label}</span><ChevronRight size={16} className="directional-icon" /></Link>
      </div>
      <div className="sizing-output">
        <div className="sizing-result">
          <div className="sizing-head"><div>
            <span className="eyebrow">{t.requiredPower}</span>
            <strong className="sizing-power" dir="ltr">≈ {formatWhole(shownPower)} W</strong>
          </div>{best && <WarmRadiators key={`${best.variant.id}-${best.units}`} units={best.units} load={power / (best.output * best.units)} />}</div>
          {best ? <div className="sizing-pick" key={`${best.variant.id}-${best.units}`}>
            <div className="sizing-thumb">{photo && <Photo src={photo} alt={`${best.product.title[locale]} ${t.roomAlt}`} sizes="(max-width: 640px) 42vw, 200px" />}</div>
            <div><span className="eyebrow">{t.recommended}</span><h3><bdi>{pickName}</bdi></h3>{eden ? <p className="sizing-spec" dir="ltr">{spec(best.variant)} · <span className="figure">{watts(best.output)}</span></p> : <>
              <p className="sizing-spec" dir="ltr">{spec(best.variant)}</p>
              <p className="sizing-spec sizing-watts"><span>{t.thermalPower}</span> <bdi className="figure" dir="ltr">{watts(best.output)}</bdi></p>
              <p className="sizing-spec sizing-watts"><span>{t.resistance}</span> <bdi className="figure" dir="ltr">{watts(best.variant.resistance ?? 0)}</bdi></p>
            </>}</div>
          </div> : <p className="sizing-warning guide-instead">{instead ? t.guideNeedConfort : t.noneAtAll} {tryConfort}</p>}
          {best && best.units > 1 && <p className="sizing-warning guide-instead">{instead ? t.guideOneConfort.replace("{n}", String(best.units)).replace("{size}", `\u2066${centimetres(instead.variant.dimensions[0], locale)}\u00a0cm\u2069`).replace("{power}", `\u2066${formatWhole(instead.output)}\u00a0W\u2069`) : t.noneSingle} {tryConfort}</p>}
          {large && <p className="sizing-warning">{t.largeRoom}</p>}
          {best && <div className="sizing-actions"><AddToQuote key={`${best.variant.id}-${best.units}`} locale={locale} lineId={`v:${best.variant.id}`} quantity={best.units} /><Link className="pill-button ghost-light" href={`/${locale}/produits/${best.product.handle}`}>{t.viewModel}</Link></div>}
          {alternatives.length > 0 && <div className="sizing-alternatives"><span className="eyebrow">{t.alternatives}</span><div>{alternatives.map(option => <Link key={option.variant.id} href={`/${locale}/produits/${option.product.handle}`}><bdi>{option.product.title[locale]}</bdi> <span dir="ltr">{centimetres(option.variant.dimensions[0], locale)} cm{option.variant.centres !== undefined ? ` · E ${centimetres(option.variant.centres, locale)}` : ""} · {formatWhole(option.output)} W</span></Link>)}</div></div>}
          <p className="sizing-note">{t.sizingDisclaimer}</p>
          <p className="sr-only" aria-live="polite">{`${t.requiredPower} ${power} W. ${best ? `${t.recommended} ${pickName}, ${spec(best.variant)}.` : t.noneAtAll}`}</p>
        </div>
      </div>
    </div>
  </div></section>;
}
