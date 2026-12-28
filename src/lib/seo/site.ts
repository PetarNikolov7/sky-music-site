export const SITE_URL = "https://www.skymusic.bg";
export const STORE_NAME = "SKY MUSIC BG";
export const STORE_PAGE = "/muzikalen-magazin-burgas";
export const LOGO_PATH = "/sky-music-logo-dark-header.png";
export const STORE_PHONE = "+359884211761";
export const STORE_EMAIL = "skymusicstorebg@gmail.com";
export const STORE_MAP = "https://maps.app.goo.gl/MbzcxmoBwE7t3Y8c6";
export const STORE_ID = SITE_URL + "/#store";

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
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(day => "https://schema.org/" + day), opens: "10:00", closes: "18:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "https://schema.org/Saturday", opens: "10:00", closes: "13:00" },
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
