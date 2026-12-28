import { createClient } from "@supabase/supabase-js";
import { absoluteUrl, catalogUrl, productUrl, STORE_PAGE } from "@/lib/seo/site";

export const dynamic = "force-dynamic";
type Relation = { name: string | null } | { name: string | null }[] | null;
type SitemapRow = { slug: string; updated_at: string | null; categories: Relation; subcategories: Relation; brands: Relation };
const name = (relation: Relation) => Array.isArray(relation) ? relation[0]?.name ?? "" : relation?.name ?? "";
const escapeXml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export async function GET() {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) throw new Error("Missing public Supabase configuration");
    // Never use a user's session or service role for the public sitemap.
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    const entries = new Map<string, string | undefined>();
    for (const path of ["/", "/products", STORE_PAGE, "/delivery-payment", "/returns-claims", "/terms", "/privacy", "/cookies"]) entries.set(absoluteUrl(path), undefined);
    const size = 500;
    for (let offset = 0; ; offset += size) {
      const result = await supabase.from("products").select("slug, updated_at, categories(name), subcategories(name), brands(name)")
        .eq("is_published", true).order("id", { ascending: true }).range(offset, offset + size - 1);
      if (result.error) throw new Error(result.error.message);
      const rows = (result.data ?? []) as unknown as SitemapRow[];
      for (const row of rows) {
        if (!row.slug) continue;
        const timestamp = row.updated_at ? new Date(row.updated_at) : null;
        entries.set(productUrl(row.slug), timestamp && Number.isFinite(timestamp.getTime()) ? timestamp.toISOString() : undefined);
        const category = name(row.categories), subcategory = name(row.subcategories), brand = name(row.brands);
        if (category) entries.set(catalogUrl(category), undefined);
        if (category && subcategory) entries.set(catalogUrl(category, subcategory), undefined);
        if (brand) entries.set(catalogUrl(undefined, undefined, brand), undefined);
      }
      if (rows.length < size) break;
    }
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      [...entries].map(([loc, date]) => '<url><loc>' + escapeXml(loc) + '</loc>' + (date ? '<lastmod>' + date + '</lastmod>' : '') + '</url>').join("\n") + "\n</urlset>";
    return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300, s-maxage=300" } });
  } catch (error) {
    console.error("Public sitemap query failed", error);
    return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "300" } });
  }
}
