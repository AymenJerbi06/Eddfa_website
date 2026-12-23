"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, ChevronDown, ChevronRight, ClipboardList, Mail, MapPin, Menu, MessageCircle, Phone, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { company, families, isRtl, messages, navigationHref, navPaths, newRanges, rangeTiles, whatsappHref, type CatalogProduct, type Locale } from "@/lib/content";
import { CatalogContext } from "./catalog-context";
import { LanguageMenu, PhoneMenu } from "./menus";
import { Emblem } from "./emblem";
import { BasketCount } from "./basket";
import { EddfaLogo } from "./logo";
import { Photo } from "./media";
import { curtainCovers } from "./motion";

const quoteIndex = navPaths.indexOf("/devis");

// Every quote action leads to the "Obtenir un devis" page, optionally with an article already ticked.
export function QuoteLink({ locale, children, className = "pill-button primary", query = "" }: { locale: Locale; children: React.ReactNode; className?: string; query?: string }) {
  return <Link href={`/${locale}/devis${query}`} className={className}>{children}</Link>;
}

// The logo, drawn (components/logo.tsx). In the header its radiator warms up once each time a page arrives, after the
// curtain has lifted, and again whenever the pointer rests on it.
function Brand({ locale, dark = false, heatDelay }: { locale: Locale; dark?: boolean; heatDelay?: string }) {
  return <Link href={`/${locale}`} className={`brand${dark ? " brand-dark" : ""}`} aria-label="EDDFA"><span><EddfaLogo className="brand-logo" style={heatDelay ? { "--heat-delay": heatDelay } as React.CSSProperties : undefined} /><small>{messages[locale].tagline}</small></span></Link>;
}

// The curtain between pages, with the logo built on it, like the leaf on Rayda's site. On every load or refresh the page
// opens on the logo: the rails rise, the six bars slide into them, the letters follow and the warmth runs up the
// radiator, then the curtain lifts. Following a link of the site, the curtain grows from the spot that was clicked,
// the logo builds on it and stays warm while the next page comes, then lifts. Visitors who ask for less motion get
// none of it (the thin line at the top still answers their click).
type CurtainPhase = "intro" | "leaving" | "arriving" | "idle";
const curtainCover = 640; // the least time the logo stays up when leaving a page, so it reads

function Navigation({ locale, pathname, mobile = false, onNavigate }: { locale: Locale; pathname: string; mobile?: boolean; onNavigate: () => void }) {
  const t = messages[locale];
  const [productsOpen, setProductsOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  // Forgiving (Fitts, Jakob): the products menu waits a moment before closing, so a pointer that slips out on its way
  // down to a range does not lose it.
  const closing = useRef(0);
  useEffect(() => () => window.clearTimeout(closing.current), []);
  const dropdownId = `products-${locale}-${mobile ? "mobile" : "desktop"}`;
  return <>
    {t.nav.map((label, index) => {
      // « You are here » (Jakob's law): the page's own link, and its section's link on the pages under it (a range or
      // an article under « Produits »).
      const here = pathname === `/${locale}${navPaths[index]}`;
      const within = index > 0 && !here && pathname.startsWith(`/${locale}${navPaths[index]}/`);
      return <div key={navPaths[index]} className={`nav-item${index === 2 ? " has-dropdown" : ""}${index === quoteIndex ? " nav-quote" : ""}`}
      onMouseEnter={() => { if (index === 2 && !mobile) { window.clearTimeout(closing.current); setProductsOpen(true); } }}
      onMouseLeave={event => {
        if (index !== 2 || event.currentTarget.contains(document.activeElement)) return;
        window.clearTimeout(closing.current);
        closing.current = window.setTimeout(() => setProductsOpen(false), 180);
      }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setProductsOpen(false); }}
      onKeyDown={event => { if (index === 2 && event.key === "Escape" && productsOpen) { event.preventDefault(); event.stopPropagation(); setProductsOpen(false); toggle.current?.focus(); } }}>
      <div className="nav-link-row"><Link href={navigationHref(locale, navPaths[index])} onClick={onNavigate} aria-current={here ? "page" : within ? "true" : undefined}>{label}{index === quoteIndex && <BasketCount label={t.basketLabel} />}</Link>
        {index === 2 && <button ref={toggle} type="button" className="nav-submenu-toggle" aria-label={t.productsMenu} aria-expanded={productsOpen} aria-controls={dropdownId} onClick={() => setProductsOpen(open => mobile ? !open : true)}><ChevronDown size={14} /></button>}
      </div>
      {/* The ranges with a picture of each article, like the families panel of Rayda's site (the user, 18 December 2026,
          night), the newest range marked; then every product and the guide. On phones the same rows, with a smaller picture. */}
      {index === 2 && <div id={dropdownId} className="nav-dropdown nav-panel" hidden={!productsOpen}>{families.map(family => <Link key={family.id} className="nav-range" data-range={family.id} href={`/${locale}/produits/${family.id}`} onClick={onNavigate} aria-current={pathname === `/${locale}/produits/${family.id}` ? "page" : undefined}><span className="nav-range-photo" aria-hidden="true"><Photo src={rangeTiles[family.id]} alt="" sizes="96px" /></span><span className="nav-range-text"><span className="nav-range-name"><bdi>{family.name}</bdi>{newRanges.includes(family.id) && <span className="new-tag">{t.newTag}</span>}</span><small>{family.kind[locale]}</small></span></Link>)}<Link className="nav-dropdown-tool" href={`/${locale}/produits`} onClick={onNavigate}>{t.allProducts}<small>{t.catalogTitle}</small></Link><Link className="nav-dropdown-tool" href={`/${locale}/produits/eden#choisir`} onClick={onNavigate}>{t.sizingNav}<small>{t.sizingNavHint}</small></Link></div>}
    </div>;
    })}
    {/* One language button that opens the three languages (the user, 18 December 2026, evening). */}
    <LanguageMenu locale={locale} pathname={pathname} onNavigate={onNavigate} />
  </>;
}

