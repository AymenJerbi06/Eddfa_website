import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { asset, company, families, familyById, heroSlides, inspirations, installationGuides, installationKind, isScene, locales, messages, navPaths, products, whatsappHref, rangeTiles, newRanges, type Paint } from "../src/lib/content";
import { coefficient, electricArticles, formatDecimal, recommend, requiredPower, sizingRanges } from "../src/lib/sizing";
import { clampQuantity, countLabel, initialSelection, quoteDraft, quoteGroups, selectedLines } from "../src/lib/quote";
import { addLine, basketSize, mergeSelections, parseBasket } from "../src/lib/basket";
import { inPaint, scenes } from "../src/lib/scenes";
import { EdenLineup, TechDrawing } from "../src/components/tech-drawing";

const source = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

// The first section's words, button and layout stay as they are (client request, November 2026); its photo was redone
// in the same style on 25 November 2026, and on 26 November it got « Voir nos produits » under « Contactez-nous » and
// charcoal words on the bright marble, at the user's request. On 18 December 2026 the client asked for all the articles
// in a loop instead of one fixed EDEN photo (« Chaque image reste 5 secondes »): the photo became <HeroSlides />, and
// the same evening the user asked for its small timer above the buttons (<HeroTimer />, out of the flow: nothing moves).
// Since 22 December 2026 the words follow the picture (EDDFA's voice notes): <HeroWords />, with the section's fixed heading
// kept for screen readers and search engines. The buttons, the timer and the cue keep their place. The same afternoon (the user:
// « the first section, if you see that you can add something in the buttons or in something more interactive in them, you can do
// so »): the second button leads to the range on screen (<HeroRange />). The colours hung beside the article for a few hours; the same
// evening the user had them removed (« not integrated »): the radiator itself is what the visitor touches (<HeroTouch />), and one
// small word on it says so (touch-cue.tsx).
test("the home page hero keeps its words and layout, with its articles in a loop", () => {
  const hero = "<section className=\"hero\"><HeroSlides locale={locale} /><div className=\"hero-shade\" /><div className=\"container hero-content\"><h1 className=\"sr-only\">EDDFA. {t.heroTitle}</h1><p className=\"sr-only\">{t.heroText}</p><HeroWords locale={locale} /><div className=\"hero-actions\"><Link href={`/${locale}/contact`} className=\"pill-button light\">{t.contact}</Link><HeroRange locale={locale} /><HeroTimer locale={locale} /></div></div><HeroTouch locale={locale} /><HeroNext label={t.what} target=\"about-eddfa\" /></section>";
  assert.ok(source("../src/components/pages.tsx").includes(hero));
  assert.deepEqual([messages.fr.heroTitle, messages.fr.heroText, messages.fr.contact, messages.fr.what], ["Sèche-serviettes en aluminium.", "Fabriqués à Sfax. À eau chaude ou électriques, trouvez le confort qui s’accorde à votre salle de bain.", "Contactez-nous", "FABRICANT TUNISIEN"]);
  assert.deepEqual([messages.ar.heroTitle, messages.ar.heroText, messages.ar.contact, messages.ar.what], ["مجففات مناشف من الألمنيوم.", "صُنعت في صفاقس. بالماء الساخن أو بالكهرباء، اختر الراحة المناسبة لحمامك.", "اتصل بنا", "صناعة تونسية"]);
  for (const locale of locales) assert.ok(messages[locale].heroRange.includes("{range}"), `${locale}: the second button names the range on screen`);
  for (const sheet of ["layers", "signature"]) assert.ok(!/\.hero\b/.test(source(`../src/app/${sheet}.css`)), `${sheet}.css must not restyle the hero`);
});

