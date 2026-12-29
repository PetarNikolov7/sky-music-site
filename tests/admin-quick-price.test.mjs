import test from "node:test";
import assert from "node:assert/strict";
import {normalizePrice,parseQuickPrice} from "../src/app/admin/products/quickPricePolicy.ts";
test("strict euro price format and decimal handling",()=>{
 for (const [raw,expected] of [["99,9","99.90"],["0.01","0.01"],["0001.20","1.20"],["9999999999.99","9999999999.99"]]) assert.equal(normalizePrice(raw),expected);
 for (const raw of ["0","0,00","-1","NaN","12abc","1.234","1e3","1,234.56","10000000000","1 000",""]) assert.equal(normalizePrice(raw),null);
 assert.equal(normalizePrice("0",true),"0.00");
});
test("quick price rejects invalid product/currency/version and requires old value",()=>{
 const form=new FormData();
 for(const [key,value] of Object.entries({product_id:"11111111-1111-4111-8111-111111111111",currency:"EUR",version:"2026-12-29T11:00:00.123456+00:00",previous_price:"99.00",new_price:"105,50"})) form.set(key,value);
 assert.equal(parseQuickPrice(form).next,"105.50");
 form.set("currency","USD");assert.equal(parseQuickPrice(form),null);form.set("currency","BGN");
 form.set("version","invalid");assert.equal(parseQuickPrice(form),null);form.set("version","2026-12-29T11:00:00Z");
 form.delete("previous_price");assert.equal(parseQuickPrice(form),null);
});
