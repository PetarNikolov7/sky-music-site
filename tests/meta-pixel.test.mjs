import { test } from "node:test";
import assert from "node:assert/strict";
import {getMarketingConsent, saveMarketingConsent, trackMetaPage, trackMetaLead, subscribeMarketingConsent, MARKETING_KEY, PIXEL_ID} from "../src/lib/metaPixel.ts";

test("separate consent, guarded explicit events, no query/admin/preview, revocation and expiry", () => {
  const values = new Map(), scripts = [], calls = [], deleted = [];
  globalThis.window = Object.assign(new EventTarget(), {
    location: {hostname:"www.skymusic.bg", origin:"https://www.skymusic.bg", pathname:"/", search:"", hash:""},
    localStorage: {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)},
    setInterval:()=>1,clearInterval:()=>{},
  });
  globalThis.document = {
    referrer:"",
    set cookie(v){deleted.push(v)},
    createElement(){return {remove(){const i=scripts.indexOf(this);if(i>=0)scripts.splice(i,1)}}},
    getElementById(id){return scripts.find(s=>s.id===id)},
    head:{appendChild(s){scripts.push(s)}},
  };
  values.set("sky-music-analytics-consent-v1",JSON.stringify({choice:"granted",savedAt:Date.now()}));
  const stop = subscribeMarketingConsent(()=>{});
  assert.equal(getMarketingConsent(),"unset");
  trackMetaPage("/");
  assert.equal(scripts.length,0);
  saveMarketingConsent("denied");
  trackMetaPage("/");
  assert.equal(scripts.length,0);
  saveMarketingConsent("granted");
  window.location.hostname="preview.vercel.app";
  trackMetaPage("/");
  assert.equal(scripts.length,0);
  window.location.hostname="www.skymusic.bg";
  trackMetaPage("/");
  assert.equal(scripts.length,1);
  assert.match(scripts[0].src,/connect.facebook.net/);
  const old = scripts[0];
  saveMarketingConsent("denied");
  assert.equal(scripts.length,0);
  assert.equal(window.fbq,undefined);
  old.onload();
  assert.equal(calls.length,0);
  saveMarketingConsent("granted");
  trackMetaPage("/");
  window.fbq.callMethod=(...args)=>calls.push(args);
  scripts[0].onload();
  assert.deepEqual(calls.slice(0,4),[["set","autoConfig",false,PIXEL_ID],["consent","grant"],["init",PIXEL_ID],["trackSingle",PIXEL_ID,"PageView"]]);
  trackMetaPage("/");
  assert.equal(calls.length,4);
  window.location.pathname="/products/gema-123";
  trackMetaPage(window.location.pathname);
  assert.deepEqual(calls.at(-1),["trackSingle",PIXEL_ID,"ViewContent",{content_type:"product",content_ids:["gema-123"]}]);
  window.location.pathname="/request";
  window.location.search="?email=secret@example.com";
  trackMetaPage("/request");
  const count = calls.length;
  trackMetaLead(123);
  assert.equal(calls.length,count);
  window.location.search="";
  trackMetaPage("/request");
  trackMetaLead(0); trackMetaLead(undefined); trackMetaLead("bad");
  trackMetaLead(123); trackMetaLead(123);
  assert.equal(calls.filter(v=>v[2]==="Lead").length,1);
  assert.ok(!JSON.stringify(calls).includes("secret"));
  assert.deepEqual(calls.at(-1),["trackSingle",PIXEL_ID,"Lead"]);
  window.location.pathname="/admin/orders";
  trackMetaPage(window.location.pathname);
  assert.deepEqual(calls.at(-1),["consent","revoke"]);
  trackMetaLead(456);
  assert.equal(calls.filter(v=>v[2]==="Lead").length,1);
  saveMarketingConsent("denied");
  assert.ok(deleted.some(v=>v.startsWith("_fbp=")));
  assert.ok(!deleted.some(v=>v.startsWith("_ga=")));
  window.location.pathname="/";
  trackMetaPage("/");
  assert.deepEqual(calls.at(-1),["consent","revoke"]);
  saveMarketingConsent("granted");
  values.set(MARKETING_KEY,JSON.stringify({choice:"granted",savedAt:Date.now()-181*86400000}));
  assert.equal(getMarketingConsent(),"unset");
  trackMetaPage("/");
  assert.deepEqual(calls.at(-1),["consent","revoke"]);
  stop();
});