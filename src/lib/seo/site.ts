export const SITE_URL = "https://www.skymusic.bg";
export const STORE_NAME = "SKY MUSIC BG";
export const STORE_PAGE = "/muzikalen-magazin-burgas";
export const LOGO_PATH = "/sky-music-logo-dark-header.png";
export const STORE_PHONE = "+359884211761";
export const STORE_EMAIL = "skymusicstorebg@gmail.com";
export const STORE_MAP = "https://maps.app.goo.gl/MbzcxmoBwE7t3Y8c6";
export const STORE_ID = SITE_URL + "/#store";
export const STORE_FACEBOOK = "https://www.facebook.com/skymusicbg";
export const STORE_INSTAGRAM = "https://www.instagram.com/skymusic.bg/";

export function absoluteUrl(path: string) {
  return new URL(path, SITE_URL).href;
}

export function catalogUrl(category?: string, subcategory?: string, brand?: string) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (category && subcategory) params.set("subcategory", subcategory);
  if (brand) params.set("brand", brand);
  return absoluteUrl("/products" + (params.size ? "?" + params.toString() : ""));
}

export function productUrl(slug: string) {
  return absoluteUrl("/products/" + encodeURIComponent(slug));
}

// Only assign Google taxonomy codes for a known, unambiguous product type.
// The site's Bulgarian taxonomy is still represented by BreadcrumbList.
const GOOGLE_TAXONOMY = "https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt";
const CATEGORY_CODES: Record<string, string> = {
  "Клавишни": "54",
  "Струнни": "54",
  "Ударни": "54",
  "Духови": "54",
};
const INSTRUMENT_TYPES: Record<string, readonly string[]> = {
  "Клавишни": ["Дигитални пиана", "Акустични пиана", "Професионални аранжори", "Преносими клавири", "Синтезатори"],
  "Струнни": ["Електрически китари", "Акустични китари", "Класически китари", "Китари за деца", "Бас китари", "Китарни пакети", "Цигулки", "Укулеле"],
  "Ударни": ["Барабани", "Рототоми", "Тарамбуки / Перкусии", "Тъпани", "Електронни барабани", "Перкусии", "Тарамбуки"],
  "Духови": ["Кларинети", "Саксофони", "Тромпети", "Флейти", "Тромбони", "Туби", "Хармоники"],
};
const INSTRUMENT_ACCESSORIES: Record<string, readonly string[]> = {
  "Клавишни": ["Педали", "Калъфи", "Стойки", "Столчета"],
  "Струнни": ["Усилватели за китара", "Ефекти и процесори", "Стойки", "Струни за бас китара", "Струни за класическа китара", "Струни за акустична китара", "Струни за електрическа китара", "Струни за цигулка", "Колани за китара", "Калъфи за китари", "Части за китара", "Струни за укулеле", "Каподастери", "Аксесоари за цигулки"],
  "Ударни": ["Стойки за барабани и перкусии", "Педали за барабани", "Столчета за барабани", "Палки за барабани"],
  "Духови": ["Смазки и препарати", "Мундщуци", "Платъци за саксофон", "Платъци за кларинет", "Стойки за духови инструменти"],
};
const AUDIO_CODES: Record<string, string> = {
  "Кабелни микрофони": "234", "Безжични микрофони": "234", "Микрофони за духови инструменти": "234", "Студийни микрофони": "234",
  "Стойки и аксесоари за микрофони": "3306", "Слушалки": "505771", "Тонколони": "249", "Студийни монитори": "249",
  "Озвучителни системи": "2154", "Смесителни пултове": "236", "Стойки за тонколони": "8049",
};
export function googleProductCategory(category: string, subcategory: string) {
  const main = category.trim(), sub = subcategory.trim();
  const code = INSTRUMENT_TYPES[main]?.includes(sub) ? CATEGORY_CODES[main] :
    INSTRUMENT_ACCESSORIES[main]?.includes(sub) ? "55" :
    (["Микрофони", "Озвучаване", "Студио", "Клавишни"].includes(main) && Object.hasOwn(AUDIO_CODES, sub)) ? AUDIO_CODES[sub] : undefined;
  return code ? { "@type": "CategoryCode", inCodeSet: GOOGLE_TAXONOMY, codeValue: code } : undefined;
}

// The full policy includes exceptions; link to the authoritative public page
// instead of making a product-specific promise for every item.
export function merchantReturnPolicy() {
  return { "@type": "MerchantReturnPolicy", merchantReturnLink: absoluteUrl("/returns-claims") };
}

// Carrier price and transit time vary. Do not invent a shippingRate or ETA.
export function merchantShippingService() {
  return {
    "@type": "ShippingService",
    name: "Доставка с Еконт и Спиди",
    description: "Доставка в България след потвърждение на заявката и наличността. Цената се определя според актуалната тарифа на избрания куриер и се уточнява преди изпращане.",
    url: absoluteUrl("/delivery-payment"),
    shippingConditions: { "@type": "ShippingConditions", shippingDestination: { "@type": "DefinedRegion", addressCountry: "BG" } },
  };
}

export function storeStructuredData() {
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": STORE_ID,
    name: STORE_NAME,
    legalName: "Скаймюзик БГ ЕООД",
    url: absoluteUrl(STORE_PAGE),
    logo: absoluteUrl(LOGO_PATH),
    description: "Музикален магазин в Бургас – музикални инструменти, студио оборудване и аксесоари.",
    telephone: STORE_PHONE,
    email: STORE_EMAIL,
    address: {
      "@type": "PostalAddress",
      streetAddress: "ул. Георги Баев 23",
      addressLocality: "Бургас",
      addressRegion: "Бургас",
      addressCountry: "BG",
    },
    hasMap: STORE_MAP,
    sameAs: [STORE_FACEBOOK, STORE_INSTAGRAM],
    hasMerchantReturnPolicy: merchantReturnPolicy(),
    hasShippingService: merchantShippingService(),
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(day => "https://schema.org/" + day), opens: "10:30", closes: "18:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "https://schema.org/Saturday", opens: "10:30", closes: "13:00" },
    ],
  };
}

export function websiteStructuredData() {
  return { "@context": "https://schema.org", "@type": "WebSite", "@id": SITE_URL + "/#website", name: STORE_NAME, url: absoluteUrl("/"), inLanguage: "bg", publisher: { "@id": STORE_ID } };
}

export function breadcrumbStructuredData(items: {name: string; url: string}[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: item.url })),
  };
}

// The label comes from the same product record; parsing its first displayed
// currency avoids conversion and keeps markup consistent with the visible price.
export function displayedOffer(price: string) {
  const match = price.match(/^\s*([\d.,\s]+)\s*(€|лв\.|EUR|BGN)(?=\s|\/|$)/i);
  if (!match) return undefined;
  const numeric = match[1].replace(/\s/g, "");
  const number = Number(numeric.includes(",") ? numeric.replace(/\./g, "").replace(",", ".") : numeric);
  if (!Number.isFinite(number) || number <= 0) return undefined;
  return { price: number.toFixed(2), priceCurrency: /^(€|EUR)$/i.test(match[2]) ? "EUR" : "BGN" };
}

export function conciseText(value: string, limit = 160) {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= limit) return text;
  const prefix = text.slice(0, limit - 1);
  const boundary = prefix.lastIndexOf(" ");
  return (boundary > limit * 0.65 ? prefix.slice(0, boundary) : prefix) + "…";
}

export function serializeJsonLd(data: object) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
