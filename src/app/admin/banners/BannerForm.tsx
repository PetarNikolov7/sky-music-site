"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {ALLOWED_BANNER_TYPES,MAX_BANNER_INPUT,MAX_BANNER_UPLOAD,type BannerRow} from "@/lib/banners/bannerPolicy";
import {saveBanner} from "./actions";

async function compress(file:File){
  const url=URL.createObjectURL(file);
  try{
    const img=new window.Image();img.src=url;await img.decode();
    if(img.naturalWidth*img.naturalHeight>40_000_000)throw new Error("Голямо изображение.");
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
    if(!ctx)throw new Error("Няма поддръжка за снимки.");
    for(const size of [1920,1600,1280]){
      const scale=Math.min(1,size/img.naturalWidth,1200/img.naturalHeight);
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      ctx.fillStyle="#071526";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
      for(const q of [.86,.74,.62]){
        const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",q));
        if(blob&&ALLOWED_BANNER_TYPES.includes(blob.type)&&blob.size>0&&blob.size<=MAX_BANNER_UPLOAD)return blob;
      }
    }
    throw new Error("Изображението не може да се компресира достатъчно.");
  }finally{URL.revokeObjectURL(url);}
}
export default function BannerForm({row,initialImage}:{row:BannerRow|null;initialImage:string|null}){
  const router=useRouter(),locked=useRef(false);
  const [title,setTitle]=useState(row?.title??""),[button,setButton]=useState(row?.subtitle??"Разгледай продуктите"),[href,setHref]=useState(row?.target_href??"/products");
  const [image,setImage]=useState<File|null>(null),[preview,setPreview]=useState(initialImage),[active,setActive]=useState(row?.is_active??false);
  const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
  useEffect(()=>()=>{if(preview?.startsWith("blob:"))URL.revokeObjectURL(preview);},[preview]);
  function choose(file:File|null){
    setMessage("");
    if(!file){setImage(null);setPreview(initialImage);return;}
    if(!ALLOWED_BANNER_TYPES.includes(file.type)||file.size<1||file.size>MAX_BANNER_INPUT){setImage(null);setPreview(initialImage);setMessage("Избери JPEG, PNG или WebP до 20 MB.");return;}
    setImage(file);setPreview(URL.createObjectURL(file));
  }
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(locked.current)return;locked.current=true;setBusy(true);setMessage("");
    const form=new FormData(event.currentTarget);
    form.delete("image");
    try{
      if(image){const blob=await compress(image);form.set("image",blob,"banner.webp");}
      const res=await saveBanner(form);
      if(res.ok){router.push("/admin/banners?saved=1");router.refresh();return;}
      setMessage(res.message);
    }catch{setMessage("Промяната не можа да се запази. Опитай отново.");}finally{locked.current=false;setBusy(false);}
  }
  return <form className="admin-banner-editor admin-form-fields" onSubmit={submit}>
    <input type="hidden" name="id" value={row?.id??"new"}/><input type="hidden" name="version" value={row?.updated_at??""}/>
    <div className="admin-panel admin-banner-preview-panel">
      <div className="admin-panel-heading"><h2>Преглед</h2></div>
      <div className="admin-banner-preview">
        {/* Local object-URL previews and existing public banner photos. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {preview&&<img src={preview} alt="" />}
        <div className="admin-banner-preview-copy"><strong>{title||"Заглавие на банера"}</strong><span>{button||"Бутон"} →</span></div>
      </div>
      <label>Изображение<input type="file" name="image" accept={ALLOWED_BANNER_TYPES.join(",")} onChange={e=>choose(e.target.files?.[0]??null)} disabled={busy}/><small>Широко изображение, препоръчително 1920 × 800 px. Остави инструмента вдясно и място за заглавие вляво. До 20 MB; оптимизира се автоматично.</small></label>
      {image&&<p className="admin-muted">{image.name} · {Math.round(image.size/1024)} KB</p>}
    </div>
    <div className="admin-panel admin-banner-fields">
      <div className="admin-panel-heading"><h2>Съдържание и показване</h2></div>
      <label>Заглавие<input name="title" value={title} onChange={e=>setTitle(e.target.value)} minLength={2} maxLength={48} required/></label>
      <label>Текст на бутона<input name="button" value={button} onChange={e=>setButton(e.target.value)} minLength={2} maxLength={30} required/></label>
      <label>Адрес на бутона<input name="href" value={href} onChange={e=>setHref(e.target.value)} maxLength={400} required/><small>Постави вътрешен адрес, напр. /products?category=Струнни или адрес на продукт.</small></label>
      <label>Ред на показване<input type="number" name="sort_order" defaultValue={row?.sort_order??50} min={0} max={9999} step={1} required/><small>По-малкото число се показва по-рано.</small></label>
      <label className="admin-editor-check"><input type="checkbox" name="is_active" checked={active} onChange={e=>setActive(e.target.checked)} disabled={!row||busy}/><span><strong>Видим на началната страница</strong><small>{row?"Изключи, за да спреш банера.":"Първо запази черновата, след това я активирай."}</small></span></label>
    </div>
    <div className="admin-editor-save admin-banner-save">{message?<p className="admin-muted" role="alert">{message}</p>:<p className="admin-muted">Промените се прилагат след запазване.</p>}<div className="admin-actions"><Link href="/admin/banners" className="admin-btn">Отказ</Link><button type="submit" className="admin-btn primary" disabled={busy}>{busy?"Обработка…":row?"Запази банера":"Създай чернова"}</button></div></div>
  </form>;
}
