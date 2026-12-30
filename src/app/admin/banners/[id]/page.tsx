import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import AdminShell from "@/app/admin/components/AdminShell";
import {requireAdmin} from "@/app/admin/lib/requireAdmin";
import {BANNER_FIELDS,UUID_PATTERN,bannerImage,isManagedBanner,type BannerRow} from "@/lib/banners/bannerPolicy";
import BannerForm from "../BannerForm";
import "../banners.css";
export const metadata:Metadata={title:"Редакция на банер – администрация",robots:{index:false,follow:false}};
export default async function BannerPage({params}:{params:Promise<{id:string}>}){
  const {id}=await params,{supabase,user,adminProfile}=await requireAdmin();
  let row:BannerRow|null=null;
  if(id!=="new"){
    if(!UUID_PATTERN.test(id))notFound();
    const {data,error}=await supabase.from("banners").select(BANNER_FIELDS).eq("id",id).maybeSingle();
    if(error||!data||!isManagedBanner(data))notFound();
    row=data as BannerRow;
  }
  return <AdminShell activePage="banners" title={row?"Редакция на банер":"Нов банер"} userEmail={user.email} displayName={adminProfile.displayName}>
    <div className="admin-workbar"><Link className="admin-btn" href="/admin/banners">← Банери</Link></div>
    <BannerForm row={row} initialImage={row?bannerImage(row,process.env.NEXT_PUBLIC_SUPABASE_URL!):null}/>
  </AdminShell>;
}
