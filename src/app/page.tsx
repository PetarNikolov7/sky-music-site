import type { Metadata } from "next";
import Storefront from "@/components/Storefront";
import { getPublishedCatalogData } from "@/lib/catalog/supabaseCatalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SKY MUSIC BG | Музикални инструменти и студио оборудване в Бургас",
  description:
    "Музикални инструменти, студио оборудване, микрофони и аксесоари от SKY MUSIC BG в Бургас. Разгледайте продуктите и изпратете поръчка през сайта.",
  robots: {
    index: true,
    follow: true,
  },
};

export default async function HomePage() {
  let categories: Awaited<ReturnType<typeof getPublishedCatalogData>>["catalogCategories"] = [];
  let products: Awaited<ReturnType<typeof getPublishedCatalogData>>["products"] =
    [];

  try {
    const catalogData = await getPublishedCatalogData("home");
    products = catalogData.products;
    categories = catalogData.catalogCategories;
  } catch (error) {
    console.error("Failed to load Supabase homepage products.", error);
  }

  // The storefront renders eight cards, not the entire catalogue in the browser.
  const featured = [...products.filter(p => p.featured), ...products.filter(p => !p.featured)].slice(0, 8);
  const brands = Array.from(new Set(products.map(p => p.brand).filter(Boolean))).sort((a,b) => a.localeCompare(b,"bg"));
  return <Storefront products={featured} categories={categories} brands={brands} />;
}
