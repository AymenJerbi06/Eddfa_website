"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, RotateCcw } from "lucide-react";
import { colon, connectionKind, edenCentres, familyById, messages, type CatalogProduct, type Finish, type Locale } from "@/lib/content";
import { centimetres, formatDecimal, formatWhole, recommend, requiredPower, sizeText, sizingRanges } from "@/lib/sizing";
import { radiatorPose } from "@/lib/radiator-model";
import { setLinePaint } from "@/lib/basket";
import { useCatalog } from "./catalog-context";
import { keep, remember, SegmentedThumb, shake, useTweenedNumber } from "./motion";
import { Photo } from "./media";
import { Lines } from "./lines";
import { RadiatorMark, markBars } from "./radiator-mark";
import { Emblem } from "./emblem";
import { FilmLoop } from "./film";
import { AddToQuote } from "./basket";
import { Radiator3D } from "./radiator-3d";
import { TechDrawing } from "./tech-drawing";

type Range = "eden" | "eclat";
const ranges: Range[] = ["eden", "eclat"];
const finishes: Finish[] = ["blanc", "noir"];
const fill = (value: number, range: { min: number; max: number }) => ({ "--fill": `${((value - range.min) / (range.max - range.min)) * 100}%` }) as React.CSSProperties;
const RESULT = 3;
// The photo of the advised article in the chosen colour, when EDDFA has one.
const photoOf = (product: CatalogProduct, color: Finish | null) => (color && product.colors?.[color]) || product.image;

