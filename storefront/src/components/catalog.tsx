"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Calculator, ChevronLeft, ChevronRight, Download, Expand, ExternalLink, Factory, FileText, Image as ImageIcon, MessagesSquare, Phone, PlayCircle, Printer, Rotate3d, ShieldCheck } from "lucide-react";
import { colon, company, connectionKind, facebookUrl, familyById, installationGuides, installationKind, isRtl, messages, paintName, type CatalogProduct, type Locale, type Paint } from "@/lib/content";
import { centresText, dimensionsText, tubeGroups, variantLabel } from "@/lib/products";
import { radiatorPose } from "@/lib/radiator-model";
import { centimetres, sizeText, weightText } from "@/lib/sizing";
import { setLinePaint } from "@/lib/basket";
import { Photo } from "./media";
import { GalleryDialog } from "./galleries";
import { QuoteLink } from "./site-shell";
import { SpecTable } from "./spec-table";
import { useCatalog } from "./catalog-context";
import { RangeNav } from "./range-nav";
import { EdenLineup, TechDrawing } from "./tech-drawing";
import { AddToQuote } from "./basket";
import { keep, markSeen, remember, SegmentedThumb } from "./motion";
import { RadiatorMark } from "./radiator-mark";
import { Radiator3D } from "./radiator-3d";
import { brush, choosePaint, PaintDots, PaintedPhoto, rememberedPaint, usePaint } from "./paint";
import { photosIn, sceneOf } from "@/lib/scenes";

// The two figures a visitor compares first, read from the catalogue: heights, then heat (element power for ECLAT).
export function quickFacts(product: CatalogProduct, locale: Locale) {
  const span = (values: number[], unit: string) => {
    const list = values.filter(value => value > 0);
    if (!list.length) return null;
    const low = Math.min(...list), high = Math.max(...list);
    const show = (value: number) => unit === "cm" ? centimetres(value, locale) : `${value}`;
    return low === high ? `${show(low)} ${unit}` : `${show(low)} – ${show(high)} ${unit}`;
  };
  const heat = product.variants.map(variant => product.category === "eclat" ? variant.resistance ?? 0 : variant.thermalPower);
  // EOLE and ELAN carry weight, not heat: their figure is the load.
  if (product.category === "eole" || product.category === "elan") return [span(product.variants.map(variant => variant.dimensions[0]), "cm"), span(product.variants.map(variant => variant.totalLoad ?? 0), "kg")].filter(Boolean).join(" · ");
  return [span(product.variants.map(variant => variant.dimensions[0]), "cm"), span(heat, "W")].filter(Boolean).join(" · ");
}

export function CatalogCard({ locale, product, level = "h2", drawn = false }: { locale: Locale; product: CatalogProduct; level?: "h2" | "h3"; drawn?: boolean }) {
  const t = messages[locale];
  const Heading = level;
  const facts = product.category === "bundle" ? "" : quickFacts(product, locale);
  // Drawn when the « À l'échelle » view asks for it, and always for an article EDDFA has not photographed yet (EDEN 150).
  const drawable = product.variants.find(variant => variant.dimensions[0] > 0 && variant.dimensions[1] > 0);
  const sized = drawn || !product.image ? drawable : undefined;
  // Where the article comes in several colours, two dots on its photo repaint the radiator in it (the user, 22 December 2026).
  const paints = sized ? [] : sceneOf(product.image)?.scene.paints ?? [];
  const [paint, setPaint] = usePaint(product.image);
  const [near, setNear] = useState(false);
  // Elsewhere, where the article has a second portrait photo, pointing at the card shows it; on touch screens two dots do it.
  const second = sized || paints.length > 1 ? undefined : product.gallery.find(image => image !== product.image && !image.includes("-wide"));
  const [flipped, setFlipped] = useState(false);
  // The two figures a visitor compares first (heights, heat) sit under the name, in the card's own text.
  return <article className="catalog-item"><div className="card-top"><Link href={`/${locale}/produits/${product.handle}`} className={`catalog-photo${sized ? " drawn" : ""}${second && flipped ? " show-second" : ""}`} tabIndex={-1} aria-hidden="true">{sized ? <TechDrawing locale={locale} product={product} variant={sized} kind={connectionKind(product)} /> : product.image ? <PaintedPhoto src={product.image} alt="" paint={paint} warm={near} /> : null}{second && <Photo src={second} alt="" className="card-second" />}</Link>{second && <button type="button" className="card-flip" aria-pressed={flipped} aria-label={`${t.otherPhoto} · ${product.title[locale]}`} onClick={() => setFlipped(value => !value)}><span /><span /></button>}<PaintDots locale={locale} paints={paints} value={paint} onNear={() => setNear(true)} onPick={next => { setPaint(next); choosePaint(next); }} className="card-paints" /></div><div className="catalog-item-caption"><div><span className="eyebrow">{t[product.category]}</span><Heading><Link href={`/${locale}/produits/${product.handle}`}><bdi>{product.title[locale]}</bdi></Link></Heading>{facts && <span className="catalog-quick" dir="ltr">{facts}</span>}</div><ChevronRight className="directional-icon card-arrow" size={22} aria-hidden="true" /></div></article>;
}

