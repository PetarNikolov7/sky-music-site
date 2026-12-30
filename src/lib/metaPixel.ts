/** Independently consented, browser-only Meta events. No customer fields or order IDs. */
export const PIXEL_ID = "1556396109636388";
export const MARKETING_KEY = "sky-music-marketing-consent-v1";
const CHANGE = "sky-music-marketing-consent-change";
const AGE = 180 * 86400000;
const SCRIPT_ID = "sky-music-meta-pixel";
type Choice = "granted" | "denied";
type Consent = Choice | "unset";
type Pixel = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push?: (...args: unknown[]) => void;
  loaded: boolean;
  version: string;
  disablePushState: boolean;
};
type PixelWindow = Window & { fbq?: Pixel; _fbq?: Pixel };
let deniedInMemory = false;
let initialized = false;
let ready = false;
let enabled = false;
let lastPage = "";
let pendingLead = false;
const leads = new Set<number>();

export function getMarketingConsent(): Consent {
  if (typeof window === "undefined") return "unset";
  if (deniedInMemory) return "denied";
  try {
    const v = JSON.parse(window.localStorage.getItem(MARKETING_KEY) || "null");
    if (!v || !["granted", "denied"].includes(v.choice) || !Number.isFinite(v.savedAt)
      || v.savedAt > Date.now() || Date.now() - v.savedAt >= AGE) return "unset";
    return v.choice;
  } catch { return "unset"; }
}

function pixelWindow() { return window as PixelWindow; }

export function stopMeta(clearCookies = false) {
  if (typeof window === "undefined") return;
  const w = pixelWindow();
  lastPage = "";
  pendingLead = false;
  try {
    if (initialized && !ready) {
      // Cancel queued setup/events if consent changes while the library downloads.
      if (w.fbq) w.fbq.queue.length = 0;
      document.getElementById(SCRIPT_ID)?.remove();
      delete w.fbq;
      delete w._fbq;
      initialized = false;
    } else if (enabled && w.fbq) w.fbq("consent", "revoke");
  } catch { /* marketing must not interfere with the store */ }
  enabled = false;
  if (clearCookies) {
    for (const name of ["_fbp", "_fbc"]) {
      for (const domain of ["", window.location.hostname, ".skymusic.bg"]) {
        try { document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${domain ? "; Domain=" + domain : ""}`; } catch { /* blocked cookies */ }
      }
    }
  }
}

export function saveMarketingConsent(choice: Choice): boolean {
  if (choice === "denied") { deniedInMemory = true; stopMeta(true); }
  try {
    window.localStorage.setItem(MARKETING_KEY, JSON.stringify({ choice, savedAt: Date.now() }));
    deniedInMemory = false;
  } catch {
    deniedInMemory = true;
    stopMeta(true);
    try { window.localStorage.removeItem(MARKETING_KEY); } catch { /* blocked storage */ }
    window.dispatchEvent(new Event(CHANGE));
    return choice === "denied";
  }
  window.dispatchEvent(new Event(CHANGE));
  return true;
}

export function subscribeMarketingConsent(callback: () => void) {
  function check() {
    if (getMarketingConsent() !== "granted") stopMeta(true);
    callback();
  }
  window.addEventListener(CHANGE, check);
  window.addEventListener("storage", check);
  window.addEventListener("focus", check);
  const interval = window.setInterval(check, 60_000);
  return () => {
    window.removeEventListener(CHANGE, check);
    window.removeEventListener("storage", check);
    window.removeEventListener("focus", check);
    window.clearInterval(interval);
  };
}

// Meta automatically receives the document URL/referrer. Strictly skip arbitrary query
// strings, fragments, internal/admin routes and untrusted referrers.
// Only a normal Meta click identifier can pass through; no search keywords/form values.
export function metaPath(path: string): string | null {
  if (path === "/" || path === "/products" || path === "/request" || path === "/muzikalen-magazin-burgas") return path;
  return /^\/products\/[a-zA-Z0-9_-]{1,160}$/.test(path) && !/^\/products\/\d{7,}$/.test(path) ? path : null;
}
function safeQuery(search: string) {
  const values = [...new URLSearchParams(search)];
  return values.length === 0 || (values.length === 1 && values[0][0] === "fbclid" && /^[A-Za-z0-9_-]{1,250}$/.test(values[0][1]));
}
function allowedPath() {
  if (getMarketingConsent() !== "granted" ||
    !["skymusic.bg", "www.skymusic.bg"].includes(window.location.hostname)) return null;
  const result = metaPath(window.location.pathname);
  if (!result || !safeQuery(window.location.search) || window.location.hash) return null;
  try {
    if (document.referrer) {
      const ref = new URL(document.referrer);
      if (!safeQuery(ref.search) || ref.hash) return null;
      if (ref.origin === window.location.origin && !metaPath(ref.pathname)) return null;
    }
  } catch { return null; }
  return result;
}

function trackCurrent() {
  const path = allowedPath();
  const w = pixelWindow();
  if (!path || !ready || !enabled || !w.fbq) return;
  if (lastPage !== path) {
    w.fbq("trackSingle", PIXEL_ID, "PageView");
    if (path.startsWith("/products/")) {
      w.fbq("trackSingle", PIXEL_ID, "ViewContent", { content_type: "product", content_ids: [path.slice("/products/".length)] });
    }
    lastPage = path;
  }
  if (pendingLead && path === "/request") {
    pendingLead = false;
    w.fbq("trackSingle", PIXEL_ID, "Lead");
  }
}

export function trackMetaPage(pathname: string) {
  try {
    const path = allowedPath();
    if (!path || path !== pathname) { stopMeta(getMarketingConsent() !== "granted"); return; }
    const w = pixelWindow();
    if (!initialized) {
      // Never take over another plugin's Pixel or load a fallback tracking image.
      if (w.fbq || w._fbq) return;
      const fbq = ((...args: unknown[]) => {
        if (fbq.callMethod) fbq.callMethod(...args);
        else fbq.queue.push(args);
      }) as Pixel;
      fbq.queue = [];
      fbq.push = fbq;
      fbq.loaded = true;
      fbq.version = "2.0";
      fbq.disablePushState = true;
      w.fbq = w._fbq = fbq;
      const script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      script.referrerPolicy = "no-referrer";
      script.onload = () => {
        if (w.fbq !== fbq || !initialized || !allowedPath()) { stopMeta(getMarketingConsent() !== "granted"); return; }
        ready = true;
        fbq("set", "autoConfig", false, PIXEL_ID);
        fbq("consent", "grant");
        fbq("init", PIXEL_ID);
        enabled = true;
        trackCurrent();
      };
      script.onerror = () => { if (w.fbq === fbq) stopMeta(); };
      initialized = true;
      document.head.appendChild(script);
      return;
    }
    if (!ready) return;
    if (!enabled) { w.fbq?.("consent", "grant"); enabled = true; }
    trackCurrent();
  } catch { stopMeta(); }
}

export function trackMetaLead(orderNumber: unknown) {
  try {
    const n = typeof orderNumber === "string" || typeof orderNumber === "number" ? Number(orderNumber) : NaN;
    if (!Number.isSafeInteger(n) || n <= 0 || leads.has(n) || allowedPath() !== "/request") return;
    trackMetaPage("/request");
    if (!initialized) return;
    if (leads.size >= 100) leads.clear();
    leads.add(n);
    pendingLead = true;
    trackCurrent();
  } catch { /* never affect a completed order */ }
}
