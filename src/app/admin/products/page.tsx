import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { PAGE_SIZE, parseProductFilters, productFilterHref, productSearchExpression } from "./listFilters";
import AdminShell from "@/app/admin/components/AdminShell";
import { requireAdmin } from "@/app/admin/lib/requireAdmin";
import { toggleProductPublished } from "./actions";
import DeleteProductButton from "./DeleteProductButton";
import QuickPriceEditor from "./QuickPriceEditor";

export const metadata: Metadata = {
  title: "Admin продукти",
  robots: {
    index: false,
    follow: false,
  },
};

type RelationName = { name: string | null } | { name: string | null }[] | null;

type ProductStockStatus = "available" | "on_request" | "out_of_stock";

type ProductImageRow = {
  storage_path: string | null;
  alt_text: string | null;
  is_primary: boolean | null;
  sort_order: number | null;
};

type AdminProductRow = {
  id: string;
  slug: string;
  sku: string | null;
  name: string;
  price_amount: number | string | null;
  currency: string | null;
  stock_status: ProductStockStatus | null;
  is_published: boolean | null;
  is_featured: boolean | null;
  updated_at: string | null;
  brands: RelationName;
  categories: RelationName;
  subcategories: RelationName;
  product_images: ProductImageRow[] | null;
};

type AdminProductsPageProps = {
  searchParams: Promise<{
    created?: string;
    updated?: string;
    published?: string;
    hidden?: string;
    deleted?: string;
    storageWarning?: string;
    imageUploaded?: string;
    imageDeleted?: string;
    error?: string;
    priceUpdated?: string;
    priceEdit?: string;
    q?: string; category?: string; brand?: string; status?: string; sort?: string; page?: string;
  }>;
};

const stockStatusLabels: Record<ProductStockStatus, string> = {
  available: "Наличен",
  on_request: "По заявка",
  out_of_stock: "Изчерпан",
};

function getRelationName(value: RelationName) {
  if (Array.isArray(value)) {
    return value[0]?.name ?? "—";
  }

  return value?.name ?? "—";
}

