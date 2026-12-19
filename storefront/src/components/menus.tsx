"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { Check, ChevronDown, Globe2, Phone } from "lucide-react";
import { company, languageNames, locales, messages, type Locale } from "@/lib/content";
import { switchLocalePath } from "@/lib/inquiry";

// One button that opens a short list, for the languages (header) and the phone numbers (« Nous trouver » and the
// contact page). The user, 18 December 2026, evening: the three languages « optimized in one symbol, and like it clearly
// says that this button changes the language, and then there are options you choose from »; the numbers « put them
// together and then you click and then there are options ». The globe and the current language say what the button is
// (Jakob's law); three choices only (Hick's law); every row is at least 44 px tall (Fitts's law). The list drops from its
// button, the chevron turns over with a little spring, and the list closes on Escape (focus back on the button), on a
// press elsewhere and when focus leaves it.
function usePopover() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const rootProps = {
    ref: root,
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "Escape" || !open) return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      button.current?.focus();
    },
    onBlur: (event: FocusEvent<HTMLDivElement>) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); },
  };
  return { open, setOpen, button, rootProps };
}

export function LanguageMenu({ locale, pathname, onNavigate }: { locale: Locale; pathname: string; onNavigate?: () => void }) {
  const t = messages[locale];
  const id = useId();
  const { open, setOpen, button, rootProps } = usePopover();
  return <div className={`pop-menu language-menu${open ? " is-open" : ""}`} {...rootProps}>
    <button ref={button} type="button" className="language-link pop-menu-button" aria-expanded={open} aria-controls={id} title={t.languageMenu} onClick={() => setOpen(value => !value)}>
      <Globe2 size={17} aria-hidden="true" /><span className="sr-only">{t.languageMenu} : </span><span lang={locale}>{languageNames[locale]}</span><ChevronDown size={14} className="pop-menu-chevron" aria-hidden="true" />
    </button>
    <div id={id} className="pop-menu-panel" hidden={!open}>
      <p className="pop-menu-title">{t.languageTitle}</p>
      <ul>{locales.map(code => <li key={code}>{code === locale
        ? <span className="pop-menu-option is-current" lang={code} aria-current="true"><span>{languageNames[code]}</span><Check size={16} aria-hidden="true" /></span>
        : <Link className="pop-menu-option" href={switchLocalePath(pathname, code)} hrefLang={code} lang={code} onClick={() => { setOpen(false); onNavigate?.(); }}><span>{languageNames[code]}</span></Link>}</li>)}</ul>
    </div>
  </div>;
}

// EDDFA's numbers behind one « call » button; the usual line first, as EDDFA gave them.
export function PhoneMenu({ locale, tone }: { locale: Locale; tone: "dark" | "light" }) {
  const t = messages[locale];
  const id = useId();
  const { open, setOpen, button, rootProps } = usePopover();
  return <div className={`pop-menu phone-menu is-${tone}${open ? " is-open" : ""}`} {...rootProps}>
    <button ref={button} type="button" className="contact-chip pop-menu-button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
      <Phone size={17} aria-hidden="true" /><span>{t.phoneMenu}</span><ChevronDown size={14} className="pop-menu-chevron" aria-hidden="true" />
    </button>
    <div id={id} className="pop-menu-panel" hidden={!open}>
      <p className="pop-menu-title">{t.phoneTitle}</p>
      <ul>{company.phones.map(number => <li key={number.tel}><a className="pop-menu-option" href={`tel:${number.tel}`} onClick={() => setOpen(false)}><Phone size={15} aria-hidden="true" /><span dir="ltr">+216 {number.display}</span></a></li>)}</ul>
    </div>
  </div>;
}
