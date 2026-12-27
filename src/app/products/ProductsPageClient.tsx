"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ChatInquiryButton from "@/components/ChatInquiryButton";
import SiteHeader from "@/components/SiteHeader";
import { compareCatalogPrices, priceInEuro } from "@/lib/catalog/displayPrice";

export type ProductsPageCatalogCategory = { name: string; subcategories: string[] };
export type ProductsPageProduct = {
  id: string; name: string; brand: string; category: string; subcategory: string;
  price: string; status: string; description: string; imageLabel?: string; image?: string;
  images?: string[]; badges?: string[]; specs?: {label:string;value:string}[]; featured?: boolean;
};
export type ProductsPageClientProps = {
  catalogCategories: ProductsPageCatalogCategory[];
  categories: string[];
  products: ProductsPageProduct[];
};

const categoryImages:Record<string,string> = {
  Клавишни:"keyboards", Струнни:"strings", Озвучаване:"sound", Ударни:"drums",
  Духови:"wind", Микрофони:"microphones", Студио:"studio", Аксесоари:"accessories",
};
const pageSize = 24;
const productHref = (id:string) => "/products/"+encodeURIComponent(id);
const requestHref = (p:ProductsPageProduct) => "/request?"+new URLSearchParams({product:p.name,productSlug:p.id}).toString();
function catalogHref(category:string,subcategory:string,brand:string,search:string) {
  const params=new URLSearchParams();
  if(category)params.set("category",category);
  if(category&&subcategory)params.set("subcategory",subcategory);
  if(brand)params.set("brand",brand);
  if(search.trim())params.set("q",search.trim());
  return "/products"+(params.size?"?"+params.toString():"");
}

function ProductCard({product:p}:{product:ProductsPageProduct}) {
  const badges=(p.badges??[]).filter(b=>b!==p.status&&b!=="По заявка").slice(0,2);
  return <article className="catalog-card">
    <Link href={productHref(p.id)} className="catalog-photo" aria-label={p.name}>
      {p.image?<Image src={p.image} alt={p.name} fill sizes="(max-width:640px) 45vw,(max-width:1100px) 32vw,260px"/>:<div className="catalog-placeholder">SKY MUSIC BG</div>}
      {p.status==="Изчерпан"&&<span className="catalog-stock unavailable">Изчерпан</span>}
      {p.status==="Наличен"&&<span className="catalog-stock">Наличен</span>}
    </Link>
    <div className="catalog-card-body">
      <Link href={productHref(p.id)} className="catalog-card-name">
        <p>{p.brand}</p><h2>{p.name}</h2><small>{p.subcategory}</small>
      </Link>
      {!!badges.length&&<div className="catalog-badges">{badges.map(b=><span key={b}>{b}</span>)}</div>}
      <p className="catalog-price">{p.price}</p>
      <div className="catalog-actions">
        <ChatInquiryButton productName={p.name} className="store-btn-secondary">Запитване</ChatInquiryButton>
        <Link href={requestHref(p)} className="store-btn-primary">Поръчка / доставка</Link>
      </div>
    </div>
  </article>
}