function formatPrice(amount: number | string | null, currency: string | null) {
  if (amount === null || amount === undefined) {
    return "—";
  }

  const numericAmount =
    typeof amount === "string" ? Number.parseFloat(amount) : amount;

  if (!Number.isFinite(numericAmount)) {
    return `${amount} ${currency ?? ""}`.trim();
  }

  return (
    new Intl.NumberFormat("bg-BG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numericAmount) + ` ${currency ?? "EUR"}`
  );
}

function getStockLabel(status: ProductStockStatus | null) {
  return status ? stockStatusLabels[status] : "—";
}

function formatDate(value: string | null) {
  if (!value) {
    return "—";
  }

  return new Intl.DateTimeFormat("bg-BG", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

function getPrimaryImage(images: ProductImageRow[] | null) {
  if (!images || images.length === 0) {
    return null;
  }

  return (
    images.find((image) => image.is_primary) ??
    [...images].sort((first, second) => {
      const firstOrder = first.sort_order ?? 0;
      const secondOrder = second.sort_order ?? 0;
      return firstOrder - secondOrder;
    })[0]
  );
}

export default async function AdminProductsPage({ searchParams }: AdminProductsPageProps) {
  const params = await searchParams;
  const { supabase, user, adminProfile } = await requireAdmin();
  const filters = parseProductFilters(params);
  const offset = (filters.page - 1) * PAGE_SIZE;
  let query = supabase.from("products").select(
    "id,slug,sku,name,price_amount,currency,stock_status,is_published,is_featured,updated_at,brands(name),categories(name),subcategories(name),product_images(storage_path,alt_text,is_primary,sort_order)",
    { count: "exact" },
  );
  if (filters.search) query = query.or(productSearchExpression(filters.search));
  if (filters.category) query = query.eq("category_id", filters.category);
  if (filters.brand) query = query.eq("brand_id", filters.brand);
  if (filters.status === "published" || filters.status === "hidden") query = query.eq("is_published", filters.status === "published");
  else if (filters.status === "featured") query = query.eq("is_featured", true);
  else if (filters.status !== "all") query = query.eq("stock_status", filters.status);
  if (filters.sort === "name") query = query.order("name", { ascending: true });
  else if (filters.sort === "price-low" || filters.sort === "price-high") query = query.order("price_amount", { ascending: filters.sort === "price-low", nullsFirst: false });
  else query = query.order("updated_at", { ascending: false });
  query = query.order("id", { ascending: true })
    .order("is_primary", { referencedTable: "product_images", ascending: false })
    .order("sort_order", { referencedTable: "product_images", ascending: true })
    .limit(1, { referencedTable: "product_images" })
    .range(offset, offset + PAGE_SIZE - 1);

  const [results, categories, brands] = await Promise.all([
    query,
    supabase.from("categories").select("id,name").order("name"),
    supabase.from("brands").select("id,name").order("name"),
  ]);
  const products = (results.data ?? []) as unknown as AdminProductRow[];
  const count = results.count;
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  if (!results.error && count !== null && filters.page > pages) redirect(productFilterHref(filters,pages));
  const notices = [
    params.created && "Създаден продукт: " + params.created,
    params.updated && "Обновен продукт: " + params.updated,
    params.priceUpdated && "Цената е запазена: " + params.priceUpdated,
    params.published && "Публикуван продукт: " + params.published,
    params.hidden && "Скрит продукт: " + params.hidden,
    params.deleted && "Изтрит продукт: " + params.deleted,
    params.imageUploaded && "Снимката е качена.",
    params.imageDeleted && "Снимката е премахната.",
  ].filter(Boolean);
  return (
    <AdminShell activePage="products" title="Продукти" description="Управлявай каталога, цените и снимките." userEmail={user.email} displayName={adminProfile.displayName}>
      <div className="admin-workbar">
        <div><h2>Продуктов каталог</h2><p>{count === null ? "Броят не е наличен" : count.toLocaleString("bg-BG") + " резултата"}</p></div>
        <div className="admin-actions"><Link href="/admin/products/readiness" className="admin-btn">Проверка на каталога</Link><Link href="/admin/products/new" className="admin-btn primary">+ Добави продукт</Link></div>
      </div>
      {notices.map((notice,i) => <p role="status" key={i} className="admin-notice">{notice}</p>)}
      {params.storageWarning && <p role="alert" className="admin-warning">Част от файловете в Storage не бяха премахнати автоматично.</p>}
      {params.error && <p role="alert" className="admin-warning">{params.error}</p>}
      {(categories.error || brands.error) && <p role="alert" className="admin-warning">Не всички филтри са заредени. Опитай да опресниш страницата.</p>}
      <form method="get" action="/admin/products" className="admin-filter-panel">
        <label className="admin-search-field">Търсене<input type="search" name="q" defaultValue={filters.q} maxLength={120} placeholder="Име, модел или SKU" /></label>
        <label>Категория<select name="category" defaultValue={filters.category}><option value="">Всички</option>{(categories.data ?? []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Марка<select name="brand" defaultValue={filters.brand}><option value="">Всички</option>{(brands.data ?? []).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <label>Статус<select name="status" defaultValue={filters.status}><option value="all">Всички</option><option value="published">Публикувани</option><option value="hidden">Скрити</option><option value="featured">Избрани</option><option value="available">Налични</option><option value="on_request">По заявка</option><option value="out_of_stock">Изчерпани</option></select></label>
        <label>Подреждане<select name="sort" defaultValue={filters.sort}><option value="recent">Последно редактирани</option><option value="name">Име А–Я</option><option value="price-low">Цена възходящо</option><option value="price-high">Цена низходящо</option></select></label>
        <div className="admin-actions"><button type="submit" className="admin-btn primary">Търси</button><Link href="/admin/products" className="admin-btn">Изчисти</Link></div>
      </form>
      {results.error ? <p role="alert" className="admin-warning">Продуктите не можаха да се заредят. Опитай отново.</p> : products.length === 0 ? <section className="admin-empty"><h3>Няма намерени продукти</h3><p>Промени търсенето или премахни филтрите.</p><Link className="admin-btn" href="/admin/products">Всички продукти</Link></section> : (
        <section className="admin-list" aria-label="Продуктов списък">
          <div className="admin-list-caption"><span>{offset+1}–{offset+products.length}{count !== null && " от " + count.toLocaleString("bg-BG")}</span><span>Страница {filters.page} от {pages}</span></div>
          <div className="admin-product-grid admin-product-heading"><span>Продукт</span><span>Категория / марка</span><span>Цена</span><span>Статус</span><span>Действия</span></div>
          {products.map(product => {
            const image = getPrimaryImage(product.product_images);
            const imageUrl = image?.storage_path ? supabase.storage.from("product-images").getPublicUrl(image.storage_path).data.publicUrl : null;
            const base = "/admin/products/" + product.id;
            return <article className="admin-product-grid" key={product.id}>
              <div className="admin-product-identity">
                <Link href={base+"/edit"} prefetch={false} aria-label={"Редакция на "+product.name} className="admin-thumbnail">
                  {imageUrl ? <Image unoptimized src={imageUrl} alt={image?.alt_text || product.name} loading="lazy" decoding="async" width={64} height={64}/> : <span>Без снимка</span>}
                </Link>
                <div><Link href={base+"/edit"} prefetch={false} className="admin-product-name">{product.name}</Link>{product.is_featured && <span className="admin-featured"> ★</span>}<small>{product.sku || product.slug}</small><small>Редактиран: {formatDate(product.updated_at)}</small></div>
              </div>
              <div className="admin-product-meta"><strong>{getRelationName(product.brands)}</strong><small>{getRelationName(product.categories)} / {getRelationName(product.subcategories)}</small></div>
              <QuickPriceEditor id={product.id} name={product.name} price={product.price_amount} currency={product.currency} version={product.updated_at} formattedPrice={formatPrice(product.price_amount,product.currency)} filters={filters} retry={params.priceEdit===product.id}/>
              <div className="admin-product-meta"><span className={"admin-pill "+(product.is_published?"is-live":"is-hidden")}>{product.is_published?"Публикуван":"Скрит"}</span><small>{getStockLabel(product.stock_status)}</small></div>
              <div className="admin-row-actions">
                <Link href={base+"/edit"} prefetch={false} className="admin-btn primary">Редакция</Link>
                <Link href={base+"/images"} prefetch={false} className="admin-btn">Снимки</Link>
                <Link href={base+"/specs"} prefetch={false} className="admin-btn">Характеристики</Link>
                <details className="admin-more"><summary>Още</summary><div>
                  <Link prefetch={false} href={base+"/preview"} className="admin-btn">Преглед</Link>
                  <Link prefetch={false} href={base+"/next"} className="admin-btn">Готовност</Link>
                  <form action={toggleProductPublished}><input type="hidden" name="product_id" value={product.id}/><input type="hidden" name="next_published" value={product.is_published?"false":"true"}/><button type="submit" className="admin-btn">{product.is_published?"Скрий":"Публикувай"}</button></form>
                  {!product.is_published && <DeleteProductButton productId={product.id} productName={product.name}/>}
                </div></details>
              </div>
            </article>;
          })}
          <nav className="admin-pagination" aria-label="Страници на продуктите">
            {filters.page>1?<Link prefetch={false} className="admin-btn" href={productFilterHref(filters,filters.page-1)}>← Предишна</Link>:<span className="admin-btn disabled">← Предишна</span>}
            <span>{filters.page} / {pages}</span>
            {filters.page<pages?<Link prefetch={false} className="admin-btn" href={productFilterHref(filters,filters.page+1)}>Следваща →</Link>:<span className="admin-btn disabled">Следваща →</span>}
          </nav>
        </section>
      )}
    </AdminShell>
  );
}
