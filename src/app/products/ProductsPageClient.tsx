"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import ChatInquiryButton from "@/components/ChatInquiryButton";
import CatalogQuickSearch from "@/components/CatalogQuickSearch";
import SiteHeader from "@/components/SiteHeader";
import { compareCatalogPrices, priceInEuro } from "@/lib/catalog/displayPrice";
import { createCatalogMatcher, indexCatalogProduct, parseCatalogPriceParam } from "@/lib/catalog/catalogSearch";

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
const categoryBanners:Record<string,string> = {
  Клавишни:"campaign-keys.webp", Струнни:"campaign-guitars.webp", Озвучаване:"campaign-sound.webp",
  Ударни:"category-drums.webp", Духови:"category-wind.webp", Микрофони:"mic.jpg",
  Студио:"category-studio.webp", Аксесоари:"category-accessories.webp",
};
const pageSize = 24;
const productHref = (id:string) => "/products/"+encodeURIComponent(id);
const requestHref = (p:ProductsPageProduct) => "/request?"+new URLSearchParams({product:p.name,productSlug:p.id}).toString();
type FilterState = { category:string; subcategory:string; brand:string; q:string; min:string; max:string; sort:string };
function catalogHref(state:FilterState) {
  const params=new URLSearchParams();
  if(state.category)params.set("category",state.category);
  if(state.category&&state.subcategory)params.set("subcategory",state.subcategory);
  if(state.brand)params.set("brand",state.brand);
  if(state.q.trim())params.set("q",state.q.trim());
  if(state.min)params.set("min",state.min);
  if(state.max)params.set("max",state.max);
  if(state.sort!=="recommended")params.set("sort",state.sort);
  return "/products"+(params.size?"?"+params.toString():"");
}