test("the added stylesheets keep the site's own typefaces and palette", () => {
  const css = source("../src/app/layers.css") + source("../src/app/signature.css");
  const fonts = [...css.matchAll(/font-family:\s*([^;}]+)/g)].map(match => match[1].trim());
  assert.ok(fonts.every(font => ["var(--display)", "var(--font)", "inherit"].includes(font)), fonts.join(" | "));
  const colours = new Set([...css.matchAll(/#[0-9a-f]{3,8}\b/gi)].map(match => match[0].toLowerCase()));
  // The colours of the home page's first section, where the logo sits best: charcoal in three depths, marble white in
  // three depths and white cards, ink and muted text, and the brass of the tap in three tones. No red but the logo's.
  const allowed = new Set(["#232526", "#2c2f30", "#383b3c", "#fbfbfa", "#f2f1ef", "#e8e7e4", "#dcdad6", "#1f2122", "#5d6062", "#c9a96e", "#d4b57c", "#765c2f"]);
  assert.deepEqual([...colours].filter(colour => !allowed.has(colour)), []);
  const layout = source("../src/app/layout.tsx");
  assert.ok(layout.indexOf("./layers.css") > layout.indexOf("./globals.css") && layout.indexOf("./signature.css") > layout.indexOf("./layers.css"));
});

// The client's notes, 18 December 2026: « Plusieurs articles… un même savoir », six ranges in this order, and English
// beside French and Arabic.
test("the six ranges are listed in the client's order in the three languages", () => {
  assert.deepEqual(families.map(family => family.name), ["EDEN", "ECLAT", "EXTRA", "EOLE", "ELAN", "ECLIPSE"]);
  assert.deepEqual(locales, ["fr", "ar", "en"]);
  for (const family of families) {
    for (const locale of locales) assert.ok(family.kind[locale] && family.summary[locale] && family.intro.every(paragraph => paragraph[locale]), `${family.id} ${locale}`);
    assert.ok(!products.some(product => product.handle === family.id), `${family.id} must not collide with a product address`);
  }
  assert.deepEqual(families.filter(family => family.sizing).map(family => family.id), ["eden", "eclat"]);
  assert.deepEqual(families.filter(family => family.towel).map(family => family.id), ["eden", "eclat", "extra"]);
  assert.ok(families.filter(family => family.image).every(family => /\/(photo|scene)-[a-z0-9-]+\.webp$/.test(family.image!)), "EDDFA's own photos, or scenes made from them");
  assert.equal(familyById("eole")?.name, "EOLE");
  assert.equal(familyById("eden-80"), undefined);
});

test("navigation lists the quote page and stays aligned in the three languages", () => {
  assert.equal(navPaths.at(-1), "/devis");
  for (const locale of locales) {
    assert.equal(messages[locale].nav.length, navPaths.length);
    assert.equal(messages[locale].principles.length, 3);
    // « Parcours », five dated steps (18 December 2026).
    assert.deepEqual(messages[locale].history.map(step => step.date.replace(/\D/g, "")), ["2022", "2022", "2023", "2024", "2025"]);
  }
  assert.deepEqual(messages.fr.history.map(step => `${step.title} (${step.date})`), ["Lancement de la société (Juin 2022)", "Fabrication des sèche-serviettes à eau chaude (Novembre 2022)", "Certifié EN 442 (Juillet 2023)", "Production des sèche-serviettes électriques (Janvier 2024)", "Diversification des produits (Août 2025)"]);
});

test("every towel radiator has an installation guide matching how it is installed", () => {
  // EOLE, ELAN and ECLAT NOUNOU follow their own notice's steps (EDDFA's sheets, 18 December 2026). ECLIPSE is a broom
  // handle: nothing to install, so its page has no installation tab.
  assert.deepEqual(products.map(product => installationKind(product)), ["hydraulic", "hydraulic", "hydraulic", "hydraulic", "electric-wall", "electric-wall", null, "hydraulic", null, null, null, null]);
  for (const product of products.filter(product => !installationKind(product) && product.category !== "eclipse")) assert.ok(product.steps?.length, `${product.id} has its own steps`);
  const eclipse = products.find(product => product.category === "eclipse")!;
  assert.ok(!eclipse.steps && !eclipse.installation.fr, "ECLIPSE: no installation tab");
  for (const guide of Object.values(installationGuides)) {
    assert.equal(guide.steps.length, 4);
    for (const locale of locales) assert.ok(guide.steps.every(step => step.title[locale] && step.text[locale]) && guide.advice[locale]);
  }
});

test("sizing sliders start on a typical bathroom and stay within sensible limits", () => {
  // « Commencer par 1,5 m² et finir par plus que 15 m² » (18 December 2026).
  assert.deepEqual(sizingRanges.surface, { min: 1.5, max: 15, step: 0.5, initial: 5 });
  assert.deepEqual(sizingRanges.ceiling, { min: 2, max: 4, step: 0.05, initial: 2.6 });
  assert.equal(formatDecimal(2.6, "fr"), "2,6");
  assert.equal(formatDecimal(2.6, "ar"), "2.6");
  assert.equal(formatDecimal(2.6, "en"), "2.6");
  assert.equal(formatDecimal(2.65, "fr", 2), "2,65");
  for (const locale of locales) assert.ok(messages[locale].surfaceMore.includes("15"));
});

// « Ce n'est pas la peine de passer par la question d'isolation. Considérer l'isolation toujours correcte avec un
// coefficient de 40 w/m³ » (18 December 2026), and EDDFA's new EDEN table (four heights, five pipe centres).
test("sizing formula and model choice follow EDDFA's coefficient and tables", () => {
  assert.equal(coefficient, 40);
  assert.equal(requiredPower(5, 2.6), 520);
  assert.equal(requiredPower(4, 2.5), 400);
  const eden = products.filter(product => product.category === "eden");
  const eclat = products.filter(product => product.category === "eclat");
  const pick = (result: ReturnType<typeof recommend>) => result.best && `${result.best.units}x${result.best.variant.id}`;
  assert.equal(pick(recommend(eden, "thermal", 520)), "1xeden-100-500");
  assert.deepEqual(recommend(eden, "thermal", 520).alternatives.map(option => option.variant.id), ["eden-120-400", "eden-100-550", "eden-120-450"]);
  // The pipe centres of the visitor's installation decide the width.
  assert.equal(pick(recommend(eden, "thermal", 500, 400)), "1xeden-120-400");
  assert.equal(pick(recommend(eden, "thermal", 500, 600)), "1xeden-100-600");
  assert.equal(pick(recommend(eden, "thermal", 900)), "1xeden-150-600");
  assert.equal(pick(recommend(eden, "thermal", 1000)), "2xeden-150-600");
  // Electric models are chosen by their « puissance thermique » too, never by their element's power (EDDFA, 25 December
  // 2026; notes-25-december.test.ts); NOUNOU is not for bathrooms.
  assert.equal(pick(recommend(eclat, "electric", 350)), "1xeclat-classic-800");
  // Several together, still as close to the need as the model allows (23 December 2026; notes-23-december.test.ts).
  assert.equal(pick(recommend(electricArticles(products, "confort"), "electric", 700)), "2xeclat-confort-800");
  assert.ok(!recommend(eclat, "electric", 150).best?.product.noSizing);
  assert.equal(recommend(eclat, "electric", 5000).best, null);
  assert.equal(recommend(eden, "thermal", 0).best, null);
});

test("quote lines cover every version and every range, and preselect where the visitor came from", () => {
  const groups = quoteGroups(products, "fr");
  assert.deepEqual(groups.map(group => [group.key, group.lines.length]), [["eden", 20], ["eclat", 9], ["extra", 6], ["eole", 3], ["elan", 1], ["eclipse", 2]]);
  // In centimetres since 22 December 2026 (EDDFA: « turn everything into centimetres »).
  assert.equal(groups[0].lines[0].detail, "80 × 42,5 cm · E 40");
  assert.equal(groups[1].lines[0].detail, "60 × 50 cm · résistance 150 W", "the element's power, by its name (25 December 2026)");
  assert.equal(groups[2].lines[0].detail, "80 cm · E 45");
  assert.deepEqual(initialSelection(products, groups, { ref: "eden-100-500", qty: "3" }), { "v:eden-100-500": 3 });
  assert.deepEqual(initialSelection(products, groups, { ref: "eclat-nounou" }), { "v:eclat-nounou-classique": 1 });
  // ECLIPSE has its two lengths since its data sheet (18 December 2026, evening): a link to the range ticks nothing, a
  // link to the article ticks its first length.
  assert.deepEqual(initialSelection(products, groups, { gamme: "eclipse" }), {});
  assert.deepEqual(initialSelection(products, groups, { ref: "eclipse" }), { "v:eclipse-140": 1 });
  assert.deepEqual(initialSelection(products, groups, { ref: "unknown", gamme: "eden", qty: "500" }), {});
  assert.equal(clampQuantity(0), 1);
  assert.equal(clampQuantity(250), 99);
  assert.equal(clampQuantity(Number.NaN), 1);
  const selection = { "v:eden-80-400": 2, "v:eclipse-175": 1 };
  assert.equal(selectedLines(groups, selection).length, 2);
  const draft = quoteDraft("fr", { name: "Test", phone: "+21631547491", email: "", region: "Sfax", customerType: "Particulier", details: "" }, groups, selection);
  assert.match(draft, /- 2 × EDEN 80 · 80 × 42,5 cm · E 40/);
  assert.match(draft, /- 1 × ECLIPSE · 175 cm/);
  assert.doesNotMatch(draft, /E-mail|Nom de la société/);
  // A professional's company (18 December 2026).
  const pro = quoteDraft("fr", { name: "Test", phone: "+21631547491", email: "achat@example.invalid", region: "Sfax", customerType: "Professionnel", details: "", company: { name: "Société Test", seat: "Sfax", specialty: "Plomberie", tax: "1234567/A/B/M/000" } }, groups, selection);
  assert.match(pro, /E-mail: achat@example\.invalid\nGouvernorat: Sfax\nVous êtes: Professionnel\nNom de la société: Société Test\nSiège social: Sfax\nSpécialité: Plomberie\nMatricule fiscal: 1234567\/A\/B\/M\/000/);
  const builder = source("../src/components/quote-builder.tsx");
  assert.ok(builder.includes('{customerType === "professional" && <fieldset className="company-fields">') && builder.includes('required={customerType === "professional"}'), "the company's boxes, and the email required, for professionals");
  assert.equal(countLabel(1, "fr"), "1 article");
  assert.equal(countLabel(3, "fr"), "3 articles");
  assert.equal(countLabel(2, "ar"), "منتجان");
  assert.equal(countLabel(3, "en"), "3 products");
});

test("the decluttered pages keep details folded and motion optional", () => {
  const css = source("../src/app/layers.css");
  assert.match(css, /--ease: cubic-bezier\(0\.22, 0\.68, 0\.2, 1\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  const pages = source("../src/components/pages.tsx");
  assert.ok(pages.includes('className="soft-details compare-details"'), "version comparison is folded");
  assert.equal(messages.fr.progress.length, 3);
  assert.equal(messages.ar.progress.length, 3);
});

test("EDDFA's mark is the radiator of its logo, and every range and model stays one tap away", () => {
  const mark = source("../src/components/radiator-mark.tsx");
  assert.ok(mark.includes('viewBox="0 0 164 175"') && !/fill="#|fill='#/.test(mark), "the radiator takes its colours from the place it sits in");
  const pages = source("../src/components/pages.tsx");
  // Since 22 December 2026 a range's page opens on its own article, in the room the first section shows it in.
  assert.ok(pages.includes('<section className={`band page-banner${range ? " range-banner" : ""}`}>') && pages.includes('{range ? <RangeRoom locale={locale} family={range} /> : <FilmLoop name="aluminium" wide className="banner-film" />}'), "inner pages open on the charcoal band, with a film or the range's own room");
  const emblem = source("../src/components/emblem.tsx");
  assert.ok(emblem.includes('viewBox="0 0 164 175"') && emblem.includes("const bars = [16, 31, 80, 96, 137, 153];") && !/(fill|stop-color)="#/.test(emblem), "the symbol behind the sections is the same radiator, in its ground's tints");
  for (const [file, use] of [["showcase", '<Emblem side="start" />'], ["site-shell", '<Emblem side="end" edge="bottom" />'], ["guide", "<Radiator3D locale={locale} pose={pose}"], ["guide", '<Emblem side="start" />'], ["quote-builder", '<RadiatorMark className="success-radiator" warm={6} />']] as const) {
    assert.ok(source(`../src/components/${file}.tsx`).includes(use), `${file} carries the radiator`);
  }
  assert.ok((pages.match(/<Emblem /g) ?? []).length >= 8, "the symbol sits behind the sections of every page");
  assert.ok(pages.includes('<PageTrack label={t.rangesNav} links={families.map(item => ({ href: `/${locale}/produits/${item.id}`'), "every range page switches between the five ranges");
  const catalog = source("../src/components/catalog.tsx");
  assert.ok(catalog.includes('<RangeNav label={`${t.modelsNav} ${family.name}`}'), "article pages switch between the models of their range");
  assert.match(source("../src/components/sizing-calculator.tsx"), /<WarmRadiators key=\{`\$\{best\.variant\.id\}-\$\{best\.units\}`\} units=\{best\.units\}/, "the calculator's radiator warms up again whenever the advice changes");
  assert.ok(source("../src/components/site-shell.tsx").includes('${stuck ? " stuck" : ""}'), "a compact header follows past the first screen");
});

test("phones: nothing floats over the page (the user's rule, November 2026)", () => {
  assert.ok(!source("../src/components/catalog.tsx").includes("detail-bar"), "no quote bar over the article page");
  assert.ok(!source("../src/components/quote-builder.tsx").includes("quote-bar"), "no bar over the quote page");
  assert.match(source("../src/app/layers.css"), /@media \(max-width: 921px\) \{\n  \.site-header \{ position: sticky;[^}]*\}\n  \.header-inner \{ gap: 10px; \}\n  \.contact-rail \{ display: none; \}/);
});

test("the home page tells one story, each thing said once", () => {
  const pages = source("../src/components/pages.tsx");
  const home = pages.slice(pages.indexOf("export function HomePage"), pages.indexOf("// One list grouped by range"));
  const order = ['<section className="hero">', "<AboutSection", "<ScrollStory", "<HomeGuide", "<RangeDuo", "<BeforeAfter", "<DetailSpots", 'className="section plate inspiration-section"', "<ProBand", "<FaqSection", "<CallToAction"];
  const positions = order.map(marker => home.indexOf(marker));
  assert.ok(positions.every(position => position >= 0), order.filter((_, index) => positions[index] < 0).join(", "));
  assert.deepEqual([...positions].sort((a, b) => a - b), positions, "blocks in story order");
  assert.ok(!home.includes("<Reveal>") && !home.includes("<FactsStrip"), "sections are there from the start, and nothing glides past");
  for (const gone of ["QuoteBand", "RangeFinder", "ModelList", "trust-section", "TwoTone", "CompanyValues", "FamilyGrid", "finder-callout"]) assert.ok(!pages.includes(gone), `${gone} is gone`);
  for (const key of ["aboutTitle", "commitment", "inspirationTitle", "sizingTitle", "infoTitle", "startTitle", "faqTitle"] as const) {
    for (const locale of locales) assert.ok(!messages[locale][key].includes("\n"), `${key} (${locale}) is one calm line`);
  }
  // « Plusieurs Articles ... Un même savoir » and « A eau chaude ou électrique : Nous répondons à votre besoin » are the
  // client's own two-part titles (18 December 2026).
  for (const key of ["guideTitle", "rangesTitle", "productsTitle", "proTitle", "cta"] as const) {
    for (const locale of locales) assert.equal(messages[locale][key].split("\n").length, 2, `${key} (${locale}): a statement, then its answer`);
  }
  assert.equal(messages.fr.productsTitle, "Plusieurs articles.\nUn même savoir.");
  for (const locale of locales) {
    const t = messages[locale];
    // EDDFA's seven questions and answers (18 December 2026).
    assert.equal(t.faq.length, 7, `${locale} questions`);
    assert.ok(t.faq.every(item => item.q && item.a));
    assert.deepEqual(t.faq.map(item => item.href ?? ""), ["", "/produits/eole", "#trouver", "/devis", "", "/contact", ""]);
    assert.equal(t.chapters.length, 5);
    assert.equal(t.assurances.length, 3);
    assert.equal(t.quoteSteps.length, 3);
  }
  assert.ok(pages.includes('<ol className="cta-steps" aria-label={t.stepsLabel}>'), "the closer carries the three quote steps");
  assert.ok(pages.includes('const chapterIds = ["activite", "historique", "produits", "informations", "locaux"] as const;'), "the presentation page follows the client's five points");
  assert.deepEqual(messages.fr.chapters, ["Activité", "Parcours", "Produits", "Informations", "Localisation"], "« Localisation (non pas Nos locaux à Sfax) » and « Parcours »");
  for (const id of ["activite", "historique", "produits", "informations", "locaux"]) {
    assert.ok(pages.includes(`id="${id}"`) || source("../src/components/history-timeline.tsx").includes(`id="${id}"`), `chapter ${id} exists`);
  }
});

test("the technical drawing shows the chosen version's real dimensions at one scale", () => {
  const product = products.find(item => item.id === "eden-120")!;
  const variant = product.variants.find(item => item.id === "eden-120-500")!;
  const markup = renderToStaticMarkup(createElement(TechDrawing, { locale: "fr", product, variant, kind: "hydraulic" }));
  for (const text of ["H 120", "L 52,5", "E 50"]) assert.ok(markup.includes(`>${text}<`), text);
  assert.equal((markup.match(/class="part tube"/g) ?? []).length, 21, "EDEN 120: 21 tubes");
  const small = products.find(item => item.id === "eden-80")!;
  const smallMarkup = renderToStaticMarkup(createElement(TechDrawing, { locale: "fr", product: small, variant: small.variants[0], kind: "hydraulic" }));
  assert.equal((smallMarkup.match(/class="part tube"/g) ?? []).length, 13, "EDEN 80: 13 tubes");
  const railHeight = (markup: string) => Number(markup.match(/<rect class="part" x="[\d.]+" y="[\d.]+" width="5\.85\d*" height="([\d.]+)"/)![1]);
  assert.equal(Math.round(railHeight(markup) / railHeight(smallMarkup) * 100), 150, "1 200 mm is drawn 1.5 times taller than 800 mm");
  // EDEN 150 (18 December 2026) fits the same drawing, at the same scale.
  const tall = products.find(item => item.id === "eden-150")!;
  const tallMarkup = renderToStaticMarkup(createElement(TechDrawing, { locale: "fr", product: tall, variant: tall.variants[4], kind: "hydraulic" }));
  assert.ok(tallMarkup.includes(">H 150<") && tallMarkup.includes(">L 62,5<") && tallMarkup.includes(">E 60<"));
  assert.equal((tallMarkup.match(/class="part tube"/g) ?? []).length, 25, "EDEN 150: 25 tubes");
  assert.equal(Math.round(railHeight(tallMarkup) / railHeight(smallMarkup) * 100), 188);
  const electric = products.find(item => item.id === "eclat-classic")!;
  const electricMarkup = renderToStaticMarkup(createElement(TechDrawing, { locale: "ar", product: electric, variant: electric.variants[0], kind: "electric-wall" }));
  assert.ok(electricMarkup.includes('class="cable"') && !electricMarkup.includes(">E "), "the electric model has its element and no water connections");
  // « Rubrique Echelle »: the four heights side by side, with E, L and the tubes under each.
  const lineup = renderToStaticMarkup(createElement(EdenLineup, { locale: "fr", products }));
  const words = lineup.replace(/<[^>]+>/g, "");
  for (const text of ["EDEN 80", "EDEN 100", "EDEN 120", "EDEN 150", "40 / 45 / 50 / 55 / 60", "42,5 / 47,5 / 52,5 / 57,5 / 62,5"]) assert.ok(words.includes(text), text);
  // Since 22 December 2026 the visitor picks their own E: the chosen figures stand out, and heat and weight follow.
  assert.equal((lineup.match(/<b>50<\/b>/g) ?? []).length, 4);
  assert.ok(lineup.includes(">538 W<") && lineup.includes("lineup-centres"), "EDEN 100 at E 50: 538 W");
  assert.deepEqual([...lineup.matchAll(/<strong dir="ltr">(\d+)<\/strong>/g)].map(match => match[1]), ["13", "17", "21", "25"]);
});

test("EDDFA's own look (Aluminium & Confort), nothing borrowed", () => {
  const css = source("../src/app/layers.css") + source("../src/app/signature.css");
  assert.doesNotMatch(css, /\b\d+px \d+px 0 var\(--(?:dark|brass|brass-deep|graphite|ink)\)/, "no hard offset shadows taken from the user's other sites");
  assert.ok(!css.includes("--ink-line") && !css.includes("rotate(-2deg)") && !css.includes("backdrop-filter: blur(18px)"), "no ink outlines, no tilted notes, no frosted cards");
  assert.match(css, /\.title \.soft \{ display: block; color: var\(--muted\); font-weight: 300; \}/, "titles: a statement, then its answer in a lighter weight");
  assert.ok(!/Karla|Bricolage/.test(css), "one typeface, Montserrat");
  const layout = source("../src/app/layout.tsx");
  assert.ok(!layout.includes("bricolage") && layout.includes("@fontsource-variable/karla"), "Karla stays only for the first section's own button");
  for (const selector of [".plate", ".about-section", ".guide-section", ".inspiration-section", ".faq-section"]) {
    assert.match(css, new RegExp(`\\${selector} \\{[^}]*background: var\\(--marble\\)`), `${selector} sits on the marble ground`);
  }
  for (const dark of [".band", ".ranges-section", ".pro-section", ".commitment", ".call-to-action", ".site-footer"]) assert.match(css, new RegExp(`\\${dark} \\{[^}]*background: var\\(--graphite\\)`), `${dark} is charcoal`);
  assert.ok(css.includes(".site-shell main { display: flow-root; background: var(--graphite); }") && css.includes("main > :not(.band) + .plate { margin-top: var(--inset); }"), "the page is charcoal, even above a first plate, and two plates never touch");
  assert.ok(!/#e[0-9a-f]1c2[0-9a-f]|#f01d27|:\s*red\b/i.test(css), "no red outside the logo");
  const pages = source("../src/components/pages.tsx");
  assert.ok(pages.includes('<figure className="cta-film"><ScrubFilm name="closer" alt={t.closerAlt} /></figure>'), "the closer shows the first section's bathroom, filmed");
});

test("the sections take turns, plate then band, so each one clearly starts and ends (the user's request, 25 November 2026)", () => {
  const files: Record<string, string> = { AboutSection: "pages", ScrollStory: "scroll-story", HomeGuide: "guide", RangeDuo: "showcase", BeforeAfter: "compare", DetailSpots: "details", ProBand: "pages", FaqSection: "pages", CallToAction: "pages" };
  const kind = (marker: string) => {
    if (marker.startsWith("className=")) return marker.includes(" plate ") ? "plate" : "band";
    const text = source(`../src/components/${files[marker]}.tsx`);
    const start = text.indexOf(`function ${marker}`);
    const section = text.slice(start, text.indexOf("<section", start) + 140);
    return /className="[^"]*\bplate\b/.test(section) ? "plate" : /className="[^"]*\bband\b/.test(section) ? "band" : "?";
  };
  const home = ["AboutSection", "ScrollStory", "HomeGuide", "RangeDuo", "BeforeAfter", "DetailSpots", 'className="section plate inspiration-section"', "ProBand", "FaqSection", "CallToAction"];
  assert.deepEqual(home.map(kind), ["plate", "band", "plate", "band", "plate", "band", "plate", "band", "plate", "band"]);
});

test("Higgsfield films: made from EDDFA's scenes, recorded, light to load, still for reduced motion", () => {
  const film = source("../src/components/film.tsx");
  assert.ok(film.includes("IntersectionObserver") && film.includes("prefers-reduced-motion") && film.includes('preload="none"') && film.includes("muted loop playsInline"), "loops play only on screen, never for reduced motion");
  assert.ok(film.includes('export const sequences: Record<SequenceName, number> = { story: 143, closer: 95 };'), "twice the frames since 26 November 2026, one made between each pair");
  assert.ok(film.includes("export function createGlide(") && film.includes("export function warmFrames("), "the scroll films glide to the scroll and decode the frames ahead");
  const provenance = source("../ASSET-PROVENANCE.md");
  for (const name of ["film/story", "film/closer", "film/eden", "film/eclat", "film/aluminium", "film/aluminium-light"]) assert.ok(provenance.includes(name), `${name} is recorded in ASSET-PROVENANCE.md`);
  const root = new URL("../public/eddfa/film/", import.meta.url);
  for (const name of ["aluminium", "aluminium-light"]) for (const file of [`${name}.webp`, `${name}-720.mp4`, `${name}-1080.mp4`]) assert.ok(existsSync(new URL(file, root)), file);
  for (const [name, count] of [["story", 143], ["closer", 95]] as const) for (const size of ["d", "m"]) for (const index of [1, count]) assert.ok(existsSync(new URL(`${name}/${size}/${String(index).padStart(3, "0")}.webp`, root)), `${name}/${size}/${index}`);
});

test("the quote basket: added while exploring, kept in the browser, opened on the quote page (25 November 2026)", () => {
  assert.deepEqual(parseBasket('{"v:eden-80-475":2,"f:eole":1}'), { "v:eden-80-475": 2, "f:eole": 1 });
  assert.deepEqual(parseBasket('{"x:bad":1,"v:eden-80-475":-3,"v:ok-1":"2","p:eden-80":500}'), { "p:eden-80": 99 }, "junk is dropped and quantities stay within limits");
  assert.deepEqual(parseBasket("not json"), {});
  assert.deepEqual(addLine({ "v:eden-80-475": 1 }, "v:eden-80-475", 2), { "v:eden-80-475": 3 });
  assert.deepEqual(mergeSelections({ "v:a": 1, "v:b": 2 }, { "v:b": 5 }), { "v:a": 1, "v:b": 5 }, "a link's quantity wins");
  assert.equal(basketSize({ "v:a": 1, "v:b": 2 }), 2);
  for (const [file, use] of [["catalog", "<AddToQuote key={variant.id} locale={locale} lineId={`v:${variant.id}`} onAdd={addPaint} />"], ["guide", "<AddToQuote key="], ["sizing-calculator", "<AddToQuote key="], ["quick-view", "<AddToQuote locale={locale} lineId={`v:${variant.id}`}"], ["site-shell", "<BasketCount label={t.basketLabel} />"], ["quote-builder", "writeBasket(selection)"]] as const) {
    assert.ok(source(`../src/components/${file}.tsx`).includes(use), `${file}: ${use}`);
  }
  for (const locale of ["fr", "ar"] as const) assert.ok(messages[locale].addedToQuote && messages[locale].viewQuote && messages[locale].basketLabel);
});

test("exploring: a quick view on every model chip, the same wall before and after, the EDEN up close", () => {
  assert.ok(source("../src/components/showcase.tsx").includes("<ModelChips locale={locale}"), "the range cards open their models in a quick view");
  const compare = source("../src/components/compare.tsx");
  // « Celle avec le sèche-serviettes plus claire et plus chaleureuse. L'autre froide et sans ambiance » (18 December 2026).
  // Since 22 December 2026 the picture after has EDDFA's exact radiator, in its two colours.
  assert.ok(compare.includes('asset("scene-eden-80-before-froid")') && compare.includes('const after = asset("scene-eden-80-chaud-noir");') && compare.includes('type="range"'), "the comparison can also be moved from the keyboard");
  const details = source("../src/components/details.tsx");
  assert.ok(details.includes("t.detailPoints.map((point, index)") && /const places = \[(\{ x: 0\.\d+, y: 0\.\d+ \}(, )?){5}\];/.test(details), "the five points EDDFA wrote, each on its part of the photo");
  assert.deepEqual(messages.fr.detailPoints.map(point => point.title), ["Structure protégée", "Adaptation aux besoins", "Très économique", "Simple et pratique", "Conception guidée par le design"]);
  for (const locale of locales) {
    assert.equal(messages[locale].detailPoints.length, 5);
    for (const key of ["sameWallTitle", "detailsTitle"] as const) assert.equal(messages[locale][key].split("\n").length, 2, `${locale} ${key}`);
  }
  const globals = source("../src/app/globals.css");
  assert.ok(globals.includes(".hero-next::after") && globals.includes("@keyframes cue-light") && globals.includes("opacity: clamp(0, (1 - var(--cue)) * 1.8, 1)"), "the first section's cue invites the scroll and fades as the visitor scrolls");
});

// The user, 25 November 2026 (evening): no more sections, none removed; the pieces already there answer the visitor more.
test("the existing pieces answer the visitor: range previews, the flight to « Devis », the close-up, the film's steps, the sheet's rows", () => {
  const quick = source("../src/components/quick-view.tsx");
  assert.ok(quick.includes("export function RangeCardShell") && quick.includes("export function RangePreview") && quick.includes('if (event.pointerType === "mouse") preview?.(product);'), "pointing at a model's chip shows it in the card");
  const showcase = source("../src/components/showcase.tsx");
  assert.ok(showcase.includes("<RangeCardShell key={family.id}") && showcase.includes("<RangePhoto locale={locale}") && quick.includes("<RangePreview locale={locale} />") && showcase.includes("<ModelChips locale={locale}"), "the range cards carry the preview, the colours and the chips");
  const basket = source("../src/components/basket.tsx");
  assert.ok(basket.includes("flyToQuote(event.currentTarget)") && basket.includes('matchMedia("(prefers-reduced-motion: reduce)")'), "the article travels to « Devis », except for reduced motion");
  const details = source("../src/components/details.tsx");
  assert.ok(details.includes('"--zoom": near ? ZOOM : 1') && details.includes("const [near, setNear] = useState(false);") && details.includes('style={{ "--x": spot.x, "--y": spot.y }'), "the photo moves in on the chosen point only once the visitor picks one, and the points move with it");
  const story = source("../src/components/scroll-story.tsx");
  assert.ok(story.includes('className="story-steps"') && story.includes("onClick={() => go(index)}"), "the film's three requirements can be reached directly");
  assert.ok(source("../src/components/catalog.tsx").includes("selected={variant.id} onSelect={setVariantId}"), "a row of the sheet chooses the version");
  assert.ok(source("../src/components/galleries.tsx").includes('event.key !== "ArrowLeft" && event.key !== "ArrowRight"'), "the photo strip follows the arrow keys");
  const pages = source("../src/components/pages.tsx");
  const home = pages.slice(pages.indexOf("export function HomePage"), pages.indexOf("// One list grouped by range"));
  const parts = [...home.matchAll(/^    <(\w+)[ >]/gm)].map(match => match[1]);
  assert.deepEqual(parts, ["section", "AboutSection", "ScrollStory", "HomeGuide", "RangeDuo", "BeforeAfter", "DetailSpots", "section", "ProBand", "FaqSection", "CallToAction"], "no section added or removed");
});

test("nothing turns, glides or counts by itself but the first section's loop the client asked for; each requirement shows one of EDDFA's own facts", () => {
  const showcase = source("../src/components/showcase.tsx");
  assert.ok(!/setTimeout|setInterval|useAutoCycle/.test(showcase), "the ranges and the requirements stay still");
  assert.ok(showcase.includes("t.exigenceFacts[index]") && source("../src/components/scroll-story.tsx").includes("t.exigenceFacts[index]"), "each requirement shows one of EDDFA's own facts");
  assert.ok(showcase.includes("main.map(family =>") && showcase.includes("families.filter(family => family.towel)"), "EDEN, ECLAT and EXTRA side by side, from the client's list");
  // The one exception, asked for by the client on 18 December 2026: « tous les articles en boucle. Chaque image reste
  // 5 secondes ». It waits in a hidden tab and never runs by itself for reduced motion. Since 22 December 2026 the visitor
  // can lead it (the user: more interactive): a swipe, or a tap on the timer's segments; it waits while they point at them.
  const slides = source("../src/components/hero-slides.tsx");
  assert.ok(slides.includes("export const SLIDE_MS = 5000;") && slides.includes("const running = ready && count > 1 && !still, waiting = !seen || hidden || held;") && slides.includes("if (!running || waiting) return;"));
  assert.ok(slides.includes("const POUR_MS = 2000, SHOW_MS = 2200, PRESS_MS = 700;") && slides.includes("rest > 0 && !chosen.current && !spare ? ["), "the loop also shows each radiator's other colour, until the visitor picks one");
  assert.ok(slides.includes('matchMedia("(prefers-reduced-motion: reduce)")') && slides.includes('className="hero-slides" aria-hidden="true">'));
  assert.ok(!/hero-reel|Pause|aria-live/.test(slides), "no bar and no pause button over the pictures");
  assert.ok(slides.includes('addEventListener("touchmove", move, { passive: false })') && slides.includes("if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { from = null; return; }"), "a sideways swipe turns it, a vertical one stays the page's scroll");
  // Its small timer (the user, later that evening): in the words' column above the two buttons, one segment per article,
  // the current one filling in exactly SLIDE_MS; each one is a button named after its article (22 December 2026).
  assert.ok(slides.includes("export function HeroTimer({ locale }") && slides.includes("aria-label={heroSlides[index].label[locale]}") && slides.includes("onClick={() => lead.go(index)}"), "each segment leads to its article");
  assert.ok(source("../src/app/globals.css").includes('.hero-timer-tube::before { content: ""; position: absolute; inset: -27px -3px -14px; }'), "a thin line on a target as tall as a finger (3 + 27 + 14 = 44 px)");
  assert.ok(source("../src/app/globals.css").includes(".hero-timer.is-running .hero-timer-tube.is-now .hero-timer-heat { transition: none; animation: hero-timer-heat var(--slide-ms, 5s) linear both; }"));
  assert.ok(!source("../src/app/globals.css").includes(".hero-reel"), "the bar's styles are gone");
  assert.ok(heroSlides.length >= 1 && heroSlides[0].family === "eden");
  const galleries = source("../src/components/galleries.tsx");
  assert.ok(!galleries.includes("Autoplay") && galleries.includes('<div className="project-carousel filmstrip"'), "the photo strip moves only when the visitor moves it");
  const css = source("../src/app/layers.css") + source("../src/app/signature.css");
  assert.ok(!/@keyframes marquee|animation-timeline/.test(css), "no gliding strip and no photos drifting with the scroll");
  for (const locale of locales) {
    // The five facts EDDFA gave for its presentation (18 December 2026), and the three behind « Nos exigences ».
    assert.equal(messages[locale].facts.length, 5);
    assert.deepEqual(messages[locale].exigenceFacts.map(fact => fact.replace("صفاقس", "Sfax")), ["100 %", "EN 442", "Sfax"]);
  }
  assert.deepEqual(messages.fr.facts.map(fact => `${fact.value} => ${fact.label}`), ["Spécialité => Fabrication en aluminium", "Certifié EN 442 => Par Veritas", "100 % => Produit tunisien", "Environnement => Produits écologiques", "6 articles => Fabriqués par nos soins"]);
  const catalog = source("../src/components/catalog.tsx");
  assert.ok(catalog.includes("const heat = product.variants.map(variantOutput);"), "card figures: the heat given, for ECLAT as for EDEN (25 December 2026)");
});

// The client's notes, 18 December 2026: « Avez-vous une chaudière et une installation de chauffage central », the
// surface from 1.5 m² to « plus que 15 m² », in the same window the bathroom's height and, for EDEN, the pipe centres
// from 40 to 60 cm, no insulation question (40 W/m³), the colour last, and a summary with the name, the dimension, the
// colour and a photo.
test("the home guide: central heating decides the range, the room and the pipe centres decide the size, the colour comes last", () => {
  const guide = source("../src/components/guide.tsx");
  assert.ok(guide.includes("const power = requiredPower(surface, ceiling);") && guide.includes('recommend(offered, family.sizing, power, range === "eden" && centres !== null ? centres : undefined)') && guide.includes('const offered = range === "eclat" ? electricArticles(catalog, electric) : catalog.filter(product => product.category === range);'), "the same formula and choice as « Choisir son sèche-serviettes »");
  assert.ok(!/setInsulation|insulationLevels|insulationCoefficients/.test(guide + source("../src/components/sizing-calculator.tsx") + source("../src/lib/sizing.ts")), "no insulation question");
  assert.ok(guide.includes('window.sessionStorage.setItem("eddfa-room"') && source("../src/components/sizing-calculator.tsx").includes('window.sessionStorage.getItem("eddfa-room")'), "the room carries over to the calculator");
  assert.ok(guide.includes("<AddToQuote key={`${best.variant.id}-${best.units}`} locale={locale} lineId={`v:${best.variant.id}`} quantity={best.units} onAdd={() => { if (color) setLinePaint(`v:${best.variant.id}`, color); }} />"), "the advice goes into the quote, with its quantity and its colour");
  assert.ok(guide.includes("{edenCentres.map(value =>") && guide.includes('{range === "eden" && <div className="guide-centres">'), "the pipe centres, for EDEN only");
  assert.ok(guide.includes('<dl className="guide-summary">') && guide.includes("photoOf(best.product, best.variant, color)"), "the summary: name, dimension, colour and the photo in that colour");
  assert.equal(messages.fr.guideHeating, "Avez-vous une chaudière et une installation de chauffage central ?");
  assert.equal(messages.fr.guideTitle, "Trouver votre sèche-serviettes\nen trois étapes.");
  const eden = products.filter(product => product.category === "eden");
  assert.equal(recommend(eden, "thermal", requiredPower(5, 2.6), 500).best?.variant.id, "eden-100-500", "a 5 m² bathroom, 2.6 m high, pipe centres 50 cm: EDEN 100");
});

// The user, 25 November 2026 (late): the guide walks the visitor through one question at a time, like the booking on
// Rayda's site, and the close-up's points show their words in view on phones.
test("the guide asks one question at a time; on phones the close-up's card and the sheet read without scrolling sideways", () => {
  const guide = source("../src/components/guide.tsx");
  assert.ok(guide.includes("const RESULT = 3;") && guide.includes("{step === 0 && <fieldset") && guide.includes("{step === 1 && <fieldset") && guide.includes("{step === 2 && <fieldset") && guide.includes("{step === RESULT && <div className=\"guide-result\">"), "one question per step, then the answer");
  assert.ok(guide.includes("<form key={step}") && guide.includes("onClick={() => go(behind)}") && guide.includes("onClick={() => go(n)}"), "the next question takes the place of the last; « Retour » and the answers so far go back");
  assert.ok(guide.includes("const refuse = (message: string) => { setMissing(message); shake(choices.current); };") && guide.includes("if (step === 0 && !range) return refuse(t.guidePick);") && guide.includes('if (step === 1 && range === "eden" && centres === null) return refuse(t.guidePickCentres);') && guide.includes("if (step === 2 && !color) return refuse(t.guidePickColor);"), "« Continuer » asks for an answer first (and the answers shake, since 26 November 2026)");
  for (const locale of locales) {
    const t = messages[locale];
    assert.equal(t.guideSteps.length, 3);
    assert.ok(t.guideProgress.includes("{n}") && t.guideContinue && t.guideBack && t.guideShow && t.guideRestart && t.guideChange && t.guidePick && t.guideResult);
  }
  const details = source("../src/components/details.tsx");
  assert.ok(details.includes('className="details-card"') && details.includes("onClick={() => step(1)}") && details.includes('scrollIntoView({ block: "nearest"'), "on phones a tapped point shows its words right under the photo");
  assert.ok(source("../src/components/spec-table.tsx").includes("data-label={column.label}"), "on phones each version of the sheet is a card with its values named");
  const css = source("../src/app/signature.css");
  assert.ok(css.includes(".guide-step.from-next") && css.includes(".details-card { grid-area: card;"), "the steps slide in; the card has its place on phones");
});

// The user, 25 November 2026 (night): the logo animated between pages and on every load, like the leaf on Rayda's site.
test("the logo is drawn, builds itself on the curtain between pages and on every load, and warms up in the header", () => {
  const logo = source("../src/components/logo.tsx");
  assert.ok(logo.includes('viewBox="-16 -16 2162 561"') && !/fill="#|fill='#/.test(logo), "the drawing keeps the picture's place and takes its colours from CSS");
  assert.equal((logo.match(/^  "M/gm) ?? []).length, 4, "four letters: D, D, F, A");
  assert.ok(logo.includes("const bars: [number, number][] = [[466, 33], [417, 33], [290, 33], [240, 34], [90, 33], [41, 33]];"), "six bars in three pairs, measured on the logo");
  const shell = source("../src/components/site-shell.tsx");
  assert.ok(shell.includes("<EddfaLogo className=\"brand-logo\"") && !shell.includes("logo.optimized.webp"), "the header and footer show the drawn logo");
  assert.ok(shell.includes("<div className={`page-curtain is-${curtain}`}") && shell.includes('<EddfaLogo className="curtain-logo" />'), "the curtain carries the logo");
  assert.ok(shell.includes('if (link.hasAttribute("aria-haspopup") || link.hasAttribute("data-no-curtain")) return;'), "a model chip opens its quick view without the curtain");
  assert.ok(shell.includes('useState<CurtainPhase>("intro")') && shell.includes('show("leaving")') && shell.includes('show("arriving")'), "on load, when leaving and when arriving");
  const css = source("../src/app/signature.css");
  assert.ok(css.includes(".page-curtain.is-intro { animation: curtain-lift") && css.includes(".page-curtain.is-leaving { pointer-events: auto; animation: curtain-cover") && css.includes(".page-curtain { display: none !important; }"), "the curtain lifts by itself and stays away for reduced motion");
});

test("contact and quote: EDDFA's number is never the example, WhatsApp appears only once EDDFA confirms its number", () => {
  for (const file of ["inquiry-form", "quote-builder"]) assert.ok(!source(`../src/components/${file}.tsx`).includes('placeholder="31 547 491"'), `${file}: neutral example`);
  assert.equal(company.whatsapp, null);
  assert.equal(whatsappHref("x"), null);
  company.whatsapp = "21600000000";
  assert.equal(whatsappHref("2 × EDEN 80"), "https://wa.me/21600000000?text=2%20%C3%97%20EDEN%2080");
  company.whatsapp = null;
  assert.ok(source("../src/components/quote-builder.tsx").includes('query.profil === "pro" ? "professional" : "individual"'), "installers arrive with the professional box chosen");
  const pages = source("../src/components/pages.tsx");
  const contact = pages.slice(pages.indexOf("export function ContactPage"), pages.indexOf("export function QuotePage"));
  assert.ok(!contact.includes("<CallToAction"), "the contact page ends with its form");
  const shell = source("../src/components/site-shell.tsx");
  assert.ok(shell.includes("<bdi>{family.name}</bdi><span> · {family.kind[locale]}</span>"), "the footer keeps the space before the dot on phones");
  assert.ok(shell.includes('<ClipboardList size={20} /><span className="rail-label">{t.nav[5]}</span>'), "the quote button shows a quote, not a chat bubble");
});

// The user's decision of 14 November 2026 (night): the product, range and gallery photos are bathroom scenes, with no
// label on the page, each recorded in ASSET-PROVENANCE.md with how it was made and checked. The client's notes, 18
// December 2026: « Utiliser seulement les photos de nos sèche-serviettes car il y a des photos qui sont différentes de nos
// articles ». The user, the same day: « use the UGC pipeline to create photos that match with the style of our website…
// the details of the product has to be right ». So every picture is one of EDDFA's own photos (photo-*) or a scene made
// from EDDFA's photo of that very article, counted tube by tube against it; the scenes that showed another radiator
// (scene-eden-100, scene-eden-120, the ECLAT CLASSIC and SERVICE scenes, the first section's old photo) are used nowhere.
test("photos: products, ranges and galleries show EDDFA's articles only, each recorded, none labelled on the page", () => {
  const own = (image: string) => /^\/eddfa\/photo-[a-z0-9-]+\.webp$/.test(image);
  // The evening's scenes that shared the same few rooms, replaced by pictures in rooms of their own (the user, 18 December
  // 2026: « give more variations because this is getting very repetitive »).
  const retired = ["scene-eden-100", "scene-eden-120", "scene-eclat-classic", "scene-eclat-classic-terracotta", "scene-eclat-service", "hero-eden", "hero-eden-phone", "hero-eden-alt1", "hero-eden-alt2", "scene-eden-100-blanc", "scene-eclat-confort-noir", "scene-eden-120-noir", "scene-michelaire", "scene-eden-100-noir", "scene-eclat-classique-noir", "scene-eden-80-blanc", "scene-eden-120-blanc", "scene-eole-confort", "scene-elan", "scene-eclat-classique-blanc", "scene-eole-forever", "hero-eden-100", "hero-eden-100-phone", "hero-eclat", "hero-eclat-phone", "hero-extra", "hero-extra-phone", "hero-eole", "hero-eole-phone", "hero-elan", "hero-elan-phone", "hero-elan-rtl", "hero-eden-paris", "hero-eclat-jardin", "hero-extra-travertin", "hero-eole-balcon", "hero-elan-garage", "hero-elan-garage-rtl", "hero-eclipse", "hero-eclipse-rtl", "hero-eole-balcon-v2", "hero-eole-balcon-phone-v2", "hero-elan-garage-v2", "hero-elan-garage-rtl-v2", "hero-elan-garage-phone-v2", "hero-elan-garage-phone-rtl-v2", "hero-eclipse-v2", "hero-eclipse-rtl-v2", "hero-eclipse-phone-v2", "hero-eclipse-phone-rtl-v2", "hero-eden-paris-phone", "hero-eclat-jardin-phone", "hero-extra-travertin-phone", "hero-eole-balcon-phone", "hero-elan-garage-phone", "hero-eclipse-phone",
    // 22 December 2026, EDDFA's voice notes: no round uprights (the former white ECLAT CONFORT), never a bare ECLIPSE stick.
    // The same afternoon (Abbas: « exactly the shape »): the rooms whose radiator was only close to EDDFA's; the same rooms now hold the exact one, in each colour.
    "hero-eden-paris-v2", "hero-eden-paris-phone-v2", "hero-eclat-jardin-v2", "hero-eclat-jardin-phone-v2", "hero-extra-travertin-v2", "hero-extra-travertin-phone-v2", "scene-eden-80", "scene-eden-80-wide", "scene-eden-80-after-chaud", "scene-eden-80-blanc-sauge", "scene-eden-100-blanc-paris", "scene-eden-100-noir-scandi", "scene-eden-120-noir-zellige", "scene-eden-120-blanc-anthracite", "scene-eden-150-noir-pierre", "scene-eden-150-blanc-tadelakt", "scene-eclat-classique-noir-metro", "scene-eclat-classique-blanc-bleu", "scene-eclat-confort-blanc-noyer", "scene-eclat-confort-noir-jardin", "scene-eclat-confort-bain-wide", "scene-eclat-nounou-rose", "scene-eclat-nounou-turquoise", "scene-michelaire-travertin",
    "scene-eclat-confort", "scene-eclat-confort-wide", "scene-eclipse", "scene-eclipse-entree", "hero-eclipse-buanderie", "hero-eclipse-buanderie-rtl", "hero-eclipse-buanderie-phone", "hero-eclipse-buanderie-phone-rtl", "hero-tile-eclipse"].map(asset);
  const provenance = source("../ASSET-PROVENANCE.md");
  const row = (image: string) => provenance.split("\n").find(line => line.startsWith(`| ${image.replace(/^\/eddfa\//, "").replace(/\.webp$/, "")} |`)) ?? "";
  const allowed = (image: string) => own(image) || (isScene(image) && !retired.includes(image) && /checked|counted/i.test(row(image)));
  for (const product of products) assert.ok(product.image === "" ? !product.gallery.length : product.gallery[0] === product.image && product.gallery.every(allowed), `${product.id} shows EDDFA's article only`);
  // Since 22 December 2026 (afternoon) a finish is the same room with the radiator painted: its picture is a gallery picture's twin.
  for (const product of products) for (const [paint, image] of Object.entries(product.colors ?? {})) assert.ok(product.gallery.some(item => inPaint(item, paint as Paint) === image) && allowed(image!), `${product.id}: each finish shows one of its own rooms`);
  assert.deepEqual(products.filter(product => !product.image).map(product => product.id), [], "every article has its pictures (EDEN 150 and ECLAT NOUNOU since 22 December 2026)");
  for (const item of inspirations) assert.ok(allowed(item.image), `${item.id} shows one of EDDFA's articles`);
  for (const family of families) assert.ok(!family.image || allowed(family.image), `${family.id} shows one of EDDFA's articles`);
  const slidePictures = (slide: (typeof heroSlides)[number]) => [slide.wide, slide.tall, ...(slide.wideRtl ? [slide.wideRtl] : []), ...(slide.tallRtl ? [slide.tallRtl] : [])];
  for (const family of families) assert.ok(allowed(rangeTiles[family.id]), `${family.id}: its tile`);
  for (const slide of heroSlides) for (const image of slidePictures(slide)) assert.ok(allowed(image), `${slide.id}: ${image}`);
  const used = new Set([...products.flatMap(product => product.gallery), ...inspirations.map(item => item.image), ...families.flatMap(family => family.image ? [family.image] : []), "/eddfa/photo-atelier-cnc.webp", "/eddfa/scene-eden-80-before-froid.webp", "/eddfa/scene-eden-80-chaud-noir.webp", ...Object.entries(scenes).flatMap(([name, scene]) => scene.paints.map(paint => `/eddfa/${name}-${paint}.webp`)), ...heroSlides.flatMap(slidePictures), ...families.map(family => rangeTiles[family.id])]);
  assert.ok(used.size >= 50);
  for (const image of used) {
    const name = image.replace(/^\/eddfa\//, "").replace(/\.webp$/, "");
    assert.ok(row(image), `${name} is recorded in ASSET-PROVENANCE.md`);
    assert.ok(existsSync(new URL(`../public/eddfa/${name}.optimized.webp`, import.meta.url)), `${name} is in public/eddfa`);
  }
  for (const image of retired) assert.ok(!used.has(image), `${image} is not shown`);
  for (const file of ["catalog", "galleries", "showcase", "pages", "sizing-calculator"]) assert.ok(!source(`../src/components/${file}.tsx`).includes("scene-chip"), `${file}: no label on the photos`);
  const pages = source("../src/components/pages.tsx");
  assert.ok(pages.includes('<section className="hero"><HeroSlides locale={locale} />'), "the first section shows the articles in turn");
  // « Remplacer la photo générale de EDDFA par la photo du CNC » and « Supprimer le sous-titre l'équipe de EDDFA ».
  assert.ok(pages.includes('<Photo src={asset("photo-atelier-cnc")}') && !pages.includes("team-straight") && !pages.includes("teamPlate"), "the CNC photo, without the team's name");
});

// « tous les articles en boucle » (18 December 2026): one slide per article range, in the client's order, ECLIPSE
// included since EDDFA sent its photos the same evening. ELAN's engraved name and the EDDFA on ECLIPSE's cap are never
// mirrored: Arabic gets the same room with the article on the other side.
test("the first section shows each range's article in turn, no writing ever mirrored", () => {
  assert.deepEqual(heroSlides.map(slide => slide.family), ["eden", "eclat", "extra", "eole", "elan", "eclipse"]);
  for (const slide of heroSlides) for (const locale of locales) assert.ok(slide.label[locale].startsWith(familyById(slide.family)!.name), `${slide.id} ${locale}`);
  const written = heroSlides.filter(slide => slide.keepText);
  assert.deepEqual(written.map(slide => [slide.id, slide.wideRtl, slide.tallRtl]), [["elan", asset("hero-elan-garage-rtl-v3"), asset("hero-elan-garage-phone-rtl-v3")], ["eclipse", asset("hero-eclipse-balai-rtl"), asset("hero-eclipse-balai-phone-rtl")]]);
  assert.ok(heroSlides.filter(slide => !slide.keepText).every(slide => !slide.wideRtl && !slide.tallRtl), "the others are plain rooms, mirrored in Arabic");
  assert.ok(source("../src/app/globals.css").includes('[dir="rtl"] .hero-poster:is(.keep-text, .is-rtl-cut) { scale: none; object-position: 15% center; }'), "their Arabic pictures are framed from the article's side");
  // Framed further back (the user, 18 December 2026: « not too zoomed in and not too far », « especially … the mobile
  // version »), then EOLE outdoors and ELAN and ECLIPSE in real rooms (« the EOLE … should be an outside kind of
  // product and not inside »).
  const slide = (id: string) => heroSlides.find(item => item.id === id)!;
  assert.deepEqual([slide("eole").wide, slide("eole").tall], [asset("hero-eole-terrasse"), asset("hero-eole-terrasse-phone")], "EOLE on a rooftop terrace");
  assert.deepEqual([slide("elan").wide, slide("elan").tall], [asset("hero-elan-garage-v3"), asset("hero-elan-garage-phone-v3")], "ELAN in a real garage");
  assert.deepEqual([slide("eclipse").wide, slide("eclipse").tall], [asset("hero-eclipse-balai"), asset("hero-eclipse-balai-phone")], "ECLIPSE in the same laundry room, with its broom (22 December 2026)");
  // The same three rooms, with EDDFA's exact radiator in each of its colours (22 December 2026).
  assert.deepEqual(["eden", "eclat", "extra"].map(id => [slide(id).wide, slide(id).tall]), [["hero-eden-paris-blanc", "hero-eden-paris-phone-blanc"], ["hero-eclat-jardin-noir", "hero-eclat-jardin-phone-noir"], ["hero-extra-travertin-noir", "hero-extra-travertin-phone-noir"]].map(pair => pair.map(asset)));
});

// Every range page and the ranges band show a picture of the article (the user, 18 December 2026, evening: « include
// like a kind of a preview picture of what EOLE, ELAN and ECLIPSE are »), and ECLIPSE has its article from EDDFA's
// « Fiche technique »: two lengths, 2.2 cm, 0.12 cm, silver grey.
test("ECLIPSE: its article from EDDFA's data sheet, and a picture for every range", () => {
  for (const family of families) assert.ok(family.image, `${family.id} has a picture`);
  const eclipse = products.find(product => product.category === "eclipse")!;
  assert.deepEqual(eclipse.variants.map(variant => variant.dimensions[0]), [1400, 1750]);
  const specs = Object.fromEntries(eclipse.specs!.map(item => [item.label.fr, item.value.fr]));
  assert.equal(specs["Diamètre extérieur"], "2,2 cm");
  assert.equal(specs["Épaisseur"], "0,12 cm");
  assert.equal(specs["Couleur"], "Gris argent");
  assert.equal(familyById("eclipse")!.highlights.length, 5);
  assert.ok(source("../src/components/showcase.tsx").includes('const preview = rangeTiles[family.id] ?? family.image;'), "the band shows each range's tile");
});

// One button for the languages and one for EDDFA's numbers (the user, 18 December 2026, evening): no side-by-side
// language links and no row of phone chips left.
test("the languages and the phone numbers each sit behind one button", () => {
  const shell = source("../src/components/site-shell.tsx"), pages = source("../src/components/pages.tsx"), menus = source("../src/components/menus.tsx");
  assert.ok(shell.includes("<LanguageMenu locale={locale} pathname={pathname} onNavigate={onNavigate} />") && !shell.includes("language-links"));
  assert.ok(shell.includes('<PhoneMenu locale={locale} tone="dark" />') && pages.includes('<PhoneMenu locale={locale} tone="light" />'));
  assert.ok(!/company\.phones\.map\(number => <a key=\{number\.tel\} className="contact-chip"/.test(shell + pages), "no row of phone chips");
  assert.ok(menus.includes("aria-expanded={open}") && menus.includes('event.key !== "Escape"') && menus.includes("company.phones.map"));
  for (const locale of locales) assert.ok(messages[locale].languageMenu && messages[locale].phoneMenu, locale);
});

// The user, 25 November 2026 (night), from their phone: every page's first section like the Photos page's, every link
// opening its page at the top, and the first section's arrow answering the visitor.
test("every inner page opens like the Photos page: the title and the breadcrumbs over the film, nothing else", () => {
  const pages = source("../src/components/pages.tsx");
  assert.ok(!pages.includes("aside={") && !pages.includes("aside?:"), "no band carries a chip track any more");
  assert.ok(pages.includes('<div className="container crumb-row"><nav className="breadcrumbs"'), "the band ends on the breadcrumbs");
  assert.equal((pages.match(/<PageTrack /g) ?? []).length, 3, "the products, range and « Présentation » pages start their plate with their chip track");
  assert.ok(pages.includes('<div className="page-heading"><p>{t.catalogText}</p><PageTrack'), "the products page offers its ranges under its first words");
  assert.ok(source("../src/app/layers.css").includes(".page-track {"));
});

test("every link of the site opens its page at the top, and a link to a part of a page lands on that part", () => {
  const shell = source("../src/components/site-shell.tsx");
  assert.ok(!shell.includes("scroll={") && !shell.includes("usePageArrival"), "no header link keeps the previous page's scroll");
  assert.ok(shell.includes("toTop.current = !url.hash;") && shell.includes('window.scrollTo({ top: 0, left: 0, behavior: "instant" });'), "the next page opens at its top, under the curtain");
  assert.ok(shell.includes('window.addEventListener("popstate", back);'), "Back and Forward keep their place");
});

test("the first section's arrow answers the visitor: pointing, pressing, clicking and scrolling", () => {
  const cue = source("../src/components/hero-next.tsx");
  assert.ok(cue.includes('node.style.setProperty("--cue", progress.toFixed(3));') && cue.includes('node.toggleAttribute("data-gone", progress >= 0.98);'), "the scroll pours the light down the rail and the cue fades");
  assert.ok(cue.includes('href={`#${target}`}') && cue.includes('<span className="cue-ring" aria-hidden="true"><ArrowDown size={18} /></span>'), "a click glides to the next section; the arrow sits in a ring");
  const globals = source("../src/app/globals.css");
  for (const rule of [".hero-next:hover .cue-ring", ".hero-next:active .cue-ring", ".hero-next:focus-visible .cue-ring", "calc(var(--cue) * 100%)", ".hero-next[data-gone]"]) assert.ok(globals.includes(rule), rule);
  for (const sheet of ["layers", "signature"]) assert.ok(!source(`../src/app/${sheet}.css`).includes("cue-ring"), `${sheet}.css leaves the first section alone`);
});

// The user, 18 December 2026 (night), with a screenshot of his iPhone: « in the phone version make sure that the first
// section is taking the whole entire screen space and make sure that the interactive component that says scroll is more
// interactive and visible », then, of a first try: « make it more seen, not change the style entirely ».
test("phones: the first section fills the screen, and its cue keeps its look, easier to see, above Safari's bar", () => {
  const globals = source("../src/app/globals.css");
  assert.ok(globals.includes(".hero { --small-vh: 100svh; --bar-room: 0px; min-height: max(calc(100lvh - var(--mobile-header-height)), calc(var(--small-vh) - var(--mobile-header-height) + var(--bar-room))); }"), "at least the screen's whole height");
  assert.ok(globals.includes("@supports (-webkit-touch-callout: none) and (height: 100lvh) {") && globals.includes(".hero { --bar-room: 96px; }"), "on iPhones the picture runs under Safari's floating bar");
  assert.ok(globals.includes(".hero-next { bottom: calc(18px + max(0px, 100% - var(--small-vh) + var(--mobile-header-height))); }"), "the cue stays above the bar");
  assert.ok(globals.includes(".hero-next { min-height: 44px; inset-inline: calc(var(--gutter) / 2) auto; margin-inline: 0;"), "on phones it stands on the start side, clear of the article");
  const cue = source("../src/components/hero-next.tsx");
  assert.ok(!/cue-label|cue-rail|cue-arrow|cue-glint/.test(globals + cue), "the same words, rail and ring as before");
  assert.ok(globals.includes("border: 1.5px solid rgb(35 37 38 / 70%); border-radius: 50%; background: rgb(242 241 239 / 55%);") && globals.includes(".hero-next > span:first-child { text-shadow:"), "a little darker, readable over every room");
  assert.ok(cue.includes("onPointerDown={() => press(true)}") && cue.includes('node.setAttribute("data-launch", "");') && globals.includes(".hero-next[data-launch] .cue-ring svg { animation: cue-launch"), "a press sinks the ring at once, a click drops the arrow through it");
});

// The user, 25-26 November 2026 (night): the arrow keeps bouncing until the visitor scrolls; charcoal words on the bright
// marble; « Voir nos produits » under « Contactez-nous »; the light aluminium film on a few marble sections.
test("the first section reads in charcoal on the bright marble, and its arrow bounces until the visitor scrolls", () => {
  const globals = source("../src/app/globals.css");
  assert.ok(globals.includes("padding-block: 120px 60px; color: var(--graphite); }") && globals.includes(".hero-content p { color: rgb(35 37 38 / 84%);"), "the words are in the countertop's charcoal");
  assert.ok(globals.includes(".hero-shade { position: absolute; inset: 0; background: radial-gradient(") && globals.includes('[dir="rtl"] .hero-shade { scale: -1 1; }'), "a veil of marble behind the words, mirrored in Arabic");
  assert.ok(globals.includes(".hero-actions { display: inline-grid; gap: 12px; }") && globals.includes(".hero .pill-button.hero-products {"), "the two buttons, one under the other, the same width");
  assert.ok(globals.includes(".hero-next:not([data-scrolled]) .cue-ring { animation: cue-bounce 1.8s infinite; }") && globals.includes("@keyframes cue-bounce"), "the arrow bounces until the visitor scrolls");
  assert.ok(source("../src/components/hero-next.tsx").includes('node.toggleAttribute("data-scrolled", progress > 0.005);'));
  assert.ok(source("../src/app/layers.css").includes(".site-header:not(.solid):not(.stuck) { background: rgb(35 37 38 / 86%);"), "the header stays dark over the bright photo");
});

test("a few marble sections carry the light aluminium film", () => {
  const uses = source("../src/components/pages.tsx").split('<FilmLoop name="aluminium-light" wide className="plate-film" />').length - 1 + source("../src/components/guide.tsx").split('<FilmLoop name="aluminium-light" wide className="plate-film" />').length - 1;
  assert.equal(uses, 4, "the guide, the questions, Contact and the products chapter of « Présentation »");
  assert.ok(source("../src/components/film.tsx").includes('export type LoopName = "aluminium" | "aluminium-light";'), "EDEN's and ECLAT's rooms are painted photos since 22 December 2026, not films");
  assert.ok(source("../src/app/signature.css").includes(".plate-film { position: absolute; inset: 0; z-index: -2;"));
});

test("phones get a tall photo of the same bathroom, with the words above it", () => {
  const media = source("../src/components/media.tsx");
  assert.ok(media.includes('<source media="(max-width: 640px), (max-width: 921px) and (orientation: portrait)" srcSet={phone.srcSet} sizes="100vw" width={1080} height={1910} />'), "phones and upright tablets load the tall photo, computers the wide one");
  for (const slide of heroSlides) for (const image of [slide.tall, ...(slide.tallRtl ? [slide.tallRtl] : [])]) {
    const tall = image.replace(/^\/eddfa\//, "").replace(/\.webp$/, "");
    assert.ok(existsSync(new URL(`../public/eddfa/${tall}.optimized.webp`, import.meta.url)), tall);
    assert.ok(source("../ASSET-PROVENANCE.md").includes(`| ${tall} |`), `the tall photo ${tall} is recorded`);
  }
  // The article never shows mirrored writing in Arabic: the slides with writing have their own phone picture too.
  for (const slide of heroSlides.filter(item => item.keepText)) assert.ok(slide.wideRtl && slide.tallRtl, `${slide.id}: its own Arabic pictures`);
  const globals = source("../src/app/globals.css");
  assert.ok(globals.includes(".hero { align-items: flex-start; overflow: clip; background: rgb(181 162 146); }") && globals.includes("aspect-ratio: 1080 / 1910;"), "on phones the words sit at the top and the bathroom shows under them");
  // Held by its bottom edge and always filling the section, so the article (about 52 to 85 % of the picture, on its right) stands whole.
  assert.ok(globals.includes("@media (min-width: 641px) and (max-width: 921px) and (orientation: portrait) {\n  .hero { overflow: clip; }"), "upright tablets place it as phones do, the words on the start half");
  assert.ok(globals.includes("bottom: 0; right: 0; width: auto; min-width: 100%; height: max(100%, calc(100vw * 1910 / 1080));") && globals.includes('[dir="rtl"] .hero-poster { right: auto; left: 0; object-position: 0 100%; }'), "the phone picture fills the section from its bottom edge, held on the article's side");
});

test("the buttons at the top of the pages look like the Photos page's « Tout / EDEN / ECLAT »", () => {
  const nav = source("../src/components/range-nav.tsx");
  assert.ok(nav.includes('className={index === chosen ? "chosen" : undefined}') && nav.includes('style={{ "--count": links.length } as React.CSSProperties}'), "one track, the chosen button in charcoal");
  assert.ok(nav.includes("top <= line") && nav.includes("hold.current = { index, until: performance.now() + 2500 }; setSpot(index);"), "for parts of a page, the chosen button follows the part on screen, and stays on a tapped one while the page glides");
  assert.ok(nav.includes('<span ref={pill} className="range-pill" aria-hidden="true" />') && nav.includes("thumb.style.translate = `${(inner.left - outer.left) / scale}px ${(inner.top - outer.top) / scale}px`;"), "the charcoal pill glides to the chosen button, as on the Photos page");
  const layers = source("../src/app/layers.css");
  assert.ok(layers.includes(".range-nav[data-pill] a.chosen { background: transparent; }") && layers.includes(".range-pill, .soft-details::details-content"), "the pill takes over from the button's own charcoal, and keeps still for reduced motion");
  assert.ok(layers.includes(".range-nav ul { display: grid; grid-template-columns: repeat(var(--count), minmax(0, 1fr)); margin: 0; padding: 4px; list-style: none; border: 1px solid var(--line-soft); border-radius: 999px; background: var(--marble-2); }"), "the same track as the Photos page");
  assert.ok(layers.includes(".range-nav a.chosen { background: var(--graphite); color: var(--brass); }") && layers.includes(".range-nav ul:has(> li:nth-child(4)) { grid-template-columns: repeat(6, minmax(0, 1fr)); border-radius: 28px; }"), "charcoal and brass; two lines on phones beyond three buttons");
  assert.ok(!layers.includes("data-overflow"), "nothing runs off the screen any more");
});

// Ideas from Rayda's site, in EDDFA's own materials (the user, 18 December 2026, night: « take the Issolatej website as a
// reference … see what kind of components or interactivity kind of things that you can add »).
test("Issolatej ideas: the ranges with their pictures in the menu, the newest marked, the article following on computers, the quote's details in steps", () => {
  const shell = source("../src/components/site-shell.tsx");
  assert.ok(shell.includes('className="nav-dropdown nav-panel"') && shell.includes('<Photo src={rangeTiles[family.id]} alt="" sizes="96px" />'), "« Produits » opens the ranges with a picture of each article");
  assert.ok(shell.includes('{newRanges.includes(family.id) && <span className="new-tag">{t.newTag}</span>}') && shell.includes("{t.allProducts}"), "the newest range is marked, every product one tap away");
  assert.deepEqual(newRanges, ["eclipse"]);
  for (const locale of locales) assert.ok(messages[locale].newTag && messages[locale].allProducts && messages[locale].quoteFormSteps.length === 3 && messages[locale].nextStep, locale);
  const catalog = source("../src/components/catalog.tsx");
  assert.ok(catalog.includes("setFollow(Boolean(box) && box!.getBoundingClientRect().bottom < 0 && (!footer || footer.getBoundingClientRect().top > window.innerHeight - 24));") && catalog.includes('window.addEventListener("scroll", queue, { passive: true });') && catalog.includes('{follow && <aside className="follow-quote"'), "the article follows once its button has scrolled away");
  const css = source("../src/app/signature.css");
  assert.ok(css.includes(".follow-quote { display: none; }\n@media (min-width: 1025px) {\n  .follow-quote { position: fixed;"), "on computers only: nothing floats over the page on phones or tablets");
  const quote = source("../src/components/quote-builder.tsx");
  assert.ok(quote.includes('<div className="quote-step" data-step="0" hidden={formStep !== 0}>') && quote.includes('<div className="quote-step" data-step="2" hidden={formStep !== 2}>'), "the details in three steps, every field kept in the form");
  assert.ok(quote.includes("if (!checkStep(form, formStep)) return;") && quote.includes("for (let n = 0; n <= lastStep; n += 1) if (!checkStep(form, n)) return;"), "each step checked on its own, all of them before the request is prepared");
  assert.ok(quote.includes("{t.nextStep}{t.quoteFormSteps[formStep + 1]}") && quote.includes('<RadiatorMark key={formStep} warm={(formStep + 1) * 2} className="guide-progress-mark" />'), "what comes next is said, and the radiator warms with each step");
  assert.ok(source("../src/app/globals.css").includes(".hero .pill-button.hero-products { border-color: var(--graphite); background: rgb(242 241 239 / 74%);"), "the outlined button stays readable over the real rooms");
  assert.ok(css.includes(".quote-step[hidden], .quote-form[hidden] { display: none; }") && css.includes(".desktop-nav .nav-panel:not([hidden]) {"), "a hidden step, a hidden form and a closed menu stay hidden");
});