// The articles of a range, as photos or drawn at one scale, so their sizes can be compared at a glance.
export function ArticleGrid({ locale, items, scale }: { locale: Locale; items: CatalogProduct[]; scale: boolean }) {
  const t = messages[locale];
  const id = useId();
  const [view, setView] = useState<"photo" | "scale">("photo");
  const views = [["photo", t.nav[3]], ["scale", t.toScale]] as const;
  return <>
    {scale && <fieldset className="segmented view-switch" style={{ "--index": view === "photo" ? 0 : 1, "--count": views.length } as React.CSSProperties}>
      <legend className="sr-only">{t.viewLabel}</legend>
      <div className="segmented-track"><SegmentedThumb index={view === "photo" ? 0 : 1} />{views.map(([key, label]) => <label key={key} className={view === key ? "active" : undefined}><input type="radio" name={`${id}-view`} value={key} checked={view === key} onChange={() => setView(key)} /><span>{label}</span></label>)}</div>
    </fieldset>}
    {view === "scale" && items.every(product => product.category === "eden")
      ? <EdenLineup locale={locale} products={items} />
      : <div className="catalog-grid">{items.map(product => <CatalogCard key={product.id} locale={locale} product={product} level="h3" drawn={view === "scale"} />)}</div>}
    {scale && view === "scale" && !items.every(product => product.category === "eden") && <p className="specification-note scale-note">{t.drawingNote}</p>}
  </>;
}

function InstallationVideo({ src, title }: { src: string; title: string }) {
  const youtube = src.match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)([\w-]{11})/);
  return youtube
    ? <iframe src={`https://www.youtube-nocookie.com/embed/${youtube[1]}`} title={title} loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
    : <video src={src} controls preload="none" playsInline title={title} />;
}

type DetailTab = { key: string; label: string; content: React.ReactNode };