function FilterLink({href,className,children,onSelect}:{href:string;className?:string;children:ReactNode;onSelect?:()=>void}) {
  return <Link href={href} className={className} prefetch={false} onNavigate={event=>{
    event.preventDefault();
    onSelect?.();
    window.history.pushState(null,"",href);
  }}>{children}</Link>;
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

type ResultProps={products:ProductsPageProduct[];clear:()=>void;sort:string;setSort:(v:string)=>void};
function ProductResults({products,clear,sort,setSort}:ResultProps) {
  const [page,setPage]=useState(1);
  const items=products;
  const pages=Math.max(1,Math.ceil(items.length/pageSize));
  const current=Math.min(page,pages);
  const move=(next:number)=>{
    setPage(next);
    document.getElementById("catalog-results")?.scrollIntoView({block:"start",behavior:"auto"});
  };
  return <section id="catalog-results" className="catalog-results" aria-label="Продукти">
    <div className="catalog-toolbar">
      <p aria-live="polite"><strong>{items.length}</strong> {items.length===1?"продукт":"продукта"}{items.length>pageSize&&<span className="catalog-result-range"> · {(current-1)*pageSize+1}–{Math.min(current*pageSize,items.length)}</span>}</p>
      <div className="catalog-sort">
        <label><span>Сортиране</span><select value={sort} onChange={e=>setSort(e.target.value)}><option value="recommended">Препоръчани</option><option value="low">Най-ниска цена</option><option value="high">Най-висока цена</option><option value="name">Име А–Я</option></select></label>
      </div>
    </div>
    {items.length?<div className="catalog-products">{items.slice((current-1)*pageSize,current*pageSize).map(p=><ProductCard key={p.id} product={p}/>)}</div>:<div className="catalog-empty"><h2>Няма намерени продукти</h2><p>Промени търсенето или премахни някой от филтрите.</p><button className="store-btn-secondary" onClick={clear}>Изчисти филтрите</button></div>}
    {pages>1&&<nav className="catalog-pagination" aria-label="Страници на каталога">
      <button disabled={current===1} onClick={()=>move(current-1)} aria-label="Предишна страница">←</button>
      <span>Страница {current} от {pages}</span>
      <button disabled={current===pages} onClick={()=>move(current+1)} aria-label="Следваща страница">→</button>
    </nav>}
  </section>
}

function PriceRange({min,max,onApply}:{min:string;max:string;onApply:(min:string,max:string)=>void}) {
  const [error,setError]=useState("");
  function apply(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const low=parseCatalogPriceParam(String(data.get("min")??""));
    const high=parseCatalogPriceParam(String(data.get("max")??""));
    if(low&&high&&Number(low)>Number(high)){setError("Минималната цена трябва да е по-ниска или равна на максималната.");return;}
    setError("");
    onApply(low,high);
  }
  return <form className="catalog-filter-group catalog-price-filter" onSubmit={apply}>
    <h2>Цена (€)</h2>
    <div className="catalog-price-inputs">
      <label>От<input type="number" name="min" min="0" max="999999999" step="0.01" inputMode="decimal" placeholder="0" defaultValue={min}/></label>
      <label>До<input type="number" name="max" min="0" max="999999999" step="0.01" inputMode="decimal" placeholder="Без лимит" defaultValue={max}/></label>
    </div>
    {error&&<p role="alert" className="catalog-filter-error">{error}</p>}
    <button className="store-btn-secondary" type="submit">Приложи цена</button>
  </form>;
}

function CatalogContent({catalogCategories,products,initialQuery}:{catalogCategories:ProductsPageCatalogCategory[];products:ProductsPageProduct[];initialQuery:string}) {
  const params=useSearchParams();
  const [search,setSearch]=useState(initialQuery);
  const [mobileFilters,setMobileFilters]=useState(false);
  const filterDialog=useRef<HTMLDialogElement>(null);
  const filterTrigger=useRef<HTMLButtonElement>(null);
  function openFilters() {
    filterDialog.current?.showModal();
    setMobileFilters(true);
  }
  function closeFilters() { filterDialog.current?.close(); }
  useEffect(()=>{
    if(!mobileFilters)return;
    const previous=document.body.style.overflow;
    document.body.style.overflow="hidden";
    const desktop=window.matchMedia("(min-width: 901px)");
    const onResize=()=>{if(desktop.matches)filterDialog.current?.close();};
    desktop.addEventListener("change",onResize);
    return ()=>{document.body.style.overflow=previous;desktop.removeEventListener("change",onResize);};
  },[mobileFilters]);
  const category=catalogCategories.find(c=>c.name===params.get("category"));
  const selected=category?.name??"";
  const sub=category?.subcategories.find(s=>s===params.get("subcategory"))??"";
  const banner=selected?categoryBanners[selected]:undefined;
  const allBrands=useMemo(()=>Array.from(new Set(products.map(p=>p.brand).filter(Boolean))).sort((a,b)=>a.localeCompare(b,"bg")),[products]);
  const brand=allBrands.find(b=>b===params.get("brand"))??"";
  const rawMin=parseCatalogPriceParam(params.get("min"));
  const rawMax=parseCatalogPriceParam(params.get("max"));
  const validRange=!rawMin||!rawMax||Number(rawMin)<=Number(rawMax);
  const min=validRange?rawMin:"";
  const max=validRange?rawMax:"";
  const sort=["low","high","name"].includes(params.get("sort")??"")?params.get("sort")!:"recommended";
  const state:FilterState={category:selected,subcategory:sub,brand,q:search,min,max,sort};
  const href=(patch:Partial<FilterState>={})=>catalogHref({...state,...patch});
  const update=(patch:Partial<FilterState>)=>window.history.pushState(null,"",href(patch));
  const clear=()=>{setSearch("");closeFilters();window.history.pushState(null,"","/products")};
  const indexed=useMemo(()=>products.map(product=>({product,index:indexCatalogProduct(product),price:priceInEuro(product.price)})),[products]);
  const suggestionProducts=indexed.filter(({product:p,price})=>
    (!selected||p.category===selected)&&(!sub||p.subcategory===sub)&&(!brand||p.brand===brand)&&
    (!(min||max)||(price!==null&&(!min||price>=Number(min))&&(!max||price<=Number(max))))
  ).map(row=>row.product);
  const matcher=createCatalogMatcher(search);
  const searched=indexed.flatMap(row=>{
    if((min||max)&&(row.price===null||(min&&row.price<Number(min))||(max&&row.price>Number(max))))return [];
    const score=matcher(row.index);
    return score===null?[]:[{...row,score}];
  });
  const facets=(()=>{
    const categoryCounts=new Map<string,number>(),subCounts=new Map<string,number>(),brandCounts=new Map<string,number>();
    let total=0;
    const matches=searched.filter(({product:p})=>{
      const categoryMatch=!selected||p.category===selected;
      const subMatch=!sub||p.subcategory===sub;
      const brandMatch=!brand||p.brand===brand;
      if(brandMatch){
        total++;
        categoryCounts.set(p.category,(categoryCounts.get(p.category)??0)+1);
        if(categoryMatch)subCounts.set(p.subcategory,(subCounts.get(p.subcategory)??0)+1);
      }
      if(categoryMatch&&subMatch&&p.brand)brandCounts.set(p.brand,(brandCounts.get(p.brand)??0)+1);
      return categoryMatch&&subMatch&&brandMatch;
    });
    matches.sort((a,b)=>{
      if(sort==="low"||sort==="high")return compareCatalogPrices(a.product.price,b.product.price,sort==="high");
      if(sort==="name")return a.product.name.localeCompare(b.product.name,"bg");
      return b.score-a.score||Number(!!b.product.featured)-Number(!!a.product.featured);
    });
    return {categoryCounts,subCounts,brandCounts,total,products:matches.map(row=>row.product)};
  })();
  const availableBrands=allBrands.filter(b=>facets.brandCounts.has(b)||b===brand);
  const hasFilters=!!(selected||sub||brand||search.trim()||min||max||sort!=="recommended");
  const filters=(prefix:string)=><>
    <div className="catalog-filter-group">
      <h2>Категории</h2>
      <FilterLink className={!selected?"selected":""} href={href({category:"",subcategory:""})}>Всички продукти <span className="catalog-facet-count">{facets.total}</span></FilterLink>
      {catalogCategories.map(c=><div key={c.name}>
        <FilterLink className={selected===c.name?"selected":""} href={href({category:c.name,subcategory:""})}>{c.name}<span className="catalog-facet-count">{facets.categoryCounts.get(c.name)??0}</span></FilterLink>
        {selected===c.name&&<div className="catalog-subcategories">{c.subcategories.map(s=><FilterLink className={sub===s?"selected":""} key={s} href={href({category:c.name,subcategory:s})}>{s}<span className="catalog-facet-count">{facets.subCounts.get(s)??0}</span></FilterLink>)}</div>}
      </div>)}
    </div>
    <div className="catalog-filter-group">
      <label htmlFor={prefix+"-brand"}>Марка</label>
      <select id={prefix+"-brand"} value={brand} onChange={e=>update({brand:e.target.value})}><option value="">Всички марки</option>{availableBrands.map(b=><option key={b} value={b}>{b} ({facets.brandCounts.get(b)??0})</option>)}</select>
    </div>
    <PriceRange key={min+"|"+max} min={min} max={max} onApply={(min,max)=>update({min,max})}/>
  </>;
  const chips:{label:string;patch:Partial<FilterState>}[]=[];
  if(selected)chips.push({label:selected,patch:{category:"",subcategory:""}});
  if(sub)chips.push({label:sub,patch:{subcategory:""}});
  if(brand)chips.push({label:brand,patch:{brand:""}});
  if(search.trim())chips.push({label:`„${search.trim()}“`,patch:{q:""}});
  if(min||max)chips.push({label:min&&max?`${min}–${max} €`:min?`От ${min} €`:`До ${max} €`,patch:{min:"",max:""}});
  return <main className="storefront catalog-view">
    <SiteHeader activePage="products" categories={catalogCategories} searchProducts={products}/>
    <div className="store-shell">
      <nav className="catalog-breadcrumb" aria-label="Навигация по каталога">
        <Link href="/">Начало</Link><span>/</span><FilterLink href="/products" onSelect={()=>setSearch("")}>Продукти</FilterLink>
        {selected&&<><span>/</span><FilterLink href={href({subcategory:""})}>{selected}</FilterLink></>}
        {sub&&<><span>/</span><span>{sub}</span></>}
      </nav>
      {selected?<section className="catalog-category-banner" aria-labelledby="catalog-category-title">
        {banner&&<div className="catalog-category-banner-image"><Image src={"/redesign/"+banner} alt="" fill sizes="(max-width:640px) 72vw,(max-width:1500px) 64vw,900px" loading="eager"/></div>}
        <h1 id="catalog-category-title">{sub||selected}</h1>
      </section>:<section className="catalog-intro">
        <h1>Музикални инструменти</h1>
        <p>Инструменти, озвучаване, студийно оборудване и аксесоари.</p>
      </section>}
      {!selected&&!search&&<nav className="catalog-category-tiles" aria-label="Основни категории">{catalogCategories.map(c=><FilterLink href={href({category:c.name,subcategory:""})} key={c.name}>{categoryImages[c.name]&&<Image src={"/categories/"+categoryImages[c.name]+".webp"} alt="" width={180} height={105}/>}<span>{c.name}</span></FilterLink>)}</nav>}
      <div className="catalog-search-row">
        <CatalogQuickSearch products={suggestionProducts} className="catalog-search-form" inputId="catalog-search" labelClassName="sr-only" buttonClassName="store-btn-primary" placeholder="Търси продукт, модел или марка" value={search} onChange={setSearch} onSubmit={q=>update({q})} showDestinations={!selected&&!brand&&!min&&!max} required={false}/>
        <button ref={filterTrigger} type="button" className="store-btn-secondary catalog-mobile-toggle" aria-expanded={mobileFilters} aria-haspopup="dialog" aria-controls="catalog-mobile-filters" onClick={openFilters}>Категории и филтри <span aria-hidden="true">☷</span></button>
        {hasFilters&&<button className="catalog-clear" onClick={clear}>Изчисти всичко</button>}
      </div>
      {!!chips.length&&<div className="catalog-active" aria-label="Активни филтри">{chips.map(({label,patch})=><button type="button" key={JSON.stringify(patch)} onClick={()=>{if(patch.q==="")setSearch("");update(patch)}} aria-label={`Премахни филтър ${label}`}>{label}<span aria-hidden="true">×</span></button>)}</div>}
      <div className="catalog-layout">
        <aside className="catalog-sidebar" aria-label="Филтри">{filters("catalog-desktop")}</aside>
        <dialog ref={filterDialog} id="catalog-mobile-filters" className="catalog-filter-dialog" aria-labelledby="catalog-mobile-filter-title" onClose={()=>{setMobileFilters(false);filterTrigger.current?.focus({preventScroll:true});}}>
          <div className="catalog-filter-sheet">
            <header><h2 id="catalog-mobile-filter-title">Категории и филтри</h2><button type="button" onClick={closeFilters} aria-label="Затвори филтрите">×</button></header>
            <div className="catalog-filter-sheet-body">{mobileFilters&&filters("catalog-mobile")}</div>
            <footer>
              {hasFilters&&<button type="button" className="store-btn-secondary" onClick={clear}>Изчисти</button>}
              <button type="button" className="store-btn-primary" onClick={()=>{closeFilters();document.getElementById("catalog-results")?.scrollIntoView({block:"start"});}}>Покажи {facets.products.length} {facets.products.length===1?"продукт":"продукта"}</button>
            </footer>
          </div>
        </dialog>
        <ProductResults key={JSON.stringify([selected,sub,brand,search,min,max,sort])} products={facets.products} clear={clear} sort={sort} setSort={sort=>update({sort})}/>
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
