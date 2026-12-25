"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronRight, X } from "lucide-react";
import { connectionKind, isRtl, messages, type CatalogProduct, type Locale, type Paint } from "@/lib/content";
import { setLinePaint } from "@/lib/basket";
import { sceneOf } from "@/lib/scenes";
import { centresText, dimensionsText, variantLabel } from "@/lib/products";
import { TechDrawing } from "./tech-drawing";
import { Photo } from "./media";
import { AddToQuote } from "./basket";
import { quickFacts } from "./catalog";
import { choosePaint, PaintDots, PaintedPhoto, rememberedPaint, usePaint } from "./paint";

// A range card that answers the pointer: a soft light follows it over the card (like the light along the aluminium
// tubes), and pointing at a model's chip shows that model in the card's picture, with its sizes and power, before the
// visitor opens it. On touch screens the chips open the quick view directly.
const PreviewContext = createContext<((product: CatalogProduct | null) => void) | null>(null);
const ShownContext = createContext<{ product: CatalogProduct | null; on: boolean }>({ product: null, on: false });

export function RangeCardShell({ className, children }: { className: string; children: ReactNode }) {
  const [shown, setShown] = useState<{ product: CatalogProduct | null; on: boolean }>({ product: null, on: false });
  const preview = (product: CatalogProduct | null) => setShown(current => product ? { product, on: true } : { ...current, on: false });
  return <PreviewContext.Provider value={preview}><ShownContext.Provider value={shown}>
    <article className={className} onPointerMove={event => {
      if (event.pointerType !== "mouse") return;
      const box = event.currentTarget.getBoundingClientRect();
      event.currentTarget.style.setProperty("--lx", `${event.clientX - box.left}px`);
      event.currentTarget.style.setProperty("--ly", `${event.clientY - box.top}px`);
    }}>{children}</article>
  </ShownContext.Provider></PreviewContext.Provider>;
}

// The range's own room on its card, and the colours it is sold in: a tap paints the radiator there (the user, 22 December 2026).
export function RangePhoto({ locale, href, src, sizes }: { locale: Locale; href: string; src: string; sizes: string }) {
  const room = sceneOf(src);
  const [paint, setPaint] = usePaint(src);
  const [near, setNear] = useState(false);
  return <div className="card-top">
    <Link className="range-card-photo" href={href} tabIndex={-1} aria-hidden="true"><PaintedPhoto src={src} alt="" paint={paint} warm={near} sizes={sizes} /><RangePreview locale={locale} /></Link>
    <PaintDots locale={locale} paints={room?.scene.paints ?? []} value={paint} onNear={() => setNear(true)} onPick={next => { setPaint(next); choosePaint(next); }} className="card-paints" />
  </div>;
}

export function RangePreview({ locale }: { locale: Locale }) {
  const { product, on } = useContext(ShownContext);
  if (!product) return null;
  // Portrait scenes show the whole radiator in a card over the room; the facts are the ones on the model's own card.
  const facts = quickFacts(product, locale);
  const drawn = product.variants.find(variant => variant.dimensions[0] > 0 && variant.dimensions[1] > 0);
  return <span className={`range-preview${on ? " on" : ""}${product.image ? "" : " drawn"}`} aria-hidden="true">
    {product.image ? <Photo key={product.id} src={product.image} alt="" sizes="(max-width: 921px) 40vw, 240px" /> : drawn && <TechDrawing key={product.id} locale={locale} product={product} variant={drawn} kind={connectionKind(product)} />}
    <span className="range-preview-caption"><bdi>{product.title[locale]}</bdi>{facts && facts.split(" · ").map(fact => <small key={fact} dir="ltr">{fact}</small>)}</span>
  </span>;
}

