import type { Metadata } from "next";
import ProductsPageClient from "./ProductsPageClient";
import { absoluteUrl, catalogUrl } from "@/lib/seo/site";
import { indexCatalogProduct } from "@/lib/catalog/catalogSearch";
import { getPublishedCatalogData } from "@/lib/catalog/supabaseCatalog";

// Render per request while allowing the explicit public data cache.
export const revalidate = 0;

type Query = Record<string, string | string[] | undefined>;

export async function generateMetadata({ searchParams }: { searchParams: Promise<Query> }): Promise<Metadata> {
  const params = await searchParams;
  const baseTitle = "Музикални инструменти и аксесоари";
  const baseDescription = "Разгледайте музикални инструменти, студио оборудване, микрофони и аксесоари в SKY MUSIC BG, Бургас. Доставка в цяла България.";
  const get = (key: string) => typeof params[key] === "string" ? params[key] : "";
  const requestedCategory = get("category");
  const requestedSubcategory = get("subcategory");
  const requestedBrand = get("brand");

  // Only index meaningful catalogue landing pages, not search and price combinations.
  const allowed = new Set(["category", "subcategory", "brand"]);
  const filtered = Object.entries(params).some(([key, value]) => value !== undefined &&
    (Array.isArray(value) || (!allowed.has(key) && !key.startsWith("utm_") && !["gclid","fbclid"].includes(key))));
  let title = baseTitle, description = baseDescription, canonical = catalogUrl(), index = !filtered;
  if (requestedCategory || requestedSubcategory || requestedBrand) {
    try {
      const data = await getPublishedCatalogData("listing");
      const category = data.catalogCategories.find(item => item.name === requestedCategory);
      const subcategory = category?.subcategories.find(item => item === requestedSubcategory);
      const brand = data.products.some(product => product.brand === requestedBrand) ? requestedBrand : "";
      const valid = (!requestedCategory || !!category) && (!requestedSubcategory || !!subcategory) && (!requestedBrand || !!brand);
      const hasProducts = data.products.some(product => (!category || product.category === category.name) && (!subcategory || product.subcategory === subcategory) && (!brand || product.brand === brand));
      index = index && valid && hasProducts && !(!!category && !!brand);
      canonical = category ? catalogUrl(category.name, subcategory) : brand ? catalogUrl(undefined, undefined, brand) : catalogUrl();
      if (valid && hasProducts) {
        const label = subcategory || category?.name || brand;
        title = category && brand ? label + " – " + brand : brand && !category ? "Музикални продукти " + brand : label;
        description = "Разгледайте " + (subcategory || category?.name || "продукти от " + brand).toLocaleLowerCase("bg") + " в SKY MUSIC BG – музикален магазин в Бургас. Доставка чрез Еконт и Спиди.";
      }
    } catch (error) {
      console.error("Catalog SEO metadata query failed", error);
      index = false;
    }
  }
  return {
    title,
    description,
    alternates: { canonical },
    robots: { index, follow: true },
    openGraph: { title: title + " | SKY MUSIC BG", description, url: canonical, type: "website", locale: "bg_BG", siteName: "SKY MUSIC BG", images: [absoluteUrl("/sky-music-logo-dark-header.png")] },
  };
}

export default async function ProductsPage() {
  let catalogData;

  try {
    catalogData = await getPublishedCatalogData("listing");
  } catch (error) {
    console.error("Failed to load Supabase public products catalog.", error);
    catalogData = {
      catalogCategories: [],
      categories: ["Всички"],
      brands: [],
      products: [],
    };
  }

  return (
    <ProductsPageClient
      catalogCategories={catalogData.catalogCategories}
      categories={catalogData.categories}
      products={catalogData.products.map(product => ({
        id: product.id,
        name: product.name,
        brand: product.brand,
        category: product.category,
        subcategory: product.subcategory,
        price: product.price,
        status: product.status,
        image: product.image,
        badges: product.badges,
        featured: product.featured,
        // Preserve the exact full-text matcher without shipping raw descriptions,
        // duplicate gallery paths, SKUs and arrays of technical specifications.
        searchText: indexCatalogProduct(product).text,
      }))}
    />
  );
}
