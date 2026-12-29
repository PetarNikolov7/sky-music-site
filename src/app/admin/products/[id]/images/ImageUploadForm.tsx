"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { uploadPreparedProductImage } from "./actions";
import { acceptedTypes, MAX_BATCH, MAX_IMAGE_EDGE, MAX_INPUT_BYTES, MAX_UPLOAD_BYTES, scaledDimensions } from "./imagePolicy";

type Queued = {id:string;file:File;preview:string;alt:string;status:"ready"|"working"|"done"|"error";message?:string;bytes?:number};
const kb=(size:number)=>Math.round(size/1024)+" KB";

async function compress(file:File):Promise<Blob>{
  const url=URL.createObjectURL(file);
  try{
    const img=new window.Image();
    img.src=url;
    await img.decode();
    if(img.naturalWidth*img.naturalHeight>40_000_000) throw new Error("Снимката е прекалено голяма като резолюция.");
    const canvas=document.createElement("canvas");
    const context=canvas.getContext("2d");
    if(!context) throw new Error("Браузърът не поддържа оптимизация на снимки.");
    for(const edge of [MAX_IMAGE_EDGE,1280,1024,800]){
      const {width,height}=scaledDimensions(img.naturalWidth,img.naturalHeight,edge);
      canvas.width=width;canvas.height=height;
      context.fillStyle="#fff";context.fillRect(0,0,width,height);
      context.drawImage(img,0,0,width,height);
      for(const quality of [.84,.72,.6]){
        const webp=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",quality));
        const blob=webp?.type==="image/webp"?webp:await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
        if(blob&&acceptedTypes.includes(blob.type)&&blob.size>0&&blob.size<=MAX_UPLOAD_BYTES)return blob;
      }
    }
    throw new Error("Снимката не може да се компресира достатъчно.");
  }finally{URL.revokeObjectURL(url);}
}

