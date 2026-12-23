"use client";

import { useEffect, useId, useRef, useState, type PointerEvent as HandEvent, type ReactNode } from "react";
import { messages, paintName, type Locale, type Paint } from "@/lib/content";
import type { Pour, Side, Spot } from "@/lib/paint-flow";
import { inPaint, sceneOf, type Scene } from "@/lib/scenes";
import { HeroPhoto, Photo } from "./media";
import { keep, reducedMotion, remember, stretchKeyframes } from "./motion";

// Colours on EDDFA's photos (the user, 22 December 2026): wherever an article comes in more than one, two dots stand on its
// photo, and picking one repaints the radiator in the photo itself. The room, its light and the angle do not change; only the
// metal does, with the same paint running down as on the 3D radiator (lib/paint-flow.ts). Without WebGL the two photos fade
// into each other; with reduced motion the photo simply changes.
let picked = -1e9;
/** The visitor has just picked a colour: photos that change right after it are painted, all others change at once. */
export const brush = () => { picked = performance.now(); };

// The radiators that can be touched in the photo itself (the first section, the top of a range's page): a hand on one of them, and the
// spot its paint starts from.
const touched = new Map<string, { feel(spot: Spot | null): void; join(spot: Spot | null): void }>();
let start: { room: string; spot: Spot | null } | null = null;
/** The paint was already running by itself when the visitor touched the radiator: it also runs from there. */
export function joinPaint(src: string) {
  const room = sceneOf(src);
  if (!room || start?.room !== room.name) return;
  touched.get(room.name)?.join(start.spot);
  start = null;
}

// The colour picked anywhere (the first section, a card, an article, the guide) is the one the next photos show, for the visit.
const COLOUR = "eddfa-color", CHOSEN = "eddfa-paint";
export function rememberedPaint(paints: readonly Paint[]) {
  const saved = remember<string | null>(COLOUR, null) as Paint | null;
  return saved && paints.includes(saved) ? saved : null;
}
/** Keeps a colour for the visit (black or white, the ones the ranges share). `all`: picked where a page begins (the first section, the
 *  top of a range's page), it is also given to the photos already waiting further down. */
export function choosePaint(paint: Paint, all = false) {
  if (paint !== "blanc" && paint !== "noir") return;
  keep(COLOUR, paint);
  if (all) window.dispatchEvent(new CustomEvent<Paint>(CHOSEN, { detail: paint }));
}
/** The colour each range had when the first section last showed it: the top of its page opens in the same one. */
export const shownLast = new Map<string, Paint>();
/** The colour one photo shows: the one it was taken in (or `first`), then the visitor's. */
export function usePaint(src: string, first?: Paint) {
  const [paint, setPaint] = useState<Paint>(() => first ?? sceneOf(src)?.paint ?? "blanc");
  useEffect(() => {
    const paints = sceneOf(src)?.scene.paints ?? [], saved = rememberedPaint(paints);
    if (saved) setPaint(saved);
    const follow = (event: Event) => { const next = (event as CustomEvent<Paint>).detail; if (paints.includes(next)) setPaint(next); };
    window.addEventListener(CHOSEN, follow);
    return () => window.removeEventListener(CHOSEN, follow);
  }, [src]);
  return [paint, setPaint] as const;
}

const inView = (node: Element | null) => { const box = node?.getBoundingClientRect(); return Boolean(box && box.width && box.bottom > 40 && box.top < window.innerHeight - 40); };
// The picture an <img> really shows (Next.js serves it through its own address), as the site names it.
const named = (img: HTMLImageElement) => { const url = new URL(img.currentSrc || img.src, window.location.href); return url.searchParams.get("url") ?? url.pathname; };

/** The photo of one room in the colour asked for: which picture shows, which ones are in the page, and the paint between them. `room`:
 *  the name it can be touched under. `live`: false while it is out of sight behind another photo. */
