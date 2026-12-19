"use client";

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import { heroSlides, type Locale } from "@/lib/content";
import { HeroPhoto } from "./media";

// The first section's photo is a loop of EDDFA's articles (the client's notes, 18 December 2026: « tous les articles en
// boucle. Chaque image reste 5 secondes et passe à l'image prochaine »). The user, the same evening: no bar, no pause
// button, no name over it; the loop lives in the background only, behind the words and buttons, which never move. Each
// picture stays five seconds, then the next one fades in over it. It waits while the tab is hidden, and stays on the
// first picture for visitors who ask for less motion. Pictures load when their turn comes, the next one just before.
// Later that evening the user asked for a small timer « on a small part », creative, then for it to be part of the
// first section rather than a symbol on its own: <HeroTimer /> sits in the words' column, right above the two buttons
// and exactly as wide as them, one brass segment per article. The segment of the picture on screen fills with heat
// during its five seconds; when it is full it glows once and stays warm, and the next one takes over; when the loop
// starts again the last one glows and they cool down one after the other. No box, no button, no words. HeroSlides keeps
// the time and shares it with the timer through a small store (the two live in different parts of the section).
export const SLIDE_MS = 5000;

type HeroClock = { count: number; active: number; running: boolean; cooling: boolean; shown: boolean };
const idle: HeroClock = { count: heroSlides.length, active: 0, running: false, cooling: false, shown: false };
let clock = idle;
const listeners = new Set<() => void>();
function publish(next: HeroClock) { clock = next; listeners.forEach(listener => listener()); }
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
const useHeroClock = () => useSyncExternalStore(subscribe, () => clock, () => idle);

export function HeroSlides({ locale }: { locale: Locale }) {
  const count = heroSlides.length;
  const [active, setActive] = useState(0);
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0]));
  const [still, setStill] = useState(false);
  const [hidden, setHidden] = useState(false);
  // The loop and its timer start together once the page is ready in the browser, so the heat and the picture keep time.
  const [ready, setReady] = useState(false);
  const [cooling, setCooling] = useState(false);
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
  const running = ready && count > 1 && !still && !hidden;
  // When the loop starts again, the full tubes stay warm a moment (the last one glows), then cool down one by one. The
  // two changes are made together, so the tubes never lose their warmth for a frame (which made them all glow again).
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => {
      const next = (active + 1) % count;
      if (next === 0) setCooling(true);
      setActive(next);
    }, SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [running, active, count]);
  // The timer above the buttons follows this clock; it shows only while the loop can run.
  useEffect(() => { publish({ count, active, running, cooling, shown: count > 1 && ready && !still }); }, [count, active, running, cooling, ready, still]);
  useEffect(() => () => publish(idle), []);
  useEffect(() => {
    if (!cooling) return;
    const timer = window.setTimeout(() => setCooling(false), 450);
    return () => window.clearTimeout(timer);
  }, [cooling]);
  // The next picture starts loading a little before its turn.
  useEffect(() => {
    if (count < 2) return;
    const timer = window.setTimeout(() => setLoaded(current => current.has((active + 1) % count) ? current : new Set([...current, (active + 1) % count])), 1200);
    return () => window.clearTimeout(timer);
  }, [active, count]);
  return <>
    <div className="hero-slides" aria-hidden="true">
      {heroSlides.map((item, index) => loaded.has(index) && <HeroPhoto key={item.id} wide={locale === "ar" && item.wideRtl ? item.wideRtl : item.wide} tall={locale === "ar" && item.tallRtl ? item.tallRtl : item.tall} priority={index === 0} className={`hero-poster${index === active ? " is-shown" : ""}${item.keepText ? " keep-text" : ""}${locale === "ar" && item.wideRtl ? " is-rtl-cut" : ""}`} />)}
    </div>
  </>;
}

export function HeroTimer() {
  const { count, active, running, cooling, shown } = useHeroClock();
  if (!shown) return null;
  return <span className={`hero-timer${running ? " is-running" : ""}`} aria-hidden="true" style={{ "--slide-ms": `${SLIDE_MS}ms` } as CSSProperties}>
    {Array.from({ length: count }, (_, index) => <span key={index} className={`hero-timer-tube${index < active || (cooling && index > active) ? " is-warm" : ""}${index === active ? " is-now" : ""}`} style={{ "--i": count - 1 - index } as CSSProperties}><span className="hero-timer-heat" /></span>)}
  </span>;
}
