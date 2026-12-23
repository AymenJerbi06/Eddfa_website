"use client";

import { useState } from "react";
import { familyById, heroSlides, isRtl, type FamilyId, type Locale } from "@/lib/content";
import { sceneOf } from "@/lib/scenes";
import { HeroPhoto } from "./media";
import { choosePaint, PaintedHero, RadiatorTouch, shownLast, usePaint } from "./paint";

/** The top of a range's page (22 December 2026): its article in the room the first section showed it in, so « Voir la gamme EDEN »
 *  opens on the picture the visitor was looking at. Before, the aluminium film, or a film whose radiator was only close to
 *  EDDFA's. Where the range comes in two colours, the radiator itself is what the visitor touches, as in the first section; the
 *  colour it takes is given to the articles below. */
export function RangeRoom({ locale, family }: { locale: Locale; family: FamilyId }) {
  const slide = heroSlides.find(item => item.family === family) ?? heroSlides[0], rtl = isRtl(locale);
  const pictures = { wide: rtl && slide.wideRtl ? slide.wideRtl : slide.wide, tall: rtl && slide.tallRtl ? slide.tallRtl : slide.tall };
  const several = (sceneOf(slide.wide)?.scene.paints ?? []).length > 1;
  const [paint, setPaint] = usePaint(slide.wide, shownLast.get(family));
  const [near, setNear] = useState(false);
  return <>
    <div className={`banner-room${slide.keepText ? " keep-text" : ""}`} data-room="" aria-hidden="true">
      {several ? <PaintedHero {...pictures} paint={paint} warm={near} priority className="banner-photo" /> : <HeroPhoto {...pictures} className="banner-photo" />}
    </div>
    {several && <RadiatorTouch locale={locale} range={familyById(family)?.name ?? ""} pictures={slide} photo=".banner-room img:not(.is-other)" value={paint} onNear={() => setNear(true)} onPick={next => { setPaint(next); choosePaint(next, true); }} />}
  </>;
}
