"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import useEmblaCarousel from "embla-carousel-react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { inspirations, messages, type Inspiration, type Locale } from "@/lib/content";
import { Photo } from "./media";
import { SegmentedThumb } from "./motion";

// The photo strip moves only when the visitor moves it: arrows, a swipe or a drag. Nothing turns by itself.
function useStripCarousel(locale: Locale, align: "start" | "center" = "start") {
  const [viewport, api] = useEmblaCarousel({ loop: true, align, direction: locale === "ar" ? "rtl" : "ltr" });
  return { viewport, api };
}

// The full-screen photos. The next photo comes in from its own side (pose to pose); besides the arrows and the arrow
// keys, a swipe or a tap on either side of the photo turns it (Jakob's law, Fitts's law: the whole side is the target).
export function GalleryDialog({ locale, images, index, onIndexChange }: { locale: Locale; images: { image: string; title: string }[]; index: number | null; onIndexChange: (index: number | null) => void }) {
  const t = messages[locale];
  const [turn, setTurn] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => { if (index === null) setTurn(0); }, [index]);
  const step = (delta: number) => { if (index === null) return; setTurn(delta); onIndexChange((index + delta + images.length) % images.length); };
  return <Dialog.Root open={index !== null} onOpenChange={open => { if (!open) onIndexChange(null); }}><Dialog.Portal><Dialog.Overlay className="gallery-overlay" /><Dialog.Content className="gallery-dialog" dir={locale === "ar" ? "rtl" : "ltr"} onKeyDown={e => { if (e.key === "ArrowRight") { e.preventDefault(); step(locale === "ar" ? -1 : 1); } if (e.key === "ArrowLeft") { e.preventDefault(); step(locale === "ar" ? 1 : -1); } }}>
    <Dialog.Title className="sr-only">{index !== null ? images[index].title : t.zoom}</Dialog.Title><Dialog.Description className="sr-only">{t.zoom}</Dialog.Description>
    <Dialog.Close asChild><button type="button" className="gallery-close icon-button" aria-label={t.close}><X size={25} /></button></Dialog.Close>
    <div className="lightbox-photo" onTouchStart={event => { touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
      onTouchEnd={event => {
        const start = touch.current; touch.current = null;
        if (!start || images.length < 2) return;
        const dx = event.changedTouches[0].clientX - start.x, dy = event.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) step((dx < 0) === (locale !== "ar") ? 1 : -1);
      }}>
      {index !== null && <span key={index} className={`stage-slide${turn > 0 ? " from-next" : turn < 0 ? " from-back" : ""}`}><Photo src={images[index].image} alt={images[index].title} sizes="90vw" /></span>}
      {images.length > 1 && <><button type="button" className="lightbox-half prev" tabIndex={-1} aria-hidden="true" onClick={() => step(-1)} /><button type="button" className="lightbox-half next" tabIndex={-1} aria-hidden="true" onClick={() => step(1)} /></>}
    </div>
    <div className="lightbox-controls"><button type="button" className="icon-button" aria-label={t.previous} onClick={() => step(-1)}><ChevronLeft size={24} className="directional-icon" /></button><span>{index !== null && <><bdi dir="ltr">{`${index + 1} / ${images.length}`}</bdi> · <bdi>{images[index].title}</bdi></>}</span><button type="button" className="icon-button" aria-label={t.next} onClick={() => step(1)}><ChevronRight size={24} className="directional-icon" /></button></div>
  </Dialog.Content></Dialog.Portal></Dialog.Root>;
}

// The home strip keeps to the portrait photos; the landscape scenes have their place on the Photos page.
const strip = inspirations.filter(photo => !photo.wide);

