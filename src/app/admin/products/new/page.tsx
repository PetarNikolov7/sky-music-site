import type { Metadata } from "next";
import Link from "next/link";
import AdminShell from "@/app/admin/components/AdminShell";
import { requireAdmin } from "@/app/admin/lib/requireAdmin";
import ProductForm from "../ProductForm";

type AdminNewProductPageProps = {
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

export const metadata: Metadata = {
  title: "Нов продукт",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminNewProductPage({
  searchParams,
}: AdminNewProductPageProps) {
  const params = await searchParams;
  const { supabase, user, adminProfile } = await requireAdmin();

  const [{ data: categoriesData }, { data: subcategoriesData }, { data: brandsData }] =
    await Promise.all([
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

  return (
    <AdminShell
      activePage="products"
      title="Нов продукт"
      description="Създай нов артикул в каталога."
      userEmail={user.email}
      displayName={adminProfile.displayName}
    >
      <div className="admin-workbar"><div><h2>Добавяне на продукт</h2><p>Новият продукт се създава скрит, докато добавиш снимки и характеристики.</p></div><Link href="/admin/products" className="admin-btn">← Продукти</Link></div>
      {params.error&&<p role="alert" className="admin-warning">{params.error}</p>}
      {formCategories.length===0?<div className="admin-warning" role="alert">Няма достъпни категории. Провери каталога преди запис.</div>:(
        <ProductForm categories={formCategories} brands={brands} />
      )}
    </AdminShell>
  );
}
