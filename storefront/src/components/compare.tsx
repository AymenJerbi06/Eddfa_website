"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { asset, isRtl, messages, type Locale } from "@/lib/content";
import { Photo } from "./media";
import { choosePaint, PaintDots, PaintedPhoto, usePaint } from "./paint";
import { Lines } from "./lines";
import { Emblem } from "./emblem";

// « Le même mur. Avec un EDEN 80. »: the same bathroom without a towel radiator and with the black EDEN 80, one over
// the other, and a handle the visitor drags (or moves with the arrow keys) to compare. Since the client's notes of
// 18 December 2026 the two pictures differ in mood too: with the radiator the room is lighter and warmer, without it
// cold and without atmosphere (graded from the same two pictures, see ASSET-PROVENANCE.md). When it first comes into view,
// the handle shows once how it moves; visitors who ask for reduced motion get it still.
const after = asset("scene-eden-80-chaud-noir");
const clamp = (value: number) => Math.min(100, Math.max(0, value));

export function BeforeAfter({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const rtl = isRtl(locale);
  const frame = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(50);
  const [hint, setHint] = useState(false);
  const touched = useRef(false);
  const dragging = useRef(false);
  // The radiator on this wall comes in its two colours as well.
  const [paint, setPaint] = usePaint(after);
  const [near, setNear] = useState(false);

  // One gentle sweep the first time the comparison is seen, so it is clear that it moves.
  useEffect(() => {
    const element = frame.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting && entry.intersectionRatio > 0.55) || touched.current) return;
      observer.disconnect();
      setHint(true);
    }, { threshold: [0, 0.6] });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fromPointer = (clientX: number) => {
    const box = frame.current?.getBoundingClientRect();
    if (!box) return;
    const share = ((clientX - box.left) / box.width) * 100;
    setPosition(clamp(rtl ? 100 - share : share));
  };
  const stop = () => { touched.current = true; setHint(false); };
  // Staging: a colour is picked, so the handle steps aside and the whole radiator is seen taking it.
  const glide = (to: number) => { frame.current?.setAttribute("data-glide", ""); setPosition(to); window.setTimeout(() => frame.current?.removeAttribute("data-glide"), 700); };

  return <section className="section plate compare-section"><Emblem side="start" edge="bottom" /><div className="container">
    <div className="section-intro"><h2 className="title"><Lines text={t.sameWallTitle} /></h2><p>{t.sameWallText}</p></div>
    <div ref={frame} className={`compare${hint ? " hinting" : ""}`} style={{ "--position": `${position}%`, "--at": position } as React.CSSProperties}
      onAnimationEnd={() => setHint(false)}
      onPointerDown={event => {
        // A mouse can grab anywhere; a finger has to take the handle, so the page still scrolls under it.
        const handle = (event.target as HTMLElement).closest(".compare-handle");
        if ((event.target as HTMLElement).closest(".paint-dots") || (event.pointerType !== "mouse" && !handle)) return;
        stop();
        dragging.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        fromPointer(event.clientX);
      }}
      onPointerMove={event => { if (dragging.current) fromPointer(event.clientX); }}
      onPointerUp={() => { dragging.current = false; }}
      onPointerCancel={() => { dragging.current = false; }}>
      <div className="compare-after"><PaintedPhoto src={after} alt={t.afterAlt} paint={paint} warm={near} sizes="(max-width: 921px) 100vw, 1200px" /></div>
      <div className="compare-before"><Photo src={asset("scene-eden-80-before-froid")} alt={t.beforeAlt} sizes="(max-width: 921px) 100vw, 1200px" /></div>
      <span className="compare-label before" aria-hidden="true">{t.beforeLabel}</span>
      <span className="compare-label after" aria-hidden="true"><bdi>{t.afterLabel}</bdi></span>
      <span className="compare-line" aria-hidden="true"><span className="compare-handle"><ChevronLeft size={18} /><ChevronRight size={18} /></span></span>
      <PaintDots locale={locale} paints={["blanc", "noir"]} value={paint} onNear={() => setNear(true)} onPick={next => { stop(); setPaint(next); choosePaint(next); if (position > 34) glide(24); }} className="compare-paints" />
      <input className="compare-range" type="range" min={0} max={100} step={1} value={Math.round(position)} aria-label={t.sameWallSlider} aria-valuetext={`${Math.round(position)} %`}
        onChange={event => { stop(); setPosition(Number(event.target.value)); }} />
    </div>
  </div></section>;
}