// Technical sheet, installation and video as tabs instead of stacked sections; the gold bar glides to the open tab.
function DetailTabs({ locale, tabs }: { locale: Locale; tabs: DetailTab[] }) {
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const [bar, setBar] = useState<{ left: number; width: number } | null>(null);
  useEffect(() => {
    const measure = () => { const node = buttons.current[active]; if (node) setBar({ left: node.offsetLeft, width: node.offsetWidth }); };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [active]);
  const select = (index: number) => { const next = (index + tabs.length) % tabs.length; setActive(next); buttons.current[next]?.focus(); };
  const forward = isRtl(locale) ? "ArrowLeft" : "ArrowRight";
  const back = isRtl(locale) ? "ArrowRight" : "ArrowLeft";
  return <div className="detail-tabs-block">
    <div className="detail-tabs" role="tablist">
      {tabs.map((tab, index) => <button key={tab.key} ref={element => { buttons.current[index] = element; }} type="button" role="tab" id={`tab-${tab.key}`} aria-selected={active === index} aria-controls={`panel-${tab.key}`} tabIndex={active === index ? 0 : -1} onClick={() => setActive(index)}
        onKeyDown={event => { if (event.key === forward) { event.preventDefault(); select(index + 1); } if (event.key === back) { event.preventDefault(); select(index - 1); } }}>{tab.label}</button>)}
      {bar && <span className="tab-bar" aria-hidden="true" style={{ transform: `translateX(${bar.left}px)`, width: bar.width }} />}
    </div>
    {tabs.map((tab, index) => <div key={tab.key} role="tabpanel" id={`panel-${tab.key}`} aria-labelledby={`tab-${tab.key}`} hidden={active !== index} className={`tab-panel panel-${tab.key}`}>{tab.content}</div>)}
  </div>;
}

// The article page, straight to the point: gallery and the essentials side by side, then the sheet, the installation
// and the video in tabs, then the other models of the range.
export function ProductDetail({ locale, product }: { locale: Locale; product: CatalogProduct }) {
  const t = messages[locale];
  const catalog = useCatalog();
  const family = familyById(product.category);
  const [photo, setPhoto] = useState(0);
  // Pose to pose: the next photo comes in from the side it is on (the arrows, a swipe or a thumbnail), not in a cut.
  const [turn, setTurn] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [variantId, setVariantId] = useState(product.variants[0]?.id ?? "");
  // The colour shown, and the same radiator in 3D (the user, 22 December 2026): the photos cannot show the size a visitor
  // picks, the 3D view can. Picking a size opens it and the radiator widens. Picking a colour paints the radiator where it is,
  // in the 3D view or in the photo: the rooms are the same photo in every colour. EDDFA's own studio photos show one colour
  // each, so the gallery keeps those of the colour picked; from one of them, the paint runs in the article's first room.
  const paints = Object.keys(product.colors ?? {}) as Paint[];
  const [paint, setPaint] = useState<Paint>(() => sceneOf(product.gallery[0])?.paint ?? paints[0] ?? "blanc");
  const [solid, setSolid] = useState(false);
  const [opened, setOpened] = useState(false);
  const [flat, setFlat] = useState(false);
  const [near, setNear] = useState(false);
  const gallery = photosIn(product.gallery, paints.length > 1 ? paint : null), photos = gallery.length;
  const step = (by: number) => { setTurn(by); setPhoto(index => (index + by + photos) % photos); };
  const showPhoto = (index: number) => { setSolid(false); if (index === photo) return; setTurn(index > photo ? 1 : -1); setPhoto(index); };
  const showSolid = () => { setOpened(true); setSolid(true); };
  const pickPaint = (next: Paint) => {
    if (next === paint) return;
    setPaint(next);
    choosePaint(next);
    if (!sceneOf(gallery[photo])) { setTurn(-1); setPhoto(0); }
  };
  useEffect(() => { const timer = window.setTimeout(() => setNear(true), 1400); return () => window.clearTimeout(timer); }, [product.id]);
  // Frequency of use: the models seen during the visit open their ranges on the quote page.
  useEffect(() => { markSeen(product.id); }, [product.id]);
  // The colour chosen in the guide or on another article during the visit is already picked here, with its photos.
  useEffect(() => { const saved = rememberedPaint(Object.keys(product.colors ?? {}) as Paint[]); if (saved) setPaint(saved); }, [product]);
  // Swipe between photos on touch screens; a mostly vertical move is left to the page scroll.
  const touch = useRef<{ x: number; y: number } | null>(null);
  // Once « Ajouter au devis » has scrolled away above, the article follows at the foot of the screen on computers, with
  // its photo, its name and the version chosen (like the buying bar of Rayda's site; the user, 18 December 2026, night).
  // Phones and tablets never show it (CSS): nothing floats over the page there.
  const actionsBox = useRef<HTMLDivElement>(null);
  const [follow, setFollow] = useState(false);
  useEffect(() => {
    // Read on every scroll (one reading per frame): a jump straight past the button (the End key, a long fling) counts
    // too, which an intersection observer misses when the button never crosses the screen.
    let frame = 0;
    // It steps aside once the footer comes up, so the page's last lines stay clear.
    const read = () => {
      frame = 0;
      const box = actionsBox.current, footer = document.querySelector(".site-footer");
      setFollow(Boolean(box) && box!.getBoundingClientRect().bottom < 0 && (!footer || footer.getBoundingClientRect().top > window.innerHeight - 24));
    };
    const queue = () => { if (!frame) frame = window.requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => { window.removeEventListener("scroll", queue); window.removeEventListener("resize", queue); window.cancelAnimationFrame(frame); };
  }, [product.id]);
  const variant = product.variants.find(v => v.id === variantId) ?? product.variants[0];
  const models = family ? catalog.filter(item => item.category === product.category) : [];
  const pose = variant && !flat ? radiatorPose(product, variant, paint) : null;
  const pickVersion = (id: string) => { setVariantId(id); if (pose) showSolid(); };
  const addPaint = () => { if (paints.length > 1 && variant) setLinePaint(`v:${variant.id}`, paint); };
  const breadcrumbs = <nav className="breadcrumbs" aria-label={t.breadcrumbs}>
    <Link href={`/${locale}`}>{t.nav[0]}</Link><ChevronRight size={14} className="directional-icon" /><Link href={`/${locale}/produits`}>{t.nav[2]}</Link>
    {family && <><ChevronRight size={14} className="directional-icon" /><Link href={`/${locale}/produits/${family.id}`}><bdi>{family.name}</bdi></Link></>}
    <ChevronRight size={14} className="directional-icon" /><span aria-current="page"><bdi>{product.title[locale]}</bdi></span>
  </nav>;
  const crumbRow = <div className={`crumb-row detail-crumbs${family && models.length > 1 ? " has-aside" : ""}`}>{breadcrumbs}
    {family && models.length > 1 && <RangeNav label={`${t.modelsNav} ${family.name}`} links={models.map(item => ({ href: `/${locale}/produits/${item.handle}`, label: item.title[locale], current: item.id === product.id }))} />}</div>;
  if (!variant) return <section className="product-detail section plate"><div className="container">{crumbRow}<h1>{product.title[locale]}</h1><p>{product.description[locale]}</p><QuoteLink locale={locale} query={`?ref=${product.id}`}>{t.quote}</QuoteLink></div></section>;
  // The key values of the chosen version; the full sheet sits in the first tab.
  const towel = product.category === "eden" || product.category === "eclat";
  const chips = [
    ...(variant.dimensions[0] > 0 ? [[variant.dimensions.every(value => value > 0) && towel ? t.dimensions : t.dimensionsPlain, dimensionsText(variant, locale)]] : []),
    ...(variant.centres !== undefined ? [[t.centres, centresText(variant.centres, locale)]] : []),
    ...(variant.resistance !== undefined ? [[t.resistance, `${variant.resistance} W`]] : []),
    ...(variant.thermalPower > 0 ? [[t.thermalPower, `${variant.thermalPower} W`]] : []),
    ...(variant.weight !== undefined ? [[t.weight, weightText(variant.weight, locale)]] : []),
    ...(variant.elements !== undefined ? [[t.elements, `${variant.elements}`]] : []),
    ...(variant.totalLoad !== undefined ? [[t.totalLoad, `${variant.totalLoad} kg`]] : []),
  ];
  const towelRadiator = towel || product.category === "extra";
  const assurances = [
    { icon: Factory, text: t.assurances[0] },
    ...(towelRadiator ? [{ icon: ShieldCheck, text: t.assurances[1] }] : []),
    { icon: MessagesSquare, text: t.assurances[2] },
  ];
  const kind = installationKind(product);
  const guide = kind ? installationGuides[kind] : null;
  const related = catalog.filter(item => item.category === product.category && item.id !== product.id);
  const sheetRows = product.variants.filter(item => item.dimensions[0] > 0).map(item => ({ product, variant: item }));
  const tubes = tubeGroups(variant, product).reduce((sum, count) => sum + count, 0);
  const steps = product.steps ?? guide?.steps;
  const advice = product.advice ?? guide?.advice;
  // An article EDDFA has not photographed yet (EDEN 150) shows its drawing in place of the photos.
  const drawable = variant.dimensions[0] > 0 && variant.dimensions[1] > 0;
  const tabs: DetailTab[] = [
    ...(product.category !== "bundle" && sheetRows.length ? [{ key: "fiche", label: t.technicalSheet, content: <div className="sheet-grid">
      {towelRadiator && drawable && <figure className="tech-figure"><TechDrawing locale={locale} product={product} variant={variant} kind={connectionKind(product)} />
        <figcaption><span className="drawing-version" dir="ltr">{variantLabel(variant, locale)}</span><span>H · {t.height}</span><span>L · {t.width}</span>{connectionKind(product) === "hydraulic" && variant.centres !== undefined && <span>E · {t.centres}</span>}<small>{t.drawingNote}</small></figcaption></figure>}
      <div className="sheet-copy">
        {towelRadiator && <p>{product.category === "extra" ? t.constructionFlat : t.construction}{product.category !== "extra" && (product.tubes !== undefined || variant.tubeGroups) ? ` ${t.tubes}${colon(locale)}${tubes}.` : ""}</p>}
        <SpecTable locale={locale} rows={sheetRows} caption={`${t.technicalSheet} · ${product.title[locale]}`} selected={variant.id} onSelect={setVariantId} />
        {product.specs && product.specs.length > 0 && <dl className="spec-list">{product.specs.map(item => <div key={item.label.fr}><dt>{item.label[locale]}</dt><dd><bdi>{item.value[locale]}</bdi></dd></div>)}</dl>}
        <p className="specification-note">{t.productNote}</p>
        {product.id === "eden-100" && <a className="text-link" href="/eddfa/certificat-veritas-en442.pdf" target="_blank" rel="noopener noreferrer"><FileText size={17} /><span>{t.certificate} · {t.certificateLink}</span></a>}
        {product.documents && product.documents.length > 0 && <div className="document-list"><h3>{t.documents}</h3><ul>{product.documents.map(item => <li key={item.href}><a className="document-link" href={item.href} target="_blank" rel="noopener noreferrer"><FileText size={20} aria-hidden="true" /><span><bdi>{item.label[locale]}</bdi><small>{t.pdf}</small></span><Download size={17} aria-hidden="true" /></a></li>)}</ul></div>}
      </div>
    </div> }] : []),
    ...(steps || product.installation[locale] ? [{ key: "installation", label: t.installation, content: <>
      {product.installation[locale] && <p>{product.installation[locale]}</p>}
      {steps && <ol className="install-steps">{steps.map(item => <li key={item.title.fr}><h3>{item.title[locale]}</h3><p>{item.text[locale]}</p></li>)}</ol>}
      <p className="specification-note">{advice ? `${advice[locale]} ` : ""}{t.installNotice}</p>
    </> }, { key: "video", label: t.videoTitle, content: product.installationVideo
      ? <div className="video-frame"><InstallationVideo src={product.installationVideo} title={`${t.videoTitle} · ${product.title[locale]}`} /></div>
      // ECLAT's installation video is on EDDFA's Facebook page (the client's notes, 18 December 2026).
      : product.videoPage === "facebook"
        ? <div className="video-soon"><PlayCircle size={40} strokeWidth={1.5} /><p>{t.videoFacebook}</p><a className="pill-button primary" href={facebookUrl} target="_blank" rel="noopener noreferrer"><span>{t.watchVideo}</span><ExternalLink size={16} aria-hidden="true" /></a></div>
        : <div className="video-soon"><PlayCircle size={40} strokeWidth={1.5} /><p>{t.videoSoon}</p><a className="text-link light" href={`tel:${company.telephone}`}><Phone size={16} /><span dir="ltr">+216 {company.phone}</span></a></div> }] : []),
  ];
  return <>
    <section className="product-detail section plate"><div className="container">
      {crumbRow}
      <div className="product-detail-grid">
        <div className="detail-gallery">
          {photos === 0 ? <figure className="detail-drawn">{drawable && <TechDrawing locale={locale} product={product} variant={variant} kind={connectionKind(product)} />}<figcaption>{t.drawnArticle}</figcaption></figure> : <>
          <div className={`detail-stage${solid && pose ? " is-solid" : ""}`} onTouchStart={event => { touch.current = solid ? null : { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
            onTouchEnd={event => {
              const start = touch.current; touch.current = null;
              if (!start || photos < 2) return;
              const dx = event.changedTouches[0].clientX - start.x, dy = event.changedTouches[0].clientY - start.y;
              if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) step((dx < 0) === !isRtl(locale) ? 1 : -1);
            }}>
            <button type="button" className="detail-photo" aria-label={t.zoom} onClick={() => setLightbox(photo)}
              onPointerMove={event => {
                // The photo enlarges under the pointer and follows it (desktop only; phones use the full-screen view).
                if (event.pointerType !== "mouse") return;
                const box = event.currentTarget.getBoundingClientRect();
                event.currentTarget.style.setProperty("--zx", `${((event.clientX - box.left) / box.width) * 100}%`);
                event.currentTarget.style.setProperty("--zy", `${((event.clientY - box.top) / box.height) * 100}%`);
              }}><span key={photo} className={`stage-slide${turn > 0 ? " from-next" : turn < 0 ? " from-back" : ""}`}><PaintedPhoto src={gallery[photo] ?? gallery[0]} alt={product.title[locale]} paint={paint} warm={near && !solid} priority /></span><span className="zoom-icon"><Expand size={20} /></span></button>
            {opened && pose && <div className="detail-solid" hidden={!solid}><Radiator3D locale={locale} pose={pose} room margin={1.2} label={[product.title[locale], t.in3d, sizeText(variant, locale), paintName(paint, locale)].join(", ")} onFail={() => { setFlat(true); setSolid(false); }} /></div>}
            {pose && <button type="button" className="stage-switch" onClick={() => { if (solid) setSolid(false); else showSolid(); }}>{solid ? <ImageIcon size={18} aria-hidden="true" /> : <Rotate3d size={19} aria-hidden="true" />}<span>{solid ? t.seePhotos : t.see3d}</span>{!solid && <b aria-hidden="true">3D</b>}</button>}
            {(pose || sceneOf(gallery[photo])) && <PaintDots locale={locale} paints={paints} value={paint} onNear={() => setNear(true)} onPick={pickPaint} className="stage-paints" />}
            {photos > 1 && !solid && <>
              <button type="button" className="stage-arrow prev" aria-label={t.previous} onClick={() => step(-1)}><ChevronLeft size={20} className="directional-icon" /></button>
              <button type="button" className="stage-arrow next" aria-label={t.next} onClick={() => step(1)}><ChevronRight size={20} className="directional-icon" /></button>
              <span className="stage-count" aria-label={`${t.photo} ${photo + 1} ${t.of} ${photos}`}><bdi dir="ltr" aria-hidden="true">{`${photo + 1} / ${photos}`}</bdi></span>
            </>}
          </div>
          {photos > 1 && <div className="thumbnails">{gallery.map((image, index) => <button key={sceneOf(image)?.name ?? image} type="button" className={index === photo && !solid ? "active" : ""} aria-pressed={index === photo && !solid} aria-label={`${t.photo} ${index + 1} ${t.of} ${photos}`} onClick={() => showPhoto(index)}><PaintedPhoto src={image} alt="" paint={paint} sizes="100px" /></button>)}{pose && <button type="button" className={`thumb-solid${solid ? " active" : ""}`} aria-pressed={solid} aria-label={t.see3d} onClick={showSolid}><Rotate3d size={24} strokeWidth={1.6} aria-hidden="true" /><span aria-hidden="true">3D</span></button>}</div>}
          </>}
        </div>
        <div className="product-detail-copy">
          <span className="eyebrow">{family ? family.kind[locale] : t.bundle}</span><h1><bdi>{product.title[locale]}</bdi></h1><p className="detail-pitch">{product.description[locale]}</p>
          {product.variants.length > 1 && <fieldset className="version-picker"><legend>{t.variant}</legend><div className="version-options">{product.variants.map(v => <label key={v.id} className={v.id === variant.id ? "active" : undefined}><input type="radio" name="product-variant" value={v.id} checked={v.id === variant.id} onChange={() => pickVersion(v.id)} /><span dir="ltr">{variantLabel(v, locale)}</span></label>)}</div></fieldset>}
          {paints.length > 1 && <fieldset className="paint-picker"><legend>{t.resultColor}{colon(locale)}<span key={paint}>{paintName(paint, locale)}</span></legend><div className="paint-options">{paints.map(item => <label key={item} className={item === paint ? "active" : undefined}><input type="radio" name="product-paint" value={item} checked={item === paint} onChange={() => { brush(); pickPaint(item); }} /><span className={`swatch ${item}`} aria-hidden="true" /><span className="sr-only">{paintName(item, locale)}</span></label>)}</div></fieldset>}
          {product.category === "bundle" ? <div className="product-notes"><h2>{t.composition}</h2><ul>{product.bundleComponents?.map((component, index) => <li key={index}>{component.quantity} × {component.title[locale]} · <bdi>{component.version}</bdi></li>)}</ul></div>
            : chips.length > 0 && <dl className="spec-chips" key={variant.id}>{chips.map(([label, value]) => <div key={label}><dt>{label}</dt><dd dir="ltr">{value}</dd></div>)}</dl>}
          <span className="on-request">{variant.price != null ? new Intl.NumberFormat(`${locale}-TN`, { style: "currency", currency: "TND" }).format(variant.price) : t.onRequest}</span>
          <div className="detail-actions" ref={actionsBox}><AddToQuote key={variant.id} locale={locale} lineId={`v:${variant.id}`} onAdd={addPaint} /></div>
          <ul className="assurances">{assurances.map(({ icon: Icon, text }) => <li key={text}><Icon size={18} />{text}</li>)}</ul>
          <div className="detail-links">
            {sheetRows.length > 0 && <button type="button" className="text-link" onClick={() => window.print()}><Printer size={17} /><span>{t.printSheet}</span></button>}
            {family?.sizing && <Link className="text-link accent" href={`/${locale}/produits/${family.id}#choisir`}><Calculator size={17} /><span>{t.sizingLink}</span></Link>}
          </div>
        </div>
      </div>
      <GalleryDialog locale={locale} images={gallery.map(image => ({ image, title: product.title[locale] }))} index={lightbox} onIndexChange={setLightbox} paint={paint} onPaint={pickPaint} />
    </div></section>
    {tabs.length > 0 && <section className="section plate detail-tabs-section"><div className="container"><DetailTabs locale={locale} tabs={tabs} /></div></section>}
    {follow && <aside className="follow-quote" aria-label={`${t.quote} · ${product.title[locale]}`}>
      <span className="follow-photo" aria-hidden="true">{gallery[0] ? <PaintedPhoto src={gallery[0]} alt="" paint={paint} sizes="96px" /> : <RadiatorMark />}</span>
      <span className="follow-text"><strong><bdi>{product.title[locale]}</bdi></strong><small dir="ltr">{variantLabel(variant, locale)}</small></span>
      <AddToQuote key={`follow-${variant.id}`} locale={locale} lineId={`v:${variant.id}`} onAdd={addPaint} />
    </aside>}
    {related.length > 0 && <section className="section plate related-section"><div className="container">
      <div className="section-heading"><span className="eyebrow">{family ? family.kind[locale] : t.bundle}</span><h2>{t.related}</h2></div>
      <div className="catalog-grid">{related.map(item => <CatalogCard key={item.id} locale={locale} product={item} level="h3" />)}</div>
    </div></section>}
  </>;
}
