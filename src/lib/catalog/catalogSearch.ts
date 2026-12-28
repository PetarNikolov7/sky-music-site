/** Browser-side search over the already-loaded catalogue. No external service. */
const cyrillic: Record<string, string> = {
  а:"a", б:"b", в:"v", г:"g", д:"d", е:"e", ж:"zh", з:"z", и:"i", й:"y",
  к:"k", л:"l", м:"m", н:"n", о:"o", п:"p", р:"r", с:"s", т:"t", у:"u",
  ф:"f", х:"h", ц:"ts", ч:"ch", ш:"sh", щ:"sht", ъ:"a", ь:"y", ю:"yu", я:"ya",
};

export function normalizeCatalogSearch(value: string) {
  return value.toLocaleLowerCase("bg")
    .replace(/[øłđß]/g, c => ({ ø:"o", ł:"l", đ:"d", ß:"ss" })[c] ?? c)
    .replace(/[а-я]/g, c => cyrillic[c] ?? c)
    .normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

type Searchable = {
  name: string; brand: string; category: string; subcategory: string;
  description?: string; specs?: {label: string; value: string}[];
  searchText?: string;
};

export function indexCatalogProduct(product: Searchable) {
  const title = normalizeCatalogSearch(product.name);
  const brand = normalizeCatalogSearch(product.brand);
  const text = product.searchText ?? normalizeCatalogSearch([product.category, product.subcategory, product.description,
    ...(product.specs ?? []).map(spec => spec.label + " " + spec.value)].join(" "));
  return { title, titleCompact: title.replaceAll(" ", ""), brand, brandCompact: brand.replaceAll(" ", ""), text };
}

export function createCatalogMatcher(query: string) {
  const normalized = normalizeCatalogSearch(query);
  const tokens = normalized.split(" ").filter(Boolean);
  const compact = normalized.replaceAll(" ", "");
  return (index: ReturnType<typeof indexCatalogProduct>): number | null => {
    if (!normalized) return 0;
    let score = 0;
    for (const token of tokens) {
      if (index.title.includes(token) || index.titleCompact.includes(token)) score += 12;
      else if (index.brand.includes(token) || index.brandCompact.includes(token)) score += 8;
      else if (index.text.includes(token)) score += 1;
      else return null;
    }
    if (index.titleCompact === compact) score += 100;
    else if (index.title.includes(normalized)) score += 50;
    else if (index.titleCompact.includes(compact)) score += 35;
    else if (index.brandCompact === compact) score += 25;
    return score;
  };
}

export function catalogSearchScore(index: ReturnType<typeof indexCatalogProduct>, query: string): number | null {
  return createCatalogMatcher(query)(index);
}

export function parseCatalogPriceParam(value: string | null): string {
  return value && /^\d{1,9}(\.\d{1,2})?$/.test(value) ? String(Number(value)) : "";
}