/** The way back up. On a phone it rides over the page, so it steps aside while something to press rests under it, and
 *  comes back once the page has moved on: two targets never share one place (Fitts's law; 22 December 2026). A photo or a
 *  card that can be pressed as a whole does not count, or the button would never show on the lists. */
const pressable = "a[href], button, input, select, textarea, summary, label";
function BackToTop({ label }: { label: string }) {
  const button = useRef<HTMLButtonElement>(null);
  const [aside, setAside] = useState(false);
  useEffect(() => {
    let timer = 0;
    const look = () => {
      const me = button.current;
      if (!me) return;
      const box = me.getBoundingClientRect(), x = box.x + box.width / 2, y = box.y + box.height / 2, reach = me.offsetWidth / 2 - 5;
      setAside([[0, 0], [-reach, 0], [reach, 0], [0, -reach], [0, reach]].some(([dx, dy]) => document.elementsFromPoint(x + dx, y + dy).some(node => {
        if (me.contains(node) || !node.matches(pressable)) return false;
        const rect = node.getBoundingClientRect();
        return rect.height <= 72 && y + dy >= rect.top && y + dy <= rect.bottom && x + dx >= rect.left && x + dx <= rect.right;
      })));
    };
    const settle = () => { window.clearTimeout(timer); timer = window.setTimeout(look, 130); };
    settle();
    window.addEventListener("scroll", settle, { passive: true });
    window.addEventListener("resize", settle);
    document.addEventListener("click", settle);
    return () => { window.clearTimeout(timer); window.removeEventListener("scroll", settle); window.removeEventListener("resize", settle); document.removeEventListener("click", settle); };
  }, []);
  return <button ref={button} type="button" className={`back-to-top icon-button${aside ? " is-aside" : ""}`} aria-label={label} title={label} onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}><ArrowUp size={18} /></button>;
}

