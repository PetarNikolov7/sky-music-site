"use server";
import {requireAdmin} from "@/app/admin/lib/requireAdmin";
import {redirect} from "next/navigation";
import {updateTag} from "next/cache";
import sharp from "sharp";
import {ALLOWED_BANNER_TYPES,BANNER_BUCKET,BANNER_FIELDS,BANNER_FILTER,BANNER_PREFIX,DEFAULT_SLIDES,MAX_ACTIVE_SLIDES,MAX_BANNER_UPLOAD,SITE_ASSETS,UUID_PATTERN,bannerInput,currentBanner,isManagedBanner,toHeroSlide,type BannerRow} from "@/lib/banners/bannerPolicy";
import {BANNER_CACHE_TAG} from "@/lib/banners/publicBanners";

async function normalizeBanner(file:File){
  if(!ALLOWED_BANNER_TYPES.includes(file.type)||file.size<1||file.size>MAX_BANNER_UPLOAD)throw new Error("file");
  const source=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:16_000_000,failOn:"error"});
  const meta=await source.metadata();
  if(!["jpeg","png","webp"].includes(meta.format??"")||(meta.pages??1)!==1)throw new Error("format");
  const bytes=await source.rotate().resize({width:1920,height:1200,fit:"inside",withoutEnlargement:true}).webp({quality:82}).toBuffer();
  if(bytes.length>MAX_BANNER_UPLOAD)throw new Error("size");
  return bytes;
}
export async function initializeBanners(){
  const {supabase,user}=await requireAdmin();
  const {data,error}=await supabase.from("banners").select("storage_bucket,storage_path").or(BANNER_FILTER).limit(100);
  if(error)redirect("/admin/banners?error=read");
  if(data?.some(isManagedBanner))redirect("/admin/banners?error=exists");
  const rows=DEFAULT_SLIDES.map((s,i)=>({
    title:s.title,subtitle:s.link,storage_bucket:SITE_ASSETS,storage_path:s.image.slice("/redesign/".length),alt_text:s.title,target_href:s.href,
    sort_order:i*10,is_active:true,created_by:user.id,updated_by:user.id
  }));
  const {error:insertError}=await supabase.from("banners").insert(rows);
  if(insertError)redirect("/admin/banners?error=seed");
  updateTag(BANNER_CACHE_TAG);redirect("/admin/banners?saved=1");
}
export async function saveBanner(form:FormData):Promise<{ok:boolean;message:string}>{
  const {supabase,user}=await requireAdmin();
  const bad=(message:string)=>({ok:false,message});
  const parsed=bannerInput(form);
  if("error" in parsed)return bad(parsed.error!);
  const values={...parsed.value};
  const id=form.get("id"),version=form.get("version");
  if(typeof id!=="string"||(id!=="new"&&!UUID_PATTERN.test(id)))return bad("Невалиден банер.");
  let existing:BannerRow|null=null;
  if(id!=="new"){
    const {data,error}=await supabase.from("banners").select(BANNER_FIELDS).eq("id",id).maybeSingle();
    if(error||!data||!isManagedBanner(data))return bad("Банерът не беше намерен.");
    existing=data as BannerRow;
    if(existing.updated_at!==version)return bad("Банерът е променен. Презареди страницата.");
  }
  // Creation is always a draft; activation is a separate deliberate edit.
  if(!existing)values.is_active=false;
  if(values.is_active&&!existing?.is_active){
    const {data,error}=await supabase.from("banners").select(BANNER_FIELDS).eq("is_active",true).or(BANNER_FILTER).limit(50);
    if(error)return bad("Активните банери не можаха да се проверят.");
    const active=(data??[] as BannerRow[]).filter(r=>currentBanner(r as BannerRow)&&toHeroSlide(r as BannerRow,process.env.NEXT_PUBLIC_SUPABASE_URL!));
    if(active.length>=MAX_ACTIVE_SLIDES)return bad("Максимум 6 банера. Спри някой от активните, преди да включиш този.");
  }
  const file=form.get("image");
  let newPath:string|null=null;
  if(file instanceof File&&file.size>0){
    let bytes:Buffer;
    try{bytes=await normalizeBanner(file)}catch{return bad("Снимката не можа да се обработи. Избери JPEG, PNG или WebP.");}
    newPath=BANNER_PREFIX+crypto.randomUUID()+".webp";
    const {error}=await supabase.storage.from(BANNER_BUCKET).upload(newPath,bytes,{contentType:"image/webp",cacheControl:"31536000",upsert:false});
    if(error)return bad("Снимката не можа да се качи. Провери пространството в Storage.");
  }else if(!existing)return bad("Избери снимка за банера.");
  const imageFields=newPath?{storage_bucket:BANNER_BUCKET,storage_path:newPath}:{};
  const payload={...values,...imageFields,updated_by:user.id};
  const result=existing
    ?await supabase.from("banners").update(payload).eq("id",id).eq("updated_at",existing.updated_at).select("id").maybeSingle()
    :await supabase.from("banners").insert({...payload,created_by:user.id}).select("id").single();
  if(result.error||!result.data){
    // A failed or uncertain write must never remove an image referenced by a saved banner.
    if(newPath){
      const {data,error}=await supabase.from("banners").select("id").eq("storage_bucket",BANNER_BUCKET).eq("storage_path",newPath).maybeSingle();
      if(!error&&!data)await supabase.storage.from(BANNER_BUCKET).remove([newPath]);
    }
    return bad("Промяната не беше потвърдена. Презареди страницата и опитай отново.");
  }
  // Retain the replaced file, so an already-open storefront or cached slide cannot break.
  updateTag(BANNER_CACHE_TAG);
  return {ok:true,message:"Запазено."};
}
