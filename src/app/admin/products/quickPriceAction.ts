"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { PUBLIC_CATALOG_CACHE_TAG } from "@/lib/catalog/cachePolicy";
import { requireAdmin } from "@/app/admin/lib/requireAdmin";
import { parseProductFilters, productFilterHref } from "./listFilters";
import { parseQuickPrice } from "./quickPricePolicy";

export async function saveQuickPrice(form: FormData) {
  const {supabase, user} = await requireAdmin();
  const filters = parseProductFilters(Object.fromEntries(
    ["q","category","brand","status","sort","page"].map(key => {
      const value = form.get("filter_" + key);
      return [key, typeof value === "string" ? value : undefined];
    }),
  ));
  const listPath = productFilterHref(filters);
  const url = new URL(listPath, "https://local.invalid");
  const candidateId = form.get("product_id");
  const fail = (message: string): never => {
    url.searchParams.set("error", message);
    if (typeof candidateId === "string" && /^[0-9a-f-]{36}$/i.test(candidateId)) url.searchParams.set("priceEdit", candidateId);
    redirect(url.pathname + url.search);
  };
  const input = parseQuickPrice(form);
  if (!input) return fail("Въведи валидна положителна цена с до два знака след десетичната запетая.");
  // Compare and update in one DB statement: stale tabs cannot overwrite another edit.
  // Currency, publishing, descriptions, stock status and all other fields remain unchanged.
  const {data, error} = await supabase.from("products")
    .update({price_amount:input.next, updated_by:user.id, updated_at:new Date().toISOString()})
    .eq("id", input.id)
    .eq("currency", input.currency)
    .eq("price_amount", input.previous)
    .eq("updated_at", input.version)
    .select("id,name,price_amount,currency")
    .maybeSingle();
  if (error) {
    console.error("Quick price update failed", error.code);
    return fail("Цената не можа да бъде запазена. Опитай отново.");
  }
  if (!data) return fail("Продуктът е променен междувременно или вече не е наличен. Провери текущата цена, преди да запазиш отново.");
  updateTag(PUBLIC_CATALOG_CACHE_TAG);
  url.searchParams.set("priceUpdated", data.name + " — " + Number(data.price_amount).toLocaleString("bg-BG",{minimumFractionDigits:2,maximumFractionDigits:2}) + " " + data.currency);
  redirect(url.pathname + url.search);
}