export function SiteShell({ locale, products, adminAvailable, children }: { locale: Locale; products: CatalogProduct[]; adminAvailable: boolean; children: React.ReactNode }) {
  const t = messages[locale];
  const pathname = usePathname();
  const home = pathname === `/${locale}`;
  const quotePage = pathname === `/${locale}/devis`;
  const [scrolled, setScrolled] = useState(false);
  // Past the first screen, a compact header follows the visitor (on desktop; on phones the header simply stays on top).
  const [stuck, setStuck] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const mobileToggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtl(locale) ? "rtl" : "ltr";
    const update = () => { setScrolled(window.scrollY > 80); setStuck(window.scrollY > window.innerHeight * 0.7); };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [locale]);
  const closeMenu = () => setMenuOpen(false);
  const whatsapp = whatsappHref();
  // Doherty threshold: a thin line answers every internal link at once, while the page itself arrives.
  const [routing, setRouting] = useState(false);
  const [curtain, setCurtain] = useState<CurtainPhase>("intro");
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const phase = useRef<CurtainPhase>("intro");
  const leftAt = useRef(0);
  // The first page's logo warms up after the opening; later pages', right after the curtain lifts.
  const firstPath = useRef<string | null>(pathname);
  const curtainBox = useRef<HTMLDivElement>(null);
  const show = (next: CurtainPhase) => { phase.current = next; setCurtain(next); curtainCovers(next !== "idle"); };
  // Every link of the site opens its page at the top (the user, 25 November 2026), out of sight under the curtain. A
  // link to a part of a page (…#choisir) still lands on that part, and Back and Forward keep their place.
  const toTop = useRef(false);
  useLayoutEffect(() => {
    if (!toTop.current) return;
    toTop.current = false;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  // The opening on load: the curtain lifts by itself (CSS); this only sets it aside once it is gone. On a slow phone the page
  // may wake up after that.
  useEffect(() => {
    const gone = () => { if (phase.current === "intro") show("idle"); };
    if (curtainBox.current && getComputedStyle(curtainBox.current).visibility === "hidden") { gone(); return; }
    const timer = window.setTimeout(gone, 2000);
    return () => window.clearTimeout(timer);
  }, []);
  // The next page is here: the logo has been up long enough, so the curtain lifts.
  useEffect(() => {
    setRouting(false);
    if (firstPath.current !== pathname) firstPath.current = null;
    if (phase.current !== "leaving") return;
    const wait = Math.max(0, curtainCover - (performance.now() - leftAt.current));
    const lift = window.setTimeout(() => show("arriving"), wait);
    const done = window.setTimeout(() => { if (phase.current === "arriving") show("idle"); }, wait + 760);
    return () => { window.clearTimeout(lift); window.clearTimeout(done); };
  }, [pathname]);
  useEffect(() => {
    let timer = 0;
    const start = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute("download")) return;
      // A model chip opens its quick view on the page; it does not leave it.
      if (link.hasAttribute("aria-haspopup") || link.hasAttribute("data-no-curtain")) return;
      const url = new URL(link.href, window.location.href);
      // A link to the page already open (the logo on the home page, the menu's own page, the model already shown) takes
      // the visitor back to its top, as on most sites (Jakob's law), instead of doing nothing.
      if (url.origin === window.location.origin && url.pathname === window.location.pathname && url.search === window.location.search && !url.hash && !link.hasAttribute("data-no-curtain")) {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        return;
      }
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname || /\.[a-z0-9]+$/i.test(url.pathname) || url.pathname.startsWith("/admin")) return;
      toTop.current = !url.hash;
      setRouting(true);
      window.clearTimeout(timer);
      // If the next page takes too long, the curtain lifts anyway and the line keeps waiting.
      timer = window.setTimeout(() => { setRouting(false); if (phase.current === "leaving") show("arriving"); }, 8000);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      setOrigin({ x: event.clientX || window.innerWidth / 2, y: event.clientY || window.innerHeight / 2 });
      leftAt.current = performance.now();
      show("leaving");
    };
    const back = () => { toTop.current = false; };
    document.addEventListener("click", start, true);
    window.addEventListener("popstate", back);
    return () => { document.removeEventListener("click", start, true); window.removeEventListener("popstate", back); window.clearTimeout(timer); };
  }, []);
  return <CatalogContext.Provider value={products}>
    <div lang={locale} dir={isRtl(locale) ? "rtl" : "ltr"} className="site-shell" data-page={quotePage ? "devis" : undefined} data-scrolled={scrolled ? "" : undefined}>
      {routing && <span className="route-progress" aria-hidden="true" />}
      <div className={`page-curtain is-${curtain}`} ref={curtainBox} style={origin ? { "--cx": `${origin.x}px`, "--cy": `${origin.y}px` } as React.CSSProperties : undefined} aria-hidden="true"
        onAnimationEnd={event => { if (event.target === event.currentTarget && event.animationName === "curtain-lift") show("idle"); }}>
        <span className="curtain-glow" />
        <EddfaLogo className="curtain-logo" />
        <small className="curtain-tagline">{t.tagline}</small>
      </div>
      <a className="skip-link" href="#main-content">{t.skip}</a>
      <header className={`site-header${!home ? " solid" : ""}${stuck ? " stuck" : ""}${menuOpen ? " menu-expanded" : ""}`} onKeyDown={event => { if (event.key === "Escape" && menuOpen) { closeMenu(); mobileToggle.current?.focus(); } }}>
        <div className="header-inner"><Brand key={pathname} locale={locale} heatDelay={pathname === firstPath.current ? "1.7s" : "0.75s"} /><nav className="desktop-nav" aria-label={t.mainNav}><Navigation key={pathname} locale={locale} pathname={pathname} onNavigate={closeMenu} /></nav>
          {!quotePage && <Link className="header-quote" href={`/${locale}/devis`} onClick={closeMenu}>{t.nav[5]}<BasketCount label={t.basketLabel} /></Link>}
          <button ref={mobileToggle} type="button" className="mobile-menu-button icon-button" aria-label={menuOpen ? t.close : t.menu} aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen(open => !open)}>{menuOpen ? <X size={24} /> : <Menu size={24} />}</button>
        </div>
        <nav id="mobile-navigation" className="mobile-nav" hidden={!menuOpen} aria-label={t.mobileNav}><Navigation key={pathname} locale={locale} pathname={pathname} mobile onNavigate={closeMenu} /><div className="mobile-contact"><a href={`tel:${company.telephone}`}><Phone size={17} />{t.railCall}</a><a href={`mailto:${company.email}`}><Mail size={18} />{t.railMail}</a>{whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} />{t.whatsapp}</a>}</div></nav>
      </header>
      {/* Staging: on phones the open menu is the one thing in front; the page behind it dims, and a tap there closes the
          menu, as on most sites (Jakob's law). */}
      {menuOpen && <div className="menu-scrim" aria-hidden="true" onClick={closeMenu} />}
      <main id="main-content">{children}</main>
      <footer className="site-footer"><Emblem side="end" edge="bottom" />
        <div className="container footer-grid"><div className="footer-brand"><Brand locale={locale} /><p>{t.footerText}</p></div>
          <div><h3>{t.quickLinks}</h3><ul>{t.nav.map((label, index) => <li key={label}><Link href={`/${locale}${navPaths[index]}`}>{label}</Link></li>)}</ul></div>
          <div><h3>{t.nav[2]}</h3><ul>{families.map(family => <li key={family.id}><Link href={`/${locale}/produits/${family.id}`}><bdi>{family.name}</bdi><span> · {family.kind[locale]}</span></Link></li>)}<li><Link href={`/${locale}/produits/eden#choisir`}>{t.sizingNav}</Link></li></ul></div>
          <div><h3>{t.address}</h3>
            <div className="footer-contacts"><PhoneMenu locale={locale} tone="dark" />{company.emails.map(address => <a key={address} className="contact-chip" href={`mailto:${address}`}><Mail size={17} /><span>{address}</span></a>)}{whatsapp && <a className="contact-chip" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} /><span>{t.whatsapp}</span></a>}</div>
            <address>{company.address}</address>
            <a className="text-link light" href={company.directionsUrl} target="_blank" rel="noopener noreferrer"><MapPin size={16} /><span>{t.directions}</span></a></div>
        </div>
        <div className="container footer-bottom"><span>© 2026 {t.rights}</span>{(company.footerCreditApproved || process.env.NEXT_PUBLIC_EDDFA_SHOW_CREDIT === "true") && (adminAvailable ? <Link href="/admin" prefetch={false} aria-label={`Made by Aymen · ${t.adminAccess}`}>Made by Aymen</Link> : <span>Made by Aymen</span>)}</div>
      </footer>
      <aside className="contact-rail" aria-label={t.contact}>
        <Link className="rail-button rail-quote" href={`/${locale}/devis`} aria-label={t.quote} title={t.quote}><ClipboardList size={20} /><span className="rail-label">{t.nav[5]}</span><BasketCount label={t.basketLabel} /></Link>
        {whatsapp && <a className="rail-button" href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={t.whatsapp} title={t.whatsapp}><MessageCircle size={20} /><span className="rail-label">{t.whatsapp}</span></a>}
        <a className="rail-button" href={`mailto:${company.email}`} aria-label={company.email} title={company.email}><Mail size={20} /><span className="rail-label">{t.railMail}</span></a>
        <a className="rail-button" href={`tel:${company.telephone}`} aria-label={company.phone} title={company.phone}><Phone size={18} /><span className="rail-label">{t.railCall}</span></a>
      </aside>
      {scrolled && <BackToTop label={t.backToTop} />}
    </div>
  </CatalogContext.Provider>;
}

export function PillLink({ href, children, light = false }: { href: string; children: React.ReactNode; light?: boolean }) {
  return <Link href={href} className={`pill-button${light ? " light" : ""}`}>{children}<ChevronRight size={19} className="directional-icon" /></Link>;
}