// « Trouvez votre sèche-serviettes en trois étapes », the home page's guide as the client wrote it (18 December 2026):
// 1. « Avez-vous une chaudière et une installation de chauffage central ? » decides the range (EDEN or ECLAT);
// 2. the bathroom, in one window: its surface (from 1.5 m² to « plus de 15 m² »), its height and, for EDEN, the pipe
//    centres of the existing installation (40 to 60 cm);
// 3. the colour, white or black.
// No insulation question: the insulation is taken as correct, 40 W per m³. The end is the summary EDDFA asked for: the
// article's name, its dimension and colour, with its photo in that colour. One question at a time, like the booking on
// Rayda's site: the answers so far stay above the question (a tap on one goes back to it) and « Retour » steps back.
// Since 22 December 2026 (the user: more interactive, « solid drawing in 3D ») the visitor's radiator is built beside the
// questions, in 3D and to the right shape: it starts as bare aluminium; the heating brings its valves or its thermostat,
// the bathroom its height and width, the colour runs down the metal, and at the end its tubes warm one after the other.
// It turns under a finger. Without WebGL the drawing of the technical sheet takes its place.
export function HomeGuide({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const id = useId();
  const catalog = useCatalog();
  const card = useRef<HTMLDivElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  const [moved, setMoved] = useState(false);
  const [step, setStep] = useState(0);
  const [back, setBack] = useState(false);
  const [missing, setMissing] = useState<string | null>(null);
  const [range, setRange] = useState<Range | null>(null);
  const [surface, setSurface] = useState<number>(sizingRanges.surface.initial);
  const [ceiling, setCeiling] = useState<number>(sizingRanges.ceiling.initial);
  const [centres, setCentres] = useState<number | null>(null);
  const [color, setColor] = useState<Finish | null>(null);
  const [heat, setHeat] = useState(0);
  const [flat, setFlat] = useState(false);
  // The same room as the calculator on the EDEN and ECLAT pages, so « Affiner » carries on from here.
  useEffect(() => {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem("eddfa-room") ?? "null") as { surface?: number; ceiling?: number } | null;
      if (saved && typeof saved.surface === "number" && saved.surface >= sizingRanges.surface.min && saved.surface <= sizingRanges.surface.max) setSurface(saved.surface);
      if (saved && typeof saved.ceiling === "number" && saved.ceiling >= sizingRanges.ceiling.min && saved.ceiling <= sizingRanges.ceiling.max) setCeiling(saved.ceiling);
    } catch { /* private mode or a damaged entry: the defaults stay */ }
    // Frequency of use: the visitor's answers are kept for the visit, already ticked.
    const heating = remember<string | null>("eddfa-heating", null);
    if (heating === "eden" || heating === "eclat") setRange(heating);
    const savedCentres = remember<number | null>("eddfa-centres", null);
    if (savedCentres !== null && edenCentres.includes(savedCentres)) setCentres(savedCentres);
    const savedColor = remember<string | null>("eddfa-color", null);
    if (savedColor === "blanc" || savedColor === "noir") setColor(savedColor);
  }, []);
  useEffect(() => {
    try { window.sessionStorage.setItem("eddfa-room", JSON.stringify({ surface, ceiling })); } catch { /* storage unavailable */ }
  }, [surface, ceiling]);
  useEffect(() => { if (range) keep("eddfa-heating", range); }, [range]);
  useEffect(() => { if (centres !== null) keep("eddfa-centres", centres); }, [centres]);
  useEffect(() => { if (color) keep("eddfa-color", color); }, [color]);

  // Each new step starts where the visitor is looking: its question takes the focus, and if the card's top has gone
  // above the screen (or the answer is taller than what is left of it), the page brings the card's top back under the
  // header. Nothing moves on the first load.
  useEffect(() => {
    if (!moved) return;
    const box = card.current;
    if (!box) return;
    box.querySelector<HTMLElement>("[data-step-focus]")?.focus({ preventScroll: true });
    const header = document.querySelector<HTMLElement>(".site-header");
    const fixed = header && ["fixed", "sticky"].includes(getComputedStyle(header).position) ? header.offsetHeight : 0;
    const offset = fixed + 14;
    // On computers the radiator beside the card stands a little higher than it: both stay in view.
    const parts = [box, ...box.querySelectorAll(".guide-stage")].map(part => part.getBoundingClientRect());
    const top = Math.min(...parts.map(part => part.top));
    const bottom = box.getBoundingClientRect().bottom;
    if (top < offset || (bottom > window.innerHeight && top > offset + 40)) {
      window.scrollTo({ top: Math.max(0, window.scrollY + top - offset), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }, [step, moved]);

  const go = (target: number) => {
    setMoved(true);
    setMissing(null);
    setBack(target < step);
    setStep(Math.max(0, Math.min(RESULT, target)));
    // The answer comes with its warmth: once the summary is in, the tubes heat up from the bottom to the top.
    if (target === RESULT) window.setTimeout(() => setHeat(value => value + 1), 420);
  };
  // Exaggerated feedback: without an answer, the answers give a short « no » shake under the message.
  const refuse = (message: string) => { setMissing(message); shake(choices.current); };
  const next = () => {
    if (step === 0 && !range) return refuse(t.guidePick);
    if (step === 1 && range === "eden" && centres === null) return refuse(t.guidePickCentres);
    if (step === 2 && !color) return refuse(t.guidePickColor);
    go(step + 1);
  };

  const family = range ? familyById(range) : undefined;
  const large = surface >= sizingRanges.surface.max;
  const power = requiredPower(surface, ceiling);
  const shownPower = useTweenedNumber(power);
  const best = family?.sizing ? recommend(catalog.filter(product => product.category === family.id), family.sizing, power, range === "eden" && centres !== null ? centres : undefined).best : null;
  const warm = best ? Math.max(1, Math.min(markBars, Math.round(power / (best.output * best.units) * markBars))) : 0;
  // The radiator on the wall. Before the first answer, an EDEN 80 with nothing under it; with the heating known, the
  // smallest height of the advised model; then the advised version itself. When nothing covers the need, the last one stays.
  const lastBest = useRef(best);
  if (best) lastBest.current = best;
  const starter = catalog.find(product => product.id === "eden-80") ?? catalog.find(product => product.category === "eden");
  const advised = range ? best ?? lastBest.current : null;
  const small = advised && advised.product.category === "eclat" ? advised.product.variants.find(variant => variant.dimensions[0] === 800) ?? advised.variant : null;
  const first = starter?.variants.find(variant => variant.centres === (centres ?? 500)) ?? starter?.variants[0];
  const model = range && advised && advised.product.category === range && step > 0 ? { product: advised.product, variant: advised.variant }
    : range === "eclat" && advised && small ? { product: advised.product, variant: small }
    : starter && first ? { product: starter, variant: first } : null;
  const shape = model && radiatorPose(model.product, model.variant, color ?? "brut");
  const pose = shape && { ...shape, foot: range ? shape.foot : "none" as const };
  const pickName = best ? `${best.units > 1 ? `${best.units} × ` : ""}${best.product.title[locale]}` : "";
  const surfaceText = large ? t.surfaceMore : `${formatDecimal(surface, locale)} m²`;
  const colorName = color === "noir" ? t.black : color === "blanc" ? t.white : "";
  const roomAnswer = [surfaceText, `${formatDecimal(ceiling, locale, 2)} m`, ...(range === "eden" && centres !== null ? [`E ${centimetres(centres, locale)} cm`] : [])].join(" · ");
  const answers: [number, string][] = [
    ...(step > 0 && range ? [[0, range === "eden" ? t.guideYesHint : t.guideNoHint] as [number, string]] : []),
    ...(step > 1 ? [[1, roomAnswer] as [number, string]] : []),
    ...(step > 2 && color ? [[2, `${t.resultColor}${colon(locale)}${colorName}`] as [number, string]] : []),
  ];
  // Under the radiator: what it is so far.
  const modelLine = model && <p className="guide-model">
    <strong key={range && step > 0 ? pickName : range ?? "bare"}><bdi>{!range ? colorName || t.bare : step === 0 ? family?.name : pickName || model.product.title[locale]}</bdi></strong>
    {range && step > 0 && <span dir="ltr">{sizeText(model.variant, locale)}</span>}
    {range && step === 0 && <span>{family?.kind[locale]}</span>}
  </p>;
  // On a phone the step's name takes its own line beside the radiator, so the dot goes there.
  const progress = step < RESULT ? <>{t.guideProgress.replace("{n}", String(step + 1))}<span className="guide-dot"> · </span><span className="guide-name">{t.guideSteps[step]}</span></> : t.guideResult;
  const powerLine = <p className="guide-live"><span>{t.requiredPower}</span><strong dir="ltr">≈ {formatWhole(shownPower)} W</strong></p>;
  const missingLine = missing && <p className="guide-missing" id={`${id}-missing`} role="alert">{missing}</p>;

  return <section id="trouver" className="section plate guide-section has-film"><FilmLoop name="aluminium-light" wide className="plate-film" /><Emblem side="start" /><div className="container">
    <div className="guide-layout">
    <div className="section-intro"><h2 className="title"><Lines text={t.guideTitle} /></h2><p>{t.guideText}</p></div>
    <div ref={card} className={`guide-card${step === RESULT ? " is-result" : ""}`}>
      <div className="guide-progress">
        <div className="guide-stage">
          {model && pose && !flat ? <Radiator3D locale={locale} pose={pose} room="phones" heat={heat} dims={step > 0} label={[model.product.title[locale], t.in3d, sizeText(model.variant, locale), color ? colorName : t.bare].join(", ")} fallback={<RadiatorMark warm={step * 2} className="guide-stage-mark" />} onFail={() => setFlat(true)} />
            : model ? <TechDrawing locale={locale} product={model.product} variant={model.variant} kind={connectionKind(model.product)} />
            : <RadiatorMark warm={step * 2} className="guide-stage-mark" />}
          {modelLine}
        </div>
        <div className="guide-progress-copy">
          <p aria-live="polite">{progress}</p>
          <ol className="guide-track" aria-hidden="true">{[0, 1, 2, 3].map(n => <li key={n} className={n < step ? "done" : n === step ? "current" : undefined} />)}</ol>
          {modelLine}
        </div>
      </div>
      {answers.length > 0 && <div className="guide-answers">{answers.map(([n, text]) => <button key={n} type="button" className="guide-answer" onClick={() => go(n)} aria-label={`${t.guideChange}${colon(locale)}${text}`}><bdi>{text}</bdi><Pencil size={14} aria-hidden="true" /></button>)}</div>}
      <form key={step} className={`guide-step${moved ? (back ? " from-back" : " from-next") : ""}`} onSubmit={event => { event.preventDefault(); next(); }}>
        {step === 0 && <fieldset className="guide-q" aria-describedby={missing ? `${id}-missing` : undefined}>
          <legend><span data-step-focus tabIndex={-1}>{t.guideHeating}</span></legend>
          <div ref={choices} className="guide-choices">{ranges.map(key => <label key={key} className={range === key ? "active" : undefined}>
            <input type="radio" name={`${id}-heating`} value={key} checked={range === key} onChange={() => { setRange(key); setMissing(null); }} />
            <strong>{key === "eden" ? t.guideYes : t.guideNo}</strong><small><bdi>{key === "eden" ? t.guideYesHint : t.guideNoHint}</bdi></small>
          </label>)}</div>
          {missingLine}
        </fieldset>}
        {step === 1 && <fieldset className="guide-q guide-room" aria-describedby={missing ? `${id}-missing` : undefined}>
          <legend><span data-step-focus tabIndex={-1}>{t.guideSurface}</span></legend>
          <div className="slider-field">
            <div className="slider-head"><span>{t.surface}</span><output htmlFor={`${id}-surface`} dir="ltr">{surfaceText}</output></div>
            <input id={`${id}-surface`} type="range" aria-label={t.surface} aria-valuetext={surfaceText} min={sizingRanges.surface.min} max={sizingRanges.surface.max} step={sizingRanges.surface.step} value={surface} style={fill(surface, sizingRanges.surface)} onChange={event => setSurface(Number(event.target.value))} />
          </div>
          <div className="slider-field">
            <div className="slider-head"><span>{t.guideHeight}</span><output htmlFor={`${id}-ceiling`} dir="ltr">{formatDecimal(ceiling, locale, 2)} m</output></div>
            <input id={`${id}-ceiling`} type="range" aria-label={t.guideHeight} min={sizingRanges.ceiling.min} max={sizingRanges.ceiling.max} step={sizingRanges.ceiling.step} value={ceiling} style={fill(ceiling, sizingRanges.ceiling)} onChange={event => setCeiling(Number(event.target.value))} />
          </div>
          {range === "eden" && <div className="guide-centres">
            <p className="guide-centres-title">{t.guideCentres}</p>
            <div ref={choices} className="segmented centres" style={{ "--index": centres === null ? -1 : edenCentres.indexOf(centres), "--count": edenCentres.length } as React.CSSProperties}>
              <div className="segmented-track">{centres !== null && <SegmentedThumb index={edenCentres.indexOf(centres)} />}{edenCentres.map(value => <label key={value} className={centres === value ? "active" : undefined}><input type="radio" name={`${id}-centres`} value={value} checked={centres === value} onChange={() => { setCentres(value); setMissing(null); }} /><span dir="ltr">{centimetres(value, locale)} cm</span></label>)}</div>
              <p className="segmented-hint">{t.guideCentresHint}</p>
            </div>
          </div>}
          {powerLine}
          {missingLine}
        </fieldset>}
        {step === 2 && <fieldset className="guide-q" aria-describedby={missing ? `${id}-missing` : undefined}>
          <legend><span data-step-focus tabIndex={-1}>{t.guideColor}</span></legend>
          <div ref={choices} className="guide-choices guide-colors">{finishes.map(key => <label key={key} className={color === key ? "active" : undefined}>
            <input type="radio" name={`${id}-color`} value={key} checked={color === key} onChange={() => { setColor(key); setMissing(null); }} />
            <span className={`swatch ${key}`} aria-hidden="true" /><strong>{key === "noir" ? t.black : t.white}</strong>
          </label>)}</div>
          {missingLine}
        </fieldset>}
        {step === RESULT && <div className="guide-result">
          {family && best ? <>
            <div className="guide-pick">
              <Link className="guide-thumb" href={`/${locale}/produits/${best.product.handle}`} tabIndex={-1} aria-hidden="true">{photoOf(best.product, color) ? <Photo src={photoOf(best.product, color)} alt="" sizes="200px" /> : <RadiatorMark warm={warm} />}</Link>
              <dl className="guide-summary">
                <div><dt>{t.resultName}</dt><dd><h3 data-step-focus tabIndex={-1}><bdi>{pickName}</bdi></h3></dd></div>
                <div><dt>{t.resultSize}</dt><dd dir="ltr">{sizeText(best.variant, locale)}{best.variant.centres !== undefined ? ` · E ${centimetres(best.variant.centres, locale)} cm` : ""}</dd></div>
                <div><dt>{t.resultColor}</dt><dd><span className={`swatch small ${color}`} aria-hidden="true" />{colorName}</dd></div>
                <div><dt>{t.resultPower}</dt><dd dir="ltr">{best.units > 1 ? `${best.units} × ` : ""}{formatWhole(best.output)} W <small>({t.requiredPower} ≈ {formatWhole(shownPower)} W)</small></dd></div>
              </dl>
            </div>
            {best.units > 1 && <p className="guide-warning">{t.noneSingle}</p>}
            {large && <p className="guide-warning">{t.largeRoom}</p>}
            <div className="guide-actions"><AddToQuote key={`${best.variant.id}-${best.units}`} locale={locale} lineId={`v:${best.variant.id}`} quantity={best.units} onAdd={() => { if (color) setLinePaint(`v:${best.variant.id}`, color); }} /><Link className="pill-button" href={`/${locale}/produits/${best.product.handle}`}>{t.viewModel}</Link></div>
          </> : <div className="guide-empty"><RadiatorMark className="result-mark" /><strong data-step-focus tabIndex={-1}>{t.noneAtAll}</strong></div>}
          <p className="sr-only" aria-live="polite">{best ? `${t.recommended} ${pickName}, ${sizeText(best.variant, locale)}, ${colorName}.` : ""}</p>
        </div>}
        <div className="guide-nav">
          {step > 0 ? <button type="button" className="guide-back" onClick={() => go(step - 1)}><ChevronLeft size={18} className="directional-icon" aria-hidden="true" /><span>{t.guideBack}</span></button> : <span />}
          {step < RESULT
            ? <button type="submit" className="pill-button primary guide-next" data-last={step === RESULT - 1 ? "" : undefined}><span>{step === RESULT - 1 ? t.guideShow : t.guideContinue}</span><ChevronRight size={18} className="directional-icon" aria-hidden="true" /></button>
            : <button type="button" className="guide-back" onClick={() => go(0)}><RotateCcw size={16} aria-hidden="true" /><span>{t.guideRestart}</span></button>}
        </div>
      </form>
    </div>
    </div>
  </div></section>;
}
