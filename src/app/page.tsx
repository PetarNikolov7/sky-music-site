import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { absoluteUrl, storeStructuredData, websiteStructuredData } from "@/lib/seo/site";
import Storefront from "@/components/Storefront";
import { getPublishedCatalogData } from "@/lib/catalog/supabaseCatalog";
import { selectFeaturedProducts } from "@/lib/catalog/featuredProducts";
import { searchProductSummary } from "@/lib/catalog/searchSuggestions";
import { getHomepageBanners } from "@/lib/banners/publicBanners";
import { selectCampaignProducts } from "@/lib/catalog/campaignProducts";

// Render per request while allowing the explicit public data cache.
export const revalidate = 0;

export const metadata: Metadata = {
  title: { absolute: "Музикален магазин Бургас – SKY MUSIC BG | Музикални инструменти" },
  alternates: { canonical: absoluteUrl("/") },
  description:
    "Музикални инструменти, студио оборудване, микрофони и аксесоари от SKY MUSIC BG в Бургас. Разгледайте продуктите и изпратете поръчка през сайта.",
  robots: {
    index: true,
    follow: true,
  },
};

export default async function HomePage() {
  const slidesPromise=getHomepageBanners();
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

  // Use the already-loaded catalogue for both the editorial campaigns and rotating cards.
  const campaigns = selectCampaignProducts(products);
  const campaignIds = new Set(campaigns.map(p => p.id));
  const featured = selectFeaturedProducts(products.filter(p => !campaignIds.has(p.id)));
  const brands = Array.from(new Set(products.map(p => p.brand).filter(Boolean))).sort((a,b) => a.localeCompare(b,"bg"));
  return <><JsonLd data={storeStructuredData()}/><JsonLd data={websiteStructuredData()}/><Storefront products={featured} campaigns={campaigns} categories={categories} brands={brands} searchProducts={products.map(searchProductSummary)} slides={await slidesPromise} /></>;
}
