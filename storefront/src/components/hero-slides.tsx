"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { familyById, heroSlides, messages, type Locale, type Paint } from "@/lib/content";
import { sceneOf } from "@/lib/scenes";
import { HeroPhoto } from "./media";
import { usePageSeen } from "./motion";
import { brush, choosePaint, joinPaint, PaintedHero, RadiatorTouch, rememberedPaint, shownLast } from "./paint";
import { TouchCue } from "./touch-cue";

// The first section's photo is a loop of EDDFA's articles (the client's notes, 18 December 2026: « tous les articles en
// boucle. Chaque image reste 5 secondes et passe à l'image prochaine »). Each picture stays five seconds, then the next
// one comes in over it; it waits while the tab is hidden, or while the curtain between pages still covers it, and does not turn by itself for
// visitors who ask for less motion.
// Pictures load when their turn comes, the next one just before.
// Since 22 December 2026 the words follow the picture (EDDFA: « when ECLIPSE shows, the left still says aluminium towel
// radiators »): <HeroWords /> says what is on screen, and words and picture change in one beat. « EDDFA » and the two
// buttons never move: every slide's words share one place, as tall as the longest.
// The visitor can lead it too (the user, the same day: more interactive): a swipe turns it like a page, and the segments of
// <HeroTimer />, right above the buttons and exactly as wide as them, each lead to their article. The segment on screen
// fills with heat during its five seconds, glows once when full and stays warm; when the loop starts again they cool down
// one after the other. While the visitor points at the segments, or goes through them with the keyboard, the loop waits, and so
// does its line.
// Its articles can be painted too (the user, the same afternoon: « the shape and the image of the background the same », « the
// first section … something more interactive »; then in the evening: the colour button beside the radiator is « not integrated »,
// remove it). So nothing is drawn over the picture: the radiator itself answers. <HeroTouch /> lies over the metal of EDEN, ECLAT and
// EXTRA; the other colour shows where the hand is, and a click or a tap lets it run from there. So that visitors know, the loop
// shows it by itself: two seconds into its five, the paint runs down the radiator on screen, white to black or back. The first
// colour a visitor picks ends that: every radiator then comes in it, for the visit. A small cue at the radiator's edge invites them to
// (touch-cue.tsx; the user, later that evening). Neither a hand on the radiator nor a click stops the loop (the user, once it was
// online: « when I click on changing the color the sliding part that changes the products stops »).
// The second button follows as well: <HeroRange /> leads to the range on screen.
// HeroSlides keeps the time and the colours, and shares them with the words, the timer, the radiator and the button through a
// small store.
export const SLIDE_MS = 5000;
// When the loop paints the radiator on screen by itself. How long a picture stays at least once a visitor has painted it (the paint runs
// for 1.2 s, then there is a second to see it), and from the moment a finger or a mouse button goes down (what was pressed answers).
const POUR_MS = 2000, SHOW_MS = 2200, PRESS_MS = 700;

type HeroClock = { count: number; active: number; past: number; way: number; swiped: boolean; running: boolean; held: boolean; cooling: boolean; ready: boolean; seen: boolean; paints: Record<string, Paint> };
// The colours each picture can take, and the one it starts in.
const own = Object.fromEntries(heroSlides.flatMap(slide => { const room = sceneOf(slide.wide); return room && room.scene.paints.length > 1 ? [[slide.id, room]] : []; }));
// The first one in the colour of its picture, and each of the next ones in the colour the one before it ends in: white runs to
// black, the next comes in black and runs to white, so nothing jumps from one picture to the other.
const firstPaints: Record<string, Paint> = {};
Object.entries(own).reduce<Paint | null>((last, [id, room]) => { firstPaints[id] = last && room.scene.paints.includes(last) ? last : room.paint; return room.scene.paints.find(item => item !== firstPaints[id]) ?? null; }, null);
const idle: HeroClock = { count: heroSlides.length, active: 0, past: -1, way: 1, swiped: false, running: false, held: false, cooling: false, ready: false, seen: false, paints: firstPaints };
let clock = idle;
type Lead = { go(index: number): void; hold(on: boolean): void; paint(paint: Paint): void; near(): void };
const nobody: Lead = { go() {}, hold() {}, paint() {}, near() {} };
let lead = nobody;
const listeners = new Set<() => void>();
function publish(next: HeroClock) { clock = next; listeners.forEach(listener => listener()); }
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
const useHeroClock = () => useSyncExternalStore(subscribe, () => clock, () => idle);
/** The line of the picture on screen, slowed down to end with it: it never stops, and never goes back. */
function endWith(slides: HTMLElement | null, ms: number) {
  const line = slides?.closest(".hero")?.querySelector(".hero-timer-tube.is-now .hero-timer-heat")?.getAnimations()[0];
  line?.updatePlaybackRate(Math.max(1, SLIDE_MS - Number(line.currentTime ?? 0)) / ms);
}

