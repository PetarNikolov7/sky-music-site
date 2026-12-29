import test from "node:test";
import assert from "node:assert/strict";
import { parseProductFilters, productFilterHref, productSearchExpression, PAGE_SIZE } from "../src/app/admin/products/listFilters.ts";

test("admin list uses bounded pages and allowlisted filters",()=>{
  assert.equal(PAGE_SIZE,30);
  const filters=parseProductFilters({q:" Yamaha PSR-E483 ",status:"published",sort:"price-low",page:"2",category:"11111111-1111-4111-8111-111111111111"});
  assert.equal(filters.search,"Yamaha PSR-E483");
  assert.equal(filters.page,2);
  assert.equal(filters.status,"published");
  const url=new URL(productFilterHref(filters,3),"http://localhost");
  assert.equal(url.searchParams.get("q"),"Yamaha PSR-E483");
  assert.equal(url.searchParams.get("page"),"3");
  assert.equal(url.searchParams.get("category"),filters.category);
  assert.equal(parseProductFilters({page:"-1",status:"evil",sort:"evil",brand:"bad"}).page,1);
  assert.equal(parseProductFilters({page:"999999999"}).page,100000);
});
test("search grammar cannot accept injected PostgREST delimiters",()=>{
  const filters=parseProductFilters({q:'x"),or(is_published.eq.false),*'});
  assert.doesNotMatch(filters.search,/[(),*"\\]/);
  assert.equal(productSearchExpression("KORG PA-5X"),'name.ilike."%KORG PA-5X%",sku.ilike."%KORG PA-5X%",slug.ilike."%KORG PA-5X%"');
});
