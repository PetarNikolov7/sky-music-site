"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import type { CatalogProduct, CatalogCategory } from "@/lib/catalog/supabaseCatalog";

const departments = [
  ["Клавишни", "keyboards"], ["Струнни", "strings"], ["Озвучаване", "sound"],
  ["Ударни", "drums"], ["Духови", "wind"], ["Микрофони", "microphones"],
  ["Студио", "studio"], ["Аксесоари", "accessories"],
];
const slides = [
  { image:"hero", title:"Акустични китари", subtitle:"Открий своя звук.", category:"Струнни", link:"Разгледай китарите", dark:false },
  { image:"keys", title:"Пиана и синтезатори", subtitle:"От първия акорд до голямата сцена.", category:"Клавишни", link:"Виж клавишните", dark:false },
  { image:"mic", title:"Микрофони за запис", subtitle:"Всеки детайл има значение.", category:"Микрофони", link:"Виж микрофоните", dark:true },
  { image:"bundle", title:"Китари и аксесоари", subtitle:"Подготви се за следващата репетиция.", category:"Струнни", link:"Разгледай каталога", dark:false },
];
const categoryLink = (name:string, sub?:string) => "/products?" + new URLSearchParams({category:name,...(sub?{subcategory:sub}:{})}).toString();

export default function Storefront({products,categories}:{products:CatalogProduct[],categories:CatalogCategory[]}) {
  const [active,setActive] = useState(0);
  const [paused,setPaused] = useState(false);
  const [hovering,setHovering] = useState(false);
  useEffect(()=>{
    if (paused || hovering || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id=window.setInterval(()=>setActive(n=>(n+1)%slides.length),6500);
    return ()=>window.clearInterval(id);
  },[paused,hovering,active]);

  const featured=[...products.filter(p=>p.featured),...products.filter(p=>!p.featured)].slice(0,8);
  const brands=Array.from(new Set(products.map(p=>p.brand).filter(Boolean))).sort((a,b)=>a.localeCompare(b,"bg"));
  return <main className="storefront">
    <div className="store-shell">
      <SiteHeader categories={categories.length?categories:undefined}/>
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
      <section className="store-hero" aria-label="Разгледай категориите" onMouseEnter={()=>setHovering(true)} onMouseLeave={()=>setHovering(false)} onFocus={()=>setHovering(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setHovering(false)}}>
        {slides.map((slide,i)=><div key={slide.image} className={"store-slide"+(slide.dark?" dark":"")+(i===active?" current":"")} aria-hidden={i!==active} inert={i!==active}>
          <Image src={"/redesign/"+slide.image+".jpg"} fill sizes="(max-width: 760px) 100vw, 1400px" alt="" priority={i===0} className="store-hero-image"/>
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
      <section className="store-categories" aria-label="Разгледай категории">
        {departments.map(([name,file])=><Link key={name} href={categoryLink(name)}><Image src={"/categories/"+file+".webp"} alt="" width={300} height={180}/><span>{name}</span></Link>)}
      </section>
      <section className="store-selection">
        <div className="store-heading"><h2>Избрани продукти</h2><Link href="/products">Целият каталог →</Link></div>
        {featured.length?<div className="store-grid">
          {featured.map(p=><Link key={p.id} href={"/products/"+encodeURIComponent(p.id)} className="store-product">
            <div className="store-product-image">{p.image?<Image src={p.image} alt={p.name} fill sizes="(max-width: 680px) 46vw, (max-width: 1000px) 33vw, 24vw"/>:<span>SKY MUSIC BG</span>}</div>
            <p>{p.brand}</p><h3>{p.name}</h3>
            <div className="store-price">{p.price}<span aria-hidden>↗</span></div>
          </Link>)}
        </div>:<p className="store-empty">Разгледай категориите или се свържи с нас за актуалните предложения.</p>}
      </section>
      <section className="store-band"><Image src="/redesign/bundle.jpg" alt="Китара и аксесоари" width={750} height={420}/><div><h2>Готов за следващата репетиция?</h2><p>Инструменти и аксесоари за твоето свирене.</p><Link href={categoryLink("Струнни")}>Разгледай →</Link></div></section>
      {!!brands.length&&<section id="brands" className="store-brands"><h2>Марки</h2><div>{brands.map(b=><Link key={b} href={"/products?brand="+encodeURIComponent(b)}>{b}</Link>)}</div></section>}
      <section className="store-service"><div><strong>Магазин в Бургас</strong><p>ул. Георги Баев 23</p></div><div><strong>Доставка в България</strong><p>Еконт и Спиди</p></div><div><strong>Помощ при избор</strong><p><a href="tel:+359884211761">0884 211 761</a></p></div></section>
    </div>
  </main>
}
