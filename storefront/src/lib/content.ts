export type Locale = "fr" | "ar" | "en";
export type Localized = Record<Locale, string>;
// English joined French and Arabic on the client's notes of 18 December 2026 (« Pour les langues si c'est possible,
// ajouter l'anglais »).
export const locales: Locale[] = ["fr", "ar", "en"];
export const languageNames: Record<Locale, string> = { fr: "Français", ar: "العربية", en: "English" };
export function isLocale(value: string): value is Locale { return locales.includes(value as Locale); }
export const isRtl = (locale: Locale) => locale === "ar";
/** The label's colon: French puts a space before it. */
export const colon = (locale: Locale) => locale === "fr" ? " : " : ": ";

// Supplied catalog data. These IDs are local content keys, not manufacturer SKUs. Dimensions are kept in millimetres
// (shown in centimetres everywhere, lib/products.ts),
// height × width × depth for the towel radiators and length × width × thickness for EOLE; 0 where EDDFA gives no
// figure (MICHELAIRE's width, for instance), and the site then leaves it out.
export type ProductVariant = {
  id: string;
  dimensions: [number, number, number];
  thermalPower: number;
  centres?: number;
  resistance?: number;
  weight?: number;
  // Tubes (or blades, or drying bars) of this version, top group first, when they differ from the product's.
  tubeGroups?: number[];
  elements?: number;
  load?: number;
  totalLoad?: number;
  // A version's own name, when the versions are not sizes (ECLAT NOUNOU: Classique and Confort).
  name?: string;
  // The picture that shows this very version (ECLAT NOUNOU: one per version).
  image?: string;
  price?: number | null;
};
export type Category = "eden" | "eclat" | "extra" | "eole" | "elan" | "eclipse" | "bundle";
export type Finish = "blanc" | "noir";
// ECLAT NOUNOU comes in its own two colours.
export type Paint = Finish | "rose" | "turquoise";
export type ProductDocument = { label: Localized; href: string };
export type CatalogProduct = {
  id: string;
  handle: string;
  title: Localized;
  description: Localized;
  category: Category;
  bundleComponents?: { title: Localized; version: string; quantity: number }[];
  tubes?: number;
  // The real grouping of the tubes, top group first (counted on EDDFA's photos, December 2026).
  tubeGroups?: number[];
  installation: Localized;
  variants: ProductVariant[];
  // EDDFA's own photo of the article; "" when EDDFA has not sent one yet (the site then shows the drawing).
  image: string;
  gallery: string[];
  // The article in each colour, from EDDFA's photos: the guide shows the colour the visitor chose.
  colors?: Partial<Record<Paint, string>>;
  specs?: { label: Localized; value: Localized }[];
  documents?: ProductDocument[];
  // Installation steps of the article's own notice (EOLE, ELAN, ECLAT NOUNOU), in place of the general guide.
  steps?: { title: Localized; text: Localized }[];
  advice?: Localized;
  // Installation video supplied by EDDFA: a YouTube link or a file under /public. Shown only when present.
  installationVideo?: string;
  // Where EDDFA publishes the video when it is not on the site (its Facebook page for ECLAT).
  videoPage?: string;
  // Not offered by the sizing tools (ECLAT NOUNOU is for a baby's room, not a bathroom).
  noSizing?: boolean;
  price: null;
  purchasable: false;
};

export const asset = (name: string) => `/eddfa/${name}.webp`;
export const doc = (name: string) => `/eddfa/docs/${name}.pdf`;
// Scenes made with AI from EDDFA's own product photos (see ASSET-PROVENANCE.md).
export const isScene = (image: string) => /\/(scene|closer|hero|tile)-[a-z0-9-]+(\.optimized)?\.webp$/.test(image);

const same = (text: string): Localized => ({ fr: text, ar: text, en: text });
const cm = (text: string) => same(text);

// EDEN, from EDDFA's table of 18 December 2026: four heights, five pipe centres each (40 to 60 cm); the overall width
// is the centres plus 2.5 cm. Weights in kg, powers in W.
const edenTable: Record<number, [number, number][]> = {
  80: [[3.02, 354], [3.19, 385], [3.37, 417], [3.55, 449], [3.73, 480]],
  100: [[3.79, 455], [4.01, 497], [4.23, 538], [4.46, 579], [4.69, 621]],
  120: [[4.55, 557], [4.83, 608], [5.10, 659], [5.39, 710], [5.66, 761]],
  150: [[5.52, 674], [5.85, 735], [6.18, 796], [6.51, 857], [6.85, 917]],
};
export const edenCentres = [400, 450, 500, 550, 600];
const edenVariants = (height: number): ProductVariant[] => edenTable[height].map(([weight, power], index) => {
  const centres = edenCentres[index];
  return { id: `eden-${height}-${centres}`, dimensions: [height * 10, centres + 25, 25], centres, thermalPower: power, weight };
});
const edenInstallation: Localized = {
  fr: "À raccorder à une chaudière de chauffage central. Choisissez l’entraxe (de 40 à 60 cm) qui correspond à vos arrivées d’eau, et faites vérifier les raccordements par un installateur qualifié.",
  ar: "يُربط بمرجل التدفئة المركزية. اختر المسافة بين محوري التوصيل (من 40 إلى 60 سم) المناسبة لمداخل الماء لديك، واعهد بالتحقق من التوصيلات إلى فني مؤهل.",
  en: "Connects to a central heating boiler. Choose the pipe centres (40 to 60 cm) that match your water connections, and have a qualified installer check the connections.",
};
const edenSpecs = [
  { label: { fr: "Purgeur", ar: "صمام إخراج الهواء", en: "Bleed plug" }, value: { fr: "Bouchon purgeur en laiton nickelé, en haut de chaque collecteur", ar: "سدادة لإخراج الهواء من النحاس المطلي بالنيكل أعلى كل أنبوب تجميع", en: "Nickel-plated brass bleed plug at the top of each collector" } },
  { label: { fr: "Fixation", ar: "التثبيت", en: "Fixing" }, value: { fr: "4 consoles murales de la même couleur", ar: "4 حوامل جدارية بنفس اللون", en: "4 wall brackets in the same colour" } },
  // The two colours of the client's guide (18 December 2026); the RAL codes are those of EDDFA's current brochures.
  { label: { fr: "Couleurs", ar: "الألوان", en: "Colours" }, value: { fr: "Blanc (RAL 9016), noir (RAL 9005)", ar: "أبيض (RAL 9016)، أسود (RAL 9005)", en: "White (RAL 9016), black (RAL 9005)" } },
];

