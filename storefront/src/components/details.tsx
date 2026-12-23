"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { asset, messages, type Locale } from "@/lib/content";
import { Lines } from "./lines";
import { choosePaint, PaintDots, PaintedPhoto, usePaint } from "./paint";

// « Regardez de près. »: the EDEN 80 up close, with the five points EDDFA wrote for it (the client's notes, 18 December
// 2026), each on the part it speaks of: the aluminium collector (structure protégée), the tubes (adaptation aux
// besoins), the valve (très économique), the towel (simple et pratique) and a tube's joint (conception guidée par le
// design). Each point (on the photo, or in the list beside it) opens EDDFA's words. Once the visitor picks a point, the
// photo moves in on it, and the points move with the photo (picking the same one again steps back); pointing at a line of the list lights its point, and the
// other way round. On phones the list gives way to one card right under the photo: a tap on a point shows its words
// there, in view, and the arrows walk through the five points. The photo is not mirrored in Arabic, so the points keep
// their place on it.
// Since the afternoon of 22 December 2026 the photo shows EDDFA's exact radiator, sharp enough to move in for good, and it takes
// the visitor's colour like every other photo. A point's place is given on the picture itself (0 to 1 from its top left
// corner); the stylesheet works out where that falls in the frame, whatever its shape on this screen.
const ZOOM = 1.45;
const places = [{ x: 0.72, y: 0.3 }, { x: 0.3, y: 0.625 }, { x: 0.735, y: 0.858 }, { x: 0.2, y: 0.28 }, { x: 0.625, y: 0.556 }];
const picture = asset("scene-eden-80-pres-noir");

export function DetailSpots({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const [active, setActive] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  const [tap, setTap] = useState(0);
  // On a phone, a tap on a point of the photo brings its card fully into view if it is not already (the smallest move
  // that shows it); the arrows inside the card are already in view and move nothing.
  useEffect(() => {
    if (!tap) return;
    const box = card.current;
    if (!box || getComputedStyle(box).display === "none") return;
    const rect = box.getBoundingClientRect();
    if (rect.bottom > window.innerHeight - 8 || rect.top < 0) box.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [tap]);
  const [hover, setHover] = useState<number | null>(null);
  const [near, setNear] = useState(false);
  const spots = t.detailPoints.map((point, index) => ({ ...places[index], title: point.title, text: point.text,
    link: index === 1 ? { href: `/${locale}#trouver`, label: t.sizingNav } : undefined }));
  const focus = spots[active];
  const [paint, setPaint] = usePaint(picture);
  const [wet, setWet] = useState(false);
  const pick = (index: number) => { setActive(index); setNear(current => index !== active || !current); };
  const step = (by: number) => pick((active + by + spots.length) % spots.length);
  return <section className="section band details-section"><div className="container details-grid">
    <div className="details-head"><h2 className="title"><Lines text={t.detailsTitle} /></h2><p className="details-lead">{t.detailsText}</p></div>
    <figure className={`details-photo${near ? " near" : ""}`} style={{ "--fx": focus.x, "--fy": focus.y, "--zoom": near ? ZOOM : 1 } as React.CSSProperties}>
      <PaintedPhoto src={picture} alt={t.detailAlt} paint={paint} warm={wet} sizes="(max-width: 921px) 130vw, 66vw" />
      {spots.map((spot, index) => <button key={spot.title} type="button" className={`spot${index === active ? " active" : ""}${index === hover ? " hover" : ""}`} style={{ "--x": spot.x, "--y": spot.y } as React.CSSProperties} aria-label={`${index + 1}. ${spot.title}`} aria-pressed={index === active}
        onClick={() => { pick(index); setTap(count => count + 1); }} onPointerEnter={() => setHover(index)} onPointerLeave={() => setHover(null)}><span>{index + 1}</span></button>)}
      <PaintDots locale={locale} paints={["blanc", "noir"]} value={paint} onNear={() => setWet(true)} onPick={next => { setPaint(next); choosePaint(next); }} className="detail-paints" />
    </figure>
    <div ref={card} className="details-card" aria-live="polite">
      <div className="details-card-head"><span className="spot-n" aria-hidden="true">{active + 1}</span><strong>{focus.title}</strong></div>
      <div className="details-card-body" key={active}><p>{focus.text}</p>{focus.link && <Link className="text-link light" href={focus.link.href}><span>{focus.link.label}</span><ChevronRight size={16} className="directional-icon" /></Link>}</div>
      <div className="details-card-nav">
        <button type="button" className="icon-button" aria-label={t.previous} onClick={() => step(-1)}><ChevronLeft size={20} className="directional-icon" /></button>
        <span dir="ltr" aria-hidden="true">{active + 1} / {spots.length}</span>
        <button type="button" className="icon-button" aria-label={t.next} onClick={() => step(1)}><ChevronRight size={20} className="directional-icon" /></button>
      </div>
    </div>
    <div className="details-copy">
      <ol className="spot-list" onPointerLeave={() => setHover(null)}>{spots.map((spot, index) => <li key={spot.title} className={`${index === active ? "active" : ""}${index === hover ? " hover" : ""}`.trim() || undefined} onPointerEnter={() => setHover(index)}>
        <button type="button" aria-expanded={index === active} onClick={() => pick(index)} onFocus={() => setHover(index)} onBlur={() => setHover(null)}><span className="spot-n" aria-hidden="true">{index + 1}</span><strong>{spot.title}</strong></button>
        {index === active && <div className="spot-body"><p>{spot.text}</p>{spot.link && <Link className="text-link light" href={spot.link.href}><span>{spot.link.label}</span><ChevronRight size={16} className="directional-icon" /></Link>}</div>}
      </li>)}</ol>
    </div>
  </div></section>;
}
