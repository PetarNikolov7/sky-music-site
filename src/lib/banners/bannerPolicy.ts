export const SITE_ASSETS="site-assets";
export const BANNER_BUCKET="product-images";
export const BANNER_PREFIX="homepage-banners/";
export const MAX_ACTIVE_SLIDES=6;
export const MAX_BANNER_UPLOAD=740*1024;
export const MAX_BANNER_INPUT=20*1024*1024;
export const ALLOWED_BANNER_TYPES=["image/jpeg","image/png","image/webp"];
export type HeroSlide={id:string;image:string;title:string;href:string;link:string;dark:boolean;campaign:boolean};
const category=(name:string)=>"/products?"+new URLSearchParams({category:name}).toString();
export const DEFAULT_SLIDES:HeroSlide[]=[
  {id:"guitars",image:"/redesign/campaign-guitars.webp",title:"Акустични китари",href:category("Струнни"),link:"Разгледай китарите",dark:true,campaign:true},
  {id:"keys",image:"/redesign/campaign-keys.webp",title:"Пиана и синтезатори",href:category("Клавишни"),link:"Виж клавишните",dark:true,campaign:true},
  {id:"microphones",image:"/redesign/mic.jpg",title:"Микрофони за запис",href:category("Микрофони"),link:"Виж микрофоните",dark:true,campaign:false},
  {id:"sound",image:"/redesign/campaign-sound.webp",title:"Професионално озвучаване",href:category("Озвучаване"),link:"Виж озвучаването",dark:true,campaign:true},
];
const STATIC_FILES=new Map(DEFAULT_SLIDES.map(s=>[s.image.slice("/redesign/".length),s]));
export const UUID_PATTERN=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const BANNER_FIELDS="id,title,subtitle,storage_bucket,storage_path,alt_text,target_href,sort_order,is_active,starts_at,ends_at,updated_at";
export const BANNER_FILTER="storage_bucket.eq.site-assets,and(storage_bucket.eq.product-images,storage_path.like.homepage-banners/*)";
export type BannerRow={id:string;title:string|null;subtitle:string|null;storage_bucket:string;storage_path:string;alt_text:string;target_href:string|null;sort_order:number;is_active:boolean;starts_at:string|null;ends_at:string|null;updated_at:string};
export function isManagedBanner(row:Pick<BannerRow,"storage_bucket"|"storage_path">){
  return row.storage_bucket===SITE_ASSETS ? STATIC_FILES.has(row.storage_path) :
    row.storage_bucket===BANNER_BUCKET && row.storage_path.startsWith(BANNER_PREFIX) && row.storage_path.endsWith(".webp") && UUID_PATTERN.test(row.storage_path.slice(BANNER_PREFIX.length,-5));
}
export function safeBannerHref(value:unknown):string|null{
  if(typeof value!=="string")return null;
  const href=value.trim();
  if(href.length>400||!href.startsWith("/")||href.startsWith("//")||/[\\\x00-\x1f\x7f]/.test(href)||/%(?:0[0-9a-f]|1[0-9a-f]|7f|2f|5c)/i.test(href))return null;
  try{
    const url=new URL(href,"https://skymusic.bg");
    if(url.origin!=="https://skymusic.bg"||!["/","/products","/request","/muzikalen-magazin-burgas","/delivery-payment"].some(p=>url.pathname===p)&&!/^\/products\/[a-zA-Z0-9_-]+$/.test(url.pathname))return null;
    return url.pathname+url.search+url.hash;
  }catch{return null;}
}
export function bannerInput(form:FormData){
  const read=(k:string)=>{const v=form.get(k);return typeof v==="string"?v.trim():"";};
  const title=read("title"),button=read("button"),href=safeBannerHref(read("href")),order=read("sort_order");
  if(title.length<2||title.length>48)return {error:"Въведи заглавие от 2 до 48 знака."} as const;
  if(button.length<2||button.length>30)return {error:"Въведи текст на бутона от 2 до 30 знака."} as const;
  if(!href)return {error:"Въведи валиден вътрешен адрес на магазина (например /products)."} as const;
  if(!/^\d{1,4}$/.test(order))return {error:"Редът трябва да е число от 0 до 9999."} as const;
  return {value:{title,subtitle:button,target_href:href,sort_order:Number(order),alt_text:title,is_active:form.get("is_active")==="on"}} as const;
}
export function bannerImage(row:Pick<BannerRow,"storage_bucket"|"storage_path">,supabaseUrl:string){
  if(!isManagedBanner(row))return null;
  if(row.storage_bucket===SITE_ASSETS)return "/redesign/"+row.storage_path;
  try{const base=new URL(supabaseUrl);return new URL("/storage/v1/object/public/"+BANNER_BUCKET+"/"+row.storage_path,base).href;}catch{return null;}
}
export function currentBanner(row:BannerRow,now=Date.now()){
  return row.is_active&&(!row.starts_at||Date.parse(row.starts_at)<=now)&&(!row.ends_at||Date.parse(row.ends_at)>now);
}
export function toHeroSlide(row:BannerRow,supabaseUrl:string):HeroSlide|null{
  const image=bannerImage(row,supabaseUrl),href=safeBannerHref(row.target_href);
  const title=row.title?.trim(),link=row.subtitle?.trim();
  if(!image||!href||!title||title.length>48||!link||link.length>30)return null;
  const staticSlide=row.storage_bucket===SITE_ASSETS?STATIC_FILES.get(row.storage_path):undefined;
  return {id:row.id,image,title,link,href,dark:true,campaign:staticSlide?.campaign??false};
}
export function selectHeroSlides(rows:BannerRow[],url:string,now=Date.now()){
  const slides=rows.filter(r=>currentBanner(r,now)).sort((a,b)=>a.sort_order-b.sort_order||a.id.localeCompare(b.id)).map(r=>toHeroSlide(r,url)).filter((v):v is HeroSlide=>!!v).slice(0,MAX_ACTIVE_SLIDES);
  return slides.length?slides:DEFAULT_SLIDES;
}