export const products: CatalogProduct[] = [
  {
    id: "eden-80", handle: "eden-80", title: same("EDEN 80"), category: "eden", tubes: 13, tubeGroups: [3, 3, 7],
    description: { fr: "Un sèche-serviettes à eau chaude compact de 80 cm, composé de 13 tubes en aluminium. Cinq entraxes, de 40 à 60 cm, pour s’adapter à votre installation.", ar: "مجفف مناشف بالماء الساخن مدمج بارتفاع 80 سم، يتكون من 13 أنبوباً من الألمنيوم. خمس مسافات بين محوري التوصيل، من 40 إلى 60 سم، لتلائم تجهيزاتك.", en: "A compact 80 cm hot-water towel radiator with 13 aluminium tubes. Five pipe centres, from 40 to 60 cm, to fit your installation." },
    installation: edenInstallation,
    image: asset("scene-eden-80-soleil-noir"), gallery: [asset("scene-eden-80-soleil-noir"), asset("scene-eden-80-sauge-noir"), asset("photo-eden-80-noir"), asset("photo-eden-80-noir-face"), asset("photo-eden-80-blanc"), asset("photo-eden-purgeur")],
    colors: { noir: asset("scene-eden-80-soleil-noir"), blanc: asset("scene-eden-80-soleil-blanc") },
    specs: edenSpecs, variants: edenVariants(80), price: null, purchasable: false,
  },
  {
    id: "eden-100", handle: "eden-100", title: same("EDEN 100"), category: "eden", tubes: 17, tubeGroups: [4, 6, 7],
    description: { fr: "17 tubes en aluminium pour réchauffer votre salle de bain et vos serviettes. Un format de 1 mètre, disponible avec cinq entraxes, de 40 à 60 cm.", ar: "17 أنبوباً من الألمنيوم لتدفئة حمامك ومناشفك. ارتفاع متر واحد، متوفر بخمس مسافات بين محوري التوصيل، من 40 إلى 60 سم.", en: "17 aluminium tubes to warm your bathroom and your towels. A 1 metre model, available with five pipe centres, from 40 to 60 cm." },
    installation: edenInstallation,
    image: asset("scene-eden-100-paris-blanc"), gallery: [asset("scene-eden-100-paris-blanc"), asset("scene-eden-100-scandi-blanc"), asset("photo-eden-100-blanc"), asset("photo-eden-100-noir"), asset("photo-eden-100-noir-serviette"), asset("photo-eden-console")],
    colors: { blanc: asset("scene-eden-100-paris-blanc"), noir: asset("scene-eden-100-paris-noir") },
    specs: edenSpecs, variants: edenVariants(100), price: null, purchasable: false,
  },
  {
    id: "eden-120", handle: "eden-120", title: same("EDEN 120"), category: "eden", tubes: 21, tubeGroups: [3, 6, 12],
    description: { fr: "21 tubes en aluminium et 1,20 mètre de hauteur : une surface généreuse pour les serviettes de toute la famille.", ar: "21 أنبوباً من الألمنيوم وارتفاع 1.20 متر: مساحة واسعة لمناشف العائلة كلها.", en: "21 aluminium tubes and 1.20 metres tall: plenty of room for the whole family's towels." },
    installation: edenInstallation,
    image: asset("scene-eden-120-zellige-noir"), gallery: [asset("scene-eden-120-zellige-noir"), asset("scene-eden-120-anthracite-noir"), asset("photo-eden-120-noir"), asset("photo-eden-120-noir-serviette"), asset("photo-eden-120-blanc")],
    colors: { noir: asset("scene-eden-120-zellige-noir"), blanc: asset("scene-eden-120-zellige-blanc") },
    specs: edenSpecs, variants: edenVariants(120), price: null, purchasable: false,
  },
  {
    // 25 tubes in three groups, 5, 8 and 12 from the top (EDDFA, 22 December 2026). EDDFA has no photo of it yet and asked for
    // scenes made with AI: made from an exact model of its radiator (ASSET-PROVENANCE.md).
    id: "eden-150", handle: "eden-150", title: same("EDEN 150"), category: "eden", tubes: 25, tubeGroups: [5, 8, 12],
    description: { fr: "Le plus grand format EDEN : 25 tubes en aluminium et 1,50 mètre de hauteur, pour les grandes salles de bain.", ar: "أكبر مقاس في مجموعة EDEN: 25 أنبوباً من الألمنيوم وارتفاع 1.50 متر، للحمامات الكبيرة.", en: "The largest EDEN: 25 aluminium tubes and 1.50 metres tall, for large bathrooms." },
    installation: edenInstallation,
    image: asset("scene-eden-150-pierre-noir"), gallery: [asset("scene-eden-150-pierre-noir"), asset("scene-eden-150-tadelakt-noir"), asset("photo-eden-purgeur"), asset("photo-eden-console")],
    colors: { noir: asset("scene-eden-150-pierre-noir"), blanc: asset("scene-eden-150-pierre-blanc") },
    specs: edenSpecs, variants: edenVariants(150), price: null, purchasable: false,
  },
  {
    // The client writes « Eclat classique » (18 December 2026); the address stays eclat-classic, so links keep working.
    id: "eclat-classic", handle: "eclat-classic", title: same("ECLAT CLASSIQUE"), category: "eclat",
    description: { fr: "Le confort électrique en toute simplicité. Un élément chauffant marche/arrêt, sans réglage, pour une utilisation indépendante du chauffage central.", ar: "راحة كهربائية بكل بساطة. عنصر تسخين يعمل بالتشغيل والإيقاف دون ضبط، باستقلال عن التدفئة المركزية.", en: "Electric comfort made simple. An on/off heating element with nothing to set, working without central heating." },
    installation: { fr: "Modèle électrique mural. Vérifiez la fixation et le raccordement électrique adapté à votre salle de bain avec un professionnel.", ar: "طراز كهربائي جداري. تحقّق مع فني من التثبيت والتوصيل الكهربائي المناسب لحمامك.", en: "Wall-mounted electric model. Check the fixing and the right electrical connection for your bathroom with a professional." },
    image: asset("scene-eclat-classique-metro-noir"), gallery: [asset("scene-eclat-classique-metro-noir"), asset("scene-eclat-classique-bleu-noir"), asset("photo-eclat-classique-noir"), asset("photo-eclat-classique-blanc")],
    colors: { noir: asset("scene-eclat-classique-metro-noir"), blanc: asset("scene-eclat-classique-metro-blanc") },
    variants: [
      { id: "eclat-classic-600", dimensions: [600, 500, 25], resistance: 150, thermalPower: 310, image: asset("scene-eclat-classique-metro-60-noir") },
      { id: "eclat-classic-800", dimensions: [800, 500, 25], resistance: 250, thermalPower: 420, image: asset("scene-eclat-classique-metro-80-noir") },
      { id: "eclat-classic-1000", dimensions: [1000, 500, 25], resistance: 400, thermalPower: 542, tubeGroups: [3, 5, 9] },
    ],
    documents: [
      { label: { fr: "Fiche technique de l’élément chauffant", ar: "البطاقة الفنية لعنصر التسخين", en: "Heating element data sheet" }, href: doc("eclat-element-chauffant-classique") },
      { label: { fr: "Installation et fixation ECLAT", ar: "تركيب وتثبيت ECLAT", en: "ECLAT installation and fixing" }, href: doc("eclat-installation-fixation") },
    ],
    videoPage: "facebook", price: null, purchasable: false,
  },
  {
    id: "eclat-confort", handle: "eclat-confort", title: same("ECLAT CONFORT"), category: "eclat",
    description: { fr: "Un sèche-serviettes électrique réglable et programmable. Adaptez son fonctionnement à votre rythme, pour joindre l’économie au confort.", ar: "مجفف مناشف كهربائي قابل للضبط والبرمجة. اضبط تشغيله وفق يومك للجمع بين الاقتصاد والراحة.", en: "An adjustable, programmable electric towel radiator. Set it to your own rhythm, for savings and comfort together." },
    installation: { fr: "Modèle électrique mural avec commande programmable. Le raccordement doit respecter les exigences de sécurité de votre salle de bain.", ar: "طراز كهربائي جداري بتحكم قابل للبرمجة. يجب أن يراعي التوصيل متطلبات سلامة الحمام.", en: "Wall-mounted electric model with a programmable control. The connection must meet your bathroom's safety requirements." },
    image: asset("scene-eclat-confort-noyer-blanc"), gallery: [asset("scene-eclat-confort-noyer-blanc"), asset("scene-eclat-confort-jardin-blanc"), asset("photo-eclat-confort-thermostat"), asset("photo-eclat-confort-blanc"), asset("photo-eclat-confort-noir"), asset("photo-eclat-confort-noir-serviette")],
    colors: { blanc: asset("scene-eclat-confort-noyer-blanc"), noir: asset("scene-eclat-confort-noyer-noir") },
    variants: [
      { id: "eclat-confort-600", dimensions: [600, 500, 25], resistance: 200, thermalPower: 317, image: asset("scene-eclat-confort-noyer-60-blanc") },
      { id: "eclat-confort-800", dimensions: [800, 500, 25], resistance: 300, thermalPower: 435, image: asset("scene-eclat-confort-noyer-80-blanc") },
      { id: "eclat-confort-1000", dimensions: [1000, 500, 25], resistance: 400, thermalPower: 544, tubeGroups: [4, 6, 6] },
      { id: "eclat-confort-1200", dimensions: [1200, 500, 25], resistance: 600, thermalPower: 680, tubeGroups: [3, 6, 12], image: asset("scene-eclat-confort-jardin-blanc") },
    ],
    specs: [
      { label: { fr: "Commande", ar: "التحكم", en: "Control" }, value: { fr: "Afficheur, température de 30 à 70 °C par pas de 5 °C, minuterie de 2, 4, 6 ou 8 heures", ar: "شاشة، حرارة من 30 إلى 70 درجة بفارق 5 درجات، مؤقت لساعتين أو 4 أو 6 أو 8 ساعات", en: "Display, temperature from 30 to 70 °C in 5 °C steps, timer of 2, 4, 6 or 8 hours" } },
    ],
    documents: [
      { label: { fr: "Fiche technique de l’élément chauffant", ar: "البطاقة الفنية لعنصر التسخين", en: "Heating element data sheet" }, href: doc("eclat-element-chauffant-confort") },
      { label: { fr: "Installation et fixation ECLAT", ar: "تركيب وتثبيت ECLAT", en: "ECLAT installation and fixing" }, href: doc("eclat-installation-fixation") },
    ],
    videoPage: "facebook", price: null, purchasable: false,
  },
  {
    // « ECLAT Nounou au lieu de ECLAT service » (18 December 2026). Values from the client's table; colours and the
    // 55 °C surface from EDDFA's brochure (where the model is called ECLAT Bébé).
    id: "eclat-nounou", handle: "eclat-nounou", title: same("ECLAT NOUNOU"), category: "eclat", noSizing: true,
    description: { fr: "Spécialement conçu pour réchauffer délicatement l’espace de bébé tout en séchant ses serviettes, vêtements et couvertures en toute sécurité. En rose bébé ou turquoise doux.", ar: "صُمّم خصيصاً لتدفئة مساحة الرضيع بلطف مع تجفيف مناشفه وملابسه وأغطيته بكل أمان. باللون الوردي الفاتح أو الفيروزي الهادئ.", en: "Designed to gently warm baby's space while drying towels, clothes and blankets in complete safety. In baby pink or soft turquoise." },
    installation: { fr: "Modèle électrique à fixation murale facile. Le raccordement doit respecter les règles de sécurité électrique de la pièce.", ar: "طراز كهربائي سهل التثبيت على الجدار. يجب أن يراعي التوصيل قواعد السلامة الكهربائية في الغرفة.", en: "Electric model, easily fixed to the wall. The connection must meet the room's electrical safety rules." },
    // Scenes made with AI at EDDFA's request (22 December 2026: « do it with AI like the others, but pink and turquoise »),
    // 10 tubes in two groups, 4 and 6, as on its brochure. One room shows the Confort, the other the Classique; each in both colours.
    image: asset("scene-eclat-nounou-confort-rose"), gallery: [asset("scene-eclat-nounou-confort-rose"), asset("scene-eclat-nounou-classique-rose")],
    colors: { rose: asset("scene-eclat-nounou-confort-rose"), turquoise: asset("scene-eclat-nounou-confort-turquoise") },
    variants: [
      { id: "eclat-nounou-classique", name: "Classique", dimensions: [600, 500, 25], resistance: 150, thermalPower: 310, tubeGroups: [4, 6], image: asset("scene-eclat-nounou-classique-rose") },
      { id: "eclat-nounou-confort", name: "Confort", dimensions: [600, 500, 25], resistance: 200, thermalPower: 317, tubeGroups: [4, 6], image: asset("scene-eclat-nounou-confort-rose") },
    ],
    specs: [
      { label: { fr: "Classique", ar: "Classique", en: "Classique" }, value: { fr: "Fonctionnement simple marche/arrêt, sans réglage ni programmation", ar: "تشغيل وإيقاف بسيط، دون ضبط أو برمجة", en: "Simple on/off, with no setting or programming" } },
      { label: { fr: "Confort", ar: "Confort", en: "Confort" }, value: { fr: "Écran LCD, réglage précis de la température, programmation horaire", ar: "شاشة LCD، ضبط دقيق لدرجة الحرارة، برمجة حسب الساعات", en: "LCD screen, precise temperature setting, time programming" } },
      { label: { fr: "Température de surface", ar: "حرارة السطح", en: "Surface temperature" }, value: cm("≤ 55 °C") },
      { label: { fr: "Couleurs", ar: "الألوان", en: "Colours" }, value: { fr: "Rose bébé, turquoise doux", ar: "وردي فاتح، فيروزي هادئ", en: "Baby pink, soft turquoise" } },
      { label: { fr: "Matériau", ar: "المادة", en: "Material" }, value: { fr: "Aluminium T6/6063, inoxydable", ar: "ألمنيوم T6/6063، مقاوم للصدأ", en: "T6/6063 aluminium, rustproof" } },
      { label: { fr: "Pour qui ?", ar: "لمن؟", en: "Who for?" }, value: { fr: "Nouvelles mamans, maternités et cliniques pédiatriques, crèches et garderies, magasins bébé et bien-être", ar: "الأمهات الجدد، مصحات التوليد وطب الأطفال، المحاضن ورياض الأطفال، محلات مستلزمات الرضّع", en: "New mothers, maternity and paediatric clinics, nurseries and day care, baby and wellbeing shops" } },
    ],
    steps: [
      { title: { fr: "Choisir l’emplacement", ar: "اختيار الموضع", en: "Choose the place" }, text: { fr: "Un mur de la chambre ou de l’espace de soins, à l’écart des projections d’eau.", ar: "جدار في الغرفة أو في فضاء العناية، بعيداً عن رذاذ الماء.", en: "A wall of the room or care area, away from splashing water." } },
      { title: { fr: "Fixer au mur", ar: "التثبيت على الجدار", en: "Fix to the wall" }, text: { fr: "Fixez l’appareil de niveau, avec des chevilles adaptées à votre mur.", ar: "ثبّت الجهاز بشكل أفقي بأوتاد تناسب جدارك.", en: "Fix the appliance level, with plugs suited to your wall." } },
      { title: { fr: "Brancher et régler", ar: "التوصيل والضبط", en: "Plug in and set" }, text: { fr: "Branchez-le sur une prise conforme. Classique : marche/arrêt. Confort : réglez la température et la programmation sur l’écran LCD.", ar: "صِله بمقبس مطابق. Classique: تشغيل وإيقاف. Confort: اضبط الحرارة والبرمجة على شاشة LCD.", en: "Plug it into a compliant socket. Classique: on/off. Confort: set the temperature and the programme on the LCD screen." } },
    ],
    price: null, purchasable: false,
  },
  {
    // EXTRA, the design towel radiators (18 December 2026), from EDDFA's MICHELAIRE brochure. The brochure gives the
    // heights and the pipe centres, not the overall width: the site gives no width.
    id: "extra-michelaire", handle: "michelaire", title: same("MICHELAIRE"), category: "extra",
    description: { fr: "Le modèle Michelaire de la gamme EXTRA incarne la sophistication et la finesse. Ce sèche-serviettes à tubes persiennes allie une technologie de chauffe avancée à un design ultra-minimaliste.", ar: "يجسّد طراز Michelaire من مجموعة EXTRA الرقيّ والأناقة. يجمع مجفف المناشف هذا، بأنابيبه المسطحة على شكل شرائح، بين تقنية تسخين متطورة وتصميم بسيط للغاية.", en: "The Michelaire model of the EXTRA range embodies sophistication and finesse. This louvre-tube towel radiator pairs advanced heating technology with an ultra-minimalist design." },
    installation: { fr: "Sèche-serviettes à eau chaude, à raccorder au chauffage central (pression maximale 8 bars, température de service 70 °C). Confiez le raccordement à un installateur qualifié.", ar: "مجفف مناشف بالماء الساخن يُربط بالتدفئة المركزية (أقصى ضغط 8 بار، حرارة التشغيل 70 درجة). اعهد بالتوصيل إلى فني مؤهل.", en: "Hot-water towel radiator, to connect to central heating (maximum pressure 8 bar, working temperature 70 °C). Have the connection made by a qualified installer." },
    image: asset("scene-michelaire-travertin-noir"), gallery: [asset("scene-michelaire-travertin-noir"), asset("photo-michelaire"), asset("photo-michelaire-salle-de-bain"), asset("photo-michelaire-serviette"), asset("photo-michelaire-detail")],
    colors: { noir: asset("scene-michelaire-travertin-noir"), blanc: asset("scene-michelaire-travertin-blanc") },
    variants: [
      { id: "michelaire-80-450", dimensions: [800, 0, 0], centres: 450, elements: 7, thermalPower: 350, weight: 2.75 },
      { id: "michelaire-80-500", dimensions: [800, 0, 0], centres: 500, elements: 7, thermalPower: 377, weight: 2.9 },
      { id: "michelaire-100-450", dimensions: [1000, 0, 0], centres: 450, elements: 9, thermalPower: 446, weight: 3.2 },
      { id: "michelaire-100-500", dimensions: [1000, 0, 0], centres: 500, elements: 9, thermalPower: 481, weight: 3.4 },
      { id: "michelaire-120-450", dimensions: [1200, 0, 0], centres: 450, elements: 11, thermalPower: 542, weight: 3.9 },
      { id: "michelaire-120-500", dimensions: [1200, 0, 0], centres: 500, elements: 11, thermalPower: 585, weight: 4.2 },
    ],
    specs: [
      { label: { fr: "Pression maximale", ar: "أقصى ضغط", en: "Maximum pressure" }, value: { fr: "8 bars", ar: "8 بار", en: "8 bar" } },
      { label: { fr: "Température de service", ar: "حرارة التشغيل", en: "Working temperature" }, value: cm("70 °C") },
      { label: { fr: "Matériau", ar: "المادة", en: "Material" }, value: { fr: "Aluminium (alliage T6 6063)", ar: "ألمنيوم (سبيكة T6 6063)", en: "Aluminium (T6 6063 alloy)" } },
      { label: { fr: "Console de fixation", ar: "حوامل التثبيت", en: "Wall brackets" }, value: { fr: "En aluminium", ar: "من الألمنيوم", en: "Aluminium" } },
      { label: { fr: "Finition", ar: "الطلاء", en: "Finish" }, value: { fr: "Peinture thermolaquée", ar: "طلاء حراري", en: "Thermo-lacquered paint" } },
      { label: { fr: "Couleurs", ar: "الألوان", en: "Colours" }, value: { fr: "Blanc (RAL 9016), noir (RAL 9005) ; texture mat ou brillant", ar: "أبيض (RAL 9016)، أسود (RAL 9005)؛ مطفأ أو لامع", en: "White (RAL 9016), black (RAL 9005); matt or gloss texture" } },
    ],
    documents: [{ label: { fr: "Brochure EXTRA Michelaire", ar: "مطوية EXTRA Michelaire", en: "EXTRA Michelaire brochure" }, href: doc("extra-michelaire-brochure") }],
    price: null, purchasable: false,
  },
  {
    id: "eole-confort", handle: "eole-confort", title: same("EOLE CONFORT"), category: "eole",
    description: { fr: "Un sèche-linge mural pliable, 100 % aluminium. Il se replie contre le mur quand vous n’en avez pas besoin : idéal pour les petits balcons.", ar: "مجفف غسيل جداري قابل للطي، من الألمنيوم بالكامل. يُطوى على الجدار عند عدم الحاجة إليه: مثالي للشرفات الصغيرة.", en: "A folding wall-mounted clothes dryer, 100% aluminium. It folds flat against the wall when you don't need it: ideal for small balconies." },
    installation: { fr: "À fixer sur un mur solide (de préférence en béton ou en brique pleine), avec les six chevilles et tirefonds fournis. Ne le fixez pas sur une cloison creuse ou du plâtre sans renfort adapté.", ar: "يُثبّت على جدار متين (يُفضّل الخرسانة أو الآجر المصمت) بالأوتاد والبراغي الستة المرفقة. لا تثبّته على جدار مجوّف أو على الجبس دون تدعيم مناسب.", en: "Fix it to a solid wall (preferably concrete or solid brick) with the six plugs and screws supplied. Do not fix it to a hollow partition or plaster without suitable reinforcement." },
    image: asset("scene-eole-confort-balcon"), gallery: [asset("scene-eole-confort-balcon"), asset("photo-eole-confort"), asset("photo-eole-confort-plan")],
    variants: [
      { id: "eole-confort-100", name: "EOLE 100", dimensions: [1000, 450, 25], thermalPower: 0, weight: 2.1, elements: 5, load: 3, totalLoad: 15 },
      { id: "eole-confort-120", name: "EOLE 120", dimensions: [1200, 500, 25], thermalPower: 0, weight: 2.4, elements: 6, load: 3, totalLoad: 18 },
    ],
    specs: [
      { label: { fr: "Couleur", ar: "اللون", en: "Colour" }, value: { fr: "Blanc lisse brillant", ar: "أبيض أملس لامع", en: "Smooth gloss white" } },
      { label: { fr: "Matériaux", ar: "المواد", en: "Materials" }, value: cm("Aluminium T6-6063") },
      { label: { fr: "Livraison", ar: "التسليم", en: "Delivery" }, value: { fr: "Structure pliable livrée montée, 6 chevilles, 6 tirefonds et la notice", ar: "هيكل قابل للطي يُسلّم مركّباً، مع 6 أوتاد و6 براغٍ والدليل", en: "Folding frame delivered assembled, with 6 plugs, 6 screws and the instructions" } },
    ],
    steps: [
      { title: { fr: "Positionner la structure", ar: "وضع الهيكل", en: "Position the frame" }, text: { fr: "Placez la structure pliée contre le mur, la grande côte horizontale et en position haute, les petites côtes verticales.", ar: "ضع الهيكل مطوياً على الجدار، الضلع الطويل أفقي وفي الأعلى، والضلعان القصيران عموديان.", en: "Hold the folded frame against the wall, the long side level and at the top, the short sides vertical." } },
      { title: { fr: "Fixer les points hauts", ar: "تثبيت النقاط العليا", en: "Fix the top points" }, text: { fr: "Marquez le point haut droit, percez, insérez la cheville et fixez le tirefond ; mettez la structure de niveau, puis fixez le point haut gauche.", ar: "حدّد النقطة العليا اليمنى، ثم اثقب وضع الوتد وثبّت البرغي؛ اضبط استواء الهيكل، ثم ثبّت النقطة العليا اليسرى.", en: "Mark the top right point, drill, insert the plug and drive the screw; level the frame, then fix the top left point." } },
      { title: { fr: "Fixer le milieu et le bas", ar: "تثبيت الوسط والأسفل", en: "Fix the middle and bottom" }, text: { fr: "Marquez les quatre points du milieu et du bas, percez, insérez les chevilles et fixez les quatre tirefonds restants.", ar: "حدّد النقاط الأربع في الوسط والأسفل، ثم اثقب وضع الأوتاد وثبّت البراغي الأربعة الباقية.", en: "Mark the four middle and bottom points, drill, insert the plugs and drive the four remaining screws." } },
      { title: { fr: "Vérifier", ar: "التحقق", en: "Check" }, text: { fr: "Contrôlez la stabilité, puis dépliez et repliez le sèche-linge pour vérifier son bon fonctionnement.", ar: "تأكد من ثبات الهيكل، ثم افتح المجفف واطوه للتحقق من حسن عمله.", en: "Check that it is steady, then unfold and fold the dryer to make sure it works properly." } },
    ],
    advice: { fr: "Ne le fixez pas sur une cloison creuse ou du plâtre sans renfort adapté.", ar: "لا تثبّته على جدار مجوّف أو على الجبس دون تدعيم مناسب.", en: "Do not fix it to a hollow partition or plaster without suitable reinforcement." },
    documents: [
      { label: { fr: "Manuel de montage et de fixation", ar: "دليل التركيب والتثبيت", en: "Assembly and fixing manual" }, href: doc("eole-confort-montage") },
      { label: { fr: "Brochure EOLE", ar: "مطوية EOLE", en: "EOLE brochure" }, href: doc("eole-brochure") },
    ],
    price: null, purchasable: false,
  },
  {
    id: "eole-forever", handle: "eole-forever", title: same("EOLE FOREVER"), category: "eole",
    description: { fr: "Un sèche-linge mural fixe, conçu pour optimiser le séchage du linge tout en occupant un minimum d’espace. Son design simple et élégant s’intègre aux balcons, terrasses et buanderies, comme aux chambres d’hôtel et aux résidences.", ar: "مجفف غسيل جداري ثابت، صُمّم لتجفيف الغسيل على أحسن وجه في أقل مساحة ممكنة. يندمج تصميمه البسيط والأنيق في الشرفات والتراسات وغرف الغسيل، كما يناسب غرف الفنادق والإقامات.", en: "A fixed wall-mounted clothes dryer, designed to dry laundry well in a minimum of space. Its simple, elegant design suits balconies, terraces and laundry rooms, as well as hotel rooms and residences." },
    installation: { fr: "À fixer au mur à au moins 1 mètre du sol, avec les quatre chevilles et vis fournies. Utilisation intérieure et extérieure.", ar: "يُثبّت على الجدار على ارتفاع متر واحد على الأقل من الأرض، بالأوتاد والبراغي الأربعة المرفقة. للاستعمال الداخلي والخارجي.", en: "Fix it to the wall at least 1 metre above the floor, with the four plugs and screws supplied. For indoor and outdoor use." },
    image: asset("scene-eole-forever-cour"), gallery: [asset("scene-eole-forever-cour"), asset("photo-eole-forever")],
    // Weight and load from EDDFA (22 December 2026): 2 kg, 3 kg per bar, 3 × 5 = 15 kg in all.
    variants: [{ id: "eole-forever", dimensions: [600, 400, 150], thermalPower: 0, weight: 2, elements: 5, load: 3, totalLoad: 15 }],
    specs: [
      { label: { fr: "Matériau principal", ar: "المادة الأساسية", en: "Main material" }, value: { fr: "Aluminium", ar: "ألمنيوم", en: "Aluminium" } },
      { label: { fr: "Visserie", ar: "البراغي", en: "Screws" }, value: { fr: "Acier inoxydable", ar: "فولاذ مقاوم للصدأ", en: "Stainless steel" } },
      { label: { fr: "Accessoires", ar: "الملحقات", en: "Fittings" }, value: { fr: "Plastique technique", ar: "بلاستيك تقني", en: "Technical plastic" } },
      { label: { fr: "Utilisation", ar: "الاستعمال", en: "Use" }, value: { fr: "Intérieure et extérieure", ar: "داخلي وخارجي", en: "Indoor and outdoor" } },
      { label: { fr: "Dans le colis", ar: "محتوى العلبة", en: "In the box" }, value: { fr: "Le sèche-linge (5 éléments), 4 chevilles, 4 vis à tête six pans, 4 cache-trous, la fiche technique", ar: "المجفف (5 عناصر)، 4 أوتاد، 4 براغٍ سداسية الرأس، 4 أغطية للثقوب، البطاقة الفنية", en: "The dryer (5 bars), 4 plugs, 4 hex-head screws, 4 hole caps, the data sheet" } },
    ],
    steps: [
      { title: { fr: "Positionner", ar: "تحديد الموضع", en: "Position" }, text: { fr: "Placez le sèche-linge à au moins 1 mètre du sol (mesuré depuis le point le plus bas de la structure) et vérifiez son horizontalité au niveau à bulle.", ar: "ضع المجفف على ارتفاع متر واحد على الأقل من الأرض (من أسفل نقطة في الهيكل) وتحقّق من استوائه بميزان الماء.", en: "Place the dryer at least 1 metre above the floor (measured from the lowest point of the frame) and check it is level with a spirit level." } },
      { title: { fr: "Percer", ar: "الثقب", en: "Drill" }, text: { fr: "Marquez les quatre points de fixation au crayon, percez les quatre trous et insérez les chevilles.", ar: "حدّد نقاط التثبيت الأربع بقلم، ثم اثقب الثقوب الأربعة وضع الأوتاد.", en: "Mark the four fixing points in pencil, drill the four holes and insert the plugs." } },
      { title: { fr: "Fixer", ar: "التثبيت", en: "Fix" }, text: { fr: "Positionnez le sèche-linge contre le mur, fixez les quatre vis, puis mettez en place les cache-trous.", ar: "ضع المجفف على الجدار وثبّت البراغي الأربعة، ثم ركّب أغطية الثقوب.", en: "Hold the dryer against the wall, drive the four screws, then fit the hole caps." } },
    ],
    advice: { fr: "Ne l’utilisez pas pour monter ou vous suspendre, et respectez la charge normale du linge.", ar: "لا تستعمله للصعود أو التعلّق، واحترم الحمولة العادية للغسيل.", en: "Do not climb on it or hang from it, and keep to a normal load of laundry." },
    documents: [{ label: { fr: "Fiche technique et installation", ar: "البطاقة الفنية والتركيب", en: "Data sheet and installation" }, href: doc("eole-forever-fiche") }],
    price: null, purchasable: false,
  },
  {
    id: "elan", handle: "elan-enrouleur", title: same("ELAN"), category: "elan",
    description: { fr: "Un enrouleur mural fixe pour organiser, ranger et utiliser facilement les longs tuyaux d’eau ou d’air. En aluminium, il résiste à l’usage et à l’humidité tout en limitant les risques d’oxydation.", ar: "حامل جداري ثابت لترتيب خراطيم الماء أو الهواء الطويلة وتخزينها واستعمالها بسهولة. مصنوع من الألمنيوم، يقاوم الاستعمال والرطوبة ويحدّ من خطر التأكسد.", en: "A fixed wall-mounted reel to organise, store and easily use long water or air hoses. Made of aluminium, it stands up to use and humidity while limiting the risk of oxidation." },
    installation: { fr: "À fixer sur un mur en bon état et suffisamment robuste, le point le plus bas à au moins 60 cm du sol, avec la visserie inoxydable fournie.", ar: "يُثبّت على جدار سليم ومتين بما يكفي، وأسفل نقطة فيه على ارتفاع 60 سم على الأقل من الأرض، بالبراغي المقاومة للصدأ المرفقة.", en: "Fix it to a sound, strong enough wall, its lowest point at least 60 cm above the floor, with the stainless screws supplied." },
    image: asset("scene-elan-garage"), gallery: [asset("scene-elan-garage"), asset("photo-elan"), asset("photo-elan-tuyau"), asset("photo-elan-produit")],
    variants: [{ id: "elan", dimensions: [600, 320, 160], thermalPower: 0, weight: 1.5, totalLoad: 15 }],
    specs: [
      { label: { fr: "Type", ar: "النوع", en: "Type" }, value: { fr: "Enrouleur mural fixe", ar: "حامل جداري ثابت", en: "Fixed wall-mounted reel" } },
      { label: { fr: "Utilisation", ar: "الاستعمال", en: "Use" }, value: { fr: "Tuyaux d’eau ou d’air", ar: "خراطيم الماء أو الهواء", en: "Water or air hoses" } },
      { label: { fr: "Matière", ar: "المادة", en: "Material" }, value: { fr: "Aluminium, 0,3 cm d’épaisseur", ar: "ألمنيوم بسمك 0.3 سم", en: "Aluminium, 0.3 cm thick" } },
      { label: { fr: "Finition", ar: "الطلاء", en: "Finish" }, value: { fr: "Gris métallisé", ar: "رمادي معدني", en: "Metallic grey" } },
      { label: { fr: "Visserie", ar: "البراغي", en: "Screws" }, value: { fr: "Acier inoxydable", ar: "فولاذ مقاوم للصدأ", en: "Stainless steel" } },
      { label: { fr: "Pour qui ?", ar: "لمن؟", en: "Who for?" }, value: { fr: "Maisons et jardins, hôtels, universités, hôpitaux, usines, ateliers, stations de lavage, garages", ar: "المنازل والحدائق، الفنادق، الجامعات، المستشفيات، المصانع، الورشات، محطات الغسيل، المرائب", en: "Homes and gardens, hotels, universities, hospitals, factories, workshops, car washes, garages" } },
    ],
    steps: [
      { title: { fr: "Choisir l’emplacement", ar: "اختيار الموضع", en: "Choose the place" }, text: { fr: "Un mur en bon état, assez robuste pour l’enrouleur et sa charge ; le point le plus bas à au moins 60 cm du sol.", ar: "جدار سليم ومتين بما يكفي للحامل وحمولته؛ وأسفل نقطة فيه على ارتفاع 60 سم على الأقل من الأرض.", en: "A sound wall, strong enough for the reel and its load; its lowest point at least 60 cm above the floor." } },
      { title: { fr: "Positionner", ar: "تحديد الموضع", en: "Position" }, text: { fr: "Posez l’enrouleur contre le mur et vérifiez son horizontalité au niveau à bulle. Le grand orifice central laisse passer le robinet ou la sortie d’air.", ar: "ضع الحامل على الجدار وتحقّق من استوائه بميزان الماء. تسمح الفتحة الكبيرة في الوسط بمرور الحنفية أو مخرج الهواء.", en: "Hold the reel against the wall and check it is level with a spirit level. The large central opening leaves room for the tap or the air outlet." } },
      { title: { fr: "Percer et cheviller", ar: "الثقب ووضع الأوتاد", en: "Drill and plug" }, text: { fr: "Repérez les points de fixation au crayon, percez, puis introduisez des chevilles adaptées au mur.", ar: "حدّد نقاط التثبيت بقلم، ثم اثقب وضع أوتاداً تناسب الجدار.", en: "Mark the fixing points in pencil, drill, then insert plugs suited to the wall." } },
      { title: { fr: "Fixer et enrouler", ar: "التثبيت ولف الخرطوم", en: "Fix and coil" }, text: { fr: "Fixez solidement l’enrouleur avec la visserie inoxydable fournie, puis enroulez le tuyau autour de la structure.", ar: "ثبّت الحامل جيداً بالبراغي المقاومة للصدأ المرفقة، ثم لفّ الخرطوم حول الهيكل.", en: "Fix the reel firmly with the stainless screws supplied, then coil the hose around it." } },
    ],
    advice: { fr: "Charge maximale admissible : 15 kg. Ne vous suspendez pas à l’enrouleur et ne l’utilisez pas comme marchepied.", ar: "أقصى حمولة مسموح بها: 15 كغ. لا تتعلّق بالحامل ولا تستعمله للصعود.", en: "Maximum load: 15 kg. Do not hang from the reel or use it as a step." },
    documents: [{ label: { fr: "Fiche technique ELAN", ar: "البطاقة الفنية ELAN", en: "ELAN data sheet" }, href: doc("elan-fiche-technique") }],
    price: null, purchasable: false,
  },
  {
    // EDDFA's « Fiche technique » of ECLIPSE (sent by the user, 18 December 2026, evening). Scenes only: the user had
    // EDDFA's own photos taken off the page (« remove the real ones they dont look good »).
    id: "eclipse", handle: "eclipse-manche-a-balai", title: same("ECLIPSE"), category: "eclipse",
    description: { fr: "Conçu en aluminium de haute qualité, le manche ECLIPSE allie légèreté, robustesse et durabilité. Il offre une prise en main confortable et une excellente résistance à l’utilisation quotidienne.", ar: "صُمّم المقبض ECLIPSE من ألمنيوم عالي الجودة، فيجمع بين الخفة والمتانة وطول العمر. يوفّر قبضة مريحة ومقاومة ممتازة للاستعمال اليومي.", en: "Made of high-quality aluminium, the ECLIPSE handle combines lightness, strength and durability. It is comfortable to hold and stands up very well to everyday use." },
    installation: same(""),
    // Never a bare stick (EDDFA, 22 December 2026: « fit a squeegee or a broom on it so that it has its value »).
    image: asset("scene-eclipse-raclette"), gallery: [asset("scene-eclipse-raclette"), asset("scene-eclipse-cuisine"), asset("scene-eclipse-terrasse"), asset("scene-eclipse-entree-balai"), asset("scene-eclipse-embout")],
    // Two lengths, 2.2 cm across (EDDFA's sheet).
    variants: [{ id: "eclipse-140", dimensions: [1400, 0, 0], thermalPower: 0 }, { id: "eclipse-175", dimensions: [1750, 0, 0], thermalPower: 0 }],
    specs: [
      { label: { fr: "Matière", ar: "المادة", en: "Material" }, value: { fr: "Aluminium", ar: "ألمنيوم", en: "Aluminium" } },
      { label: { fr: "Longueurs disponibles", ar: "الأطوال المتوفرة", en: "Lengths available" }, value: { fr: "140 cm et 175 cm", ar: "140 سم و175 سم", en: "140 cm and 175 cm" } },
      { label: { fr: "Diamètre extérieur", ar: "القطر الخارجي", en: "Outside diameter" }, value: { fr: "2,2 cm", ar: "2.2 سم", en: "2.2 cm" } },
      { label: { fr: "Épaisseur", ar: "السُّمك", en: "Wall thickness" }, value: { fr: "0,12 cm", ar: "0.12 سم", en: "0.12 cm" } },
      { label: { fr: "Couleur", ar: "اللون", en: "Colour" }, value: { fr: "Gris argent", ar: "رمادي فضي", en: "Silver grey" } },
      { label: { fr: "Accessoires", ar: "الملحقات", en: "Fittings" }, value: { fr: "Embouts et accessoires en plastique renforcé", ar: "أطراف وملحقات من البلاستيك المقوّى", en: "Ends and fittings in reinforced plastic" } },
    ],
    price: null, purchasable: false,
  },
];