// The models of a range as chips. Each one is a link to its page, and a plain click opens it right here instead: its
// photo, its versions with their sizes and power, « Ajouter au devis » and the way to the full page. The visitor keeps
// exploring without losing their place.
export function ModelChips({ locale, label, models }: { locale: Locale; label: string; models: CatalogProduct[] }) {
  const [open, setOpen] = useState<CatalogProduct | null>(null);
  const preview = useContext(PreviewContext);
  return <>
    <ul className="model-chips" aria-label={label} onPointerLeave={() => preview?.(null)}>{models.map(product => <li key={product.id}>
      <Link href={`/${locale}/produits/${product.handle}`} aria-haspopup="dialog"
        onPointerEnter={event => { if (event.pointerType === "mouse") preview?.(product); }}
        onFocus={event => { if (event.currentTarget.matches(":focus-visible")) preview?.(product); }}
        onBlur={() => preview?.(null)}
        onClick={event => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          preview?.(null);
          setOpen(product);
        }}><bdi>{product.title[locale]}</bdi></Link>
    </li>)}</ul>
    <Dialog.Root open={open !== null} onOpenChange={value => { if (!value) setOpen(null); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="quick-overlay" />
        <Dialog.Content className="quick-view" dir={isRtl(locale) ? "rtl" : "ltr"} aria-describedby={undefined} onCloseAutoFocus={() => preview?.(null)}>
          {open && <QuickView key={open.id} locale={locale} product={open} />}
          <Dialog.Close asChild><button type="button" className="quick-close icon-button" aria-label={messages[locale].close}><X size={22} /></button></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </>;
}

function QuickView({ locale, product }: { locale: Locale; product: CatalogProduct }) {
  const t = messages[locale];
  const [variantId, setVariantId] = useState(product.variants[0]?.id ?? "");
  const variant = product.variants.find(item => item.id === variantId) ?? product.variants[0];
  const powers = [[t.resistance, variant?.resistance], [t.thermalPower, variant?.thermalPower]] as const;
  // The colour picked during the visit, and its two dots on the photo.
  const picture = variant?.image ?? product.image, room = sceneOf(picture);
  const [paint, setPaint] = useState<Paint>(() => rememberedPaint(room?.scene.paints ?? []) ?? room?.paint ?? "blanc");
  const [near, setNear] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => setNear(true), 900); return () => window.clearTimeout(timer); }, []);
  // An article EDDFA has not photographed yet (EDEN 150) is shown by its drawing.
  const drawable = variant && variant.dimensions[0] > 0 && variant.dimensions[1] > 0;
  return <div className="quick-grid">
    <div className={`quick-photo${product.image ? "" : " drawn"}`}>{picture ? <><PaintedPhoto src={picture} alt={product.title[locale]} paint={paint} warm={near} sizes="(max-width: 921px) 90vw, 420px" /><PaintDots locale={locale} paints={room?.scene.paints ?? []} value={paint} onNear={() => setNear(true)} onPick={next => { setPaint(next); choosePaint(next); }} className="quick-paints" /></> : drawable && <TechDrawing locale={locale} product={product} variant={variant} kind={connectionKind(product)} />}</div>
    <div className="quick-copy">
      <Dialog.Title className="quick-title"><bdi>{product.title[locale]}</bdi></Dialog.Title>
      <p>{product.description[locale]}</p>
      {product.variants.length > 1 && <fieldset className="quick-versions"><legend>{t.variant}</legend>
        <div>{product.variants.map(item => <label key={item.id} className={item.id === variant?.id ? "active" : undefined}>
          <input type="radio" name={`quick-${product.id}`} value={item.id} checked={item.id === variant?.id} onChange={() => setVariantId(item.id)} /><span dir="ltr">{variantLabel(item, locale)}</span>
        </label>)}</div>
      </fieldset>}
      {variant && <dl className="quick-specs" key={variant.id}>
        {variant.dimensions[0] > 0 && <div><dt>{variant.dimensions.every(value => value > 0) && (product.category === "eden" || product.category === "eclat") ? t.dimensions : t.dimensionsPlain}</dt><dd dir="ltr">{dimensionsText(variant, locale)}</dd></div>}
        {variant.centres !== undefined && <div><dt>{t.centres}</dt><dd dir="ltr">{centresText(variant.centres, locale)}</dd></div>}
        {powers.map(([label, power]) => power ? <div key={label}><dt>{label}</dt><dd dir="ltr">{power} W</dd></div> : null)}
      </dl>}
      <div className="quick-actions">
        {variant && <AddToQuote locale={locale} lineId={`v:${variant.id}`} onAdd={() => { if ((room?.scene.paints.length ?? 0) > 1) setLinePaint(`v:${variant.id}`, paint); }} />}
        <Link className="text-link" href={`/${locale}/produits/${product.handle}`}><span>{t.viewModel}</span><ChevronRight size={16} className="directional-icon" /></Link>
      </div>
    </div>
  </div>;
}