function useRepaint(paints: Paint[], paint: Paint, warm: boolean, room = "", live = true) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState(paint);
  // How the photo under the canvas changes: at once under wet paint (`fresh`), or fading where there is no paint (`soft`).
  const [soft, setSoft] = useState(false);
  const [fresh, setFresh] = useState(false);
  useEffect(() => { if (!fresh) return; const timer = window.setTimeout(() => setFresh(false), 1300); return () => window.clearTimeout(timer); }, [fresh]);
  const [loaded, setLoaded] = useState<Paint[]>([paint]);
  // The other colour is fetched at once where it is about to be painted; anywhere else, like every photo, when it comes near the screen.
  const [rush, setRush] = useState(false);
  const wanted = useRef(paint), now = useRef(shown);
  const pour = useRef<{ key: string; made: Promise<Pour | null> } | null>(null);
  now.current = shown;

  // A picture of this photo, once it is in the page and loaded.
  const picture = async (item: Paint) => {
    let img: HTMLImageElement | null = null;
    for (let tries = 0; tries < 90 && !img; tries++) {
      img = canvas.current?.parentElement?.querySelector<HTMLImageElement>(`img[data-paint="${item}"]`) ?? null;
      if (!img) await new Promise(done => requestAnimationFrame(done));
    }
    if (!img) throw new Error("gone");
    const found = img;
    if (!found.complete || !found.naturalWidth) await new Promise((done, fail) => { found.addEventListener("load", done, { once: true }); found.addEventListener("error", fail, { once: true }); });
    return found;
  };
  // Both pictures on the graphics chip, ready to pour; made again when the screen asks for another size of photo.
  const prepare = async () => {
    const [one, two] = await Promise.all(paints.slice(0, 2).map(picture)), key = `${one.currentSrc} ${two.currentSrc}`, place = sceneOf(named(one));
    if (!canvas.current || !place) return null;
    if (pour.current?.key !== key) {
      const old = pour.current, surface = canvas.current;
      void old?.made.then(item => item?.end());
      pour.current = { key, made: import("@/lib/paint-flow").then(({ pourOver }) => pourOver(surface, [one.currentSrc, two.currentSrc], place.scene, Math.max(0, paints.indexOf(now.current)) as Side, side => { setSoft(false); setFresh(true); setShown(paints[side]); })).catch(() => null) };
    }
    return pour.current.made;
  };
  const all = () => setLoaded(current => paints.every(item => current.includes(item)) ? current : [...current, ...paints.filter(item => !current.includes(item))]);

  useEffect(() => {
    if (wanted.current === paint) return;
    wanted.current = paint;
    all();
    let stale = false;
    const painted = live && performance.now() - picked < 2500 && !reducedMotion() && inView(canvas.current);
    const from = room && start?.room === room ? start.spot : null, spot = painted ? from : null;
    if (room && start?.room === room) start = null;
    const settle = (fade: boolean) => { if (stale) return; setSoft(fade); setFresh(!fade); setShown(paint); void pour.current?.made.then(item => item?.set(paints.indexOf(paint) as Side)); };
    if (!painted) { settle(false); return; }
    setRush(true);
    picture(paint).then(prepare).then(ready => {
      if (stale) return;
      if (ready) ready.to(paints.indexOf(paint) as Side, spot); else settle(true);
    }).catch(() => settle(true));
    return () => { stale = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paint]);
  // Doherty threshold: the other colour is there before it is asked for (the visitor comes near the dots, or stays on the photo).
  useEffect(() => {
    if (!warm) return;
    setRush(true);
    all();
    if (!reducedMotion()) void prepare().catch(() => null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [warm]);
  // A hand on the radiator: its other colour is asked for, and shows where the hand is.
  useEffect(() => {
    if (!room) return;
    let at: Spot | null = null;
    const feel = (spot: Spot | null) => {
      const came = spot && !at;
      at = spot;
      if (reducedMotion()) return;
      if (came) { setRush(true); all(); prepare().then(item => item?.touch(at)).catch(() => null); }
      else void pour.current?.made.then(item => item?.touch(at));
    };
    const hand = { feel, join: (spot: Spot | null) => void pour.current?.made.then(item => item?.to(paints.indexOf(wanted.current) as Side, spot)) };
    touched.set(room, hand);
    return () => { if (touched.get(room) === hand) touched.delete(room); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room]);
  // The paint has settled and the photo under it shows the new colour: the canvas is wiped once that photo is on screen.
  useEffect(() => {
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { void pour.current?.made.then(item => item?.clear()); }); });
    return () => cancelAnimationFrame(frame);
  }, [shown]);
  useEffect(() => () => { void pour.current?.made.then(item => item?.end()); pour.current = null; }, []);
  return { canvas, shown, loaded, rush, way: soft ? " is-soft" : fresh ? " is-fresh" : "" };
}

