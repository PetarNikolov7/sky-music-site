import type { Metadata } from "next";
import ProductsPageClient from "./ProductsPageClient";
import { indexCatalogProduct } from "@/lib/catalog/catalogSearch";
import { getPublishedCatalogData } from "@/lib/catalog/supabaseCatalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Продукти",
  description:
    "Разгледайте музикални инструменти, студио оборудване, микрофони и аксесоари от SKY MUSIC BG.",
};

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
