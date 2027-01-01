import { createClient } from "@supabase/supabase-js";
import { productUrl } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

type Relation = { name: string | null } | { name: string | null }[] | null;
type Row = {
  slug: string; name: string; short_description: string | null; description: string | null;
  price_amount: number | string | null; currency: string | null; stock_status: string | null;
  brands: Relation; categories: Relation; subcategories: Relation;
  product_images: { storage_path: string | null; is_primary: boolean | null; sort_order: number | null }[] | null;
};

const name = (relation: Relation) => Array.isArray(relation) ? relation[0]?.name ?? "" : relation?.name ?? "";
const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const csv = (s: string) => '"' + s.replace(/"/g, '""') + '"';
const header = ["id", "title", "description", "availability", "condition", "price", "link", "image_link", "brand", "product_type"];
const availability: Record<string, string> = { available: "in stock", on_request: "available for order", out_of_stock: "out of stock" };

export async function GET() {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key || new URL(url).protocol !== "https:") throw new Error("Missing public Supabase configuration");
    // Only the published public storefront catalogue. No sessions, customer data or service role.
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    const output: string[][] = [];
    const ids = new Set<string>();
    const batch = 250;
    let excluded = 0, unbranded = 0;
    for (let offset = 0; ; offset += batch) {
      const result = await supabase.from("products")
        .select("slug,name,short_description,description,price_amount,currency,stock_status,brands(name),categories(name),subcategories(name),product_images(storage_path,is_primary,sort_order)")
        .eq("is_published", true).order("id", { ascending: true }).range(offset, offset + batch - 1);
      if (result.error || !result.data) throw new Error("Published product query failed");
      for (const row of result.data as unknown as Row[]) {
        const slug = row.slug, title = clean(row.name);
        const price = Number(row.price_amount), currency = clean(row.currency).toUpperCase();
        const stock = Object.hasOwn(availability, row.stock_status ?? "") ? availability[row.stock_status!] : undefined;
        const cover = [...(row.product_images ?? [])].filter(i => i.storage_path)
          .sort((a,b) => Number(Boolean(b.is_primary)) - Number(Boolean(a.is_primary)) || (a.sort_order ?? 0) - (b.sort_order ?? 0))[0]?.storage_path;
        // The current store inventory was confirmed new; do not silently label future used listings as new.
        const possiblyUsed = /\b(?:used|refurbished|second.hand)\b|употребяван|втора\s+ръка|рециклиран/iu.test(title);
        if (!slug || !/^[-a-zA-Z0-9_]{1,100}$/.test(slug) || /^\d{7,}$/.test(slug) || !title || !stock ||
            !Number.isFinite(price) || price <= 0 || !["EUR","BGN"].includes(currency) || !cover || possiblyUsed ||
            cover.split("/").some(part => !part || part === "." || part === "..")) {
          excluded++;
          continue;
        }
        if (ids.has(slug)) throw new Error("Duplicated catalog ID");
        ids.add(slug);
        const category = [name(row.categories), name(row.subcategories)].map(clean).filter(Boolean).join(" > ");
        let description = clean(row.short_description) || clean(row.description) || title;
        if (description.length < 30) description = [...new Set([title, description, category].filter(Boolean))].join(". ");
        if (description.length < 30) { excluded++; continue; }
        const brand = clean(name(row.brands));
        if (!brand) unbranded++;
        const image = new URL("/storage/v1/object/public/product-images/" + cover.split("/").map(encodeURIComponent).join("/"), url).href;
        output.push([slug, title.slice(0, 150), description.slice(0, 5000), stock, "new", price.toFixed(2) + " " + currency,
          productUrl(slug), image, brand.slice(0,100), category]);
      }
      if (result.data.length < batch) break;
    }
    // A database outage must not replace the scheduled catalogue with an empty file.
    if (!output.length) throw new Error("Empty public catalog");
    if (excluded || unbranded) console.warn("Meta catalog items requiring review", { excluded, unbranded });
    const content = [header, ...output].map(row => row.map(csv).join(",")).join("\r\n") + "\r\n";
    return new Response(content, { headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
      "X-Robots-Tag": "noindex, nofollow",
    } });
  } catch (error) {
    console.error("Meta product catalog unavailable", error);
    return new Response("Catalog temporarily unavailable", { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "300", "X-Robots-Tag": "noindex" } });
  }
}
