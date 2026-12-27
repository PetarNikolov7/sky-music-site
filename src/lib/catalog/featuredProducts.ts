import type { CatalogProduct } from "./supabaseCatalog";
import { priceInEuro } from "./displayPrice";

const MAX_FEATURED = 8;
const PINNED_COUNT = 2;

function priceBand(amount: number): "budget" | "midrange" | "premium" {
  if (amount < 50) return "budget";
  if (amount < 250) return "midrange";
  return "premium";
}

/**
 * Select the home page's cards from its existing published catalogue query.
 * The two promoted products retain the input's stable editorial ordering.
 * The remaining cards favour variety without making any further network calls.
 */
export function selectFeaturedProducts(
  products: readonly CatalogProduct[],
  random: () => number = Math.random,
): CatalogProduct[] {
  const seen = new Set<string>();
  const eligible = products.flatMap((product) => {
    const price = priceInEuro(product.price);
    if (
      seen.has(product.id) ||
      !product.image ||
      product.status === "Изчерпан" ||
      price === null ||
      price <= 0
    ) {
      return [];
    }
    seen.add(product.id);
    return [{ product, band: priceBand(price) }];
  });

  // Preserve the storefront's existing "Избран продукт" editorial flags first.
  // If fewer than two are flagged, use the next eligible product in source order.
  const pinned = [
    ...eligible.filter(({ product }) => product.featured),
    ...eligible.filter(({ product }) => !product.featured),
  ].slice(0, PINNED_COUNT);

  const selected = [...pinned];
  const pinnedIds = new Set(pinned.map(({ product }) => product.id));
  const remaining = eligible.filter(({ product }) => !pinnedIds.has(product.id));

  // Shuffle first so equally suitable products rotate on each server render.
  for (let i = remaining.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
  }

  const categoryCounts = new Map<string, number>();
  const bandCounts = new Map<string, number>();
  const brandCounts = new Map<string, number>();

  function record({ product, band }: (typeof eligible)[number]) {
    categoryCounts.set(product.category, (categoryCounts.get(product.category) ?? 0) + 1);
    bandCounts.set(band, (bandCounts.get(band) ?? 0) + 1);
    brandCounts.set(product.brand, (brandCounts.get(product.brand) ?? 0) + 1);
  }

  selected.forEach(record);

  // The weights prioritise as-yet unrepresented categories, then price bands
  // and finally brands. A sparse catalogue can still fill all available slots.
  while (selected.length < MAX_FEATURED && remaining.length > 0) {
    let bestIndex = 0;
    let bestScore = Number.POSITIVE_INFINITY;

    for (let i = 0; i < remaining.length; i++) {
      const { product, band } = remaining[i];
      const score =
        100 * (categoryCounts.get(product.category) ?? 0) +
        10 * (bandCounts.get(band) ?? 0) +
        (brandCounts.get(product.brand) ?? 0);
      if (score < bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }

    const [next] = remaining.splice(bestIndex, 1);
    selected.push(next);
    record(next);
  }

  return selected.map(({ product }) => product);
}