// The photos of the Photos page and of the home strip. « Utiliser seulement les photos de nos sèche-serviettes »
// (18 December 2026): every picture shows one of EDDFA's own articles. The bathroom scenes were made on 18 December
// 2026 in ChatGPT from EDDFA's photos of that very radiator (tubes, collectors, valves and consoles counted against it,
// see ASSET-PROVENANCE.md); the close-ups are EDDFA's own photos. `wide` marks the landscape ones: two columns on the
// Photos page, not in the home strip.
export type PhotoRange = "eden" | "eclat" | "extra" | "eole" | "elan" | "eclipse";
export type Inspiration = { id: string; title: Localized; image: string; category?: Finish; range: PhotoRange; wide?: boolean };
export const inspirations: Inspiration[] = [
  { id: "eden-120-noir", title: { fr: "EDEN 120 noir", ar: "EDEN 120 الأسود", en: "Black EDEN 120" }, image: asset("scene-eden-120-zellige-noir"), category: "noir", range: "eden" },
  { id: "michelaire", title: { fr: "MICHELAIRE noir, gamme EXTRA", ar: "MICHELAIRE الأسود، مجموعة EXTRA", en: "Black MICHELAIRE, EXTRA range" }, image: asset("scene-michelaire-travertin-noir"), category: "noir", range: "extra" },
  { id: "eclat-confort-blanc", title: { fr: "ECLAT CONFORT blanc", ar: "ECLAT CONFORT الأبيض", en: "White ECLAT CONFORT" }, image: asset("scene-eclat-confort-noyer-blanc"), category: "blanc", range: "eclat" },
  { id: "eden-100-blanc", title: { fr: "EDEN 100 blanc", ar: "EDEN 100 الأبيض", en: "White EDEN 100" }, image: asset("scene-eden-100-paris-blanc"), category: "blanc", range: "eden" },
  { id: "eden-150-noir", title: { fr: "EDEN 150 noir", ar: "EDEN 150 الأسود", en: "Black EDEN 150" }, image: asset("scene-eden-150-pierre-noir"), category: "noir", range: "eden" },
  { id: "eole-confort", title: { fr: "EOLE CONFORT sur un balcon", ar: "EOLE CONFORT في شرفة", en: "EOLE CONFORT on a balcony" }, image: asset("scene-eole-confort-balcon"), range: "eole" },
  { id: "eclat-nounou-rose", title: { fr: "ECLAT NOUNOU rose, dans la chambre de bébé", ar: "ECLAT NOUNOU الوردي في غرفة الرضيع", en: "Pink ECLAT NOUNOU, in the nursery" }, image: asset("scene-eclat-nounou-confort-rose"), range: "eclat" },
  { id: "eclat-confort-noir", title: { fr: "ECLAT CONFORT noir", ar: "ECLAT CONFORT الأسود", en: "Black ECLAT CONFORT" }, image: asset("scene-eclat-confort-jardin-noir"), category: "noir", range: "eclat" },
  { id: "eden-80-noir", title: { fr: "EDEN 80 noir", ar: "EDEN 80 الأسود", en: "Black EDEN 80" }, image: asset("scene-eden-80-soleil-noir"), category: "noir", range: "eden" },
  { id: "elan", title: { fr: "ELAN et son tuyau", ar: "ELAN مع خرطومه", en: "ELAN with its hose" }, image: asset("scene-elan-garage"), range: "elan" },
  { id: "eclat-classique-noir", title: { fr: "ECLAT CLASSIQUE noir", ar: "ECLAT CLASSIQUE الأسود", en: "Black ECLAT CLASSIQUE" }, image: asset("scene-eclat-classique-metro-noir"), category: "noir", range: "eclat" },
  { id: "eden-80-blanc", title: { fr: "EDEN 80 blanc", ar: "EDEN 80 الأبيض", en: "White EDEN 80" }, image: asset("scene-eden-80-sauge-blanc"), category: "blanc", range: "eden" },
  { id: "eden-80-salle-de-bain", title: { fr: "EDEN 80 noir dans la salle de bain", ar: "EDEN 80 الأسود في الحمام", en: "Black EDEN 80 in the bathroom" }, image: asset("scene-eden-80-salle-noir"), category: "noir", range: "eden", wide: true },
  { id: "eole-forever", title: { fr: "EOLE FOREVER, fixe dans la cour", ar: "EOLE FOREVER ثابت في الفناء", en: "EOLE FOREVER, fixed in the courtyard" }, image: asset("scene-eole-forever-cour"), range: "eole" },
  { id: "eden-150-blanc", title: { fr: "EDEN 150 blanc", ar: "EDEN 150 الأبيض", en: "White EDEN 150" }, image: asset("scene-eden-150-tadelakt-blanc"), category: "blanc", range: "eden" },
  { id: "eclipse", title: { fr: "ECLIPSE et une raclette, dans le patio", ar: "ECLIPSE مع جبّادة في الفناء", en: "ECLIPSE with a squeegee, on the patio" }, image: asset("scene-eclipse-raclette"), range: "eclipse" },
  { id: "eclipse-terrasse", title: { fr: "ECLIPSE, un coup de balai sur la terrasse", ar: "ECLIPSE، كنس التراس", en: "ECLIPSE, sweeping the terrace" }, image: asset("scene-eclipse-terrasse"), range: "eclipse" },
  { id: "eclat-nounou-turquoise", title: { fr: "ECLAT NOUNOU turquoise, au coin à langer", ar: "ECLAT NOUNOU التركوازي قرب طاولة التغيير", en: "Turquoise ECLAT NOUNOU, by the changing table" }, image: asset("scene-eclat-nounou-classique-turquoise"), range: "eclat" },
  { id: "eden-100-noir", title: { fr: "EDEN 100 noir", ar: "EDEN 100 الأسود", en: "Black EDEN 100" }, image: asset("scene-eden-100-scandi-noir"), category: "noir", range: "eden" },
  { id: "eclat-classique-blanc", title: { fr: "ECLAT CLASSIQUE blanc", ar: "ECLAT CLASSIQUE الأبيض", en: "White ECLAT CLASSIQUE" }, image: asset("scene-eclat-classique-bleu-blanc"), category: "blanc", range: "eclat" },
  { id: "michelaire-serviette", title: { fr: "MICHELAIRE, serviette à portée de main", ar: "MICHELAIRE والمنشفة في المتناول", en: "MICHELAIRE, a towel within reach" }, image: asset("photo-michelaire-serviette"), category: "noir", range: "extra" },
  { id: "eclipse-cuisine", title: { fr: "ECLIPSE dans la cuisine", ar: "ECLIPSE في المطبخ", en: "ECLIPSE in the kitchen" }, image: asset("scene-eclipse-cuisine"), range: "eclipse" },
  { id: "eden-120-blanc", title: { fr: "EDEN 120 blanc", ar: "EDEN 120 الأبيض", en: "White EDEN 120" }, image: asset("scene-eden-120-anthracite-blanc"), category: "blanc", range: "eden" },
  { id: "eclat-confort-salle-de-bain", title: { fr: "ECLAT CONFORT blanc dans la salle de bain", ar: "ECLAT CONFORT الأبيض في الحمام", en: "White ECLAT CONFORT in the bathroom" }, image: asset("scene-eclat-confort-bain-blanc"), category: "blanc", range: "eclat", wide: true },
  { id: "eclipse-entree", title: { fr: "ECLIPSE et son balai, dans l’entrée", ar: "ECLIPSE مع مكنسته في المدخل", en: "ECLIPSE and its broom, in the hallway" }, image: asset("scene-eclipse-entree-balai"), range: "eclipse" },
  { id: "eclipse-embout", title: { fr: "ECLIPSE, le balai se visse à l’embout", ar: "ECLIPSE، تُركَّب المكنسة بالبرم", en: "ECLIPSE, the broom screws on" }, image: asset("scene-eclipse-embout"), range: "eclipse" },
  { id: "eden-purgeur", title: { fr: "EDEN, le purgeur en laiton nickelé", ar: "EDEN، صمام إخراج الهواء من النحاس المطلي بالنيكل", en: "EDEN, the nickel-plated brass bleed plug" }, image: asset("photo-eden-purgeur"), category: "noir", range: "eden" },
];