export function HeroSlides({ locale }: { locale: Locale }) {
  const count = heroSlides.length;
  const box = useRef<HTMLDivElement>(null);
  const [turn, setTurn] = useState({ active: 0, past: -1, way: 1, swiped: false });
  const { active } = turn;
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0]));
  const [still, setStill] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [held, setHeld] = useState(false);
  // The loop and its timer start together once the page is ready in the browser, so the heat and the picture keep time.
  const [ready, setReady] = useState(false);
  const [cooling, setCooling] = useState(false);
  const left = useRef({ at: 0, ms: SLIDE_MS, times: 0 });
  const seen = usePageSeen() || still;
  const [paints, setPaints] = useState(firstPaints);
  const [asked, setAsked] = useState({ times: 0, ms: 0 });
  const stay = useCallback((ms: number) => setAsked(({ times }) => ({ times: times + 1, ms })), []);
  const [near, setNear] = useState(false);
  // The visitor has picked a colour (now, or earlier in the visit): the loop no longer changes it by itself.
  const chosen = useRef(false);
  const inColour = useCallback((next: Paint) => { chosen.current = true; setPaints(current => Object.fromEntries(Object.keys(current).map(id => [id, own[id].scene.paints.includes(next) ? next : current[id]]))); }, []);
  const go = useCallback((index: number, swiped = false) => {
    const next = (index + count) % count;
    // A picture chosen by the visitor may not be there yet: it is asked for at once.
    setLoaded(current => current.has(next) ? current : new Set([...current, next]));
    setTurn(current => current.active === next ? current : { active: next, past: current.active, way: index >= current.active ? 1 : -1, swiped });
  }, [count]);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(query.matches);
    update();
    setReady(true);
    query.addEventListener("change", update);
    const visibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => { query.removeEventListener("change", update); document.removeEventListener("visibilitychange", visibility); };
  }, []);
  // A colour picked earlier in the visit is the one these radiators come in.
  useEffect(() => { const saved = rememberedPaint(["blanc", "noir"]); if (saved) inColour(saved); }, [inColour]);
  // A hand on the radiator while the loop is painting it takes part in it: the colour on its way is the one the visitor gets.
  const poured = useRef<{ at: number; id: string; paint: Paint }>({ at: -1e9, id: "", paint: "blanc" });
  const paint = useCallback((next: Paint) => {
    const { at, id, paint: coming } = poured.current, joins = !chosen.current && id === heroSlides[clock.active].id && performance.now() - at < 1100, picked = joins ? coming : next;
    if (joins) joinPaint(heroSlides[clock.active].wide);
    inColour(picked); choosePaint(picked, true); stay(SHOW_MS);
  }, [inColour, stay]);
  useEffect(() => { setNear(false); }, [active]);
  const running = ready && count > 1 && !still, waiting = !seen || hidden || held;
  // Five seconds a picture, less what has already gone by when it was made to wait. When the loop starts again, the full
  // tubes stay warm a moment (the last one glows), then cool down one by one; the two changes are made together, so the
  // tubes never lose their warmth for a frame.
  useEffect(() => {
    if (!running || waiting) return;
    if (left.current.at !== active) left.current = { at: active, ms: SLIDE_MS, times: asked.times };
    // Pressed or painted by a visitor in its last moments, a picture stays just long enough for it to be seen.
    const slot = left.current, began = performance.now(), least = slot.times === asked.times ? 500 : asked.ms;
    slot.times = asked.times;
    if (slot.ms < least) endWith(box.current, slot.ms = least);
    const timer = window.setTimeout(() => {
      if (active + 1 === count) setCooling(true);
      setTurn({ active: (active + 1) % count, past: active, way: 1, swiped: false });
    }, slot.ms);
    // The radiator on screen shows its other colour once; its picture is asked for a little before. Not on a metered connection.
    const { id } = heroSlides[active], room = own[id], rest = slot.ms - (SLIDE_MS - POUR_MS), spare = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const pours = room && rest > 0 && !chosen.current && !spare ? [
      window.setTimeout(() => setNear(true), Math.max(0, rest - 1500)),
      window.setTimeout(() => {
        const now = clock.paints[id], next = room.scene.paints.find(item => item !== now) ?? now;
        poured.current = { at: performance.now(), id, paint: next };
        brush();
        setPaints(current => ({ ...current, [id]: next }));
      }, rest),
    ] : [];
    return () => { [timer, ...pours].forEach(item => window.clearTimeout(item)); slot.ms -= performance.now() - began; };
  }, [running, waiting, active, count, asked]);
  useEffect(() => { for (const slide of heroSlides) if (paints[slide.id]) shownLast.set(slide.family, paints[slide.id]); }, [paints]);
  useEffect(() => { publish({ count, ...turn, running, held: waiting, cooling, ready: ready && count > 1, seen, paints }); }, [count, turn, running, waiting, cooling, ready, seen, paints]);
  useEffect(() => { lead = { go, hold: setHeld, paint, near: () => setNear(true) }; return () => { lead = nobody; publish(idle); }; }, [go, paint]);
  useEffect(() => {
    if (!cooling) return;
    const timer = window.setTimeout(() => setCooling(false), 450);
    return () => window.clearTimeout(timer);
  }, [cooling]);
  // The next picture starts loading a little before its turn, and the one before it for a swipe back.
  useEffect(() => {
    if (count < 2) return;
    const timer = window.setTimeout(() => setLoaded(current => new Set([...current, (active + 1) % count, ...(turn.swiped ? [(active - 1 + count) % count] : [])])), 1200);
    return () => window.clearTimeout(timer);
  }, [active, count, turn.swiped]);
  // A finger moving sideways takes the picture and the words along a little, then turns to the next or the previous article
  // (mirrored in Arabic); a mostly vertical move is the page's own scroll.
  useEffect(() => {
    const hero = box.current?.closest<HTMLElement>(".hero");
    if (!hero || count < 2) return;
    let from: { x: number; y: number; at: number } | null = null, sideways = false, pull = 0;
    const start = (event: TouchEvent) => { from = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY, at: performance.now() } : null; sideways = false; pull = 0; };
    const move = (event: TouchEvent) => {
      if (!from) return;
      const dx = event.touches[0].clientX - from.x, dy = event.touches[0].clientY - from.y;
      if (!sideways) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { from = null; return; }
        if (Math.abs(dx) < 10) return;
        sideways = true;
        hero.setAttribute("data-swipe", "");
      }
      if (event.cancelable) event.preventDefault();
      pull = dx;
      hero.style.setProperty("--pull", (Math.tanh(dx / 160)).toFixed(3));
    };
    const end = () => {
      if (sideways) {
        hero.removeAttribute("data-swipe");
        hero.style.removeProperty("--pull");
        const quick = from ? Math.abs(pull) / Math.max(1, performance.now() - from.at) > 0.45 : false;
        if (Math.abs(pull) > 56 || (quick && Math.abs(pull) > 24)) go(clock.active + ((pull < 0) === (locale !== "ar") ? 1 : -1), true);
      }
      from = null; sideways = false;
    };
    const press = () => stay(PRESS_MS);
    hero.addEventListener("pointerdown", press);
    hero.addEventListener("touchstart", start, { passive: true });
    hero.addEventListener("touchmove", move, { passive: false });
    hero.addEventListener("touchend", end);
    hero.addEventListener("touchcancel", end);
    return () => { hero.removeEventListener("pointerdown", press); hero.removeEventListener("touchstart", start); hero.removeEventListener("touchmove", move); hero.removeEventListener("touchend", end); hero.removeEventListener("touchcancel", end); };
  }, [count, go, stay, locale]);
  return <>
    <div ref={box} className="hero-slides" aria-hidden="true">
      {heroSlides.map((item, index) => loaded.has(index) && (own[item.id] ? <PaintedHero key={item.id} wide={item.wide} tall={item.tall} paint={paints[item.id]} warm={near && index === active} live={index === active} priority={index === 0} className={`hero-poster${index === active ? " is-shown" : ""}`} /> : <HeroPhoto key={item.id} wide={locale === "ar" && item.wideRtl ? item.wideRtl : item.wide} tall={locale === "ar" && item.tallRtl ? item.tallRtl : item.tall} priority={index === 0} className={`hero-poster${index === active ? " is-shown" : ""}${item.keepText ? " keep-text" : ""}${locale === "ar" && item.wideRtl ? " is-rtl-cut" : ""}`} />))}
    </div>
  </>;
}

