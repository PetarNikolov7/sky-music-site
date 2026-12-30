import { test } from "node:test";
import assert from "node:assert/strict";
import {getMarketingConsent, saveMarketingConsent, trackMetaPage, trackMetaLead, subscribeMarketingConsent, MARKETING_KEY, PIXEL_ID, verifiedRequestQuery} from "../src/lib/metaPixel.ts";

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
  // Prefilled product routes: only a published product confirmed by the order API
  // can unlock a Lead. No order ID or customer fields appear in the event.
  const product = {name:"Yamaha F310",slug:"gema-456"};
  const query = "?product=Yamaha%20F310&productSlug=gema-456";
  assert.equal(verifiedRequestQuery(query,product),true);
  for (const bad of [query+"&email=secret@example.com",query+"&product=Yamaha%20F310",query.replace("F310","F999"),query.replace("456","999")])
    assert.equal(verifiedRequestQuery(bad,product),false);
  window.location.search=query;
  trackMetaPage("/request");
  trackMetaLead(124); trackMetaLead(124,{...product,name:"Different"});
  assert.equal(calls.filter(v=>v[2]==="Lead").length,1);
  trackMetaLead(124,product); trackMetaLead(124,product);
  assert.equal(calls.filter(v=>v[2]==="Lead").length,2);
  assert.deepEqual(calls.at(-1),["trackSingle",PIXEL_ID,"Lead"]);
  window.location.search=query+"&email=secret@example.com";
  trackMetaLead(125,product);
  assert.equal(calls.filter(v=>v[2]==="Lead").length,2);
  window.location.search="";
  window.location.pathname="/admin/orders";
  trackMetaPage(window.location.pathname);
  assert.deepEqual(calls.at(-1),["consent","revoke"]);
  trackMetaLead(456);
  assert.equal(calls.filter(v=>v[2]==="Lead").length,2);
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
 test("direct product request: no script before a verified success, no delayed event after refusal", async () => {
  const meta = await import("../src/lib/metaPixel.ts?direct-request");
  const values = new Map(), scripts = [], calls = [];
  const query = "?product=Yamaha%20F310&productSlug=gema-456";
  const product = {name:"Yamaha F310",slug:"gema-456"};
  globalThis.window = Object.assign(new EventTarget(), {
    location:{hostname:"www.skymusic.bg",origin:"https://www.skymusic.bg",pathname:"/request",search:query,hash:""},
    localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)},
  });
  globalThis.document = {
    referrer:"",set cookie(_v){},
    createElement(){return {remove(){const i=scripts.indexOf(this);if(i>=0)scripts.splice(i,1)}}},
    getElementById(id){return scripts.find(s=>s.id===id)},
    head:{appendChild(s){scripts.push(s)}},
  };
  meta.trackMetaLead(51,product);
  assert.equal(scripts.length,0);
  meta.saveMarketingConsent("granted");
  meta.trackMetaPage("/request"); meta.trackMetaLead(51);
  assert.equal(scripts.length,0);
  meta.trackMetaLead(51,product);
  assert.equal(scripts.length,1);
  const old = scripts[0];
  meta.saveMarketingConsent("denied");
  assert.equal(scripts.length,0);
  meta.saveMarketingConsent("granted");
  meta.trackMetaPage("/request");
  assert.equal(scripts.length,0);
  meta.trackMetaLead(52,product);
  assert.equal(scripts.length,1);
  old.onload();
  assert.equal(scripts.length,1);
  window.fbq.callMethod=(...args)=>calls.push(args);
  scripts[0].onload();
  assert.deepEqual(calls.filter(v=>v[0]==="trackSingle"),[["trackSingle",PIXEL_ID,"Lead"]]);
  meta.trackMetaLead(52,product);
  assert.equal(calls.filter(v=>v[2]==="Lead").length,1);
 });