// The six EDDFA ranges, in the client's order (« Plusieurs articles… un même savoir », 18 December 2026). EDEN and
// ECLAT texts are EDDFA's own words from eddfa.tn; EXTRA, EOLE and ELAN come from EDDFA's brochures and sheets;
// ECLIPSE from its « Fiche technique » (the same evening).
export type FamilyId = "eden" | "eclat" | "extra" | "eole" | "elan" | "eclipse";
export type SizingBasis = "thermal" | "electric";
export type ProductFamily = {
  id: FamilyId;
  name: string;
  kind: Localized;
  summary: Localized;
  intro: Localized[];
  highlights: Localized[];
  image?: string;
  // The wide room of its card on the home page (scenes.ts): its radiator is painted there.
  room?: string;
  sizing?: SizingBasis;
  // A towel radiator range shown beside EDEN and ECLAT on the home page.
  towel?: boolean;
};
export const families: ProductFamily[] = [
  {
    id: "eden", name: "EDEN", image: asset("scene-eden-100-paris-blanc"), room: asset("scene-eden-80-salle-noir"), sizing: "thermal", towel: true,
    kind: { fr: "Sèche-serviettes à eau chaude", ar: "مجففات مناشف بالماء الساخن", en: "Hot-water towel radiators" },
    summary: { fr: "Raccordés au chauffage central, 100 % aluminium.", ar: "تُربط بالتدفئة المركزية، من الألمنيوم بالكامل.", en: "Connected to central heating, 100% aluminium." },
    intro: [
      { fr: "Chauffer confortablement une salle de bain tout en profitant d’une serviette chaude, c’est la promesse des sèche-serviettes EDEN.", ar: "تدفئة الحمام براحة مع الاستمتاع بمنشفة دافئة: هذا ما تعد به مجففات المناشف EDEN.", en: "Warming a bathroom in comfort while enjoying a warm towel: that is the promise of EDEN towel radiators." },
      { fr: "Les sèche-serviettes eau chaude « EDEN » sont des radiateurs 100 % en aluminium, raccordés à une chaudière centrale et chauffés par la circulation d’eau chaude entre leurs collecteurs.", ar: "مجففات المناشف بالماء الساخن «EDEN» مشعّات من الألمنيوم بالكامل، تُربط بمرجل مركزي وتسخن بفضل دوران الماء الساخن بين أنابيب التجميع.", en: "EDEN hot-water towel radiators are 100% aluminium radiators, connected to a central boiler and heated by hot water flowing between their collectors." },
    ],
    highlights: [
      { fr: "Design à prix accessible", ar: "تصميم بسعر في المتناول", en: "Design at an affordable price" },
      { fr: "Garantie contre la corrosion", ar: "ضمان ضد التآكل", en: "Guaranteed against corrosion" },
      { fr: "Installation simple et pratique", ar: "تركيب بسيط وعملي", en: "Simple, practical installation" },
      { fr: "Très économique", ar: "اقتصادي جداً", en: "Very economical" },
      { fr: "Dimension adaptée à votre salle de bain", ar: "مقاس يناسب حمامك", en: "A size suited to your bathroom" },
    ],
  },
  {
    id: "eclat", name: "ECLAT", image: asset("scene-eclat-confort-jardin-noir"), room: asset("scene-eclat-confort-bain-blanc"), sizing: "electric", towel: true,
    kind: { fr: "Sèche-serviettes électriques", ar: "مجففات مناشف كهربائية", en: "Electric towel radiators" },
    summary: { fr: "Électriques et autonomes, sans chaudière.", ar: "كهربائية ومستقلة، دون حاجة إلى مرجل.", en: "Electric and independent, no boiler needed." },
    intro: [
      { fr: "Vous ne disposez pas d’un chauffage central ? Vous souhaitez avoir une salle de bain agréablement chaude et une serviette moelleuse à la sortie de la douche ? Vous cherchez à sécher votre linge en hiver et même en été ?", ar: "لا تملك تدفئة مركزية؟ تريد حماماً دافئاً ومنشفة ناعمة عند الخروج من الدش؟ تبحث عن تجفيف غسيلك في الشتاء وحتى في الصيف؟", en: "No central heating? Want a pleasantly warm bathroom and a soft towel when you step out of the shower? Looking to dry your laundry in winter and even in summer?" },
      { fr: "C’est possible grâce à nos radiateurs sèche-serviettes électriques ECLAT. ECLAT est la solution qui vous apportera le plus grand confort pour toute l’année, même en été.", ar: "هذا ممكن بفضل مشعّات تجفيف المناشف الكهربائية ECLAT. إنها الحل الذي يمنحك أكبر قدر من الراحة طوال السنة، حتى في الصيف.", en: "It is possible with our ECLAT electric towel radiators. ECLAT is the solution that brings you the greatest comfort all year round, even in summer." },
    ],
    highlights: [
      { fr: "Chaleur immédiate et constante", ar: "حرارة فورية وثابتة", en: "Immediate, steady heat" },
      { fr: "Indépendance au niveau de fonctionnement", ar: "استقلالية في التشغيل", en: "Works on its own" },
      { fr: "Usage simple et pratique : chauffer en un seul clic", ar: "استعمال بسيط وعملي: تدفئة بنقرة واحدة", en: "Simple and practical: heat with one press" },
      { fr: "Appareil librement programmable (ECLAT CONFORT)", ar: "جهاز قابل للبرمجة بحرية (ECLAT CONFORT)", en: "Freely programmable (ECLAT CONFORT)" },
      { fr: "Installation facile", ar: "تركيب سهل", en: "Easy installation" },
    ],
  },
  {
    // « Ajouter une troisième fenêtre près de EDEN et ECLAT qui s'appelle EXTRA… sèche-serviettes design EXTRA.
    // Finition pure et confort absolu » (18 December 2026).
    id: "extra", name: "EXTRA", image: asset("scene-michelaire-travertin-noir"), room: asset("hero-extra-travertin-noir"), towel: true,
    kind: { fr: "Sèche-serviettes design", ar: "مجففات مناشف بتصميم راقٍ", en: "Designer towel radiators" },
    summary: { fr: "Finition pure et confort absolu.", ar: "لمسة نهائية صافية وراحة مطلقة.", en: "Pure finish, absolute comfort." },
    intro: [
      { fr: "Le modèle Michelaire de la gamme EXTRA incarne la sophistication et la finesse. Alliant une technologie de chauffe avancée à un design ultra-minimaliste, ce sèche-serviettes à tubes persiennes est le choix parfait pour les intérieurs modernes et raffinés.", ar: "يجسّد طراز Michelaire من مجموعة EXTRA الرقيّ والأناقة. بجمعه بين تقنية تسخين متطورة وتصميم بسيط للغاية، يعدّ مجفف المناشف هذا، بأنابيبه المسطحة على شكل شرائح، الخيار الأمثل للمساحات العصرية الراقية.", en: "The Michelaire model of the EXTRA range embodies sophistication and finesse. Pairing advanced heating technology with an ultra-minimalist design, this louvre-tube towel radiator is the perfect choice for modern, refined interiors." },
      { fr: "Fabriqué artisanalement, il se distingue par sa finition impeccable et ses performances exceptionnelles.", ar: "مصنوع بعناية حرفية، ويتميّز بلمسته النهائية المتقنة وأدائه الاستثنائي.", en: "Made by hand, it stands out for its flawless finish and exceptional performance." },
    ],
    highlights: [
      { fr: "Design haut de gamme : une silhouette épurée", ar: "تصميم راقٍ: خطوط بسيطة وأنيقة", en: "High-end design: a clean silhouette" },
      { fr: "Fabrication artisanale, sans compromis", ar: "صناعة حرفية دون تنازل عن الجودة", en: "Handcrafted, without compromise" },
      { fr: "Efficacité thermique : une chaleur homogène", ar: "فعالية حرارية: حرارة متجانسة", en: "Thermal efficiency: even heat" },
      { fr: "Facilité d’entretien : une surface lisse et résistante", ar: "سهولة الصيانة: سطح أملس ومتين", en: "Easy care: a smooth, tough surface" },
      { fr: "Durabilité exceptionnelle : finition anticorrosion", ar: "متانة استثنائية: طلاء مضاد للتآكل", en: "Exceptional durability: anti-corrosion finish" },
    ],
  },
  {
    id: "eole", name: "EOLE", image: asset("scene-eole-confort-balcon"),
    kind: { fr: "Sèche-linge", ar: "مجففات الغسيل", en: "Clothes dryers" },
    summary: { fr: "Le sèche-linge discret qui en fait beaucoup.", ar: "مجفف الغسيل الهادئ الذي يقوم بالكثير.", en: "The discreet clothes dryer that does a lot." },
    intro: [
      { fr: "EOLE, la puissance dans le silence : des sèche-linge muraux 100 % aluminium, fabriqués en Tunisie par EDDFA.", ar: "EOLE، القوة في هدوء: مجففات غسيل جدارية من الألمنيوم بالكامل، تصنعها EDDFA في تونس.", en: "EOLE, power in silence: wall-mounted clothes dryers in 100% aluminium, made in Tunisia by EDDFA." },
      { fr: "EOLE CONFORT se replie contre le mur quand il ne sert pas ; EOLE FOREVER reste fixe, à l’intérieur comme à l’extérieur.", ar: "يُطوى EOLE CONFORT على الجدار عند عدم استعماله، ويبقى EOLE FOREVER ثابتاً، في الداخل كما في الخارج.", en: "EOLE CONFORT folds flat against the wall when not in use; EOLE FOREVER stays fixed, indoors or out." },
    ],
    highlights: [
      { fr: "Inoxydable : supporte l’humidité sans rouille", ar: "مقاوم للصدأ: يتحمل الرطوبة دون أن يصدأ", en: "Rustproof: takes humidity without rusting" },
      { fr: "Solide et durable : ne casse pas, ne vibre pas, garde sa peinture", ar: "متين ودائم: لا ينكسر ولا يهتز ويحافظ على طلائه", en: "Strong and durable: does not break or rattle, keeps its paint" },
      { fr: "Éléments flexibles, pour plus de praticité", ar: "عناصر مرنة لاستعمال أكثر عملية", en: "Flexible bars, for more practicality" },
      { fr: "Gain de place : idéal pour les petits balcons", ar: "توفير المساحة: مثالي للشرفات الصغيرة", en: "Space-saving: ideal for small balconies" },
      { fr: "Silencieux et pratique, grande capacité de séchage", ar: "هادئ وعملي، بقدرة تجفيف كبيرة", en: "Quiet and practical, with a large drying capacity" },
    ],
  },
  {
    id: "elan", name: "ELAN", image: asset("scene-elan-garage"),
    kind: { fr: "Enrouleur de tuyaux de jardin", ar: "حامل خراطيم الحديقة", en: "Garden hose reel" },
    summary: { fr: "Solide, esthétique, pratique, durable.", ar: "متين، أنيق، عملي ودائم.", en: "Strong, good-looking, practical, durable." },
    intro: [
      { fr: "ELAN est un enrouleur mural fixe conçu pour organiser, ranger et utiliser facilement les longs tuyaux d’eau ou d’air.", ar: "ELAN حامل جداري ثابت صُمّم لترتيب خراطيم الماء أو الهواء الطويلة وتخزينها واستعمالها بسهولة.", en: "ELAN is a fixed wall-mounted reel designed to organise, store and easily use long water or air hoses." },
      { fr: "Grâce à sa fabrication en aluminium, il offre une excellente résistance à l’usage et à l’humidité, tout en limitant les risques d’oxydation. Son design sobre et moderne lui permet de s’intégrer aussi bien dans un environnement professionnel que domestique.", ar: "بفضل صنعه من الألمنيوم، يقاوم الاستعمال والرطوبة بشكل ممتاز ويحدّ من خطر التأكسد. ويجعله تصميمه البسيط والعصري مناسباً للمحيط المهني كما للمنزلي.", en: "Made of aluminium, it stands up very well to use and humidity while limiting the risk of oxidation. Its sober, modern design fits a professional setting as well as a home." },
    ],
    highlights: [
      { fr: "Charge maximale de 15 kg", ar: "حمولة قصوى 15 كغ", en: "15 kg maximum load" },
      { fr: "Aluminium de 0,3 cm, gris métallisé", ar: "ألمنيوم بسمك 0.3 سم، رمادي معدني", en: "0.3 cm aluminium, metallic grey" },
      { fr: "Visserie en acier inoxydable fournie", ar: "براغٍ من الفولاذ المقاوم للصدأ مرفقة", en: "Stainless steel screws supplied" },
      { fr: "Un passage central pour le robinet", ar: "فتحة في الوسط لمرور الحنفية", en: "A central opening for the tap" },
    ],
  },
  {
    id: "eclipse", name: "ECLIPSE", image: asset("scene-eclipse-raclette"),
    kind: { fr: "Manches à balai en aluminium", ar: "مقابض مكانس من الألمنيوم", en: "Aluminium broom handles" },
    summary: { fr: "La légèreté et la robustesse au quotidien.", ar: "الخفة والمتانة في كل يوم.", en: "Lightness and strength, every day." },
    intro: [
      { fr: "Conçu en aluminium de haute qualité, le manche ECLIPSE allie légèreté, robustesse et durabilité. Il offre une prise en main confortable et une excellente résistance à l’utilisation quotidienne.", ar: "صُمّم المقبض ECLIPSE من ألمنيوم عالي الجودة، فيجمع بين الخفة والمتانة وطول العمر. يوفّر قبضة مريحة ومقاومة ممتازة للاستعمال اليومي.", en: "Made of high-quality aluminium, the ECLIPSE handle combines lightness, strength and durability. It is comfortable to hold and stands up very well to everyday use." },
      { fr: "Pourquoi l’aluminium ? Contrairement à l’acier, il est beaucoup plus léger et naturellement résistant à la corrosion, sans risque de rouille. Contrairement au bois, il ne pourrit pas, ne se fissure pas et ne craint pas l’humidité. Contrairement au plastique, il offre une meilleure rigidité et une plus grande résistance mécanique.", ar: "لماذا الألمنيوم؟ خلافاً للفولاذ، هو أخف بكثير ويقاوم التآكل بطبيعته دون خطر الصدأ. وخلافاً للخشب، لا يتعفّن ولا يتشقق ولا يتأثر بالرطوبة. وخلافاً للبلاستيك، يتميّز بصلابة أكبر ومقاومة ميكانيكية أعلى.", en: "Why aluminium? Unlike steel, it is much lighter and naturally resists corrosion, with no risk of rust. Unlike wood, it does not rot, crack or mind humidity. Unlike plastic, it is stiffer and mechanically stronger." },
    ],
    highlights: [
      { fr: "Léger : facile à manipuler et à utiliser", ar: "خفيف: سهل الحمل والاستعمال", en: "Light: easy to handle and use" },
      { fr: "Robuste : bonne résistance aux chocs et aux sollicitations", ar: "متين: يقاوم الصدمات والضغط جيداً", en: "Strong: stands up well to knocks and strain" },
      { fr: "Durable : ne rouille pas et résiste à la corrosion", ar: "يدوم طويلاً: لا يصدأ ويقاوم التآكل", en: "Durable: does not rust and resists corrosion" },
      { fr: "Pratique : confortable pour un usage quotidien", ar: "عملي: مريح للاستعمال اليومي", en: "Practical: comfortable for everyday use" },
      { fr: "Esthétique : finition gris argent élégante et moderne", ar: "أنيق: لمسة نهائية رمادية فضية عصرية", en: "Good-looking: an elegant, modern silver-grey finish" },
    ],
  },
];
export function familyById(id: string | undefined) { return families.find(family => family.id === id); }

// General installation stages. The appliance's own notice and EDDFA's instructions always take precedence.
export type InstallationKind = "hydraulic" | "electric-wall";
/** How an article is connected, as its drawing shows it: water connections (EDEN, EXTRA) or a heating element (ECLAT). */
export function connectionKind(product: Pick<CatalogProduct, "category">): InstallationKind | null {
  if (product.category === "eden" || product.category === "extra") return "hydraulic";
  if (product.category === "eclat") return "electric-wall";
  return null;
}
/** The general installation guide an article follows, unless it has its own notice's steps (EOLE, ELAN, NOUNOU). */
export function installationKind(product: Pick<CatalogProduct, "category" | "handle" | "steps">): InstallationKind | null {
  return product.steps ? null : connectionKind(product);
}
export const installationGuides: Record<InstallationKind, { steps: { title: Localized; text: Localized }[]; advice: Localized }> = {
  hydraulic: {
    steps: [
      { title: { fr: "Vérifier le chauffage", ar: "التحقق من التدفئة", en: "Check the heating" }, text: { fr: "Le sèche-serviettes fonctionne avec un chauffage central à eau chaude. Choisissez l’entraxe qui correspond à vos arrivées d’eau.", ar: "يعمل مجفف المناشف مع تدفئة مركزية بالماء الساخن. اختر المسافة بين محوري التوصيل المناسبة لمداخل الماء لديك.", en: "The towel radiator works with hot-water central heating. Choose the pipe centres that match your water connections." } },
      { title: { fr: "Fixer au mur", ar: "التثبيت على الجدار", en: "Fix to the wall" }, text: { fr: "Tracez l’emplacement de niveau et fixez l’appareil, avec ses consoles, sur un mur capable de supporter son poids une fois rempli d’eau.", ar: "حدّد الموضع بشكل أفقي وثبّت الجهاز بحوامله على جدار يتحمل وزنه وهو ممتلئ بالماء.", en: "Mark the position level and fix the appliance with its brackets to a wall that can carry its weight once full of water." } },
      { title: { fr: "Raccorder", ar: "التوصيل", en: "Connect" }, text: { fr: "Raccordez l’entrée et la sortie au circuit de chauffage avec des robinets adaptés, puis contrôlez l’étanchéité.", ar: "صِل المدخل والمخرج بدائرة التدفئة بواسطة صمامات مناسبة، ثم تحقّق من عدم وجود تسرب.", en: "Connect the inlet and outlet to the heating circuit with suitable valves, then check for leaks." } },
      { title: { fr: "Mettre en eau et purger", ar: "الملء وإخراج الهواء", en: "Fill and bleed" }, text: { fr: "Remplissez le circuit, purgez l’air par le bouchon purgeur et vérifiez l’absence de fuite avant la première chauffe.", ar: "املأ الدائرة، وأخرج الهواء من سدادة التنفيس، وتأكد من عدم وجود تسرب قبل التشغيل الأول.", en: "Fill the circuit, bleed the air through the bleed plug and check there are no leaks before the first heating." } },
    ],
    advice: { fr: "Confiez le raccordement à un plombier-chauffagiste qualifié.", ar: "اعهد بالتوصيل إلى سبّاك مختص في التدفئة.", en: "Have the connection made by a qualified heating engineer." },
  },
  // From EDDFA's sheet « Installation, montage et fixation du sèche-serviette (tubulaire) ECLAT ».
  "electric-wall": {
    steps: [
      { title: { fr: "Installer la résistance", ar: "تركيب عنصر التسخين", en: "Fit the heating element" }, text: { fr: "La résistance chauffante est livrée séparée de la structure : nous vous conseillons de la faire installer par un spécialiste, pour garantir la bonne étanchéité.", ar: "يُسلّم عنصر التسخين منفصلاً عن الهيكل: ننصحك بتركيبه لدى مختص لضمان إحكام جيد.", en: "The heating element comes separate from the frame: we advise having it fitted by a specialist, to make sure it is properly sealed." } },
      { title: { fr: "Remplir le fluide", ar: "ملء السائل", en: "Fill with fluid" }, text: { fr: "Ouvrez le bouchon supérieur et versez le fluide caloporteur (de préférence de l’eau déminéralisée) jusqu’à quatre centimètres sous le haut du collecteur, puis fermez bien le bouchon.", ar: "افتح السدادة العلوية واسكب السائل الناقل للحرارة (يُفضّل الماء منزوع المعادن) حتى أربعة سنتيمترات تحت أعلى أنبوب التجميع، ثم أغلق السدادة جيداً.", en: "Open the top plug and pour in the heat-transfer fluid (preferably demineralised water) up to four centimetres below the top of the collector, then close the plug tightly." } },
      { title: { fr: "Fixer au mur", ar: "التثبيت على الجدار", en: "Fix to the wall" }, text: { fr: "Deux supports en haut, à 30 cm l’un de l’autre, et un en bas : l’appareil à au moins 20 cm du sol et 15 cm de l’angle du mur, vérifié au niveau à bulle.", ar: "حاملان في الأعلى بينهما 30 سم وحامل في الأسفل: الجهاز على بعد 20 سم على الأقل من الأرض و15 سم من زاوية الجدار، مع التحقق بميزان الماء.", en: "Two brackets at the top, 30 cm apart, and one at the bottom: the appliance at least 20 cm above the floor and 15 cm from the corner, checked with a spirit level." } },
      { title: { fr: "Mettre en marche", ar: "التشغيل", en: "Switch on" }, text: { fr: "Branchez l’appareil sur une prise conforme. Un quart d’heure après la première mise en marche, purgez la structure. Sur ECLAT CONFORT, réglez la température et la minuterie.", ar: "صِل الجهاز بمقبس مطابق. بعد ربع ساعة من التشغيل الأول، أخرج الهواء من الهيكل. في ECLAT CONFORT، اضبط الحرارة والمؤقت.", en: "Plug the appliance into a compliant socket. A quarter of an hour after first switching on, bleed the frame. On ECLAT CONFORT, set the temperature and the timer." } },
    ],
    advice: { fr: "Ne mettez jamais la résistance sous tension si le radiateur n’est pas rempli de fluide.", ar: "لا تشغّل عنصر التسخين أبداً إذا لم يكن المشعّ ممتلئاً بالسائل.", en: "Never switch the element on unless the radiator is full of fluid." },
  },
};

