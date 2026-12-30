import type {Metadata} from "next";
import Link from "next/link";
import Image from "next/image";
import AdminShell from "@/app/admin/components/AdminShell";
import {requireAdmin} from "@/app/admin/lib/requireAdmin";
import {BANNER_FIELDS,BANNER_FILTER,DEFAULT_SLIDES,MAX_ACTIVE_SLIDES,bannerImage,currentBanner,isManagedBanner,toHeroSlide,type BannerRow} from "@/lib/banners/bannerPolicy";
import {initializeBanners} from "./actions";
import "./banners.css";
export const metadata:Metadata={title:"Банери – администрация",robots:{index:false,follow:false}};
export default async function BannersPage({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}){
  const params=await searchParams,{supabase,user,adminProfile}=await requireAdmin();
  const {data,error}=await supabase.from("banners").select(BANNER_FIELDS).or(BANNER_FILTER).order("sort_order").order("id").limit(100);
  const rows=((data??[]) as BannerRow[]).filter(isManagedBanner);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const active=rows.filter(r=>currentBanner(r)&&toHeroSlide(r,url));
  const shown=active.slice(0,MAX_ACTIVE_SLIDES);
  return <AdminShell activePage="banners" title="Банери" description="Управление на големите банери на началната страница" userEmail={user.email} displayName={adminProfile.displayName}>
    {params.saved&&<p className="admin-notice" role="status">Банерите са запазени.</p>}
    {params.error&&<p className="admin-warning" role="alert">Операцията не беше завършена. Презареди страницата и провери банерите.</p>}
    {error?<div className="admin-warning" role="alert">Банерите не можаха да се заредят. Началната страница запазва резервните изображения.</div>:<>
      <div className="admin-workbar"><div><h2>{shown.length?shown.length+" активни банера":"Резервни банери"}</h2><p>{shown.length?"Показват се по възходящ ред.":"В момента сайтът използва четирите оригинални банера."}</p></div><div className="admin-actions"><Link href="/" target="_blank" rel="noopener noreferrer" prefetch={false} className="admin-btn">Начална страница ↗</Link><Link href="/admin/banners/new" className="admin-btn primary">+ Нов банер</Link></div></div>
      {!rows.length&&<section className="admin-panel admin-banner-seed"><div><h2>Започни със сегашните банери</h2><p className="admin-muted">Зареди четирите оригинала за редактиране без промяна на визията. Новите банери се записват скрити; при активиране заместват резервните.</p></div><form action={initializeBanners}><button type="submit" className="admin-btn primary">Зареди сегашните банери</button></form></section>}
      {active.length>MAX_ACTIVE_SLIDES&&<p className="admin-warning">Началната страница показва само първите {MAX_ACTIVE_SLIDES} активни банера.</p>}
      <div className="admin-banner-grid">
        {rows.length?rows.map(row=>{
          const src=bannerImage(row,url)!,visible=shown.some(s=>s.id===row.id);
          return <article className="admin-panel admin-banner-card" key={row.id}><div className="admin-banner-image"><Image src={src} fill alt="" sizes="(max-width:640px) 90vw, 40vw" /></div><div className="admin-banner-card-body"><div className="admin-actions"><span className={"admin-pill "+(visible?"is-live":"is-hidden")}>{visible?"Видим":row.is_active?"Извън текущия показ":"Скрит"}</span><span className="admin-muted">Ред: {row.sort_order}</span></div><h2>{row.title||"Без заглавие"}</h2><p className="admin-banner-target">{row.target_href||"Без връзка"}</p><Link className="admin-btn primary" href={"/admin/banners/"+row.id}>Редактирай</Link></div></article>}) :
        DEFAULT_SLIDES.map(slide=><article className="admin-panel admin-banner-card" key={slide.id}><div className="admin-banner-image"><Image src={slide.image} fill alt="" sizes="(max-width:640px) 90vw, 40vw"/></div><div className="admin-banner-card-body"><span className="admin-pill">Оригинал</span><h2>{slide.title}</h2><p className="admin-muted">{slide.link}</p></div></article>)}
      </div>
      <p className="admin-muted admin-banner-hint">До {MAX_ACTIVE_SLIDES} активни банера. Ако всички са спрени, сайтът се връща към оригиналните четири. Качените изображения са публични; не качвай лични файлове.</p>
    </>}
  </AdminShell>;
}
