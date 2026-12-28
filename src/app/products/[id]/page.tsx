import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import ProductImageGallery from "@/components/ProductImageGallery";
import ChatInquiryButton from "@/components/ChatInquiryButton";
import SiteHeader from "@/components/SiteHeader";
import { getPublishedProductBySlug, getRelatedPublishedProducts, getComplementaryPublishedProducts } from "@/lib/catalog/supabaseCatalog";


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

  const [related, accessories] = await Promise.all([
    getRelatedPublishedProducts(product).catch(() => []),
    getComplementaryPublishedProducts(product).catch(() => []),
  ]);
  const priceParts = product.price.split(" / ");
  const badges = (product.badges ?? []).filter(b => b !== product.status && b !== "По заявка");
  const specs = product.specs ?? [];
  const images = product.images.length ? product.images : product.image ? [product.image] : [];

  return <main className="storefront product-view">
    <SiteHeader activePage="products"/>
    <div className="store-shell">
      <nav className="catalog-breadcrumb" aria-label="Навигация по продуктите">
        <Link href="/">Начало</Link><span>/</span><Link href="/products">Продукти</Link><span>/</span>
        <Link href={makeCategoryLink(product.category)}>{product.category}</Link><span>/</span>
        <Link href={makeSubcategoryLink(product.category,product.subcategory)}>{product.subcategory}</Link>
      </nav>
      <div className="product-layout">
        <section className="product-overview product-summary">
          {!!product.brand&&<Link href={"/products?brand="+encodeURIComponent(product.brand)} className="product-brand">{product.brand}</Link>}
          <h1>{product.name}</h1>
          <p className="product-kind">{product.subcategory}</p>
          <div className="product-badges">
            {product.status==="Изчерпан"&&<span className="catalog-stock unavailable">Изчерпан</span>}
            {product.status==="Наличен"&&<span className="catalog-stock">Наличен</span>}
            {badges.map(b=><span key={b}>{b}</span>)}
          </div>
          <div className="product-price"><span>{priceParts[0]}</span>{priceParts.length>1&&<small> / {priceParts.slice(1).join(" / ")}</small>}</div>
        </section>
        <section className="product-gallery" aria-label="Снимки на продукта">
          {images.length?<ProductImageGallery key={product.slug} productName={product.name} images={images} fallbackImage={product.image}/>:<div className="product-no-photo">SKY MUSIC BG</div>}
          <Link className="product-back" href={makeSubcategoryLink(product.category,product.subcategory)}>← Назад към {product.subcategory}</Link>
        </section>
        <section className="product-overview product-purchase">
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
            {!!accessories.length&&<a href="#accessories">Аксесоари</a>}
            <Link href="/delivery-payment">Доставка и плащане</Link>
          </nav>
        </section>
      </div>
      {(!!product.description||!!specs.length)&&<div className="product-details">
        {!!product.description&&<section id="description" className="product-description"><h2>Описание</h2><p>{product.description}</p></section>}
        {!!specs.length&&<section id="specifications" className="product-specifications">
          <h2>Основни характеристики</h2>
          <dl>{specs.map((spec,i)=><div key={i}><dt>{spec.label}</dt><dd>{spec.value}</dd></div>)}</dl>
        </section>}
      </div>}
      {!!accessories.length&&<section id="accessories" className="product-related product-accessories" aria-labelledby="accessories-heading">
        <div className="product-accessories-heading">
          <h2 id="accessories-heading">Допълни комплекта</h2>
          <p>Още предложения за този тип инструмент. Провери размера, свързването и съвместимостта преди поръчка.</p>
        </div>
        <div className="store-grid">
          {accessories.map(item=><Link className="store-product" key={item.slug} href={"/products/"+encodeURIComponent(item.slug)} prefetch={false}>
            <div className="store-product-image">{item.image&&<Image src={item.image} alt={item.name} fill sizes="(max-width: 640px) 45vw, (max-width: 980px) 30vw, 23vw"/>}</div>
            <p>{item.subcategory}</p><h3>{item.name}</h3><div className="store-price">{item.price}</div>
          </Link>)}
        </div>
      </section>}
      {!!related.length&&<section className="product-related">
        <div className="store-heading"><h2>Подобни продукти</h2><Link href={makeSubcategoryLink(product.category,product.subcategory)}>Всички в {product.subcategory} →</Link></div>
        <div className="store-grid">
          {related.map(item=><Link className="store-product" key={item.slug} href={"/products/"+encodeURIComponent(item.slug)} prefetch={false}>
            <div className="store-product-image">{item.image?<Image src={item.image} alt={item.name} fill sizes="(max-width: 640px) 45vw, (max-width: 980px) 30vw, 23vw"/>:<span>SKY MUSIC BG</span>}</div>
            {!!item.brand&&<p>{item.brand}</p>}<h3>{item.name}</h3><div className="store-price">{item.price}</div>
          </Link>)}
        </div>
      </section>}
    </div>
  </main>
}