export function ProjectCarousel({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const [selected, setSelected] = useState(0);
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const { viewport, api } = useStripCarousel(locale, "center");
  const update = useCallback(() => setSelected(api?.selectedScrollSnap() ?? 0), [api]);
  useEffect(() => { if (!api) return; update(); api.on("select", update).on("reInit", update); return () => { api.off("select", update).off("reInit", update); }; }, [api, update]);
  return <>
    <div className="project-carousel filmstrip" aria-roledescription="carousel" aria-label={t.projects} data-current-slide={selected + 1}
      onKeyDown={event => {
        // From a photo, the arrow keys move the strip (mirrored in Arabic), like the arrows on screen.
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const box = event.currentTarget;
        const next = (event.key === "ArrowRight") === (locale !== "ar");
        if (next) api?.scrollNext(); else api?.scrollPrev();
        const target = (selected + (next ? 1 : -1) + strip.length) % strip.length;
        requestAnimationFrame(() => box.querySelectorAll<HTMLButtonElement>(".project-tile")[target]?.focus({ preventScroll: true }));
      }}>
      <div className="carousel-viewport" ref={viewport}><div className="carousel-track">{strip.map((p, index) => <div className={`project-slide${selected === index ? " is-selected" : ""}`} key={p.id}><button type="button" className="project-tile" onClick={() => { if (selected === index) setGalleryIndex(index); else api?.scrollTo(index); }} aria-label={`${t.zoom} : ${p.title[locale]}`}><Photo src={p.image} alt={p.title[locale]} /><span className="project-caption">{p.title[locale]}<Expand size={20} /></span></button></div>)}</div></div>
      <button className="carousel-arrow prev icon-button" type="button" aria-label={t.previous} onClick={() => api?.scrollPrev()}><ArrowLeft size={24} className="directional-icon" /></button>
      <button className="carousel-arrow next icon-button" type="button" aria-label={t.next} onClick={() => api?.scrollNext()}><ArrowRight size={24} className="directional-icon" /></button>
    </div>
    <div className="carousel-meter" aria-hidden="true" style={{ "--progress": (selected + 1) / strip.length } as React.CSSProperties}><bdi dir="ltr">{`${selected + 1} / ${strip.length}`}</bdi><span className="meter-line" /></div>
    <GalleryDialog locale={locale} images={strip.map(p => ({ image: p.image, title: p.title[locale] }))} index={galleryIndex} onIndexChange={setGalleryIndex} />
  </>;
}

// The Photos page: a mosaic. The first photo leads at double size and the landscape photos take two columns. Two
// choices (which range, which finish) re-flow the tiles, with a view transition where the browser has one.
type PhotoView = "all" | Inspiration["range"];
type Finish = Inspiration["category"];
export function GalleryGrid({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const id = useId();
  const [view, setView] = useState<PhotoView>("all");
  const [finish, setFinish] = useState<Finish | null>(null);
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const shown = inspirations.filter(photo => (view === "all" || photo.range === view) && (!finish || photo.category === finish));
  const lead = shown.findIndex(photo => !photo.wide);
  const change = (apply: () => void) => {
    setGalleryIndex(null);
    const page = document as Document & { startViewTransition?: (update: () => void) => unknown };
    if (page.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) page.startViewTransition(() => flushSync(apply));
    else apply();
  };
  // One choice per range that has photos (EXTRA, EOLE and ELAN joined on 18 December 2026); the finish choice only where
  // the chosen range comes in black and white.
  const ranges: Inspiration["range"][] = ["eden", "eclat", "extra", "eole", "elan", "eclipse"];
  const views: [PhotoView, string][] = [["all", t.all], ...ranges.filter(range => inspirations.some(photo => photo.range === range)).map(range => [range, range.toUpperCase()] as [PhotoView, string])];
  const finishes: [Finish, string][] = [["noir", t.black], ["blanc", t.white]];
  const finishable = inspirations.some(photo => (view === "all" || photo.range === view) && photo.category === "blanc") && inspirations.some(photo => (view === "all" || photo.range === view) && photo.category === "noir");
  return <>
    <div className="mosaic-bar">
      <fieldset className="segmented mosaic-views" style={{ "--index": views.findIndex(([key]) => key === view), "--count": views.length } as React.CSSProperties}>
        <legend className="sr-only">{t.rangesNav}</legend>
        <div className="segmented-track"><SegmentedThumb index={views.findIndex(([key]) => key === view)} />{views.map(([key, label]) => <label key={key} className={view === key ? "active" : undefined}><input type="radio" name={`${id}-view`} value={key} checked={view === key} onChange={() => change(() => { setView(key); if (finish && !inspirations.some(photo => (key === "all" || photo.range === key) && photo.category === finish)) setFinish(null); })} /><span>{label}</span></label>)}</div>
      </fieldset>
      {finishable && <div className="mosaic-finish" role="group" aria-label={t.finish}>{finishes.map(([key, label]) => <button key={key} type="button" className={`finish-dot ${key}`} aria-pressed={finish === key} onClick={() => change(() => setFinish(finish === key ? null : key))}><span aria-hidden="true" />{label}</button>)}</div>}
      <bdi className="mosaic-count" dir="ltr" aria-hidden="true">{`${shown.length} / ${inspirations.length}`}</bdi>
      <p className="sr-only" aria-live="polite">{`${shown.length} ${t.nav[3]}`}</p>
    </div>
    <div className="mosaic-wrap"><div className="gallery-grid mosaic">{shown.map((p, index) => <button type="button" className={`project-tile${p.wide ? " wide" : ""}${index === lead ? " lead" : ""}`} style={{ viewTransitionName: `tile-${p.id}` } as React.CSSProperties} key={p.id} aria-label={`${t.zoom} : ${p.title[locale]}`} onClick={() => setGalleryIndex(index)}><Photo src={p.image} alt={p.title[locale]} sizes={index === lead || p.wide ? "(max-width: 640px) 100vw, 50vw" : "(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 25vw"} /><span className="project-caption">{p.title[locale]}<Expand size={20} /></span></button>)}</div></div>
    <GalleryDialog locale={locale} images={shown.map(p => ({ image: p.image, title: p.title[locale] }))} index={galleryIndex} onIndexChange={setGalleryIndex} />
  </>;
}
