"use client";

import Image from "next/image";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useId,useMemo,useRef,useState} from "react";
import type {FormEvent,KeyboardEvent} from "react";
import {buildSuggestionIndex,getSearchSuggestions} from "@/lib/catalog/searchSuggestions";
import type {SearchProduct} from "@/lib/catalog/searchSuggestions";
import {normalizeCatalogSearch} from "@/lib/catalog/catalogSearch";

type Props={
  products:SearchProduct[];
  className:string;
  inputId:string;
  labelClassName?:string;
  buttonClassName?:string;
  placeholder?:string;
  value?:string;
  onChange?:(value:string)=>void;
  onSubmit?:(value:string)=>void;
  onNavigate?:()=>void;
  showDestinations?:boolean;
  required?:boolean;
};

export default function CatalogQuickSearch({products,className,inputId,labelClassName,buttonClassName,placeholder="Инструмент, модел или марка",value,onChange,onSubmit,onNavigate,showDestinations=true,required=true}:Props){
  const router=useRouter();
  const id=useId();
  const [local,setLocal]=useState("");
  const query=value??local;
  const [open,setOpen]=useState(false);
  const [active,setActive]=useState(-1);
  const inputRef=useRef<HTMLInputElement>(null);
  const visible=open&&normalizeCatalogSearch(query).length>=2;
  // Do not build an autocomplete index until a visitor actually uses the field.
  const index=useMemo(()=>visible?buildSuggestionIndex(products):null,[products,visible]);
  const suggestions=useMemo(()=>index?getSearchSuggestions(index,query):{products:[],destinations:[]},[index,query]);
  const destinations=showDestinations?suggestions.destinations:[];
  const options=[
    ...destinations.map(d=>({kind:"destination" as const,href:d.href,label:d.label,context:d.context})),
    ...suggestions.products.map(p=>({kind:"product" as const,href:"/products/"+encodeURIComponent(p.id),label:p.name,product:p})),
    {kind:"all" as const,href:"/products?"+new URLSearchParams({q:query.trim()}).toString(),label:"Виж всички резултати"},
  ];
  const selected=visible&&active>=0&&active<options.length?active:-1;
  const close=()=>{setOpen(false);setActive(-1);};
  function change(next:string){if(onChange)onChange(next);else setLocal(next);setOpen(true);setActive(-1);}
  function fullSearch(){
    close();
    if(onSubmit){onSubmit(query);}
    else if(query.trim()){onNavigate?.();router.push("/products?"+new URLSearchParams({q:query.trim()}).toString());}
  }
  function choose(i:number){
    const option=options[i];if(!option)return;
    if(option.kind==="all"){fullSearch();return;}
    close();onNavigate?.();router.push(option.href);
  }
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();fullSearch();}
  function keyDown(e:KeyboardEvent<HTMLInputElement>){
    if(e.nativeEvent.isComposing)return;
    if(e.key==="Escape"&&visible){e.preventDefault();e.stopPropagation();close();return;}
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){
      if(normalizeCatalogSearch(query).length<2)return;
      e.preventDefault();setOpen(true);
      const next=e.key==="ArrowDown"?(selected+1)%options.length:(selected<=0?options.length-1:selected-1);
      setActive(next);
      requestAnimationFrame(()=>document.getElementById(id+"-"+next)?.scrollIntoView({block:"nearest"}));
    }else if(e.key==="Enter"&&selected>=0){e.preventDefault();choose(selected);}
  }
  return <form className={className+" quick-search"} action="/products" role="search" onSubmit={submit} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close();}}>
    <label htmlFor={inputId} className={labelClassName}>Търси в каталога</label>
    <div className="quick-search-field">
      <input ref={inputRef} id={inputId} name="q" type="search" role="combobox" aria-autocomplete="list" aria-expanded={visible} aria-controls={id} aria-activedescendant={selected>=0?id+"-"+selected:undefined} autoComplete="off" value={query} onChange={e=>change(e.target.value)} onFocus={()=>setOpen(true)} onKeyDown={keyDown} maxLength={120} required={required} placeholder={placeholder}/>
      {visible&&<div className="quick-search-popup">
        <div className="quick-search-options" id={id} role="listbox" aria-label="Предложения за търсене">
          {destinations.length>0&&<div role="presentation" className="quick-search-heading">Категории и марки</div>}
          {!suggestions.products.length&&!destinations.length&&<p className="quick-search-empty">Няма бързи предложения. Опитай с друг модел или марка.</p>}
          {options.map((option,i)=>{
            const cls="quick-search-option"+(selected===i?" is-active":"")+(option.kind==="all"?" quick-search-all":"");
            if(option.kind==="all")return <button key="all" type="button" id={id+"-"+i} role="option" aria-selected={selected===i} tabIndex={-1} className={cls} onMouseDown={e=>e.preventDefault()} onClick={fullSearch}>{option.label}<span aria-hidden="true">→</span></button>;
            return <Link key={option.href} href={option.href} prefetch={false} id={id+"-"+i} role="option" aria-selected={selected===i} tabIndex={-1} className={cls} onMouseDown={e=>e.preventDefault()} onClick={()=>{close();onNavigate?.();}}>
              {option.kind==="product"?<>
                <span className="quick-search-thumb">{option.product.image?<Image src={option.product.image} fill sizes="64px" alt=""/>:<span aria-hidden="true">♪</span>}</span>
                <span className="quick-search-info"><strong>{option.label}</strong><small>{[option.product.brand,option.product.subcategory].filter(Boolean).join(" · ")}</small></span>
                <span className="quick-search-price">{option.product.price}</span>
              </>:<><span className="quick-search-info"><strong>{option.label}</strong><small>{option.context}</small></span><span aria-hidden="true">›</span></>}
            </Link>;
          })}
        </div>
      </div>}
    </div>
    <button className={buttonClassName} type="submit">Търси</button>
  </form>;
}
