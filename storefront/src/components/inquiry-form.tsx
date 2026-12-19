"use client";

import { useId, useState, type FormEvent } from "react";
import { Download, Mail, MessageCircle, RotateCcw } from "lucide-react";
import { company, governorates, messages, whatsappHref, type Locale } from "@/lib/content";
import { RadiatorMark } from "./radiator-mark";
import { normalizeTunisianPhone } from "@/lib/inquiry";
import { tidyEmail, tidyName, tidyPhone, useShakeOnInvalid } from "./form-help";

// The contact page's form: a general message, without the « Modèle » list (the client's notes, 18 December 2026:
// « Envoyer un message : Pas de modèle … message général »). A visitor who has articles in mind asks for a quote.
export function InquiryForm({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const shakeRef = useShakeOnInvalid();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const phone = normalizeTunisianPhone(String(data.get("phone")));
    const input = form.elements.namedItem("phone") as HTMLInputElement;
    input.setCustomValidity(phone ? "" : t.invalidPhone);
    if (!form.reportValidity() || !phone) return;
    const region = governorates.find(item => item.fr === data.get("region"));
    const email = String(data.get("email")).trim();
    setDraft([
      `EDDFA - ${t.formTitle}`,
      `${t.name}: ${String(data.get("name")).trim()}`,
      `${t.phone}: ${phone}`,
      ...(email ? [`${t.emailRequired}: ${email}`] : []),
      `${t.region}: ${region?.[locale] ?? ""}`,
      "", String(data.get("message")).trim(),
    ].join("\n"));
  }
  function download() {
    if (!draft) return;
    const url = URL.createObjectURL(new Blob([draft], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "EDDFA-demande.txt"; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const whatsapp = draft ? whatsappHref(draft) : null;
  if (draft) return <div className="inquiry-success" role="status" aria-live="polite">
    <RadiatorMark className="success-radiator" warm={6} /><h3>{t.prepared}</h3><p>{t.draftText}</p>
    <div className="success-actions">
      {whatsapp && <a className="pill-button primary" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} />{t.sendWhatsapp}</a>}
      <a className={`pill-button${whatsapp ? "" : " primary"}`} href={`mailto:${company.email}?subject=${encodeURIComponent("EDDFA - Demande")}&body=${encodeURIComponent(draft)}`}><Mail size={17} />{t.emailDraft}</a>
      <button className="pill-button" type="button" onClick={download}><Download size={17} />{t.download}</button>
    </div>
    <button className="text-button" type="button" onClick={() => setDraft(null)}><RotateCcw size={15} />{t.another}</button>
  </div>;
  return <form ref={shakeRef} className="inquiry-form" onSubmit={submit}>
    <div className="form-row">
      <label htmlFor={`${id}-name`}>{t.name}<input id={`${id}-name`} name="name" autoComplete="name" required maxLength={100} onBlur={e => tidyName(e.currentTarget)} /></label>
      <label htmlFor={`${id}-phone`}>{t.phone}<input id={`${id}-phone`} name="phone" autoComplete="tel" type="tel" inputMode="tel" dir="ltr" required maxLength={24} placeholder={t.phoneHint} onInput={e => e.currentTarget.setCustomValidity("")} onBlur={e => tidyPhone(e.currentTarget)} /></label>
    </div>
    <div className="form-row">
      <label htmlFor={`${id}-email`}>{t.email}<input id={`${id}-email`} name="email" autoComplete="email" type="email" dir="ltr" maxLength={254} onBlur={e => tidyEmail(e.currentTarget)} /></label>
      <label htmlFor={`${id}-region`}>{t.region}<select id={`${id}-region`} name="region" required defaultValue=""><option value="" disabled>{t.chooseRegion}</option>{governorates.map(g => <option key={g.fr} value={g.fr}>{g[locale]}</option>)}</select></label>
    </div>
    <label htmlFor={`${id}-message`}>{t.message}<textarea id={`${id}-message`} name="message" rows={5} required minLength={5} maxLength={2000} /></label>
    <button className="pill-button primary" type="submit">{t.submit}</button>
  </form>;
}