export default function ImageUploadForm({productId,productName}:{productId:string;productName:string}){
  const router=useRouter();
  const [queue,setQueue]=useState<Queued[]>([]);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [dragging,setDragging]=useState<string|null>(null);
  const urls=useRef(new Set<string>());
  const locked=useRef(false);
  useEffect(()=>{const active=urls.current;return()=>{active.forEach(url=>URL.revokeObjectURL(url));active.clear();};},[]);
  const patch=(id:string,data:Partial<Queued>)=>setQueue(old=>old.map(item=>item.id===id?{...item,...data}:item));
  const add=(files:File[])=>{
    if(locked.current)return;
    const available=Math.max(0,MAX_BATCH-queue.length);
    const valid=files.filter(file=>acceptedTypes.includes(file.type)&&file.size>0&&file.size<=MAX_INPUT_BYTES);
    const entries=valid.slice(0,available).map(file=>{const preview=URL.createObjectURL(file);urls.current.add(preview);return {id:crypto.randomUUID(),file,preview,alt:productName,status:"ready" as const};});
    setQueue(old=>[...old,...entries]);
    setNotice(valid.length!==files.length||valid.length>available?"Част от файловете не са добавени: максимум 12 снимки, JPEG/PNG/WebP до 20 MB всяка.":"");
  };
  function reorder(from:string,to:string){
    if(locked.current||from===to)return;
    setQueue(old=>{const a=old.findIndex(x=>x.id===from),b=old.findIndex(x=>x.id===to);if(a<0||b<0)return old;const next=[...old];next.splice(b,0,next.splice(a,1)[0]);return next;});
  }
  async function upload(){
    if(locked.current)return;
    locked.current=true;setBusy(true);setNotice("");
    let count=0,errors=0;
    try{
      for(const item of queue.filter(x=>x.status!=="done")){
        patch(item.id,{status:"working",message:"Оптимизиране…"});
        try{
          const data=await compress(item.file);
          patch(item.id,{message:"Качване…",bytes:data.size});
          const form=new FormData();
          form.set("image",data,item.id+(data.type==="image/webp"?".webp":".jpg"));
          form.set("upload_id",item.id);form.set("alt_text",item.alt);
          const result=await uploadPreparedProductImage(productId,form);
          patch(item.id,{status:result.ok?"done":"error",message:result.message});
          if(result.ok)count++;else errors++;
        }catch(error){errors++;patch(item.id,{status:"error",message:error instanceof Error?error.message:"Неуспешно качване."});}
      }
    }finally{
      locked.current=false;setBusy(false);
      setNotice(`Качени: ${count}. ${errors?("Неуспешни: "+errors+". Можеш да опиташ отново."):"Галерията е обновена."}`);
      router.refresh();
    }
  }
  const remaining=queue.filter(x=>x.status!=="done").length;
  return <section className="admin-panel admin-upload-panel">
    <div className="admin-panel-heading"><h2>Добави снимки</h2><span className="admin-muted">{queue.length}/{MAX_BATCH}</span></div>
    <label className="admin-dropzone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();add(Array.from(e.dataTransfer.files));}}>
      <strong>Избери снимки или ги плъзни тук</strong><small>JPEG, PNG, WebP · до 20 MB на файл</small><span className="admin-btn">Избери файлове</span>
      <input type="file" aria-label="Избери снимки" multiple accept={acceptedTypes.join(",")} disabled={busy} onChange={e=>{add(Array.from(e.currentTarget.files??[]));e.currentTarget.value="";}}/>
    </label>
    {!!queue.length&&<div className="admin-upload-queue">{queue.map((item,index)=><article key={item.id} className="admin-upload-item" draggable={!busy&&item.status!=="done"} onDragStart={e=>{setDragging(item.id);e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",item.id);}} onDragEnd={()=>setDragging(null)} onDragOver={e=>{if(dragging)e.preventDefault();}} onDrop={e=>{if(dragging){e.preventDefault();reorder(dragging,item.id);setDragging(null);}}}>
      {/* Blob URLs are local previews, not optimized network images. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.preview} alt=""/>
      <div className="admin-upload-details"><strong title={item.file.name}>{item.file.name}</strong><small>{kb(item.file.size)}{item.bytes?" → "+kb(item.bytes):""}</small>
        <label>Описание<input value={item.alt} maxLength={250} disabled={busy||item.status==="done"} onChange={e=>patch(item.id,{alt:e.target.value})}/></label>
        {item.message&&<small role="status" className={item.status==="error"?"admin-upload-error":""}>{item.message}</small>}
      </div>
      <div className="admin-upload-item-actions">
        <button type="button" className="admin-btn" aria-label={"Премести нагоре "+item.file.name} disabled={busy||index===0||item.status==="done"} onClick={()=>reorder(item.id,queue[index-1].id)}>↑</button>
        <button type="button" className="admin-btn" aria-label={"Премести надолу "+item.file.name} disabled={busy||index===queue.length-1||item.status==="done"} onClick={()=>reorder(item.id,queue[index+1].id)}>↓</button>
        <button type="button" className="admin-btn" aria-label={"Махни от списъка "+item.file.name} disabled={busy} onClick={()=>{URL.revokeObjectURL(item.preview);urls.current.delete(item.preview);setQueue(old=>old.filter(x=>x.id!==item.id));}}>×</button>
      </div>
    </article>)}</div>}
    {queue.some(item=>item.status==="done")&&<button className="admin-btn" type="button" disabled={busy} onClick={()=>{for(const item of queue.filter(x=>x.status==="done")){URL.revokeObjectURL(item.preview);urls.current.delete(item.preview);}setQueue(old=>old.filter(x=>x.status!=="done"));}}>Изчисти качените от списъка</button>}
    <p className="admin-muted">Снимките се оптимизират автоматично до 1600 px и се качват една по една. Първата снимка става основна, ако няма друга.</p>
    {notice&&<p role="status" className="admin-upload-message">{notice}</p>}
    <button className="admin-btn primary" type="button" disabled={busy||remaining===0} onClick={upload}>{busy?"Качване…":remaining?`Качи ${remaining} снимки`:"Качи снимки"}</button>
  </section>;
}
