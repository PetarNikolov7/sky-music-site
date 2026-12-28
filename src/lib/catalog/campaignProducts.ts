import type { CatalogProduct } from "./supabaseCatalog";
import { priceInEuro } from "./displayPrice";

// Editorial selection, ordered by placement. Each offer is resolved from the
// published catalogue; price, availability and product image are never copied.
export const campaignProductSlugs = [
  "yamaha-psr-e383-prenosim-sintezator",
  "gema-963f547ecd71b6c4dc81",
] as const;

export function selectCampaignProducts(products: readonly CatalogProduct[]): CatalogProduct[] {
  return campaignProductSlugs.flatMap(slug => {
    const product = products.find(p => p.slug === slug);
    if (!product || !product.image || product.status === "Изчерпан") return [];
    const amount = priceInEuro(product.price);
    return amount !== null && amount > 0 ? [product] : [];
  });
}
