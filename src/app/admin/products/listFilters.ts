export const PAGE_SIZE = 30;
const statuses = ["all", "published", "hidden", "available", "on_request", "out_of_stock", "featured"] as const;
const sorts = ["recent", "name", "price-low", "price-high"] as const;
type Params = Record<string, string | string[] | undefined>;
const single = (value: Params[string]) => typeof value === "string" ? value : "";
const uuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : "";
export function parseProductFilters(params: Params) {
  const page = Number(single(params.page));
  const q = single(params.q).slice(0, 120).trim();
  // PostgREST OR is a filter grammar, not a free-form input. Permit only model/name characters.
  const search = q.replace(/[^\p{L}\p{N}\s._+\-/]/gu, " ").replace(/\s+/g," ").trim();
  const status = statuses.find(value => value === single(params.status)) ?? "all";
  const sort = sorts.find(value => value === single(params.sort)) ?? "recent";
  return { q, search, status, sort, category: uuid(single(params.category)), brand: uuid(single(params.brand)), page: Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100000) : 1 };
}
export type ProductFilters = ReturnType<typeof parseProductFilters>;
export function productFilterHref(filters: ProductFilters, page = filters.page) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.sort !== "recent") params.set("sort", filters.sort);
  if (filters.category) params.set("category", filters.category);
  if (filters.brand) params.set("brand", filters.brand);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return "/admin/products" + (query ? "?" + query : "");
}
export function productSearchExpression(search: string) {
  if (!search) return "";
  const escaped = search.replace(/_/g, "\\_");
  return ["name","sku","slug"].map(key => key + '.ilike."%' + escaped + '%"').join(",");
}
