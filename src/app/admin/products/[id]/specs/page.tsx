import type { Metadata } from "next";
import ProductWorkspaceNav from "../../ProductWorkspaceNav";
import { ConfirmSpecForm, SpecSubmit } from "./SpecFormControls";
import { notFound } from "next/navigation";
import AdminShell from "@/app/admin/components/AdminShell";
import { requireAdmin } from "@/app/admin/lib/requireAdmin";
import {
  createProductSpec,
  deleteProductSpec,
  replaceProductSpecsFromText,
  updateProductSpec,
} from "./actions";

export const metadata: Metadata = {
  title: "Admin характеристики",
  robots: {
    index: false,
    follow: false,
  },
};

type ProductSpecsPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    created?: string;
    updated?: string;
    deleted?: string;
    bulkUpdated?: string;
    error?: string;
  }>;
};

type RelationName = { name: string | null } | { name: string | null }[] | null;

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  sku: string | null;
  is_published: boolean | null;
  brands: RelationName;
  categories: RelationName;
  subcategories: RelationName;
};

type ProductSpecRow = {
  id: string;
  label: string;
  value: string;
  sort_order: number;
  created_at: string | null;
  updated_at: string | null;
};

function getRelationName(value: RelationName) {
  if (Array.isArray(value)) {
    return value[0]?.name ?? "—";
  }

  return value?.name ?? "—";
}

function createBulkSpecsText(specs: ProductSpecRow[]) {
  return specs
    .map((spec) => `${spec.label}: ${spec.value}`)
    .join("\n");
}

export default async function ProductSpecsPage({
  params,
  searchParams,
}: ProductSpecsPageProps) {
  const { id } = await params;
  const messages = await searchParams;
  const { supabase, user, adminProfile } = await requireAdmin();

  const { data: productData, error: productError } = await supabase
    .from("products")
    .select(
      `
        id,
        slug,
        name,
        sku,
        is_published,
        brands(name),
        categories(name),
        subcategories(name)
      `,
    )
    .eq("id", id)
    .maybeSingle();

  if (productError || !productData) {
    notFound();
  }

  const product = productData as unknown as ProductRow;

  const { data: specsData, error: specsError } = await supabase
    .from("product_specs")
    .select("id, label, value, sort_order, created_at, updated_at")
    .eq("product_id", product.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  const specs = (specsData ?? []) as ProductSpecRow[];
  const nextSortOrder =
    specs.length > 0
      ? Math.max(...specs.map((spec) => spec.sort_order ?? 0)) + 10
      : 10;
  const bulkSpecsText = createBulkSpecsText(specs);

  return (
    <AdminShell activePage="products" title="Характеристики" userEmail={user.email} displayName={adminProfile.displayName}>
      <ProductWorkspaceNav productId={product.id} active="specs"/>
      <div className="admin-workbar"><div><h2>{product.name}</h2><p>{getRelationName(product.brands)} · {getRelationName(product.categories)} · {getRelationName(product.subcategories)}</p></div><span className="admin-pill">{specs.length} характеристики</span></div>
      {messages.created&&<p role="status" className="admin-notice">Характеристиката е добавена.</p>}
      {messages.updated&&<p role="status" className="admin-notice">Характеристиката е обновена.</p>}
      {messages.bulkUpdated&&<p role="status" className="admin-notice">Записани характеристики: {messages.bulkUpdated}.</p>}
      {messages.deleted&&<p role="status" className="admin-notice">Характеристиката е премахната.</p>}
      {messages.error&&<p role="alert" className="admin-warning">{messages.error}</p>}
      {specsError?<p role="alert" className="admin-warning">Характеристиките не можаха да се заредят. Опресни страницата преди редакция.</p>:
      <div className="admin-specs-layout admin-form-fields">
        <section className="admin-panel admin-specs-bulk">
          <div className="admin-panel-heading"><h2>Редакция на целия списък</h2></div>
          <p className="admin-muted">По една характеристика на ред във формат „Име: Стойност“.</p>
          <ConfirmSpecForm action={replaceProductSpecsFromText} message="Да заменим ли всички текущи характеристики с въведения текст?" className="admin-specs-form">
            <input type="hidden" name="product_id" value={product.id}/>
            <label>Характеристики<textarea name="bulk_specs" defaultValue={bulkSpecsText} rows={13} required placeholder={"Размер: 4/4\nЧелна дъска: Смърч"}/></label>
            <p className="admin-muted">Този запис заменя целия текущ списък.</p>
            <SpecSubmit primary>Запази целия списък</SpecSubmit>
          </ConfirmSpecForm>
        </section>
        <section className="admin-panel admin-specs-add">
          <div className="admin-panel-heading"><h2>Добави един ред</h2></div>
          <form action={createProductSpec} className="admin-specs-form">
            <input type="hidden" name="product_id" value={product.id}/>
            <label>Име<input name="label" placeholder="Напр. Челна дъска" required/></label>
            <label>Стойност<input name="value" placeholder="Напр. Смърч" required/></label>
            <label>Ред<input name="sort_order" type="number" defaultValue={nextSortOrder}/></label>
            <SpecSubmit primary>Добави характеристика</SpecSubmit>
          </form>
        </section>
        <section className="admin-panel admin-specs-list">
          <div className="admin-panel-heading"><h2>Текущи характеристики</h2><span className="admin-muted">{specs.length} реда</span></div>
          {product.is_published&&<p className="admin-muted">Последната характеристика на публикуван продукт е защитена.</p>}
          {!specs.length?<div className="admin-empty">Все още няма характеристики.</div>:<div className="admin-specs-rows">
            {specs.map(spec=><article key={spec.id} className="admin-specs-row">
              <form action={updateProductSpec} className="admin-specs-row-edit">
                <input type="hidden" name="product_id" value={product.id}/><input type="hidden" name="spec_id" value={spec.id}/>
                <label>Ред<input name="sort_order" type="number" defaultValue={spec.sort_order}/></label>
                <label>Име<input name="label" defaultValue={spec.label} required/></label>
                <label>Стойност<input name="value" defaultValue={spec.value} required/></label>
                <SpecSubmit>Запази</SpecSubmit>
              </form>
              {!(product.is_published&&specs.length===1)&&<ConfirmSpecForm action={deleteProductSpec} message="Да премахнем ли тази характеристика?">
                <input type="hidden" name="product_id" value={product.id}/><input type="hidden" name="spec_id" value={spec.id}/>
                <SpecSubmit danger>Изтрий</SpecSubmit>
              </ConfirmSpecForm>}
            </article>)}
          </div>}
        </section>
      </div>}
    </AdminShell>
  );
}