// What is on screen, in EDDFA's own words for each range. Screen readers get the section's fixed heading instead (pages.tsx).
export function HeroWords({ locale }: { locale: Locale }) {
  const { active, past, way, swiped } = useHeroClock();
  return <div className="hero-words" aria-hidden="true">
    <span className="hero-brand">EDDFA</span>
    <div className={`hero-says${swiped ? " from-side" : ""}`} style={{ "--way": way } as CSSProperties}>
      {heroSlides.map((slide, index) => <div key={slide.id} className={`hero-say${index === active ? " is-now" : index === past ? " is-past" : ""}`}><span className="hero-title">{slide.title[locale]}</span><p>{slide.text[locale]}</p></div>)}
    </div>
  </div>;
}

export function HeroTimer({ locale }: { locale: Locale }) {
  const { count, active, running, held, cooling, ready } = useHeroClock();
  if (!ready) return null;
  return <div className={`hero-timer${running ? " is-running" : ""}${held ? " is-held" : ""}`} role="group" aria-label={messages[locale].rangesNav} style={{ "--slide-ms": `${SLIDE_MS}ms` } as CSSProperties}
    onPointerEnter={event => { if (event.pointerType === "mouse") lead.hold(true); }} onPointerLeave={() => lead.hold(false)}
    onFocus={event => { if (event.target.matches(":focus-visible")) lead.hold(true); }} onBlur={() => lead.hold(false)}>
    {Array.from({ length: count }, (_, index) => <button key={index} type="button" className={`hero-timer-tube${index < active || (cooling && index > active) ? " is-warm" : ""}${index === active ? " is-now" : ""}`} aria-label={heroSlides[index].label[locale]} aria-current={index === active || undefined} style={{ "--i": count - 1 - index } as CSSProperties} onClick={() => lead.go(index)}><span className="hero-timer-heat" /></button>)}
  </div>;
}