type PhotoProps = { src: string; alt: string; className?: string; priority?: boolean; sizes?: string };
/** A photo that takes the visitor's colour. Pictures without a twin in that colour stay as they are. */
export function PaintedPhoto({ paint, warm = false, ...photo }: PhotoProps & { paint: Paint | null; warm?: boolean }) {
  const room = sceneOf(photo.src);
  if (!room || room.scene.paints.length < 2) return <Photo {...photo} />;
  return <PaintStack key={room.name} {...photo} paints={room.scene.paints} paint={paint && room.scene.paints.includes(paint) ? paint : room.paint} warm={warm} />;
}
/** A photo without dots of its own: it simply comes in the colour the visitor picked elsewhere. */
export function FollowedPhoto(photo: PhotoProps) {
  const [paint] = usePaint(photo.src);
  return <PaintedPhoto {...photo} paint={paint} />;
}
function PaintStack({ src, alt, className = "", priority, sizes, paints, paint, warm }: PhotoProps & { paints: Paint[]; paint: Paint; warm: boolean }) {
  const { canvas, shown, loaded, rush, way } = useRepaint(paints, paint, warm);
  return <span className={`paint-photo${way}`}>
    {paints.filter(item => loaded.includes(item)).map((item, index) => <Photo key={item} src={inPaint(src, item)} alt={item === shown ? alt : ""} data-paint={item} priority={priority && index === 0} eager={rush && item !== loaded[0]} sizes={sizes} className={`${className}${item === shown ? " is-shown" : ""}`.trim()} />)}
    <canvas ref={canvas} className="paint-layer" width={1} height={1} aria-hidden="true" />
  </span>;
}

/** The first section's photo, wide or tall, in the visitor's colour. */
export function PaintedHero({ wide, tall, className, priority, paint, warm, live = true }: { wide: string; tall: string; className: string; priority?: boolean; paint: Paint; warm: boolean; live?: boolean }) {
  const room = sceneOf(wide), paints = room?.scene.paints ?? [paint];
  const { canvas, shown, loaded, way } = useRepaint(paints, paint, warm, room?.name, live);
  return <span className={`hero-paints${way}`}>
    {paints.filter(item => loaded.includes(item)).map(item => <HeroPhoto key={item} wide={inPaint(wide, item)} tall={inPaint(tall, item)} priority={priority} paint={item} className={`${className}${item === shown ? "" : " is-other"}`} />)}
    <canvas ref={canvas} className={`${className} paint-layer`} width={1} height={1} aria-hidden="true" />
  </span>;
}

type Place = { left: number; top: number; width: number; height: number; mirrored: boolean; scene: Scene };
/** Where the radiator of a wide or tall room stands on screen, whatever the screen's shape: the picture is cut to fill its section
 *  (`object-fit: cover`), and mirrored in Arabic. */
function standsAt(img: HTMLImageElement | null, pictures: { wide: string; tall: string }): Place | null {
  if (!img?.offsetWidth) return null;
  const tall = window.matchMedia("(max-width: 640px), (max-width: 921px) and (orientation: portrait)").matches, room = sceneOf(tall ? pictures.tall : pictures.wide);
  if (!room) return null;
  const [w, h] = tall ? [1080, 1920] : [1920, 1080], scale = Math.max(img.offsetWidth / w, img.offsetHeight / h);
  const look = getComputedStyle(img), [px, py] = look.objectPosition.split(" ").map(value => parseFloat(value) / 100);
  const [x0, y0, x1, y1] = room.scene.box, width = (x1 - x0) * w * scale, height = (y1 - y0) * h * scale;
  const across = (img.offsetWidth - w * scale) * px + x0 * w * scale, top = img.offsetTop + (img.offsetHeight - h * scale) * py + y0 * h * scale;
  const mirrored = [look, getComputedStyle(img.closest("[data-room]") ?? img)].some(item => item.scale.startsWith("-1"));
  return { left: img.offsetLeft + (mirrored ? img.offsetWidth - across - width : across), top, width, height, mirrored, scene: room.scene };
}

/** The radiator in the photo is its own button (the user, 22 December 2026, evening: the two dots beside it « not integrated », gone
 *  from the first section and from the top of the ranges' pages). Nothing is drawn over the picture. Point at the metal and its other
 *  colour shows there, wet, and follows the hand along the tubes; click or tap, and it runs from that very spot over the whole
 *  radiator. From the keyboard it runs from the top. The whole radiator is the target (Fitts's law). `children`: the cue on it. */
