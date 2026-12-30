/** Basic consent mode: no Google script or event until affirmative consent. */
export const MEASUREMENT_ID = "G-NF7S1XK5SL";
export const CONSENT_KEY = "sky-music-analytics-consent-v1";
export const CONSENT_EVENT = "sky-music-consent-change";
export const OPEN_COOKIE_SETTINGS = "sky-music-open-cookie-settings";
const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
const DISABLE_KEY = `ga-disable-${MEASUREMENT_ID}` as const;
const SCRIPT_ID = "sky-music-ga4";
export type ConsentChoice = "granted" | "denied";
type Consent = ConsentChoice | "unset";
type GoogleWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  [DISABLE_KEY]?: boolean;
};
let initialized = false;
let scriptLoaded = false;
let lastPage = "";
let memoryDenied = false;
const trackedRequestNumbers = new Set<number>();

export function getConsent(): Consent {
  if (typeof window === "undefined") return "unset";
  if (memoryDenied) return "denied";
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return "unset";
    const value = JSON.parse(raw);
    if ((value.choice !== "granted" && value.choice !== "denied") ||
        !Number.isFinite(value.savedAt) || value.savedAt > Date.now() ||
        Date.now() - value.savedAt >= MAX_AGE) return "unset";
    return value.choice;
  } catch {
    return "unset";
  }
}

export function subscribeConsent(callback: () => void) {
  function check() {
    if (getConsent() !== "granted") stopAnalytics(true);
    callback();
  }
  window.addEventListener(CONSENT_EVENT, check);
  window.addEventListener("storage", check);
  window.addEventListener("focus", check);
  const interval = window.setInterval(check, 60_000);
  return () => {
    window.removeEventListener(CONSENT_EVENT, check);
    window.removeEventListener("storage", check);
    window.removeEventListener("focus", check);
    window.clearInterval(interval);
  };
}

export function saveConsent(choice: ConsentChoice): boolean {
  if (choice === "denied") {
    memoryDenied = true;
    stopAnalytics(true);
  }
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice, savedAt: Date.now() }));
    memoryDenied = false;
  } catch {
    // No persistent choice, no analytics. Remove an old grant if possible.
    memoryDenied = true;
    stopAnalytics(true);
    try { window.localStorage.removeItem(CONSENT_KEY); } catch { /* blocked storage */ }
    window.dispatchEvent(new Event(CONSENT_EVENT));
    return choice === "denied";
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
  return true;
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS));
}

function isProductionHost() {
  return ["www.skymusic.bg", "skymusic.bg"].includes(window.location.hostname);
}

// Only public routes; never inspect query parameters, hashes or form values.
// Catalog identifiers are public; suspicious/unknown paths get no detailed identifier.
export function analyticsPath(pathname: string): string | null {
  if (["/", "/products", "/request", "/muzikalen-magazin-burgas", "/delivery-payment",
    "/returns-claims", "/terms", "/privacy", "/cookies"].includes(pathname)) return pathname;
  if (pathname.startsWith("/products/")) {
    const slug = pathname.slice("/products/".length);
    if (/^[a-zA-Z0-9_-]{1,160}$/.test(slug) && !/^\d{7,}$/.test(slug)) return pathname;
    return "/products/detail";
  }
  return null;
}

function safeReferrer(): string {
  try {
    return new URL(document.referrer).origin + "/";
  } catch { return ""; }
}

function pageParameters(path: string) {
  return { page_location: window.location.origin + path, page_title: path, page_referrer: safeReferrer() };
}

function google(): GoogleWindow { return window as GoogleWindow; }