type ResultProps={products:ProductsPageProduct[];clear:()=>void;sort:string;setSort:(v:string)=>void;budget:string;setBudget:(v:string)=>void};
function ProductResults({products,clear,sort,setSort,budget,setBudget}:ResultProps) {
  const [page,setPage]=useState(1);
  const items=useMemo(()=>{
    const list=products.filter(p=>{const amount=priceInEuro(p.price);return !budget||(amount!==null&&amount<=Number(budget))});
    if(sort==="low"||sort==="high")return [...list].sort((a,b)=>compareCatalogPrices(a.price,b.price,sort==="high"));
    if(sort==="name")return [...list].sort((a,b)=>a.name.localeCompare(b.name,"bg"));
    return [...list].sort((a,b)=>Number(!!b.featured)-Number(!!a.featured));
  },[products,budget,sort]);
  const pages=Math.max(1,Math.ceil(items.length/pageSize));
  const current=Math.min(page,pages);
  const move=(next:number)=>{
    setPage(next);
    document.getElementById("catalog-results")?.scrollIntoView({block:"start",behavior:"auto"});
  };
  return <section id="catalog-results" className="catalog-results" aria-label="Продукти">
    <div className="catalog-toolbar">
      <p aria-live="polite"><strong>{items.length}</strong> {items.length===1?"продукт":"продукта"}</p>
      <div className="catalog-sort">
        <label><span>Бюджет</span><select value={budget} onChange={e=>{setBudget(e.target.value);setPage(1)}}><option value="">Всички цени</option>{[50,100,150,250,500,1000,2000].map(v=><option key={v} value={v}>До {v} €</option>)}</select></label>
        <label><span>Сортиране</span><select value={sort} onChange={e=>{setSort(e.target.value);setPage(1)}}><option value="recommended">Препоръчани</option><option value="low">Най-ниска цена</option><option value="high">Най-висока цена</option><option value="name">Име А–Я</option></select></label>
      </div>
    </div>
    {items.length?<div className="catalog-products">{items.slice((current-1)*pageSize,current*pageSize).map(p=><ProductCard key={p.id} product={p}/>)}</div>:<div className="catalog-empty"><h2>Няма намерени продукти</h2><p>Промени търсенето или избери друга категория.</p><button className="store-btn-secondary" onClick={()=>{setBudget("");setSort("recommended");setPage(1);clear()}}>Изчисти филтрите</button></div>}
    {pages>1&&<nav className="catalog-pagination" aria-label="Страници на каталога">
      <button disabled={current===1} onClick={()=>move(current-1)} aria-label="Предишна страница">←</button>
      <span>Страница {current} от {pages}</span>
      <button disabled={current===pages} onClick={()=>move(current+1)} aria-label="Следваща страница">→</button>
    </nav>}
  </section>
}

