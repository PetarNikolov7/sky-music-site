import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MEASUREMENT_ID, CONSENT_KEY, analyticsPath, getConsent, saveConsent, trackPage,
  trackLead, trackContact, subscribeConsent,
} from "../src/lib/analytics.ts";

test("basic consent mode, sanitised events, withdrawal, re-grant and no admin analytics", () => {
  const values = new Map(), scripts = [], deleted = [], events = new EventTarget();
  let cookieString = "_ga=abc; _ga_NF7S1XK5SL=xyz; order_session=keep";
  globalThis.window = Object.assign(events, {
    location: { hostname: "www.skymusic.bg", origin: "https://www.skymusic.bg", pathname: "/request", search: "?email=secret@example.com", hash: "#secret" },
    localStorage: { getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v), removeItem: k => values.delete(k) },
    setInterval: () => 1, clearInterval: () => {},
  });
  globalThis.document = {
    referrer: "https://www.google.com/search?q=secret@example.com",
    get cookie() { return cookieString; },
    set cookie(v) { deleted.push(v); },
    createElement() { return { remove() { scripts.splice(scripts.indexOf(this),1); } }; },
    getElementById(id) { return scripts.find(s => s.id === id); },
    head: { appendChild(s) { scripts.push(s); } },
  };
  const unsubscribe = subscribeConsent(() => {});
  assert.equal(getConsent(), "unset");
  trackPage("/request"); trackLead();
  assert.equal(scripts.length, 0);
  assert.equal(window.dataLayer, undefined);
  assert.equal(saveConsent("denied"), true);
  trackPage("/request"); trackContact("phone");
  assert.equal(scripts.length, 0);
  assert.equal(saveConsent("granted"), true);
  trackPage("/request");
  assert.equal(scripts.length, 1);
  assert.match(scripts[0].src, /G-NF7S1XK5SL$/);
  let entries = window.dataLayer.map(v => [...v]);
  assert.equal(entries[0][2].analytics_storage, "denied");
  assert.equal(entries[1][2].analytics_storage, "granted");
  assert.equal(entries[1][2].ad_storage, "denied");
  assert.equal(entries[1][2].ad_personalization, "denied");
  assert.equal(entries[3][2].send_page_view, false);
  assert.equal(entries[3][2].allow_google_signals, false);
  assert.equal(entries[3][2].page_location, "https://www.skymusic.bg/request");
  assert.equal(entries[3][2].page_referrer, "https://www.google.com/");
  assert.ok(!JSON.stringify(entries).includes("secret"));
  trackPage("/request");
  assert.equal(window.dataLayer.length, entries.length);
  scripts[0].onload();
  trackLead(); trackContact("whatsapp");
  entries = window.dataLayer.map(v => [...v]);
  assert.deepEqual(entries.at(-2).slice(0,2), ["event","generate_lead"]);
  assert.equal(entries.at(-1)[2].contact_channel, "whatsapp");
  assert.ok(!JSON.stringify(entries).includes("secret"));
  assert.equal(saveConsent("denied"), true);
  const eventCount = window.dataLayer.length;
  assert.equal(window["ga-disable-" + MEASUREMENT_ID], true);
  trackLead(); trackPage("/products");
  assert.equal(window.dataLayer.length, eventCount);
  assert.ok(deleted.some(v => v.startsWith("_ga=")));
  assert.ok(!deleted.some(v => v.startsWith("order_session=")));
  saveConsent("granted");
  window.location.pathname = "/admin/orders";
  trackPage("/admin/orders"); trackLead();
  assert.equal(window.dataLayer.length, eventCount);
  assert.equal(window["ga-disable-" + MEASUREMENT_ID], true);
  window.location.pathname = "/products/guitar-1";
  trackPage(window.location.pathname);
  assert.equal(window["ga-disable-" + MEASUREMENT_ID], false);
  assert.equal(analyticsPath("/products/customer%40example.com"), "/products/detail");
  assert.equal(analyticsPath("/admin/orders"), null);
  values.set(CONSENT_KEY, JSON.stringify({choice:"granted",savedAt:Date.now()-181*86400000}));
  assert.equal(getConsent(),"unset");
  trackPage(window.location.pathname);
  assert.equal(window["ga-disable-" + MEASUREMENT_ID], true);
  unsubscribe();
});