// EDDFA's contact details (the client's notes, 18 December 2026: « Ajouter le mail suivant : finance@eddfa.tn.
// Ajouter les numéros suivants : 58420200 et 58312321 and keep the existing one »).
export const company = {
  name: "EDDFA",
  legalName: "EDDFA SA (Entreprise De Développement et de Fabrication en Aluminium)",
  phone: "31 547 491",
  telephone: "+21631547491",
  phones: [
    { display: "31 547 491", tel: "+21631547491" },
    { display: "58 312 321", tel: "+21658312321" },
    { display: "58 420 200", tel: "+21658420200" },
  ],
  email: "commercial@eddfa.tn",
  emails: ["commercial@eddfa.tn", "finance@eddfa.tn"],
  address: "Route de Gabès km 2, boulevard de l’environnement, rue Maârouf Errassafi, Sfax 3000, Tunisie",
  mapEmbedUrl: "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d13116.65788972195!2d10.7389973!3d34.7262484!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x13002d34b7318d03%3A0x809d528a43131c33!2sEDDFA!5e0!3m2!1sfr!2stn!4v1664369613082!5m2!1sfr!2stn",
  directionsUrl: "https://www.google.com/maps/search/?api=1&query=EDDFA%2C%20Sfax",
  social: [
    { name: "Facebook", url: "https://www.facebook.com/eddfa.tn" },
    { name: "Instagram", url: "https://www.instagram.com/eddfa.tn" },
    { name: "LinkedIn", url: "https://www.linkedin.com/company/eddfa" },
  ],
  footerCreditApproved: true,
  // EDDFA's WhatsApp number, international format without "+" (for example "216XXXXXXXX"). While it is null, no
  // WhatsApp button shows anywhere; once EDDFA confirms its number, set it here and every WhatsApp action appears.
  whatsapp: null as string | null,
};
export const facebookUrl = company.social[0].url;
export const certificateHref = "/eddfa/certificat-veritas-en442.pdf";

