import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PUBLIC_CATALOG_CACHE_TAG, PUBLIC_CATALOG_REVALIDATE_SECONDS} from "../src/lib/catalog/cachePolicy.ts";
const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("public catalog revalidates every 15 min and uses mutation tag", () => {
 assert.equal(PUBLIC_CATALOG_CACHE_TAG, "public-catalog");
 assert.equal(PUBLIC_CATALOG_REVALIDATE_SECONDS, 900);
 const src=read("src/lib/catalog/supabaseCatalog.ts");
 assert.match(src, /revalidate: PUBLIC_CATALOG_REVALIDATE_SECONDS, tags: \[PUBLIC_CATALOG_CACHE_TAG\]/);
 assert.match(src, /mode === "full" \? loadPublishedCatalogData\(mode\) : cachedPublicCatalog\(mode\)/);
 assert.match(src, /createAnonymousClient\(/);
});
test("admin writes retain invalidation; order data is not cached", () => {
 for (const p of ["src/app/admin/products/actions.ts","src/app/admin/products/quickPriceAction.ts","src/app/admin/products/[id]/images/actions.ts","src/app/admin/products/[id]/specs/actions.ts"]) assert.match(read(p), /updateTag\(PUBLIC_CATALOG_CACHE_TAG\)/);
 assert.doesNotMatch(read("src/app/api/order/route.ts"), /unstable_cache|PUBLIC_CATALOG_REVALIDATE_SECONDS/);
});