function CatalogContent({catalogCategories,products,initialQuery}:{catalogCategories:ProductsPageCatalogCategory[];products:ProductsPageProduct[];initialQuery:string}) {
  const router=useRouter();
  const params=useSearchParams();
  const [search,setSearch]=useState(initialQuery);
  const [mobileFilters,setMobileFilters]=useState(false);
  const [sort,setSort]=useState("recommended");
  const [budget,setBudget]=useState("");
  const category=catalogCategories.find(c=>c.name===params.get("category"));
  const selected=category?.name??"";
  const sub=category?.subcategories.find(s=>s===params.get("subcategory"))??"";
  const allBrands=useMemo(()=>Array.from(new Set(products.map(p=>p.brand).filter(Boolean))).sort((a,b)=>a.localeCompare(b,"bg")),[products]);
  const brand=allBrands.find(b=>b===params.get("brand"))??"";
  const filtered=(()=>{
    const tokens=search.toLocaleLowerCase("bg").trim().split(/\s+/).filter(Boolean);
    return products.filter(p=>{
      if(selected&&p.category!==selected||sub&&p.subcategory!==sub||brand&&p.brand!==brand)return false;
      const haystack=[p.name,p.brand,p.category,p.subcategory,p.description,...(p.specs??[]).map(s=>s.label+" "+s.value)].join(" ").toLocaleLowerCase("bg");
      return tokens.every(t=>haystack.includes(t));
    });
  })();
  const select=(c:string,s:string,b:string)=>router.replace(catalogHref(c,s,b,search),{scroll:false});
  const clear=()=>{setSearch("");setMobileFilters(false);setSort("recommended");setBudget("");router.replace("/products",{scroll:false})};
  const filters=<>
    <div className="catalog-filter-group">
      <h2>Категории</h2>
      <Link className={!selected?"selected":""} href={catalogHref("","",brand,search)}>Всички продукти</Link>
      {catalogCategories.map(c=><div key={c.name}>
        <Link className={selected===c.name?"selected":""} href={catalogHref(c.name,"",brand,search)}>{c.name}<span aria-hidden>{selected===c.name?"−":"+"}</span></Link>
        {selected===c.name&&<div className="catalog-subcategories">{c.subcategories.map(s=><Link className={sub===s?"selected":""} key={s} href={catalogHref(c.name,s,brand,search)}>{s}</Link>)}</div>}
      </div>)}
    </div>
    <div className="catalog-filter-group">
      <label htmlFor="catalog-brand">Марка</label>
      <select id="catalog-brand" value={brand} onChange={e=>select(selected,sub,e.target.value)}><option value="">Всички марки</option>{allBrands.map(b=><option key={b}>{b}</option>)}</select>
    </div>
  </>;
  return <main className="storefront catalog-view">
    <div className="store-shell">
      <SiteHeader activePage="products" categories={catalogCategories}/>
      <nav className="catalog-breadcrumb" aria-label="Навигация по каталога">
        <Link href="/">Начало</Link><span>/</span><Link href="/products">Продукти</Link>
        {selected&&<><span>/</span><Link href={catalogHref(selected,"",brand,search)}>{selected}</Link></>}
        {sub&&<><span>/</span><span>{sub}</span></>}
      </nav>
      <section className="catalog-intro">
        <h1>{sub||selected||"Музикални инструменти"}</h1>
        <p>{sub||selected?"Разгледай продуктите и намери подходящия за теб модел.":"Инструменти, озвучаване, студийно оборудване и аксесоари."}</p>
      </section>
      {!selected&&!search&&<nav className="catalog-category-tiles" aria-label="Основни категории">{catalogCategories.map(c=><Link href={catalogHref(c.name,"",brand,search)} key={c.name}>{categoryImages[c.name]&&<Image src={"/categories/"+categoryImages[c.name]+".webp"} alt="" width={180} height={105}/>}<span>{c.name}</span></Link>)}</nav>}
      {!!category?.subcategories.length&&<nav className="catalog-category-pills" aria-label="Подкатегории">
        <Link className={!sub?"selected":""} href={catalogHref(selected,"",brand,search)}>Всички</Link>
        {category.subcategories.map(s=><Link key={s} className={sub===s?"selected":""} href={catalogHref(selected,s,brand,search)}>{s}</Link>)}
      </nav>}
      <div className="catalog-search-row">
        <label htmlFor="catalog-search" className="sr-only">Търсене в каталога</label>
        <input id="catalog-search" type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Търси продукт, модел или марка"/>
        <button className="store-btn-secondary catalog-mobile-toggle" aria-expanded={mobileFilters} aria-controls="catalog-mobile-filters" onClick={()=>setMobileFilters(x=>!x)}>Филтри {mobileFilters?"−":"+"}</button>
        {(selected||sub||brand||search)&&<button className="catalog-clear" onClick={clear}>Изчисти</button>}
      </div>
      {(brand||search)&&<div className="catalog-active">{brand&&<span>{brand}</span>}{search.trim()&&<span>„{search.trim()}“</span>}</div>}
      <div className="catalog-layout">
        <aside className={"catalog-sidebar"+(mobileFilters?" is-open":"")} id="catalog-mobile-filters" aria-label="Филтри">{filters}</aside>
        <ProductResults key={JSON.stringify([selected,sub,brand,search])} products={filtered} clear={clear} sort={sort} setSort={setSort} budget={budget} setBudget={setBudget}/>
      </div>
    </div>
  </main>
}

function CatalogWithQuery(props:ProductsPageClientProps) {
  const q=useSearchParams().get("q")??"";
  return <CatalogContent key={q} {...props} initialQuery={q}/>;
}
export default function ProductsPageClient(props:ProductsPageClientProps) {
  return <Suspense fallback={<main className="storefront"><div className="store-shell">Зареждане на каталога…</div></main>}><CatalogWithQuery {...props}/></Suspense>
}
