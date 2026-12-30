type Relation = { name: string | null } | { name: string | null }[] | null;

export type MerchantReviewProduct = {
  id: string;
  slug: string | null;
  name: string | null;
  short_description: string | null;
  description: string | null;
  price_amount: number | string | null;
  currency: string | null;
  brands: Relation;
  categories: Relation;
  subcategories: Relation;
  product_images: { storage_path: string | null }[] | null;
};

export const fieldLabels = {
  title: "Заглавие (до 150 знака)",
  link: "Адрес на продукта",
  description: "Описание (до 5000 знака)",
  price: "Положителна цена и валута",
  image: "Запис за продуктова снимка",
  brand: "Марка",
  category: "Категория в магазина",
} as const;

type Field = keyof typeof fieldLabels;
const keys = Object.keys(fieldLabels) as Field[];
const clean = (value: string | null | undefined) => value?.trim() ?? "";
const relation = (value: Relation) => clean(Array.isArray(value) ? value[0]?.name : value?.name);

export function reviewMerchantProduct(product: MerchantReviewProduct) {
  const title = clean(product.name);
  const description = clean(product.short_description) || clean(product.description);
  const price = Number(product.price_amount);
  const valid: Record<Field, boolean> = {
    title: Boolean(title) && Array.from(title).length <= 150,
    link: Boolean(clean(product.slug)),
    description: Boolean(description) && Array.from(description).length <= 5000,
    price: Number.isFinite(price) && price > 0 && ["EUR", "BGN"].includes(clean(product.currency).toUpperCase()),
    image: Boolean(product.product_images?.some(image => clean(image.storage_path))),
    brand: Boolean(relation(product.brands)),
    category: Boolean(relation(product.categories) && relation(product.subcategories)),
  };
  return { id: product.id, name: title || "Без име", missing: keys.filter(key => !valid[key]) };
}

export function summarizeMerchantCatalog(products: MerchantReviewProduct[]) {
  const rows = products.map(reviewMerchantProduct);
  const incomplete = rows.filter(row => row.missing.length > 0);
  const fields = keys.map(key => ({ key, label: fieldLabels[key], missing: rows.filter(row => row.missing.includes(key)).length }));
  // The supplier availability is confirmed by phone after a request.
  // Never infer Merchant Center eligibility or in_stock from a catalog status.
  return { total: rows.length, basicComplete: rows.length - incomplete.length, incomplete, fields, approvedForExport: 0 };
}