export function RadiatorTouch({ locale, range, pictures, photo, value, onPick, onNear, onHold, children }: { locale: Locale; range: string; pictures: { wide: string; tall: string }; photo: string; value: Paint; onPick: (paint: Paint) => void; onNear?: () => void; onHold?: (on: boolean) => void; children?: ReactNode }) {
  const button = useRef<HTMLButtonElement>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null), last = useRef<Spot | null>(null), holds = useRef(false);
  const room = sceneOf(pictures.wide), paints = room?.scene.paints ?? [], other = paints.find(item => item !== value) ?? value;
  const feel = (spot: Spot | null) => { if (room) touched.get(room.name)?.feel(spot); };
  useEffect(() => {
    const box = button.current?.parentElement;
    if (!box) return;
    const measure = () => setPlace(standsAt(box.querySelector<HTMLImageElement>(photo), pictures));
    measure();
    const size = new ResizeObserver(measure);
    size.observe(box);
    return () => { size.disconnect(); if (room) touched.get(room.name)?.feel(null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo, room?.name]);
  // Reached from the keyboard, the radiator stays for as long as it has the focus (`onHold`). A hand on it, or a click, holds nothing.
  const hold = (on: boolean) => { if (holds.current === on) return; holds.current = on; onHold?.(on); };
  const letGo = useRef(hold);
  letGo.current = hold;
  useEffect(() => () => letGo.current(false), []);
  // From the screen to the radiator's own centimetres.
  const spotOf = (event: HandEvent) => {
    if (!place) return null;
    const box = event.currentTarget.getBoundingClientRect(), { plane: m, height, inner, box: [x0, y0, x1, y1] } = place.scene;
    const across = (event.clientX - box.left) / box.width, u = x0 + (place.mirrored ? 1 - across : across) * (x1 - x0), v = y0 + ((event.clientY - box.top) / box.height) * (y1 - y0), depth = m[6] * u + m[7] * v + m[8];
    const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
    return last.current = { x: within((m[0] * u + m[1] * v + m[2]) / depth, -inner - 1.5, inner + 1.5), y: within((m[3] * u + m[4] * v + m[5]) / depth, 0, height), reach: Math.max(9, (event.pointerType === "mouse" ? 24 : 32) * height / box.height) };
  };
  return <button ref={button} type="button" className="radiator-touch" style={place ? { left: place.left, top: place.top, width: place.width, height: place.height } : { visibility: "hidden" }}
    aria-label={messages[locale].touchPaint.replace("{range}", range).replace("{paint}", paintName(value, locale)).replace("{other}", paintName(other, locale))}
    onPointerEnter={() => onNear?.()}
    onPointerDown={event => { press.current = { x: event.clientX, y: event.clientY, moved: false }; const spot = spotOf(event); if (event.pointerType !== "mouse") { feel(null); feel(spot); } }}
    onPointerMove={event => {
      const from = press.current;
      if (from && !from.moved && Math.hypot(event.clientX - from.x, event.clientY - from.y) > 12) { from.moved = true; if (event.pointerType !== "mouse") feel(null); }
      if (event.pointerType === "mouse") feel(spotOf(event));
    }}
    onPointerUp={event => { if (event.pointerType !== "mouse") feel(null); }}
    onPointerCancel={() => { feel(null); press.current = null; }}
    onPointerLeave={() => feel(null)}
    onFocus={event => { onNear?.(); if (event.target.matches(":focus-visible")) hold(true); }} onBlur={() => hold(false)}
    onClick={event => {
      const byHand = event.detail > 0, swiped = byHand && press.current?.moved;
      press.current = null;
      if (swiped || !room) return;
      brush();
      start = { room: room.name, spot: byHand ? last.current : null };
      onPick(other);
    }}>{children}</button>;
}

/** The colours an article is sold in, as dots on its photo (Fitts's law: each one is a finger wide). The ring glides from one
 *  to the other and stretches on its way. */
export function PaintDots({ locale, paints, value, onPick, onNear, className = "" }: { locale: Locale; paints: Paint[]; value: Paint; onPick: (paint: Paint) => void; onNear?: () => void; className?: string }) {
  const id = useId();
  const ring = useRef<HTMLSpanElement>(null);
  const index = Math.max(0, paints.indexOf(value)), last = useRef(index);
  useEffect(() => {
    if (last.current === index) return;
    last.current = index;
    if (!reducedMotion()) ring.current?.animate(stretchKeyframes(1.6), { duration: 480, easing: "ease-out" });
  }, [index]);
  if (paints.length < 2) return null;
  return <div role="radiogroup" aria-label={messages[locale].resultColor} className={`paint-dots ${className}`.trim()} style={{ "--at": index } as React.CSSProperties} onPointerEnter={onNear} onTouchStart={onNear} onFocus={onNear}>
    <span ref={ring} className="paint-dots-ring" aria-hidden="true" />
    {paints.map(item => <label key={item} title={paintName(item, locale)}>
      <input type="radio" name={`${id}-paint`} value={item} checked={item === value} onChange={() => { brush(); onPick(item); }} />
      <span className={`swatch ${item}`} aria-hidden="true" /><span className="sr-only">{paintName(item, locale)}</span>
    </label>)}
  </div>;
}