export function stopAnalytics(clearCookies = false) {
  if (typeof window === "undefined") return;
  const w = google();
  w[DISABLE_KEY] = true;
  lastPage = "";
  if (clearCookies) {
    if (initialized && !scriptLoaded) {
      document.getElementById(SCRIPT_ID)?.remove();
      w.dataLayer = [];
      delete w.gtag;
      initialized = false;
    }
    // Only cookies owned by Google Analytics, never session/order cookies.
    const names = document.cookie.split(";").map(c => c.trim().split("=")[0])
      .filter(n => n === "_ga" || n.startsWith("_ga_"));
    for (const name of names) {
      for (const domain of ["", window.location.hostname, ".skymusic.bg"]) {
        document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${domain ? "; Domain=" + domain : ""}`;
      }
    }
  }
}

export function trackPage(pathname: string) {
  try { trackPageInternal(pathname); } catch { stopAnalytics(); }
}

function trackPageInternal(pathname: string) {
  const path = analyticsPath(pathname);
  if (!path || getConsent() !== "granted" || !isProductionHost()) {
    stopAnalytics(getConsent() !== "granted");
    return;
  }
  const w = google();
  w[DISABLE_KEY] = false;
  const params = pageParameters(path);
  if (!initialized) {
    w.dataLayer = w.dataLayer || [];
    // The Google tag consumes the arguments object, per its standard bootstrap.
    // eslint-disable-next-line prefer-rest-params
    w.gtag = function () { w.dataLayer?.push(arguments); };
    w.gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied" });
    w.gtag("consent", "update", { analytics_storage: "granted", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied" });
    w.gtag("js", new Date());
    w.gtag("config", MEASUREMENT_ID, { ...params, send_page_view: false,
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_expires: MAX_AGE / 1000, cookie_update: false });
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + MEASUREMENT_ID;
    script.referrerPolicy = "no-referrer";
    script.onload = () => { scriptLoaded = true; };
    script.onerror = () => { script.remove(); initialized = false; scriptLoaded = false; lastPage = ""; };
    document.head.appendChild(script);
    initialized = true;
  }
  if (lastPage === path) return;
  w.gtag?.("set", params);
  w.gtag?.("event", "page_view", { ...params, send_to: MEASUREMENT_ID });
  lastPage = path;
}

// Explicit allowlist of event names and contact channels. No user-provided data.
export function trackLead(orderNumber: unknown) {
  // The honeypot returns success without an actual saved order. Never count it.
  const number = typeof orderNumber === "number" || typeof orderNumber === "string" ? Number(orderNumber) : NaN;
  if (!Number.isSafeInteger(number) || number <= 0 || trackedRequestNumbers.has(number)) return;
  if (trackEvent("generate_lead", { lead_type: "order_request" })) {
    // Deduplicate repeated callbacks within this page lifetime, never send the number.
    if (trackedRequestNumbers.size >= 100) trackedRequestNumbers.clear();
    trackedRequestNumbers.add(number);
  }
}

type ContactChannel = "phone" | "email" | "whatsapp" | "messenger" | "directions";
export function trackContact(channel: ContactChannel) {
  trackEvent("contact_click", { contact_channel: channel });
}

// Only recognize our public contact endpoints; never send URL values, text or IDs.
export function classifyStoreLink(href: string, origin: string): ContactChannel | "request" | null {
  if (/^tel:\+359884211761$/i.test(href)) return "phone";
  if (/^mailto:skymusicstorebg@gmail\.com(?:\?|$)/i.test(href)) return "email";
  try {
    const url = new URL(href, origin);
    if (url.origin === origin && url.pathname === "/request") return "request";
    if (url.origin === "https://wa.me" && url.pathname === "/359884211761") return "whatsapp";
    if (url.origin === "https://m.me" && url.pathname === "/skymusicbg") return "messenger";
    if (url.origin === "https://maps.app.goo.gl" && url.pathname === "/MbzcxmoBwE7t3Y8c6") return "directions";
  } catch { /* malformed link */ }
  return null;
}

export function trackStoreLink(href: string) {
  const kind = classifyStoreLink(href, window.location.origin);
  if (kind === "request") {
    if (window.location.pathname === "/request") return;
    trackEvent("request_click", { request_origin: window.location.pathname.startsWith("/products/") ? "product" : "navigation" });
  } else if (kind) trackContact(kind);
}

export function subscribeStoreLinks() {
  // Capture before the chat closes or Next.js changes page. Never interfere with navigation.
  function onClick(event: MouseEvent) {
    if (!(event.target instanceof Element) || event.button !== 0) return;
    const link = event.target.closest("a[href]");
    if (link) trackStoreLink(link.getAttribute("href") || "");
  }
  document.addEventListener("click", onClick, true);
  return () => document.removeEventListener("click", onClick, true);
}

function trackEvent(name: "generate_lead" | "contact_click" | "request_click", params: Record<string, string>): boolean {
  try {
    const path = analyticsPath(window.location.pathname);
    if (!path || !isProductionHost() || getConsent() !== "granted" || !initialized ||
        google()[DISABLE_KEY] || !google().gtag) return false;
    google().gtag?.("event", name, { ...pageParameters(path), ...params, send_to: MEASUREMENT_ID });
    return true;
  } catch { return false; /* Analytics must never affect a purchase request or contact action. */ }
}
