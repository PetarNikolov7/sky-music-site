import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdminShell from "@/app/admin/components/AdminShell";
import { requireAdmin } from "@/app/admin/lib/requireAdmin";
import ProductWorkspaceNav from "../../ProductWorkspaceNav";
import ImageUploadForm from "./ImageUploadForm";
import { saveImageOrder, setPrimaryProductImage } from "./actions";
import ImageDeleteForm from "./ImageDeleteForm";

export const metadata: Metadata = {
  title: "Admin продуктови снимки",
  robots: {
    index: false,
    follow: false,
  },
};

type ProductImagesPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    uploaded?: string;
    created?: string;
    orderUpdated?: string;
    primaryUpdated?: string;
    deleted?: string;
    error?: string;
  }>;
};

type RelationName = { name: string | null } | { name: string | null }[] | null;

type ProductImage = {
  id: string;
  storage_bucket: string | null;
  storage_path: string | null;
  alt_text: string | null;
  sort_order: number | null;
  is_primary: boolean | null;
  created_at: string | null;
};

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  is_published: boolean | null;
  brands: RelationName;
  categories: RelationName;
  subcategories: RelationName;
  product_images: ProductImage[] | null;
};

function getRelationName(value: RelationName) {
  if (Array.isArray(value)) {
    return value[0]?.name ?? "—";
  }

  return value?.name ?? "—";
}

export default async function ProductImagesPage({
  params,
  searchParams,
}: ProductImagesPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const { supabase, user, adminProfile } = await requireAdmin();

  const { data, error } = await supabase
    .from("products")
    .select(
      `
        id,
        name,
        slug,
        is_published,
        brands(name),
        categories(name),
        subcategories(name),
        product_images(id, storage_bucket, storage_path, alt_text, sort_order, is_primary, created_at)
      `,
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    notFound();
  }

  const product = data as unknown as ProductRow;
  const images = [...(product.product_images ?? [])].sort((first, second) => {
    const firstOrder = first.sort_order ?? 0;
    const secondOrder = second.sort_order ?? 0;

    if (firstOrder !== secondOrder) {
      return firstOrder - secondOrder;
    }

    return (first.created_at ?? "").localeCompare(second.created_at ?? "");
  });

  // The storefront always displays the primary image first.
  images.sort((a,b)=>Number(!!b.is_primary)-Number(!!a.is_primary));
  return (
    <AdminShell activePage="products" title="Продуктови снимки" userEmail={user.email} displayName={adminProfile.displayName}>
      <ProductWorkspaceNav productId={product.id} active="images"/>
      <div className="admin-workbar"><div><h2>{product.name}</h2><p>{getRelationName(product.brands)} · {getRelationName(product.categories)} · {getRelationName(product.subcategories)}</p></div>
        <div className="admin-actions">{product.is_published&&<Link href={"/products/"+encodeURIComponent(product.slug)} target="_blank" rel="noopener noreferrer" className="admin-btn">В магазина ↗</Link>}</div>
      </div>
      {query.created&&<p role="status" className="admin-notice">Продуктът е създаден като скрит. Добави снимки и характеристики, преди да го публикуваш.</p>}
      {query.error&&<p role="alert" className="admin-warning">{query.error}</p>}
      {query.primaryUpdated&&<p role="status" className="admin-notice">Основната снимка е обновена.</p>}
      {query.orderUpdated&&<p role="status" className="admin-notice">Редът е запазен.</p>}
      {query.deleted&&<p role="status" className="admin-notice">Снимката е премахната.</p>}
      <div className="admin-image-layout">
        <ImageUploadForm productId={product.id} productName={product.name}/>
        <section className="admin-panel">
          <div className="admin-panel-heading"><h2>Галерия</h2><span className="admin-muted">{images.length} снимки</span></div>
          <p className="admin-muted admin-gallery-note">Основната снимка се показва първа. За останалите по-малкото число означава по-предна позиция.{product.is_published?" Последната снимка е защитена.":""}</p>
          {!images.length?<div className="admin-empty">Все още няма снимки.</div>:<div className="admin-gallery-grid">{images.map((image,index)=>{
            const url=image.storage_path?supabase.storage.from("product-images").getPublicUrl(image.storage_path).data.publicUrl:null;
            const canDelete=!(product.is_published&&images.length===1)&&!(image.is_primary&&images.length>1);
            return <article className="admin-gallery-card" key={image.id}>
              <div className="admin-gallery-photo">
                {url?<a href={url} target="_blank" rel="noopener noreferrer" aria-label={"Преглед на снимка "+(index+1)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={image.alt_text||product.name}/>
                </a>:<span>Липсва файл</span>}
                {image.is_primary&&<span className="admin-pill is-live">Основна</span>}
              </div>
              <div className="admin-gallery-body">
                <p title={image.alt_text||product.name}>{image.alt_text||product.name}</p>
                {!image.is_primary&&<form action={setPrimaryProductImage.bind(null,product.id,image.id)}><button type="submit" className="admin-btn">Направи основна</button></form>}
                <form action={saveImageOrder.bind(null,product.id,image.id)} className="admin-gallery-order"><label>Ред<input name="order" type="number" min={0} max={1000000} defaultValue={image.sort_order??0} required/></label><input name="previous" type="hidden" value={image.sort_order??0}/><button type="submit" className="admin-btn">Запази</button></form>
                {canDelete?<ImageDeleteForm productId={product.id} imageId={image.id}/>:<small className="admin-muted">{image.is_primary&&images.length>1?"Избери друга основна, за да изтриеш.":"Последна снимка — защитена."}</small>}
              </div>
            </article>;
          })}</div>}
        </section>
      </div>
    </AdminShell>
  );
}