/** The radiator on screen, to be touched: EDEN, ECLAT and EXTRA, the ranges that come in two colours. The cue on it calls until the
 *  visitor has done it, then stays, still. */
export function HeroTouch({ locale }: { locale: Locale }) {
  const { active, ready, seen, paints } = useHeroClock();
  const [done, setDone] = useState(false);
  const slide = heroSlides[active];
  if (!ready || !own[slide.id]) return null;
  return <RadiatorTouch key={slide.id} locale={locale} range={familyById(slide.family)?.name ?? ""} pictures={slide} photo=".hero-poster.is-shown:not(.is-other):not(canvas)" value={paints[slide.id]} onNear={() => lead.near()} onHold={on => lead.hold(on)} onPick={next => { lead.paint(next); setDone(true); }}>{seen && <TouchCue locale={locale} calls={!done} />}</RadiatorTouch>;
}

/** The second button: the range on screen. Its words roll over to the next one as the picture turns. */
export function HeroRange({ locale }: { locale: Locale }) {
  const { active, past } = useHeroClock();
  const label = (index: number) => messages[locale].heroRange.replace("{range}", familyById(heroSlides[index].family)?.name ?? "");
  return <Link href={`/${locale}/produits/${heroSlides[active].family}`} className="pill-button light hero-products" aria-label={label(active)}>
    <span className="hero-range" aria-hidden="true">{heroSlides.map((slide, index) => <span key={slide.id} className={index === active ? "is-now" : index === past ? "is-past" : undefined}>{label(index)}</span>)}</span>
  </Link>;
}
