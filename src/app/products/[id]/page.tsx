import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import ProductImageGallery from "@/components/ProductImageGallery";
import ChatInquiryButton from "@/components/ChatInquiryButton";
import SiteHeader from "@/components/SiteHeader";
import { getPublishedProductBySlug } from "@/lib/catalog/supabaseCatalog";


type ProductPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export const dynamic = "force-dynamic";

function makeRequestLink(productName: string, productSlug: string) {
  return `/request?product=${encodeURIComponent(productName)}&productSlug=${encodeURIComponent(productSlug)}`;
}

function makeCategoryLink(category: string) {
  return `/products?category=${encodeURIComponent(category)}`;
}

function makeSubcategoryLink(category: string, subcategory: string) {
  return `/products?category=${encodeURIComponent(
    category,
  )}&subcategory=${encodeURIComponent(subcategory)}`;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getPublishedProductBySlug(id);

  if (!product) {
    return {
      title: "Продуктът не е намерен",
    };
  }

  return {
    title: product.name,
    description: `${product.name} – ${product.description} Категория: ${product.category}. Вид: ${product.subcategory}. SKY MUSIC BG, Бургас.`,
    openGraph: {
      title: `${product.name} | SKY MUSIC BG`,
      description: product.description,
      type: "website",
      images: [
        {
          url: product.image || "/sky-music-logo-dark-header.png",
          width: 1200,
          height: 630,
          alt: product.name,
        },
      ],
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await getPublishedProductBySlug(id);

  if (!product) {
    notFound();
  }

  const badges = (product.badges ?? []).filter(b => b !== product.status && b !== "По заявка");
  const specs = product.specs ?? [];
  const images = product.images.length ? product.images : product.image ? [product.image] : [];

  return <main className="storefront product-view">
    <div className="store-shell">
      <SiteHeader activePage="products"/>
      <nav className="catalog-breadcrumb" aria-label="Навигация по продуктите">
        <Link href="/">Начало</Link><span>/</span><Link href="/products">Продукти</Link><span>/</span>
        <Link href={makeCategoryLink(product.category)}>{product.category}</Link><span>/</span>
        <Link href={makeSubcategoryLink(product.category,product.subcategory)}>{product.subcategory}</Link>
      </nav>
      <div className="product-layout">
        <section className="product-gallery" aria-label="Снимки на продукта">
          {images.length?<ProductImageGallery productName={product.name} images={images} fallbackImage={product.image}/>:<div className="product-no-photo">SKY MUSIC BG</div>}
          <Link className="product-back" href={makeSubcategoryLink(product.category,product.subcategory)}>← Назад към {product.subcategory}</Link>
        </section>
        <section className="product-overview">
          <Link href={"/products?brand="+encodeURIComponent(product.brand)} className="product-brand">{product.brand}</Link>
          <h1>{product.name}</h1>
          <p className="product-kind">{product.subcategory}</p>
          <div className="product-badges">
            {product.status==="Изчерпан"&&<span className="catalog-stock unavailable">Изчерпан</span>}
            {product.status==="Наличен"&&<span className="catalog-stock">Наличен</span>}
            {badges.map(b=><span key={b}>{b}</span>)}
          </div>
          <div className="product-price">{product.price}</div>
          <div className="product-action-group">
            <ChatInquiryButton productName={product.name} className="store-btn-secondary">Запитване</ChatInquiryButton>
            <Link href={makeRequestLink(product.name,product.slug)} className="store-btn-primary">Поръчка / доставка →</Link>
          </div>
          <p className="product-confirm">След заявка ще потвърдим наличността, доставката и начина на плащане по телефона.</p>
          <div className="product-service">
            <div><strong>Доставка в България</strong><span>Еконт и Спиди</span></div>
            <div><strong>Вземане от магазина</strong><span>Бургас, ул. Георги Баев 23</span></div>
          </div>
          <nav className="product-jump" aria-label="Информация за продукта">
            {!!product.description&&<a href="#description">Описание</a>}
            {!!specs.length&&<a href="#specifications">Характеристики</a>}
            <Link href="/delivery-payment">Доставка и плащане</Link>
          </nav>
          {!!product.description&&<section id="description" className="product-description"><h2>Описание</h2><p>{product.description}</p></section>}
        </section>
      </div>
      {!!specs.length&&<section id="specifications" className="product-specifications">
        <h2>Основни характеристики</h2>
        <dl>{specs.map((spec,i)=><div key={i}><dt>{spec.label}</dt><dd>{spec.value}</dd></div>)}</dl>
      </section>}
    </div>
  </main>
}
