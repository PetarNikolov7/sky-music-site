import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminShell from "@/app/admin/components/AdminShell";
import { requireAdmin } from "@/app/admin/lib/requireAdmin";
import ProductWorkspaceNav from "../../ProductWorkspaceNav";
import ProductForm, { type ProductFormInitialValues } from "../../ProductForm";

type AdminEditProductPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    error?: string;
  }>;
};

type CategoryRow = {
  id: string;
  name: string;
  sort_order: number | null;
};

type SubcategoryRow = {
  id: string;
  category_id: string;
  name: string;
  sort_order: number | null;
};

type BrandRow = {
  id: string;
  name: string;
};

type ProductRow = {
  id: string;
  slug: string;
  sku: string | null;
  name: string;
  brand_id: string | null;
  category_id: string;
  subcategory_id: string;
  short_description: string | null;
  description: string | null;
  price_amount: number | string | null;
  currency: string | null;
  stock_status: string | null;
  badges: string[] | null;
  is_published: boolean | null;
  is_featured: boolean | null;
};

export const metadata: Metadata = {
  title: "Редакция на продукт",
  robots: {
    index: false,
    follow: false,
  },
};

function formatPriceForInput(value: number | string | null) {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "number") {
    return value.toFixed(2).replace(".", ",");
  }

  return value.replace(".", ",");
}

export default async function AdminEditProductPage({
  params,
  searchParams,
}: AdminEditProductPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const { supabase, user, adminProfile } = await requireAdmin();

  const [
    { data: productData, error: productError },
    { data: categoriesData },
    { data: subcategoriesData },
    { data: brandsData },
  ] = await Promise.all([
    supabase
      .from("products")
      .select(
        `
          id,
          slug,
          sku,
          name,
          brand_id,
          category_id,
          subcategory_id,
          short_description,
          description,
          price_amount,
          currency,
          stock_status,
          badges,
          is_published,
          is_featured
        `,
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("categories")
      .select("id, name, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("subcategories")
      .select("id, category_id, name, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("brands")
      .select("id, name")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  if (productError || !productData) {
    notFound();
  }

  const product = productData as unknown as ProductRow;
  const categories = (categoriesData ?? []) as CategoryRow[];
  const subcategories = (subcategoriesData ?? []) as SubcategoryRow[];
  const brands = (brandsData ?? []) as BrandRow[];

  const formCategories = categories.map((category) => ({
    id: category.id,
    name: category.name,
    subcategories: subcategories
      .filter((subcategory) => subcategory.category_id === category.id)
      .map((subcategory) => ({
        id: subcategory.id,
        name: subcategory.name,
      })),
  }));

  const initialValues: ProductFormInitialValues = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku ?? "",
    brandId: product.brand_id ?? "",
    categoryId: product.category_id,
    subcategoryId: product.subcategory_id,
    shortDescription: product.short_description ?? "",
    description: product.description ?? "",
    priceAmount: formatPriceForInput(product.price_amount),
    currency: product.currency ?? "EUR",
    stockStatus: product.stock_status ?? "available",
    badges: product.badges ?? [],
    isPublished: Boolean(product.is_published),
    isFeatured: Boolean(product.is_featured),
  };

  return (
    <AdminShell
      activePage="products"
      title="Редакция на продукт"
      description="Промяна на продуктови данни, цена, категория, наличност и видимост."
      userEmail={user.email}
      displayName={adminProfile.displayName}
    >
      <ProductWorkspaceNav productId={product.id} active="edit"/>
      <div className="admin-workbar"><div><h2>{product.name}</h2><p>{product.is_published?"Видим в магазина":"Скрит продукт"}</p></div></div>
      {query.error&&<p role="alert" className="admin-warning">{query.error}</p>}
      {formCategories.length===0?<div className="admin-warning" role="alert">Няма достъпни категории. Провери каталога преди запис.</div>:(
        <ProductForm
          mode="edit"
          categories={formCategories}
          brands={brands}
          initialValues={initialValues}
        />
      )}
    </AdminShell>
  );
}
