"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import BrandGrid from "@/components/BrandGrid";
import BrandMarquee from "@/components/BrandMarquee";
import { brandLogoIndex, brandLogoStyle } from "@/data/brandLogos";
import type { CatalogProduct, CatalogCategory } from "@/lib/catalog/supabaseCatalog";

const departments = [
  ["Клавишни", "keyboards"], ["Струнни", "strings"], ["Озвучаване", "sound"],
  ["Ударни", "drums"], ["Духови", "wind"], ["Микрофони", "microphones"],
  ["Студио", "studio"], ["Аксесоари", "accessories"],
];
const slides = [
  { image:"campaign-guitars.webp", title:"Акустични китари", subtitle:"Открий своя звук.", category:"Струнни", link:"Разгледай китарите", dark:true, campaign:true },
  { image:"campaign-keys.webp", title:"Пиана и синтезатори", subtitle:"От първия акорд до голямата сцена.", category:"Клавишни", link:"Виж клавишните", dark:true, campaign:true },
  { image:"mic.jpg", title:"Микрофони за запис", subtitle:"Всеки детайл има значение.", category:"Микрофони", link:"Виж микрофоните", dark:true, campaign:false },
  { image:"campaign-sound.webp", title:"Професионално озвучаване", subtitle:"Силен, чист звук за всяка сцена.", category:"Озвучаване", link:"Виж озвучаването", dark:true, campaign:true },
];
const categoryLink = (name:string, sub?:string) => "/products?" + new URLSearchParams({category:name,...(sub?{subcategory:sub}:{})}).toString();

export default function Storefront({products,campaigns,categories,brands}:{products:CatalogProduct[],campaigns:CatalogProduct[],categories:CatalogCategory[],brands:string[]}) {
  const [active,setActive] = useState(0);
  const [paused,setPaused] = useState(false);
  const [hovering,setHovering] = useState(false);
  useEffect(()=>{
    if (paused || hovering || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id=window.setInterval(()=>setActive(n=>(n+1)%slides.length),6500);
    return ()=>window.clearInterval(id);
  },[paused,hovering,active]);

  const featured=products;
  return <main className="storefront">
    <SiteHeader categories={categories.length?categories:undefined}/>
    <div className="store-shell store-shell-top">
      <form className="store-search" action="/products" role="search">
        <label htmlFor="store-query">Търси в каталога</label>
        <input id="store-query" name="q" type="search" placeholder="Инструмент, модел или марка" required maxLength={120}/>
        <button type="submit">Търси</button>
      </form>
      <nav className="store-departments" aria-label="Категории">
        {departments.map(([name])=><div key={name} className="store-department">
          <Link href={categoryLink(name)}>{name}</Link>
          {!!categories.find(c=>c.name===name)?.subcategories.length && <div className="store-submenu">
            <Link href={categoryLink(name)}>Всички в {name}</Link>
            {categories.find(c=>c.name===name)?.subcategories.map(sub=><Link key={sub} href={categoryLink(name,sub)}>{sub}</Link>)}
          </div>}
        </div>)}
      </nav>
    </div>
    <section className="store-hero" aria-label="Разгледай категориите" onMouseEnter={()=>setHovering(true)} onMouseLeave={()=>setHovering(false)} onFocus={()=>setHovering(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setHovering(false)}}>
      {slides.map((slide,i)=><div key={slide.image} className={"store-slide"+(slide.dark?" dark":"")+(slide.campaign?" campaign":"")+(i===active?" current":"")} aria-hidden={i!==active} inert={i!==active}>
        <Image src={"/redesign/"+slide.image} fill sizes="100vw" alt="" priority={i===0} className="store-hero-image"/>
        <div className="store-slide-copy">
          <p>{slide.subtitle}</p>
          {i===0?<h1>{slide.title}</h1>:<h2>{slide.title}</h2>}
          <Link href={categoryLink(slide.category)}>{slide.link} <span aria-hidden>→</span></Link>
        </div>
      </div>)}
      <div className="store-slide-controls">
        {slides.map((s,i)=><button type="button" key={s.image} aria-label={s.title} aria-pressed={i===active} onClick={()=>setActive(i)}><span/></button>)}
        <button type="button" onClick={()=>setPaused(v=>!v)} aria-label={paused?"Пусни слайдовете":"Спри слайдовете"}>{paused?"▶":"Ⅱ"}</button>
      </div>
    </section>
    <BrandMarquee brands={brands}/>
    <div className="store-shell">
      <section className="store-categories" aria-label="Разгледай категории">
        {departments.map(([name,file])=><Link key={name} href={categoryLink(name)}><Image src={"/categories/"+file+".webp"} alt="" width={300} height={180}/><span>{name}</span></Link>)}
      </section>
      <section className="store-selection">
        <div className="store-heading"><h2>Избрани продукти</h2><Link href="/products">Целият каталог →</Link></div>
        {featured.length?<div className="store-grid">
          {featured.map(p=><Link key={p.id} href={"/products/"+encodeURIComponent(p.id)} className="store-product">
            <div className="store-product-image">{p.image?<Image src={p.image} alt={p.name} fill sizes="(max-width: 680px) 46vw, (max-width: 1000px) 33vw, 24vw"/>:<span>SKY MUSIC BG</span>}</div>
            <p>{p.brand}</p><h3>{p.name}</h3>
            <div className="store-price">{p.price}</div>
          </Link>)}
        </div>:<p className="store-empty">Разгледай категориите или се свържи с нас за актуалните предложения.</p>}
      </section>
      {!!campaigns.length&&<section className="store-campaigns" aria-label="Препоръчани предложения">
        {campaigns.map(p=>{
          const logoIndex=brandLogoIndex.get(p.brand.toLowerCase());
          return <Link key={p.id} href={"/products/"+encodeURIComponent(p.id)} className="store-campaign">
            <div className="store-campaign-copy">
              <p className="store-campaign-category">{p.subcategory||p.category}</p>
              <h2>{p.name}</h2>
              <p className="store-campaign-price">{p.price}</p>
              <span className="store-campaign-cta">Виж продукта</span>
            </div>
            <div className="store-campaign-visual">
              {logoIndex!==undefined?<span className="store-brand-logo" aria-label={p.brand} role="img" style={brandLogoStyle(logoIndex)}/>:<span className="store-campaign-brand">{p.brand}</span>}
              <div className="store-campaign-photo"><Image src={p.image!} fill sizes="(max-width:760px) 46vw, 23vw" alt=""/></div>
            </div>
          </Link>
        })}
      </section>}
      <BrandGrid brands={brands}/>
    </div>
  </main>
}
