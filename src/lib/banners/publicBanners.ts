import {createClient} from "@supabase/supabase-js";
import {unstable_cache} from "next/cache";
import {BANNER_FIELDS,BANNER_FILTER,DEFAULT_SLIDES,selectHeroSlides,type BannerRow} from "./bannerPolicy";
export const BANNER_CACHE_TAG="homepage-banners";
const readBanners=unstable_cache(async()=>{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL!,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(2500)})}});
  const {data,error}=await client.from("banners").select(BANNER_FIELDS).eq("is_active",true).or(BANNER_FILTER).order("sort_order").order("id").limit(50);
  if(error)throw new Error("Banner query failed");
  return selectHeroSlides((data??[]) as BannerRow[],url);
},["homepage-managed-banners-v1"],{revalidate:60,tags:[BANNER_CACHE_TAG]});
export async function getHomepageBanners(){
  try{return await readBanners()}catch{return DEFAULT_SLIDES;}
}
