"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { PUBLIC_CATALOG_CACHE_TAG } from "@/lib/catalog/cachePolicy";
import { requireAdmin } from "@/app/admin/lib/requireAdmin";
import { isUuid, MAX_ORDER, parseOrder } from "./imagePolicy";
import { prepareProductImage } from "./prepareImage";

const bucketName = "product-images";
const pageUrl = (productId: string) => "/admin/products/" + encodeURIComponent(productId) + "/images";
function fail(productId: string, message: string): never {
  redirect(pageUrl(productId) + "?error=" + encodeURIComponent(message));
}
function success(productId: string, key: string): never {
  updateTag(PUBLIC_CATALOG_CACHE_TAG);
  redirect(pageUrl(productId) + "?" + key + "=1");
}
async function ensureProduct(productId: string) {
  const {supabase} = await requireAdmin();
  if (!isUuid(productId)) redirect("/admin/products");
  const {data:product,error} = await supabase.from("products").select("id,name,is_published").eq("id",productId).maybeSingle();
  if (error || !product) redirect("/admin/products");
  return {supabase, product};
}
export async function uploadPreparedProductImage(productId: string, formData: FormData) {
  const {supabase, product} = await ensureProduct(productId);
  const uploadId = formData.get("upload_id");
  const file = formData.get("image");
  if (typeof uploadId !== "string" || !isUuid(uploadId) || !(file instanceof File)) return {ok:false,message:"Избери валидна снимка."};
  let bytes: Buffer;
  try { bytes = await prepareProductImage(file); } catch { return {ok:false,message:"Снимката не може да бъде обработена. Избери JPEG, PNG или WebP."}; }
  const path = `products/${productId}/${uploadId}.webp`;
  // Retrying the same queue item must not create another metadata row.
  const {data:existing,error:readError}=await supabase.from("product_images").select("id,storage_path,sort_order,is_primary").eq("product_id",productId);
  if(readError) return {ok:false,message:"Галерията не можа да се зареди."};
  if(existing?.some(row=>row.storage_path===path)) {updateTag(PUBLIC_CATALOG_CACHE_TAG);return {ok:true,message:"Вече е качена."};}
  const order=Math.max(-1,...(existing??[]).map(row=>Number(row.sort_order)||0))+1;
  if(order>MAX_ORDER) return {ok:false,message:"Редът в галерията трябва да бъде коригиран."};
  const {error:uploadError}=await supabase.storage.from(bucketName).upload(path,bytes,{cacheControl:"31536000",contentType:"image/webp",upsert:false});
  if(uploadError) {console.error("Image storage upload",uploadError.name);return {ok:false,message:"Неуспешно качване в Storage. Провери пространството или опитай отново."};}
  const rawAlt=formData.get("alt_text");
  const description=(typeof rawAlt==="string"?rawAlt.trim():"").slice(0,250)||product.name;
  const {error:insertError}=await supabase.from("product_images").insert({product_id:productId,storage_bucket:bucketName,storage_path:path,alt_text:description,sort_order:order,is_primary:!(existing??[]).some(row=>row.is_primary)});
  if(insertError) {
    // A concurrent first upload may establish the primary image. Never clear it.
    const {data:current,error:checkError}=await supabase.from("product_images").select("id,storage_path,is_primary").eq("product_id",productId);
    if(!checkError&&current?.some(row=>row.storage_path===path)){updateTag(PUBLIC_CATALOG_CACHE_TAG);return {ok:true,message:"Качена."};}
    if(!checkError) await supabase.storage.from(bucketName).remove([path]);
    console.error("Image metadata insert",insertError.code);
    return {ok:false,message:"Записът не беше създаден. Опитай отново."};
  }
  updateTag(PUBLIC_CATALOG_CACHE_TAG);
  return {ok:true,message:"Качена."};
}

export async function setPrimaryProductImage(productId: string, imageId: string) {
  const {supabase}=await ensureProduct(productId);
  if(!isUuid(imageId)) fail(productId,"Невалидна снимка.");
  const {data:images,error}=await supabase.from("product_images").select("id,is_primary").eq("product_id",productId);
  if(error||!images?.some(row=>row.id===imageId)) fail(productId,"Снимката не беше намерена.");
  const previous=images.find(row=>row.is_primary);
  if(previous?.id===imageId) success(productId,"primaryUpdated");
  if(previous) {
    const {data:cleared,error:clearError}=await supabase.from("product_images").update({is_primary:false}).eq("product_id",productId).eq("id",previous.id).eq("is_primary",true).select("id").maybeSingle();
    if(clearError||!cleared) fail(productId,"Галерията е променена междувременно. Опитай отново.");
  }
  const {data:updated,error:updateError}=await supabase.from("product_images").update({is_primary:true}).eq("id",imageId).eq("product_id",productId).select("id").maybeSingle();
  if(updateError||!updated) {
    // Restore the old primary if the second write failed. The unique index prevents two primaries.
    if(previous) await supabase.from("product_images").update({is_primary:true}).eq("id",previous.id).eq("product_id",productId);
    updateTag(PUBLIC_CATALOG_CACHE_TAG);
    fail(productId,"Неуспешна смяна на основната снимка. Провери галерията.");
  }
  success(productId,"primaryUpdated");
}

export async function saveImageOrder(productId:string,imageId:string,formData:FormData) {
  const {supabase}=await ensureProduct(productId);
  const order=parseOrder(formData.get("order")), previous=parseOrder(formData.get("previous"));
  if(!isUuid(imageId)||order===null||previous===null) fail(productId,"Въведи валиден ред между 0 и 1 000 000.");
  const {data,error}=await supabase.from("product_images").update({sort_order:order}).eq("product_id",productId).eq("id",imageId).eq("sort_order",previous).select("id").maybeSingle();
  if(error||!data) fail(productId,"Редът не е запазен. Провери галерията.");
  success(productId,"orderUpdated");
}

export async function deleteProductImage(productId: string, imageId: string) {
  const {supabase,product}=await ensureProduct(productId);
  if(!isUuid(imageId)) fail(productId,"Невалидна снимка.");
  const {data:images,error}=await supabase.from("product_images").select("id,storage_path,is_primary").eq("product_id",productId);
  const image=images?.find(row=>row.id===imageId);
  if(error||!image) fail(productId,"Снимката не беше намерена.");
  if(product.is_published && ((images?.length??0)<2 || !images?.some(row=>row.is_primary))) fail(productId,"Публикуван продукт не може да остане без снимка.");
  if(image.is_primary && (images?.length??0)>1) fail(productId,"Първо избери друга основна снимка.");
  const {data:deleted,error:deleteError}=await supabase.from("product_images").delete().eq("id",imageId).eq("product_id",productId).eq("is_primary",image.is_primary).select("id").maybeSingle();
  if(deleteError||!deleted) fail(productId,"Снимката не беше премахната. Провери галерията.");
  if(image.storage_path){
    const {error:storageError}=await supabase.storage.from(bucketName).remove([image.storage_path]);
    if(storageError){updateTag(PUBLIC_CATALOG_CACHE_TAG);fail(productId,"Снимката е премахната от галерията, но файлът остана в Storage.");}
  }
  success(productId,"deleted");
}