/** A WhatsApp link that opens a chat with EDDFA, with the visitor's prepared request already written. */
export function whatsappHref(text = "") {
  if (!company.whatsapp) return null;
  return `https://wa.me/${company.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

// The first section's photos, one per article, five seconds each (« tous les articles en boucle », 18 December 2026).
// `wide` for computers and tablets, `tall` for phones. The pictures are mirrored in Arabic so the article stands away
// from the words, unless the article carries writing (`keepText`, ELAN's engraved name, the EDDFA on ECLIPSE's cap):
// then `wideRtl` and `tallRtl`, the same room with the article on the other side, are used in Arabic.
export type HeroSlide = { id: string; family: FamilyId; label: Localized; title: Localized; text: Localized; wide: string; tall: string; wideRtl?: string; tallRtl?: string; keepText?: boolean };
// Made on 18 December 2026 in ChatGPT from EDDFA's own photos of each article (ASSET-PROVENANCE.md). The ECLAT CONFORT
// may be mirrored: EDDFA's own photos show its thermostat on either side. Framed further back the same night (the user:
// « not too zoomed in and not too far », « especially … the mobile version »): on a laptop the article stands whole
// between the header and the bottom edge, about two thirds of the height; on a phone it stands whole on the right (on
// the left in Arabic), beside or under the buttons and above « Fabricant tunisien ». Later that night (the user: « the
// EOLE … should be an outside kind of product and not inside »): EOLE outdoors on a sunny rooftop terrace, and ELAN and
// ECLIPSE in real rooms (a garage, a laundry room) instead of a bare wall.
export const heroSlides: HeroSlide[] = [
  { id: "eden", family: "eden", label: { fr: "EDEN, à eau chaude", ar: "EDEN، بالماء الساخن", en: "EDEN, hot water" },
    title: { fr: "Sèche-serviettes à eau chaude.", ar: "مجففات مناشف بالماء الساخن.", en: "Hot-water towel radiators." },
    text: { fr: "EDEN se raccorde à votre chauffage central. 100 % aluminium, fabriqué à Sfax.", ar: "EDEN يُربط بالتدفئة المركزية. من الألمنيوم بالكامل، صُنع في صفاقس.", en: "EDEN connects to your central heating. 100% aluminium, made in Sfax." },
    wide: asset("hero-eden-paris-blanc"), tall: asset("hero-eden-paris-phone-blanc") },
  { id: "eclat", family: "eclat", label: { fr: "ECLAT, électrique", ar: "ECLAT، كهربائي", en: "ECLAT, electric" },
    title: { fr: "Sèche-serviettes électriques.", ar: "مجففات مناشف كهربائية.", en: "Electric towel radiators." },
    text: { fr: "ECLAT chauffe seul, sans chaudière ni chauffage central. Fabriqué à Sfax.", ar: "ECLAT يعمل بالكهرباء وحدها، دون مرجل ولا تدفئة مركزية. صُنع في صفاقس.", en: "ECLAT works on its own, with no boiler or central heating. Made in Sfax." },
    wide: asset("hero-eclat-jardin-noir"), tall: asset("hero-eclat-jardin-phone-noir") },
  { id: "extra", family: "extra", label: { fr: "EXTRA, design", ar: "EXTRA، تصميم راقٍ", en: "EXTRA, designer" },
    title: { fr: "Sèche-serviettes design.", ar: "مجففات مناشف بتصميم راقٍ.", en: "Designer towel radiators." },
    text: { fr: "EXTRA : une finition pure et un confort absolu. Fabriqué à Sfax.", ar: "EXTRA: لمسة نهائية صافية وراحة مطلقة. صُنع في صفاقس.", en: "EXTRA: a pure finish and absolute comfort. Made in Sfax." },
    wide: asset("hero-extra-travertin-noir"), tall: asset("hero-extra-travertin-phone-noir") },
  { id: "eole", family: "eole", label: { fr: "EOLE, sèche-linge", ar: "EOLE، مجفف الغسيل", en: "EOLE, clothes dryer" },
    title: { fr: "Sèche-linge en aluminium.", ar: "مجففات غسيل من الألمنيوم.", en: "Aluminium clothes dryers." },
    text: { fr: "EOLE, le sèche-linge discret qui en fait beaucoup. Fabriqué à Sfax.", ar: "EOLE، مجفف الغسيل الهادئ الذي يقوم بالكثير. صُنع في صفاقس.", en: "EOLE, the discreet clothes dryer that does a lot. Made in Sfax." },
    wide: asset("hero-eole-terrasse"), tall: asset("hero-eole-terrasse-phone") },
  { id: "elan", family: "elan", label: { fr: "ELAN, enrouleur", ar: "ELAN، حامل الخراطيم", en: "ELAN, hose reel" },
    title: { fr: "Enrouleur de tuyaux de jardin.", ar: "حامل خراطيم الحديقة.", en: "Garden hose reel." },
    text: { fr: "ELAN range votre tuyau : solide, esthétique, durable. Fabriqué à Sfax.", ar: "ELAN يرتّب خرطومك: متين، أنيق ودائم. صُنع في صفاقس.", en: "ELAN keeps your hose tidy: strong, good-looking, durable. Made in Sfax." },
    wide: asset("hero-elan-garage-v3"), tall: asset("hero-elan-garage-phone-v3"), wideRtl: asset("hero-elan-garage-rtl-v3"), tallRtl: asset("hero-elan-garage-phone-rtl-v3"), keepText: true },
  // ECLIPSE's cap carries EDDFA's name: never mirrored, Arabic gets its own picture with the handle on the left.
  { id: "eclipse", family: "eclipse", label: { fr: "ECLIPSE, manche à balai", ar: "ECLIPSE، مقبض المكنسة", en: "ECLIPSE, broom handle" },
    title: { fr: "Manches à balai en aluminium.", ar: "مقابض مكانس من الألمنيوم.", en: "Aluminium broom handles." },
    text: { fr: "ECLIPSE : léger et robuste, pour le balai comme pour la raclette. Fabriqué à Sfax.", ar: "ECLIPSE: خفيف ومتين، للمكنسة كما للجبّادة. صُنع في صفاقس.", en: "ECLIPSE: light and strong, for a broom or a squeegee. Made in Sfax." },
    wide: asset("hero-eclipse-balai"), tall: asset("hero-eclipse-balai-phone"), wideRtl: asset("hero-eclipse-balai-rtl"), tallRtl: asset("hero-eclipse-balai-phone-rtl"), keepText: true },
];

// One small picture per range, framed on its article (4:3, the article in the middle 60 %), for the products menu in the
// header and the ranges band (the user, 18 December 2026, night: take ideas from Rayda's site, whose Boutique button
// opens its families with their photos). Cut from the first section's pictures.
export const rangeTiles: Record<FamilyId, string> = {
  eden: asset("tile-eden-paris"), eclat: asset("tile-eclat-jardin"), extra: asset("tile-extra-travertin"),
  eole: asset("hero-tile-eole"), elan: asset("hero-tile-elan"), eclipse: asset("hero-tile-eclipse-balai"),
};
// The range EDDFA added last (ECLIPSE, 18 December 2026), marked « Nouveau » where the ranges are listed.
export const newRanges: FamilyId[] = ["eclipse"];

const fr = {
  nav: ["Accueil", "Présentation", "Produits", "Photos", "Contact", "Devis"],
  tagline: "ALUMINIUM & CONFORT",
  heroTitle: "Sèche-serviettes en aluminium.",
  heroText: "Fabriqués à Sfax. À eau chaude ou électriques, trouvez le confort qui s’accorde à votre salle de bain.",
  contact: "Contactez-nous", heroProducts: "Voir nos produits", heroRange: "Voir la gamme {range}", quote: "Obtenir un devis", discover: "Découvrir", rangesNav: "Nos gammes", modelsNav: "Modèles de la gamme", allProjects: "Toutes les photos",
  what: "FABRICANT TUNISIEN", aboutTitle: "Le confort commence chez nous.",
  aboutText: "Installée à Sfax, EDDFA développe et fabrique en aluminium. Sa spécialité : le sèche-serviettes, au cœur de six gammes pour la maison et le jardin.",
  profile: "Découvrir notre entreprise", productsEyebrow: "NOS PRODUITS", productsTitle: "Plusieurs articles.\nUn même savoir.",
  why: "NOS EXIGENCES", commitment: "L’exigence, jusque dans les détails.",
  principles: [
    { title: "L’aluminium, notre métier", text: "Développement et fabrication : notre équipe à Sfax travaille la matière pour concevoir des produits fonctionnels et esthétiques." },
    { title: "Certifié EN 442", text: "Nos sèche-serviettes sont certifiés selon la norme EN 442 par le bureau de contrôle Veritas, depuis juillet 2023." },
    { title: "Le produit local", text: "EDDFA est née pour enrichir l’industrie tunisienne et favoriser le produit local par rapport aux produits importés." },
  ],
  exigenceFacts: ["100 %", "EN 442", "Sfax"],
  // « Pour les informations sous la présentation de EDDFA » (18 December 2026).
  facts: [{ value: "Spécialité", label: "Fabrication en aluminium" }, { value: "Certifié EN 442", label: "Par Veritas" }, { value: "100 %", label: "Produit tunisien" }, { value: "Environnement", label: "Produits écologiques" }, { value: "6 articles", label: "Fabriqués par nos soins" }],
  progress: ["Articles", "Coordonnées", "Envoi"], readMore: "Lire la suite", readLess: "Réduire",
  projects: "LA COLLECTION EN IMAGES", inspirationTitle: "La chaleur a du style.",
  startEyebrow: "NOS GAMMES", startTitle: "Que cherchez-vous ?", models: "modèles", seeRange: "Voir la gamme",
  cta: "Votre intérieur.\nVotre projet.", ctaText: "Une question sur un produit ou une installation ? Échangeons avec l’équipe EDDFA.",
  quickLinks: "Liens utiles", address: "Nous trouver", footerText: "EDDFA, fabricant de sèche-serviettes en aluminium. À Sfax, au service de votre confort intérieur.",
  rights: "EDDFA. Tous droits réservés.", menu: "Ouvrir le menu", close: "Fermer", next: "Suivant", previous: "Précédent", skip: "Aller au contenu", back: "Retour aux produits", zoom: "Agrandir l’image",
  breadcrumbs: "Fil d’Ariane", mainNav: "Navigation principale", mobileNav: "Navigation mobile", productsMenu: "Liste des produits", languages: "Langue", languageMenu: "Changer de langue", languageTitle: "Langue du site", phoneMenu: "Nous appeler", phoneTitle: "Nos numéros", backToTop: "Retour en haut", adminAccess: "Accès administration", mapTitle: "Localisation de l’usine EDDFA à Sfax sur Google Maps",
  catalogTitle: "Nos produits", catalogText: "Sèche-serviettes EDEN, ECLAT et EXTRA, sèche-linge EOLE, enrouleurs ELAN, manches à balai ECLIPSE : choisissez une gamme pour découvrir ses articles.", bundle: "Packs", composition: "Composition du pack",
  all: "Tout", eden: "EDEN · Eau chaude", eclat: "ECLAT · Électrique", extra: "EXTRA · Design", eole: "EOLE · Sèche-linge", elan: "ELAN · Enrouleur", eclipse: "ECLIPSE · Manche à balai", black: "Noir", white: "Blanc", search: "Rechercher un produit", clear: "Réinitialiser", inquiry: "Parlons de votre projet", onRequest: "Prix sur demande", selection: "Sélection", specifications: "Caractéristiques", productNote: "Valeurs issues du catalogue EDDFA.",
  variant: "Dimensions & version", height: "Hauteur", width: "Largeur", depth: "Profondeur", centres: "Entraxe", resistance: "Puissance de la résistance", thermalPower: "Puissance thermique", weight: "Poids", tubes: "Tubes", elements: "Éléments", load: "Charge par élément", totalLoad: "Charge maximale", installation: "Installation", construction: "Tubes ronds en aluminium, fixés entre deux collecteurs au profil en D.", constructionFlat: "Tubes persiennes (lames plates) en aluminium.",
  certificate: "Certificat Veritas · EN 442", certificateText: "Document de 2023 concernant EDEN 100/50. Validité indiquée jusqu’au 25 juin 2026.", certificateLink: "Consulter le document (PDF)",
  aboutPageTitle: "EDDFA.\nLa matière, le confort.", contactTitle: "Parlons de votre projet.", contactText: "Un modèle, une dimension, une question ? Notre équipe est à votre écoute.",
  formTitle: "Votre demande", name: "Nom et prénom", phone: "Téléphone", email: "Email (facultatif)", emailRequired: "Email", region: "Gouvernorat", chooseRegion: "Sélectionner", product: "Modèle", chooseProduct: "À préciser", chooseVariant: "À préciser", message: "Votre message", submit: "Préparer ma demande", prepared: "Demande préparée, non envoyée.", draftText: "Vous pouvez télécharger votre demande ou l’adresser à notre équipe par email.", download: "Télécharger", emailDraft: "Ouvrir mon email", another: "Nouvelle demande", invalidPhone: "Indiquez un numéro tunisien valide à 8 chiffres.",
  adminTitle: "Espace administration", adminUnavailable: "L’accès à l’administration n’est pas encore disponible.", returnHome: "Retour à l’accueil", notFound: "Page introuvable", notFoundText: "Cette page n’existe pas ou a été déplacée.", pauseVideo: "Mettre la vidéo en pause", playVideo: "Lire la vidéo",
  presentationEyebrow: "L’ACTIVITÉ", presentationTitle: "Développer et fabriquer en aluminium.",
  // EDDFA's own presentation text from eddfa.tn, with spelling corrected only.
  presentation: [
    "EDDFA est une société tunisienne, spécialisée en développement et fabrication en aluminium, qui a pour principale activité la fabrication des sèche-serviettes (électriques et à eau chaude). Grâce à son volet « Développement », EDDFA recherche des solutions performantes et esthétiques capables de s’adapter à tous les espaces et à tous les goûts, tout en assurant la fiabilité, l’innovation et l’efficacité à ses produits.",
    "En plus de l’intérêt financier, la société EDDFA est née pour enrichir l’industrie tunisienne et favoriser le produit local par rapport aux produits importés.",
    "Tout cela est réalisé grâce à une équipe professionnelle qui vit, respire et travaille en mode intégré. Une équipe qui est aussi mordue de stratégie que de création et de technologie pour garantir la qualité, la durabilité et l’efficacité de son produit.",
  ],
  slogan: "EDDFA, la perfection à sa meilleure.",
  historyEyebrow: "PARCOURS", historyTitle: "Notre parcours.",
  // « Parcours » (18 December 2026), in EDDFA's words and dates.
  history: [
    { date: "Juin 2022", title: "Lancement de la société" },
    { date: "Novembre 2022", title: "Fabrication des sèche-serviettes à eau chaude" },
    { date: "Juillet 2023", title: "Certifié EN 442" },
    { date: "Janvier 2024", title: "Production des sèche-serviettes électriques" },
    { date: "Août 2025", title: "Diversification des produits" },
  ],
  infoEyebrow: "INFORMATIONS GÉNÉRALES", infoTitle: "EDDFA en bref.",
  info: { legalName: "Entreprise", activity: "Activité principale", phone: "Téléphone", email: "E-mail", address: "Adresse", social: "Réseaux sociaux", certificate: "Certificat EN 442" },
  activityValue: "Fabrication des sèche-serviettes", certificateDoc: "Consulter le document (PDF)", directions: "Itinéraire",
  stepsLabel: "Votre devis en trois étapes",
  quoteSteps: [
    { title: "Cochez vos articles", text: "Toutes les gammes EDDFA, version par version." },
    { title: "Indiquez les quantités", text: "De 1 à 99 pièces par article." },
    { title: "Recevez votre devis", text: "Notre équipe vous répond avec un devis détaillé." },
  ],
  articlesOf: "Les articles", compareTitle: "Comparer les versions", dimensions: "Dimensions (H × L × P)", dimensionsPlain: "Dimensions", chooseModel: "Choisir mon modèle",
  soonTitle: "Fiches articles en préparation.", soonText: "Les articles de cette gamme seront bientôt présentés ici, avec leurs fiches techniques. Notre équipe vous renseigne dès maintenant.", callUs: "Appeler EDDFA",
  sizingEyebrow: "Choisir son sèche-serviettes", sizingTitle: "Quelle taille pour votre salle de bain ?", sizingText: "Indiquez la surface et la hauteur de votre salle de bain : nous calculons la puissance nécessaire et le modèle adapté.",
  surface: "Surface de la salle de bain", ceiling: "Hauteur sous plafond", surfaceMore: "plus de 15 m²",
  requiredPower: "Puissance nécessaire", recommended: "Modèle conseillé", alternatives: "Autres modèles adaptés", noneSingle: "Aucun appareil seul ne couvre ce besoin : prévoyez-en plusieurs, ou parlez-en à notre équipe.", noneAtAll: "Ce besoin dépasse nos modèles : notre équipe vous conseille.", largeRoom: "Au-delà de 15 m², notre équipe étudie votre salle de bain avec vous.",
  viewModel: "Voir le modèle", addToQuote: "Ajouter au devis",
  sizingDisclaimer: "Estimation indicative. Notre équipe confirme le choix avec vous.",
  switchToEclat: "Pas de chauffage central ? Choisissez un modèle ECLAT.", switchToEden: "Vous avez un chauffage central ? Découvrez EDEN.", sizingLink: "Quelle taille choisir ? Calculez-la", sizingNav: "Trouver votre sèche-serviettes", sizingNavHint: "En trois étapes · EDEN et ECLAT", closerAlt: "Sèche-serviettes EDEN blanc dans une salle de bain en marbre, à l’heure où les lumières s’allument",
  technicalSheet: "Fiche technique", printSheet: "Imprimer la fiche technique", allVersions: "Toutes les versions", installNotice: "Suivez toujours la notice fournie avec l’appareil.", videoTitle: "Vidéo d’installation", videoSoon: "La vidéo d’installation de ce modèle sera bientôt disponible. En attendant, notre équipe vous guide par téléphone.", videoFacebook: "La vidéo d’installation est publiée sur notre page Facebook.", watchVideo: "Voir la vidéo sur Facebook", related: "Dans la même gamme", documents: "Documents", pdf: "PDF",
  quotePageTitle: "Obtenir un devis.", quoteIntro: "Cochez les articles qui vous intéressent et indiquez les quantités. Notre équipe prépare votre devis.",
  selectArticles: "Vos articles", quantity: "Quantité", decrease: "Retirer une pièce", increase: "Ajouter une pièce", generalRequest: "Modèle à préciser avec notre équipe",
  selectionTitle: "Votre sélection", emptySelection: "Aucun article coché pour l’instant.", customer: "Vos coordonnées", customerType: "Vous êtes", individual: "Particulier", professional: "Professionnel (installateur, revendeur…)",
  // « Si un professionnel demande un devis, il doit trouver des cases à remplir » (18 December 2026).
  companyTitle: "Votre société", companyName: "Nom de la société", companySeat: "Siège social", companySpecialty: "Spécialité", companyTax: "Matricule fiscal", companyTaxHint: "Par exemple 1234567/A/B/M/000", invalidTax: "Indiquez le matricule fiscal de la société : 7 chiffres et ses lettres, par exemple 1234567/A/B/M/000.",
  details: "Précisions (facultatif)", submitQuote: "Obtenir mon devis", selectAtLeastOne: "Cochez au moins un article pour obtenir un devis.", continueQuote: "Finaliser ma demande",
  quotePrepared: "Demande de devis préparée, non envoyée.", quoteDraftText: "Téléchargez-la ou adressez-la à notre équipe par email : elle vous répond avec un devis détaillé.", quoteSubject: "EDDFA - Demande de devis", editRequest: "Modifier ma demande", lines: "Articles",
  faqEyebrow: "QUESTIONS", faqTitle: "Vos questions.",
  // « Proposer des questions générales avec des réponses simples » (18 December 2026): EDDFA's questions and answers.
  faq: [
    { q: "Quelle est la différence entre le sèche-serviettes EDEN et le sèche-serviettes ECLAT ?", a: "EDEN fonctionne à l’eau chaude et se raccorde à votre système de chauffage central. Il est idéal si votre logement dispose déjà d’une installation, alors que ECLAT fonctionne à l’électricité, de manière autonome, sans nécessiter de chauffage central." },
    { q: "Quelle est la différence entre un sèche-linge et un sèche-serviettes ?", a: "Le sèche-linge est un équipement destiné à sécher le linge après lavage. Le sèche-serviettes, quant à lui, est un équipement de chauffage conçu pour chauffer la salle de bain et sécher ou réchauffer vos serviettes au quotidien.", href: "/produits/eole", cta: "Découvrir EOLE" },
    { q: "Quelle dimension de sèche-serviettes choisir pour ma salle de bain ?", a: "Le choix dépend principalement de la superficie et de la hauteur de votre salle de bain. Pour le modèle EDEN (eau chaude), la largeur (entraxe) doit être choisie en fonction de l’installation de chauffage déjà existante, afin de garantir un raccordement adapté. Une dimension bien choisie vous permettra de profiter d’un confort thermique optimal et d’un séchage efficace des serviettes.", href: "#trouver", cta: "Trouver votre sèche-serviettes" },
    { q: "Comment obtenir un devis pour l’un de vos produits ?", a: "Obtenez facilement une estimation du prix de votre produit en renseignant quelques informations dans notre outil de demande de devis.", href: "/devis", cta: "Obtenir un devis" },
    { q: "Pourquoi choisir un sèche-serviettes en aluminium plutôt qu’en acier ?", a: "L’aluminium offre plusieurs avantages : il est léger, résistant à la corrosion et possède une excellente conductivité thermique. Il permet également une montée en température rapide et une diffusion efficace de la chaleur. C’est un choix qui privilégie la performance, la durabilité et le confort d’utilisation." },
    { q: "Avez-vous un showroom ou un point de vente ?", a: "EDDFA est un fabricant spécialisé dans la conception et la fabrication de produits en aluminium. Nous commercialisons nos produits à travers notre réseau de partenaires et de distributeurs.", href: "/contact", cta: "Nous contacter" },
    { q: "Un sèche-serviettes est-il vraiment indispensable dans une salle de bain ?", a: "Un sèche-serviettes est un véritable confort au quotidien. Il permet de chauffer votre salle de bain, de retrouver des serviettes agréablement chaudes et de favoriser leur séchage entre deux utilisations. C’est un équipement qui transforme un geste quotidien en un moment de confort supplémentaire." },
  ],
  chapters: ["Activité", "Parcours", "Produits", "Informations", "Localisation"], chaptersLabel: "Sur cette page", premisesEyebrow: "LOCALISATION", premisesTitle: "Localisation.",
  assurances: ["Fabriqué à Sfax", "100 % aluminium", "Conseil avant votre achat"],
  toScale: "À l’échelle", viewLabel: "Affichage des articles",
  finish: "Finition", roomAlt: "en situation dans une salle de bain", railCall: "Appeler", railMail: "Écrire", otherPhoto: "Autre photo", teamPlace: "Sfax, Tunisie", workshopAlt: "Un technicien EDDFA à la commande d’une fraiseuse CNC, des profilés en aluminium sur la table", detailAlt: "Détail d’un sèche-serviettes EDEN : tubes en aluminium, robinet chromé et serviette",
  drawingNote: "Schéma indicatif, cotes en centimètres.", photo: "Photo", of: "sur",
  // « Rubrique Echelle » on the EDEN page (18 December 2026): the four heights side by side.
  lineupTitle: "Les quatre hauteurs, à la même échelle.", lineupCentres: "E (entraxe)", lineupWidth: "L (largeur)", lineupNote: "En centimètres. L = E + 2,5 cm. Schéma indicatif.", lineupTubes: "tubes", drawnArticle: "Schéma de l’article, en attendant sa photo",
  phoneHint: "8 chiffres", whatsapp: "WhatsApp", sendWhatsapp: "Envoyer par WhatsApp",
  // The home page's guide, as the client asked on 18 December 2026: three steps, no insulation question (40 W/m³).
  // The client's own words (18 December 2026): « Trouver votre sèche-serviette en trois étapes ».
  guideTitle: "Trouver votre sèche-serviettes\nen trois étapes.",
  guideText: "Le chauffage, votre salle de bain, la couleur : nous vous proposons le modèle, sa dimension et sa couleur. Notre équipe confirme ensuite le choix avec vous.",
  guideHeating: "Avez-vous une chaudière et une installation de chauffage central ?", guideYes: "Oui", guideNo: "Non", guideYesHint: "EDEN · à eau chaude", guideNoHint: "ECLAT · électrique",
  guideModel: "Modèle", guideElectric: "Quel modèle ECLAT souhaitez-vous ?", guideClassique: "Marche/arrêt, sans réglage", guideConfort: "Thermostat et minuterie", guidePowers: "{from} à {to} W", guidePickModel: "Choisissez Classique ou Confort pour continuer.",
  guideOneConfort: "Un seul Classique ne suffit pas : prévoyez-en {n}, ou un seul Confort de {size} ({power}).", guideNeedConfort: "Classique ne suffit pas pour cette salle de bain.", guideTryConfort: "Voir avec Confort",
  guideRoom: "Votre salle de bain", guideSurface: "Quelle est la surface de votre salle de bain ?", guideHeight: "Hauteur de la salle de bain", guideCentres: "Sélectionnez l’entraxe de vos arrivées d’eau", guideCentresHint: "La distance entre les deux raccordements, d’axe à axe, de 40 à 60 cm.", guidePickCentres: "Choisissez l’entraxe pour continuer.",
  guideColor: "Sélectionnez la couleur de votre sèche-serviettes", guidePickColor: "Choisissez une couleur pour continuer.",
  guideEmpty: "Votre modèle s’affiche ici.", guideEmptyHint: "Commencez par la première question.",
  turnIt: "Faites-le tourner", see3d: "Voir en 3D", seePhotos: "Voir les photos", in3d: "en 3D", pink: "Rose", turquoise: "Turquoise", bare: "Aluminium brut", newTag: "Nouveau", allProducts: "Tous les produits", quoteFormSteps: ["Vos coordonnées", "Vous êtes", "Région et précisions"], nextStep: "Ensuite : ",
  guideSteps: ["Chauffage", "Salle de bain", "Couleur"], guideProgress: "Étape {n} sur 3", guideResult: "Votre sèche-serviettes", guideContinue: "Continuer", guideShow: "Voir mon sèche-serviettes", guideBack: "Retour", guideRestart: "Recommencer", guideChange: "Modifier", guidePick: "Choisissez une réponse pour continuer.",
  resultName: "Modèle", resultSize: "Dimension", resultColor: "Couleur", touchPaint: "{range}, couleur : {paint}. Passer à : {other}", touchCue: { mouse: "CLIQUEZ", finger: "TOUCHEZ" }, resultPower: "Puissance", quoteElement: "résistance {power} W",
  rangesTitle: "À eau chaude ou électrique.\nNous répondons à votre besoin.", othersTitle: "Aussi chez EDDFA",
  addedToQuote: "Ajouté au devis", viewQuote: "Voir mon devis", basketLabel: "articles dans votre devis",
  sameWallTitle: "Le même mur.\nAvec un EDEN 80.", sameWallText: "Faites glisser la poignée : la salle de bain sans sèche-serviettes, froide, puis réchauffée par l’EDEN 80, en blanc ou en noir.", sameWallSlider: "Comparer la salle de bain sans et avec l’EDEN 80",
  beforeLabel: "Sans", afterLabel: "Avec EDEN 80", beforeAlt: "La salle de bain sans sèche-serviettes, froide et sans ambiance", afterAlt: "La même salle de bain, chaleureuse, avec le sèche-serviettes EDEN 80 et une serviette claire",
  // « Regardez de près… Chaque détail compte » (18 December 2026): EDDFA's own five points.
  detailsTitle: "Regardez de près.\nChaque détail compte.", detailsText: "Nous avons conçu pour vous nos différents sèche-serviettes pour générer de la chaleur et du confort dans votre salle de bain.",
  detailPoints: [
    { title: "Structure protégée", text: "Garantie contre la corrosion grâce à sa structure en aluminium." },
    { title: "Adaptation aux besoins", text: "Production d’une chaleur adaptée : une chaleur douce et une inertie régulière." },
    { title: "Très économique", text: "Même pour les sèche-serviettes électriques : une chaleur adaptée et un fonctionnement contrôlé." },
    { title: "Simple et pratique", text: "Installation et fixation très faciles, entretien et nettoyage simples, suspension pratique des serviettes." },
    { title: "Conception guidée par le design", text: "Fabrication en chaîne et contrôle pièce par pièce." },
  ],
  proTitle: "Installateurs, revendeurs.\nParlons quantités.",
  proText: "Pour un chantier ou un point de vente, cochez vos articles et vos quantités sur la page Devis, en précisant que vous êtes professionnel. Notre équipe vous répond avec un devis détaillé.",
  proQuote: "Demander un devis pro",
};
export type Messages = typeof fr;

const ar: Messages = {
  nav: ["الرئيسية", "تقديم الشركة", "المنتجات", "الصور", "اتصل بنا", "عرض سعر"],
  tagline: "ألمنيوم وراحة",
  heroTitle: "مجففات مناشف من الألمنيوم.",
  heroText: "صُنعت في صفاقس. بالماء الساخن أو بالكهرباء، اختر الراحة المناسبة لحمامك.",
  contact: "اتصل بنا", heroProducts: "اكتشف منتجاتنا", heroRange: "اكتشف مجموعة {range}", quote: "احصل على عرض سعر", discover: "اكتشف", rangesNav: "مجموعاتنا", modelsNav: "طرازات المجموعة", allProjects: "جميع الصور",
  what: "صناعة تونسية", aboutTitle: "الراحة تبدأ من هنا.",
  aboutText: "تطوّر EDDFA وتصنّع منتجات من الألمنيوم في صفاقس. اختصاصها مجففات المناشف، في قلب ست مجموعات للمنزل والحديقة.",
  profile: "اكتشف شركتنا", productsEyebrow: "منتجاتنا", productsTitle: "منتجات متعددة.\nوخبرة واحدة.",
  why: "معاييرنا", commitment: "اهتمام بالجودة حتى أدق التفاصيل.",
  principles: [
    { title: "الألمنيوم اختصاصنا", text: "من التطوير إلى التصنيع، يعمل فريقنا في صفاقس لتصميم منتجات تجمع بين الوظيفة والجمال." },
    { title: "شهادة EN 442", text: "مجففات المناشف لدينا حاصلة على شهادة المواصفة EN 442 من مكتب المراقبة Veritas منذ جويلية 2023." },
    { title: "المنتوج المحلي", text: "تأسست EDDFA لإثراء الصناعة التونسية وتشجيع المنتوج المحلي مقارنة بالمنتجات المستوردة." },
  ],
  exigenceFacts: ["100 %", "EN 442", "صفاقس"],
  facts: [{ value: "الاختصاص", label: "تصنيع الألمنيوم" }, { value: "شهادة EN 442", label: "من Veritas" }, { value: "100 %", label: "منتوج تونسي" }, { value: "البيئة", label: "منتجات صديقة للبيئة" }, { value: "6 منتجات", label: "من صنعنا" }],
  progress: ["المنتجات", "المعلومات", "الإرسال"], readMore: "اقرأ المزيد", readLess: "عرض أقل",
  projects: "المجموعة بالصور", inspirationTitle: "دفء بطابع أنيق.",
  startEyebrow: "مجموعاتنا", startTitle: "عمّ تبحث؟", models: "طرازات", seeRange: "اكتشف المجموعة",
  cta: "مساحتك.\nمشروعك.", ctaText: "سؤال عن منتج أو تركيب؟ تواصل مع فريق EDDFA.",
  quickLinks: "روابط مفيدة", address: "موقعنا", footerText: "EDDFA، مصنع مجففات مناشف من الألمنيوم في صفاقس، لراحة مساحتك الداخلية.",
  rights: "EDDFA. جميع الحقوق محفوظة.", menu: "فتح القائمة", close: "إغلاق", next: "التالي", previous: "السابق", skip: "الانتقال إلى المحتوى", back: "العودة إلى المنتجات", zoom: "تكبير الصورة",
  breadcrumbs: "مسار الصفحة", mainNav: "القائمة الرئيسية", mobileNav: "القائمة الرئيسية للجوال", productsMenu: "قائمة المنتجات", languages: "اللغة", languageMenu: "تغيير اللغة", languageTitle: "لغة الموقع", phoneMenu: "اتصل بنا", phoneTitle: "أرقام الهاتف", backToTop: "العودة إلى الأعلى", adminAccess: "دخول الإدارة", mapTitle: "موقع مصنع EDDFA في صفاقس على خرائط Google",
  catalogTitle: "منتجاتنا", catalogText: "مجففات المناشف EDEN وECLAT وEXTRA، مجففات الغسيل EOLE، حوامل الخراطيم ELAN، مقابض المكانس ECLIPSE: اختر مجموعة لاكتشاف منتجاتها.", bundle: "مجموعات", composition: "محتويات المجموعة",
  all: "الكل", eden: "EDEN · ماء ساخن", eclat: "ECLAT · كهربائي", extra: "EXTRA · تصميم", eole: "EOLE · مجفف غسيل", elan: "ELAN · حامل خراطيم", eclipse: "ECLIPSE · مقبض مكنسة", black: "أسود", white: "أبيض", search: "البحث عن منتج", clear: "إعادة ضبط", inquiry: "لنتحدث عن مشروعك", onRequest: "السعر عند الطلب", selection: "اختيارات", specifications: "المواصفات", productNote: "قيم من كتالوج EDDFA.",
  variant: "المقاسات والإصدار", height: "الارتفاع", width: "العرض", depth: "العمق", centres: "المسافة بين محوري التوصيل", resistance: "قدرة عنصر التسخين", thermalPower: "القدرة الحرارية", weight: "الوزن", tubes: "الأنابيب", elements: "العناصر", load: "الحمولة لكل عنصر", totalLoad: "الحمولة القصوى", installation: "التركيب", construction: "أنابيب ألمنيوم دائرية مثبتة بين عمودي تجميع بمقطع على شكل حرف D.", constructionFlat: "أنابيب مسطحة من الألمنيوم على شكل شرائح.",
  certificate: "شهادة Veritas · EN 442", certificateText: "وثيقة من سنة 2023 تخص EDEN 100/50. الصلاحية المذكورة حتى 25 جوان 2026.", certificateLink: "عرض الوثيقة (PDF)",
  aboutPageTitle: "EDDFA.\nالخامة والراحة.", contactTitle: "لنتحدث عن مشروعك.", contactText: "منتج أو مقاس أو سؤال؟ فريقنا يستمع إليك.",
  formTitle: "طلبك", name: "الاسم واللقب", phone: "الهاتف", email: "البريد الإلكتروني (اختياري)", emailRequired: "البريد الإلكتروني", region: "الولاية", chooseRegion: "اختر", product: "الطراز", chooseProduct: "يُحدّد لاحقاً", chooseVariant: "يُحدّد لاحقاً", message: "رسالتك", submit: "تحضير طلبي", prepared: "تم تحضير الطلب ولم يُرسل.", draftText: "يمكنك تنزيل طلبك أو إرساله إلى فريقنا بالبريد الإلكتروني.", download: "تنزيل", emailDraft: "فتح البريد الإلكتروني", another: "طلب جديد", invalidPhone: "أدخل رقم هاتف تونسي صحيحاً من 8 أرقام.",
  adminTitle: "مساحة الإدارة", adminUnavailable: "الدخول إلى الإدارة غير متاح بعد.", returnHome: "العودة إلى الرئيسية", notFound: "الصفحة غير موجودة", notFoundText: "هذه الصفحة غير موجودة أو نُقلت.", pauseVideo: "إيقاف الفيديو مؤقتاً", playVideo: "تشغيل الفيديو",
  presentationEyebrow: "نشاطنا", presentationTitle: "تطوير الألمنيوم وتصنيعه.",
  // Draft Arabic translation of EDDFA's presentation text, to be approved by EDDFA.
  presentation: [
    "EDDFA شركة تونسية مختصة في تطوير الألمنيوم وتصنيعه، ونشاطها الرئيسي صناعة مجففات المناشف (الكهربائية وبالماء الساخن). وبفضل قسم «التطوير»، تبحث EDDFA عن حلول فعّالة وجميلة تتلاءم مع كل المساحات وكل الأذواق، مع ضمان الموثوقية والابتكار والنجاعة لمنتجاتها.",
    "إلى جانب الجدوى المالية، تأسست شركة EDDFA لإثراء الصناعة التونسية وتشجيع المنتوج المحلي مقارنة بالمنتجات المستوردة.",
    "ويتحقق كل ذلك بفضل فريق محترف يعيش ويتنفس ويعمل بطريقة متكاملة؛ فريق شغوف بالاستراتيجية بقدر شغفه بالإبداع والتكنولوجيا، لضمان جودة منتوجه واستدامته ونجاعته.",
  ],
  slogan: "EDDFA، الكمال في أبهى صوره.",
  historyEyebrow: "مسيرتنا", historyTitle: "مسيرتنا.",
  history: [
    { date: "جوان 2022", title: "إطلاق الشركة" },
    { date: "نوفمبر 2022", title: "تصنيع مجففات المناشف بالماء الساخن" },
    { date: "جويلية 2023", title: "الحصول على شهادة EN 442" },
    { date: "جانفي 2024", title: "إنتاج مجففات المناشف الكهربائية" },
    { date: "أوت 2025", title: "تنويع المنتجات" },
  ],
  infoEyebrow: "معلومات عامة", infoTitle: "EDDFA باختصار.",
  info: { legalName: "المؤسسة", activity: "النشاط الرئيسي", phone: "الهاتف", email: "البريد الإلكتروني", address: "العنوان", social: "شبكات التواصل", certificate: "شهادة EN 442" },
  activityValue: "تصنيع مجففات المناشف", certificateDoc: "عرض الوثيقة (PDF)", directions: "الاتجاهات",
  stepsLabel: "عرض سعرك في ثلاث خطوات",
  quoteSteps: [
    { title: "اختر منتجاتك", text: "كل مجموعات EDDFA، إصداراً بإصدار." },
    { title: "حدّد الكميات", text: "من 1 إلى 99 قطعة لكل منتج." },
    { title: "استلم عرض السعر", text: "يجيبك فريقنا بعرض سعر مفصّل." },
  ],
  articlesOf: "منتجات", compareTitle: "مقارنة الإصدارات", dimensions: "المقاسات (ارتفاع × عرض × عمق)", dimensionsPlain: "المقاسات", chooseModel: "اختيار طرازي",
  soonTitle: "بطاقات المنتجات قيد الإعداد.", soonText: "ستُعرض هنا قريباً منتجات هذه المجموعة مع بطاقاتها الفنية. فريقنا يجيبك من الآن.", callUs: "اتصل بـ EDDFA",
  sizingEyebrow: "اختيار مجفف المناشف", sizingTitle: "أي مقاس يناسب حمامك؟", sizingText: "أدخل مساحة حمامك وارتفاعه: نحسب القدرة اللازمة والطراز المناسب.",
  surface: "مساحة الحمام", ceiling: "ارتفاع السقف", surfaceMore: "أكثر من 15 م²",
  requiredPower: "القدرة اللازمة", recommended: "الطراز المقترح", alternatives: "طرازات مناسبة أخرى", noneSingle: "لا يكفي جهاز واحد لهذه الحاجة: خطّط لأكثر من جهاز، أو تحدّث مع فريقنا.", noneAtAll: "هذه الحاجة تتجاوز طرازاتنا: فريقنا ينصحك.", largeRoom: "لحمام تتجاوز مساحته 15 م²، يدرس فريقنا حاجتك معك.",
  viewModel: "عرض الطراز", addToQuote: "إضافة إلى عرض السعر",
  sizingDisclaimer: "تقدير إرشادي. فريقنا يؤكد معك الاختيار.",
  switchToEclat: "لا تملك تدفئة مركزية؟ اختر طرازاً من ECLAT.", switchToEden: "لديك تدفئة مركزية؟ اكتشف EDEN.", sizingLink: "أي مقاس تختار؟ احسبه", sizingNav: "اعثر على مجفف المناشف المناسب", sizingNavHint: "في ثلاث خطوات · EDEN وECLAT", closerAlt: "مجفف المناشف EDEN الأبيض في حمّام من الرخام، لحظة إضاءة الأنوار",
  technicalSheet: "البطاقة الفنية", printSheet: "طباعة البطاقة الفنية", allVersions: "كل الإصدارات", installNotice: "اتبع دائماً دليل الاستعمال المرفق بالجهاز.", videoTitle: "فيديو التركيب", videoSoon: "سيتوفر فيديو تركيب هذا الطراز قريباً. في الأثناء، يرشدك فريقنا عبر الهاتف.", videoFacebook: "فيديو التركيب منشور على صفحتنا في فيسبوك.", watchVideo: "مشاهدة الفيديو على فيسبوك", related: "من نفس المجموعة", documents: "وثائق", pdf: "PDF",
  quotePageTitle: "الحصول على عرض سعر.", quoteIntro: "اختر المنتجات التي تهمك وحدّد الكميات، ويُعدّ فريقنا عرض السعر.",
  selectArticles: "منتجاتك", quantity: "الكمية", decrease: "إنقاص قطعة", increase: "إضافة قطعة", generalRequest: "الطراز يُحدّد مع فريقنا",
  selectionTitle: "اختياراتك", emptySelection: "لم تختر أي منتج بعد.", customer: "معلوماتك", customerType: "أنت", individual: "فرد", professional: "مهني (مركّب، موزّع…)",
  companyTitle: "مؤسستك", companyName: "اسم المؤسسة", companySeat: "المقر الاجتماعي", companySpecialty: "الاختصاص", companyTax: "المعرّف الجبائي", companyTaxHint: "مثلاً 1234567/A/B/M/000", invalidTax: "أدخل المعرّف الجبائي للمؤسسة: 7 أرقام وحروفه، مثلاً 1234567/A/B/M/000.",
  details: "تفاصيل إضافية (اختياري)", submitQuote: "احصل على عرض السعر", selectAtLeastOne: "اختر منتجاً واحداً على الأقل للحصول على عرض سعر.", continueQuote: "إتمام طلبي",
  quotePrepared: "تم تحضير طلب عرض السعر ولم يُرسل.", quoteDraftText: "يمكنك تنزيله أو إرساله إلى فريقنا بالبريد الإلكتروني ليجيبك بعرض سعر مفصّل.", quoteSubject: "EDDFA - طلب عرض سعر", editRequest: "تعديل طلبي", lines: "المنتجات",
  faqEyebrow: "أسئلة", faqTitle: "أسئلتكم.",
  faq: [
    { q: "ما الفرق بين مجفف المناشف EDEN ومجفف المناشف ECLAT؟", a: "يعمل EDEN بالماء الساخن ويُربط بنظام التدفئة المركزية لديك، وهو مثالي إذا كان مسكنك مجهزاً بها، بينما يعمل ECLAT بالكهرباء بشكل مستقل دون حاجة إلى تدفئة مركزية." },
    { q: "ما الفرق بين مجفف الغسيل ومجفف المناشف؟", a: "مجفف الغسيل تجهيز مخصص لتجفيف الغسيل بعد غسله. أما مجفف المناشف فهو جهاز تدفئة صُمّم لتدفئة الحمام وتجفيف مناشفك أو تدفئتها يومياً.", href: "/produits/eole", cta: "اكتشف EOLE" },
    { q: "أي مقاس لمجفف المناشف أختار لحمامي؟", a: "يتوقف الاختيار أساساً على مساحة حمامك وارتفاعه. بالنسبة إلى طراز EDEN (بالماء الساخن)، يجب اختيار العرض (المسافة بين محوري التوصيل) حسب تجهيزات التدفئة الموجودة، لضمان توصيل مناسب. والمقاس المختار جيداً يمنحك راحة حرارية مثلى وتجفيفاً فعالاً للمناشف.", href: "#trouver", cta: "اعثر على مجفف المناشف المناسب" },
    { q: "كيف أحصل على عرض سعر لأحد منتجاتكم؟", a: "احصل بسهولة على تقدير لسعر منتجك بإدخال بعض المعلومات في أداة طلب عرض السعر.", href: "/devis", cta: "احصل على عرض سعر" },
    { q: "لماذا أختار مجفف مناشف من الألمنيوم بدل الفولاذ؟", a: "يتميّز الألمنيوم بمزايا عديدة: فهو خفيف ومقاوم للتآكل ويتمتع بموصلية حرارية ممتازة. كما يسمح بارتفاع سريع في الحرارة وانتشار فعّال لها. إنه خيار يضع الأداء والمتانة وراحة الاستعمال في المقدمة." },
    { q: "هل لديكم صالة عرض أو نقطة بيع؟", a: "EDDFA مصنع مختص في تصميم منتجات الألمنيوم وتصنيعها. نسوّق منتجاتنا عبر شبكة شركائنا وموزعينا.", href: "/contact", cta: "اتصل بنا" },
    { q: "هل مجفف المناشف ضروري فعلاً في الحمام؟", a: "مجفف المناشف راحة حقيقية في الحياة اليومية: يدفئ حمامك، ويمنحك مناشف دافئة، ويساعد على تجفيفها بين استعمالين. إنه تجهيز يحوّل حركة يومية بسيطة إلى لحظة راحة إضافية." },
  ],
  chapters: ["النشاط", "المسيرة", "المنتجات", "معلومات عامة", "الموقع"], chaptersLabel: "في هذه الصفحة", premisesEyebrow: "الموقع", premisesTitle: "الموقع.",
  assurances: ["صُنع في صفاقس", "ألمنيوم بالكامل", "نصيحة قبل الشراء"],
  toScale: "بالمقياس نفسه", viewLabel: "طريقة عرض المنتجات",
  finish: "اللون", roomAlt: "داخل حمّام", railCall: "اتصال", railMail: "مراسلة", otherPhoto: "صورة أخرى", teamPlace: "صفاقس، تونس", workshopAlt: "تقني من EDDFA أمام آلة تفريز CNC، وقضبان من الألمنيوم على الطاولة", detailAlt: "تفصيل من مجفف المناشف EDEN: أنابيب من الألمنيوم وصمام مطلي بالكروم ومنشفة",
  drawingNote: "رسم توضيحي، المقاسات بالسنتيمتر.", photo: "صورة", of: "من",
  lineupTitle: "الارتفاعات الأربعة بالمقياس نفسه.", lineupCentres: "E (المسافة بين المحورين)", lineupWidth: "L (العرض)", lineupNote: "بالسنتيمتر. L = E + 2.5 سم. رسم توضيحي.", lineupTubes: "أنبوباً", drawnArticle: "رسم المنتج في انتظار صورته",
  phoneHint: "8 أرقام", whatsapp: "واتساب", sendWhatsapp: "إرسال عبر واتساب",
  guideTitle: "اعثر على مجفف المناشف المناسب\nفي ثلاث خطوات.",
  guideText: "التدفئة، حمامك، اللون: نقترح عليك الطراز ومقاسه ولونه، ثم يؤكد فريقنا الاختيار معك.",
  guideHeating: "هل لديك مرجل وتجهيزات تدفئة مركزية؟", guideYes: "نعم", guideNo: "لا", guideYesHint: "EDEN · بالماء الساخن", guideNoHint: "ECLAT · كهربائي",
  guideModel: "الطراز", guideElectric: "أي طراز من ECLAT تريد؟", guideClassique: "تشغيل وإيقاف، دون ضبط", guideConfort: "منظّم حرارة ومؤقت", guidePowers: "من {from} إلى \u2066{to} W\u2069", guidePickModel: "اختر Classique أو Confort للمتابعة.",
  guideOneConfort: "لا يكفي جهاز Classique واحد: تحتاج إلى {n}، أو إلى جهاز Confort واحد بارتفاع {size} ({power}).", guideNeedConfort: "لا يكفي طراز Classique لهذا الحمام.", guideTryConfort: "جرّب مع Confort",
  guideRoom: "حمامك", guideSurface: "ما مساحة حمامك؟", guideHeight: "ارتفاع الحمام", guideCentres: "اختر المسافة بين محوري التوصيل لديك", guideCentresHint: "المسافة بين مدخلي الماء، من المحور إلى المحور، من 40 إلى 60 سم.", guidePickCentres: "اختر المسافة بين المحورين للمتابعة.",
  guideColor: "اختر لون مجفف المناشف", guidePickColor: "اختر لوناً للمتابعة.",
  guideEmpty: "يظهر طرازك هنا.", guideEmptyHint: "ابدأ بالسؤال الأول.",
  turnIt: "أدره بإصبعك", see3d: "عرض 3D", seePhotos: "عرض الصور", in3d: "ثلاثي الأبعاد", pink: "وردي", turquoise: "تركوازي", bare: "ألمنيوم خام", newTag: "جديد", allProducts: "جميع المنتجات", quoteFormSteps: ["معلوماتك", "أنت", "المنطقة والتفاصيل"], nextStep: "بعد ذلك: ",
  guideSteps: ["التدفئة", "الحمام", "اللون"], guideProgress: "الخطوة {n} من 3", guideResult: "مجفف المناشف المناسب لك", guideContinue: "متابعة", guideShow: "اعرض مجفف المناشف المناسب", guideBack: "رجوع", guideRestart: "البدء من جديد", guideChange: "تعديل", guidePick: "اختر إجابة للمتابعة.",
  resultName: "الطراز", resultSize: "المقاس", resultColor: "اللون", touchPaint: "{range}، اللون: {paint}. غيّره إلى: {other}", touchCue: { mouse: "انقر", finger: "المسه" }, resultPower: "القدرة", quoteElement: "عنصر تسخين \u2066{power} W\u2069",
  rangesTitle: "بالماء الساخن أو بالكهرباء.\nنلبّي حاجتك.", othersTitle: "أيضاً لدى EDDFA",
  addedToQuote: "أُضيف إلى عرض السعر", viewQuote: "عرض طلبي", basketLabel: "منتجات في طلبك",
  sameWallTitle: "الجدار نفسه.\nمع EDEN 80.", sameWallText: "اسحب المقبض: الحمام دون مجفف مناشف، بارداً، ثم دافئاً مع EDEN 80، بالأبيض أو بالأسود.", sameWallSlider: "مقارنة الحمام دون EDEN 80 ومعه",
  beforeLabel: "دون", afterLabel: "مع EDEN 80", beforeAlt: "الحمام دون مجفف مناشف، بارد ودون أجواء", afterAlt: "الحمام نفسه دافئاً، مع مجفف المناشف EDEN 80 ومنشفة فاتحة",
  detailsTitle: "انظر عن قرب.\nكل تفصيل مهم.", detailsText: "صمّمنا لكم مجففات المناشف المختلفة لتمنح حمامكم الدفء والراحة.",
  detailPoints: [
    { title: "هيكل محمي", text: "ضمان ضد التآكل بفضل هيكله من الألمنيوم." },
    { title: "تلاؤم مع الحاجة", text: "حرارة مناسبة: دفء لطيف واحتفاظ منتظم بالحرارة." },
    { title: "اقتصادي جداً", text: "حتى في مجففات المناشف الكهربائية: حرارة مناسبة وتشغيل متحكَّم فيه." },
    { title: "بسيط وعملي", text: "تركيب وتثبيت سهلان جداً، صيانة وتنظيف بسيطان، وتعليق عملي للمناشف." },
    { title: "تصميم في المقام الأول", text: "تصنيع متسلسل ومراقبة قطعة بقطعة." },
  ],
  proTitle: "مركّبون وموزّعون.\nلنتحدث عن الكميات.",
  proText: "لورشة أو لنقطة بيع، اختر منتجاتك وكمياتها في صفحة عرض السعر مع تحديد أنك مهني. يجيبك فريقنا بعرض سعر مفصّل.",
  proQuote: "طلب عرض سعر للمهنيين",
};

const en: Messages = {
  nav: ["Home", "About", "Products", "Photos", "Contact", "Quote"],
  tagline: "ALUMINIUM & COMFORT",
  heroTitle: "Aluminium towel radiators.",
  heroText: "Made in Sfax. Hot-water or electric, find the comfort that suits your bathroom.",
  contact: "Contact us", heroProducts: "See our products", heroRange: "See the {range} range", quote: "Get a quote", discover: "Discover", rangesNav: "Our ranges", modelsNav: "Models in the range", allProjects: "All photos",
  what: "TUNISIAN MANUFACTURER", aboutTitle: "Comfort starts with us.",
  aboutText: "Based in Sfax, EDDFA develops and manufactures in aluminium. Its speciality: the towel radiator, at the heart of six ranges for the home and garden.",
  profile: "Discover our company", productsEyebrow: "OUR PRODUCTS", productsTitle: "Many products.\nOne know-how.",
  why: "OUR STANDARDS", commitment: "Exacting, down to the details.",
  principles: [
    { title: "Aluminium is our trade", text: "Development and manufacturing: our team in Sfax works the material to design products that are both functional and good-looking." },
    { title: "EN 442 certified", text: "Our towel radiators have been certified to the EN 442 standard by the inspection body Veritas since July 2023." },
    { title: "Made locally", text: "EDDFA was founded to strengthen Tunisian industry and favour local products over imports." },
  ],
  exigenceFacts: ["100 %", "EN 442", "Sfax"],
  facts: [{ value: "Speciality", label: "Aluminium manufacturing" }, { value: "EN 442 certified", label: "By Veritas" }, { value: "100 %", label: "Tunisian product" }, { value: "Environment", label: "Eco-friendly products" }, { value: "6 products", label: "Made by us" }],
  progress: ["Products", "Your details", "Send"], readMore: "Read more", readLess: "Show less",
  projects: "THE COLLECTION IN PICTURES", inspirationTitle: "Warmth with style.",
  startEyebrow: "OUR RANGES", startTitle: "What are you looking for?", models: "models", seeRange: "See the range",
  cta: "Your home.\nYour project.", ctaText: "A question about a product or an installation? Talk to the EDDFA team.",
  quickLinks: "Useful links", address: "Find us", footerText: "EDDFA, maker of aluminium towel radiators. In Sfax, for the comfort of your home.",
  rights: "EDDFA. All rights reserved.", menu: "Open the menu", close: "Close", next: "Next", previous: "Previous", skip: "Skip to content", back: "Back to products", zoom: "Enlarge the picture",
  breadcrumbs: "Breadcrumbs", mainNav: "Main navigation", mobileNav: "Mobile navigation", productsMenu: "Product list", languages: "Language", languageMenu: "Change language", languageTitle: "Site language", phoneMenu: "Call us", phoneTitle: "Our numbers", backToTop: "Back to top", adminAccess: "Administration", mapTitle: "EDDFA's factory in Sfax on Google Maps",
  catalogTitle: "Our products", catalogText: "EDEN, ECLAT and EXTRA towel radiators, EOLE clothes dryers, ELAN hose reels, ECLIPSE broom handles: choose a range to see its products.", bundle: "Packs", composition: "What's in the pack",
  all: "All", eden: "EDEN · Hot water", eclat: "ECLAT · Electric", extra: "EXTRA · Design", eole: "EOLE · Clothes dryer", elan: "ELAN · Hose reel", eclipse: "ECLIPSE · Broom handle", black: "Black", white: "White", search: "Search for a product", clear: "Reset", inquiry: "Let's talk about your project", onRequest: "Price on request", selection: "Selection", specifications: "Specifications", productNote: "Figures from EDDFA's catalogue.",
  variant: "Size & version", height: "Height", width: "Width", depth: "Depth", centres: "Pipe centres", resistance: "Element power", thermalPower: "Heat output", weight: "Weight", tubes: "Tubes", elements: "Elements", load: "Load per element", totalLoad: "Maximum load", installation: "Installation", construction: "Round aluminium tubes, fixed between two D-profile collectors.", constructionFlat: "Louvre tubes (flat blades) in aluminium.",
  certificate: "Veritas certificate · EN 442", certificateText: "2023 document for EDEN 100/50. Stated as valid until 25 June 2026.", certificateLink: "View the document (PDF)",
  aboutPageTitle: "EDDFA.\nMaterial, comfort.", contactTitle: "Let's talk about your project.", contactText: "A model, a size, a question? Our team is here to listen.",
  formTitle: "Your message", name: "Full name", phone: "Phone", email: "Email (optional)", emailRequired: "Email", region: "Governorate", chooseRegion: "Select", product: "Model", chooseProduct: "To be decided", chooseVariant: "To be decided", message: "Your message", submit: "Prepare my message", prepared: "Message prepared, not sent.", draftText: "You can download your message or send it to our team by email.", download: "Download", emailDraft: "Open my email", another: "New message", invalidPhone: "Enter a valid 8-digit Tunisian number.",
  adminTitle: "Administration", adminUnavailable: "Administration access is not available yet.", returnHome: "Back to the home page", notFound: "Page not found", notFoundText: "This page does not exist or has moved.", pauseVideo: "Pause the video", playVideo: "Play the video",
  presentationEyebrow: "WHAT WE DO", presentationTitle: "Developing and manufacturing in aluminium.",
  // English version of EDDFA's presentation text, to be approved by EDDFA.
  presentation: [
    "EDDFA is a Tunisian company specialised in developing and manufacturing in aluminium, whose main business is making towel radiators (electric and hot-water). Through its « Development » arm, EDDFA looks for efficient, good-looking solutions that suit every space and every taste, while keeping its products reliable, innovative and effective.",
    "Beyond the business itself, EDDFA was founded to strengthen Tunisian industry and favour local products over imports.",
    "All of this is done by a professional team that lives, breathes and works as one. A team as keen on strategy as on creation and technology, to make sure its product is of high quality, durable and effective.",
  ],
  slogan: "EDDFA, perfection at its best.",
  historyEyebrow: "OUR STORY", historyTitle: "Our story.",
  history: [
    { date: "June 2022", title: "The company is launched" },
    { date: "November 2022", title: "Hot-water towel radiators go into production" },
    { date: "July 2023", title: "EN 442 certified" },
    { date: "January 2024", title: "Electric towel radiators go into production" },
    { date: "August 2025", title: "The range grows to new products" },
  ],
  infoEyebrow: "GENERAL INFORMATION", infoTitle: "EDDFA at a glance.",
  info: { legalName: "Company", activity: "Main business", phone: "Phone", email: "Email", address: "Address", social: "Social media", certificate: "EN 442 certificate" },
  activityValue: "Manufacturing towel radiators", certificateDoc: "View the document (PDF)", directions: "Directions",
  stepsLabel: "Your quote in three steps",
  quoteSteps: [
    { title: "Tick your products", text: "Every EDDFA range, version by version." },
    { title: "Set the quantities", text: "From 1 to 99 per product." },
    { title: "Get your quote", text: "Our team replies with a detailed quote." },
  ],
  articlesOf: "Products in", compareTitle: "Compare the versions", dimensions: "Dimensions (H × W × D)", dimensionsPlain: "Dimensions", chooseModel: "Choose my model",
  soonTitle: "Product sheets coming soon.", soonText: "The products of this range will soon be shown here, with their data sheets. Our team can help you right now.", callUs: "Call EDDFA",
  sizingEyebrow: "Choosing a towel radiator", sizingTitle: "What size for your bathroom?", sizingText: "Enter your bathroom's floor area and height: we work out the power needed and the right model.",
  surface: "Bathroom floor area", ceiling: "Ceiling height", surfaceMore: "over 15 m²",
  requiredPower: "Power needed", recommended: "Suggested model", alternatives: "Other suitable models", noneSingle: "No single appliance covers this: plan for several, or talk to our team.", noneAtAll: "This goes beyond our models: our team will advise you.", largeRoom: "Over 15 m², our team looks at your bathroom with you.",
  viewModel: "See the model", addToQuote: "Add to quote",
  sizingDisclaimer: "An estimate. Our team confirms the choice with you.",
  switchToEclat: "No central heating? Choose an ECLAT model.", switchToEden: "Have central heating? Discover EDEN.", sizingLink: "Which size? Work it out", sizingNav: "Find your towel radiator", sizingNavHint: "In three steps · EDEN and ECLAT", closerAlt: "A white EDEN towel radiator in a marble bathroom, as the lights come on",
  technicalSheet: "Data sheet", printSheet: "Print the data sheet", allVersions: "All versions", installNotice: "Always follow the instructions supplied with the appliance.", videoTitle: "Installation video", videoSoon: "The installation video for this model is coming soon. Meanwhile, our team will guide you by phone.", videoFacebook: "The installation video is on our Facebook page.", watchVideo: "Watch the video on Facebook", related: "In the same range", documents: "Documents", pdf: "PDF",
  quotePageTitle: "Get a quote.", quoteIntro: "Tick the products you are interested in and set the quantities. Our team prepares your quote.",
  selectArticles: "Your products", quantity: "Quantity", decrease: "One less", increase: "One more", generalRequest: "Model to decide with our team",
  selectionTitle: "Your selection", emptySelection: "Nothing ticked yet.", customer: "Your details", customerType: "You are", individual: "A private customer", professional: "A professional (installer, reseller…)",
  companyTitle: "Your company", companyName: "Company name", companySeat: "Registered office", companySpecialty: "Line of business", companyTax: "Tax ID (matricule fiscal)", companyTaxHint: "For example 1234567/A/B/M/000", invalidTax: "Enter the company's tax ID: 7 digits and its letters, for example 1234567/A/B/M/000.",
  details: "Anything to add (optional)", submitQuote: "Get my quote", selectAtLeastOne: "Tick at least one product to get a quote.", continueQuote: "Finish my request",
  quotePrepared: "Quote request prepared, not sent.", quoteDraftText: "Download it or send it to our team by email: they reply with a detailed quote.", quoteSubject: "EDDFA - Quote request", editRequest: "Edit my request", lines: "Products",
  faqEyebrow: "QUESTIONS", faqTitle: "Your questions.",
  faq: [
    { q: "What is the difference between the EDEN and the ECLAT towel radiator?", a: "EDEN runs on hot water and connects to your central heating system. It is ideal if your home already has one, while ECLAT runs on electricity, on its own, with no central heating needed." },
    { q: "What is the difference between a clothes dryer and a towel radiator?", a: "A clothes dryer is made to dry laundry after washing. A towel radiator is a heating appliance, designed to warm the bathroom and dry or warm your towels every day.", href: "/produits/eole", cta: "Discover EOLE" },
    { q: "What size of towel radiator should I choose for my bathroom?", a: "It mainly depends on your bathroom's floor area and height. For the EDEN model (hot water), the width (pipe centres) must match your existing heating installation, so it connects properly. A well-chosen size gives you the best warmth and dries your towels efficiently.", href: "#trouver", cta: "Find your towel radiator" },
    { q: "How do I get a quote for one of your products?", a: "Get a price estimate for your product easily by entering a few details in our quote request tool.", href: "/devis", cta: "Get a quote" },
    { q: "Why choose an aluminium towel radiator rather than steel?", a: "Aluminium has several advantages: it is light, resists corrosion and conducts heat very well. It also heats up quickly and spreads the heat efficiently. It is a choice that puts performance, durability and ease of use first." },
    { q: "Do you have a showroom or a shop?", a: "EDDFA is a manufacturer specialised in designing and making aluminium products. We sell our products through our network of partners and distributors.", href: "/contact", cta: "Contact us" },
    { q: "Is a towel radiator really necessary in a bathroom?", a: "A towel radiator is a real everyday comfort. It warms your bathroom, gives you pleasantly warm towels and helps them dry between uses. It turns an everyday moment into a little extra comfort." },
  ],
  chapters: ["What we do", "Our story", "Products", "Information", "Location"], chaptersLabel: "On this page", premisesEyebrow: "LOCATION", premisesTitle: "Location.",
  assurances: ["Made in Sfax", "100% aluminium", "Advice before you buy"],
  toScale: "To scale", viewLabel: "How the products are shown",
  finish: "Finish", roomAlt: "in a bathroom", railCall: "Call", railMail: "Email", otherPhoto: "Other photo", teamPlace: "Sfax, Tunisia", workshopAlt: "An EDDFA technician at the controls of a CNC milling machine, aluminium profiles on the table", detailAlt: "Close-up of an EDEN towel radiator: aluminium tubes, chrome valve and a towel",
  drawingNote: "Indicative drawing, dimensions in centimetres.", photo: "Photo", of: "of",
  lineupTitle: "The four heights, to the same scale.", lineupCentres: "E (pipe centres)", lineupWidth: "L (width)", lineupNote: "In centimetres. L = E + 2.5 cm. Indicative drawing.", lineupTubes: "tubes", drawnArticle: "Drawing of the product, until its photo comes",
  phoneHint: "8 digits", whatsapp: "WhatsApp", sendWhatsapp: "Send by WhatsApp",
  guideTitle: "Find your towel radiator\nin three steps.",
  guideText: "Heating, your bathroom, the colour: we suggest the model, its size and its colour. Our team then confirms the choice with you.",
  guideHeating: "Do you have a boiler and a central heating installation?", guideYes: "Yes", guideNo: "No", guideYesHint: "EDEN · hot water", guideNoHint: "ECLAT · electric",
  guideModel: "Model", guideElectric: "Which ECLAT model would you like?", guideClassique: "On/off, nothing to set", guideConfort: "Thermostat and timer", guidePowers: "{from} to {to} W", guidePickModel: "Choose Classique or Confort to continue.",
  guideOneConfort: "One Classique is not enough: plan for {n}, or a single Confort of {size} ({power}).", guideNeedConfort: "Classique is not enough for this bathroom.", guideTryConfort: "See it with Confort",
  guideRoom: "Your bathroom", guideSurface: "What is your bathroom's floor area?", guideHeight: "Bathroom height", guideCentres: "Select the pipe centres of your water connections", guideCentresHint: "The distance between the two connections, centre to centre, from 40 to 60 cm.", guidePickCentres: "Choose the pipe centres to continue.",
  guideColor: "Select the colour of your towel radiator", guidePickColor: "Choose a colour to continue.",
  guideEmpty: "Your model shows here.", guideEmptyHint: "Start with the first question.",
  turnIt: "Turn it around", see3d: "See in 3D", seePhotos: "See the photos", in3d: "in 3D", pink: "Pink", turquoise: "Turquoise", bare: "Bare aluminium", newTag: "New", allProducts: "All products", quoteFormSteps: ["Your details", "You are", "Region and notes"], nextStep: "Next: ",
  guideSteps: ["Heating", "Bathroom", "Colour"], guideProgress: "Step {n} of 3", guideResult: "Your towel radiator", guideContinue: "Continue", guideShow: "See my towel radiator", guideBack: "Back", guideRestart: "Start again", guideChange: "Change", guidePick: "Choose an answer to continue.",
  resultName: "Model", resultSize: "Size", resultColor: "Colour", touchPaint: "{range}, colour: {paint}. Change to: {other}", touchCue: { mouse: "CLICK", finger: "TAP" }, resultPower: "Power", quoteElement: "{power} W element",
  rangesTitle: "Hot-water or electric.\nWe meet your need.", othersTitle: "Also at EDDFA",
  addedToQuote: "Added to quote", viewQuote: "See my quote", basketLabel: "products in your quote",
  sameWallTitle: "The same wall.\nWith an EDEN 80.", sameWallText: "Drag the handle: the bathroom without a towel radiator, cold, then warmed by the EDEN 80, in white or black.", sameWallSlider: "Compare the bathroom without and with the EDEN 80",
  beforeLabel: "Without", afterLabel: "With EDEN 80", beforeAlt: "The bathroom without a towel radiator, cold and bare", afterAlt: "The same bathroom, warm, with the EDEN 80 towel radiator and a light towel",
  detailsTitle: "Look closer.\nEvery detail counts.", detailsText: "We designed our towel radiators to bring warmth and comfort to your bathroom.",
  detailPoints: [
    { title: "Protected structure", text: "Guaranteed against corrosion thanks to its aluminium structure." },
    { title: "Suited to your needs", text: "The right amount of heat: gentle warmth and steady heat retention." },
    { title: "Very economical", text: "Even for the electric towel radiators: the right heat and controlled running." },
    { title: "Simple and practical", text: "Very easy to install and fix, easy to look after and clean, practical for hanging towels." },
    { title: "Design-led", text: "Made on a production line and checked piece by piece." },
  ],
  proTitle: "Installers, resellers.\nLet's talk volumes.",
  proText: "For a building site or a shop, tick your products and quantities on the Quote page, saying you are a professional. Our team replies with a detailed quote.",
  proQuote: "Ask for a trade quote",
};

export const messages: Record<Locale, Messages> = { fr, ar, en };

export const navPaths = ["", "/a-propos", "/produits", "/inspirations", "/contact", "/devis"] as const;
/** The name of a colour in the visitor's language. */
export function paintName(paint: Paint, locale: Locale) {
  const t = messages[locale];
  return { noir: t.black, blanc: t.white, rose: t.pink, turquoise: t.turquoise }[paint];
}

export const pageContentId = "page-content";

export function navigationHref(locale: Locale, path: typeof navPaths[number]) {
  return `/${locale}${path}`;
}

export const governorates: Localized[] = [
  { fr: "Ariana", ar: "أريانة", en: "Ariana" }, { fr: "Béja", ar: "باجة", en: "Béja" }, { fr: "Ben Arous", ar: "بن عروس", en: "Ben Arous" }, { fr: "Bizerte", ar: "بنزرت", en: "Bizerte" }, { fr: "Gabès", ar: "قابس", en: "Gabès" }, { fr: "Gafsa", ar: "قفصة", en: "Gafsa" }, { fr: "Jendouba", ar: "جندوبة", en: "Jendouba" }, { fr: "Kairouan", ar: "القيروان", en: "Kairouan" }, { fr: "Kasserine", ar: "القصرين", en: "Kasserine" }, { fr: "Kébili", ar: "قبلي", en: "Kébili" }, { fr: "Le Kef", ar: "الكاف", en: "Le Kef" }, { fr: "Mahdia", ar: "المهدية", en: "Mahdia" }, { fr: "La Manouba", ar: "منوبة", en: "Manouba" }, { fr: "Médenine", ar: "مدنين", en: "Médenine" }, { fr: "Monastir", ar: "المنستير", en: "Monastir" }, { fr: "Nabeul", ar: "نابل", en: "Nabeul" }, { fr: "Sfax", ar: "صفاقس", en: "Sfax" }, { fr: "Sidi Bouzid", ar: "سيدي بوزيد", en: "Sidi Bouzid" }, { fr: "Siliana", ar: "سليانة", en: "Siliana" }, { fr: "Sousse", ar: "سوسة", en: "Sousse" }, { fr: "Tataouine", ar: "تطاوين", en: "Tataouine" }, { fr: "Tozeur", ar: "توزر", en: "Tozeur" }, { fr: "Tunis", ar: "تونس", en: "Tunis" }, { fr: "Zaghouan", ar: "زغوان", en: "Zaghouan" },
];
