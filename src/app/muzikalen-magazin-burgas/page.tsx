import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import JsonLd from "@/components/JsonLd";
import { absoluteUrl, catalogUrl, STORE_PAGE, STORE_MAP, STORE_PHONE, STORE_EMAIL, storeStructuredData, breadcrumbStructuredData } from "@/lib/seo/site";

const title = "Музикален магазин в Бургас";
const description = "Посетете SKY MUSIC BG на ул. Георги Баев 23 в Бургас. Музикални инструменти, озвучаване, микрофони и студио оборудване, лично обслужване и доставка.";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl(STORE_PAGE) },
  openGraph: { title: title + " | SKY MUSIC BG", description, url: absoluteUrl(STORE_PAGE), siteName: "SKY MUSIC BG", locale: "bg_BG" },
};

export default function BurgasStorePage() {
  return <main className="storefront info-view">
    <SiteHeader activePage="information"/>
    <JsonLd data={storeStructuredData()}/>
    <JsonLd data={breadcrumbStructuredData([{ name: "Начало", url: absoluteUrl("/") }, { name: title, url: absoluteUrl(STORE_PAGE) }])}/>
    <div className="store-shell py-8 md:py-12">
      <nav className="catalog-breadcrumb" aria-label="Навигация"><Link href="/">Начало</Link><span>/</span><span>{title}</span></nav>
      <section className="grid gap-8 rounded-2xl bg-[#0f1b30] p-6 text-white md:grid-cols-[1.4fr_1fr] md:items-center md:p-12">
        <div>
          <h1 className="text-3xl font-bold tracking-tight md:text-5xl">{title}</h1>
          <p className="mt-4 max-w-xl leading-relaxed text-slate-300">SKY MUSIC BG – китари, клавишни, озвучаване, микрофони, студийно оборудване и аксесоари. Разгледайте каталога онлайн или се свържете с нас за помощ при избора и получаване на поръчката в магазина.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/products" className="store-btn-primary">Разгледайте каталога</Link>
            <a href={STORE_MAP} target="_blank" rel="noreferrer" className="rounded-lg border border-white/30 px-5 py-3 font-semibold text-white">Упътвания до магазина →</a>
          </div>
        </div>
        <div className="rounded-xl border border-white/15 bg-white/5 p-5">
          <h2 className="text-xl font-semibold">Адрес и работно време</h2>
          <p className="mt-3 font-semibold">ул. Георги Баев 23, Бургас</p>
          <p className="mt-3 text-slate-300">Понеделник – петък: 10:30 – 18:00</p>
          <p className="text-slate-300">Събота: 10:30 – 13:00</p>
          <p className="text-slate-300">Неделя: почивен ден</p>
          <div className="mt-4 flex flex-col gap-2"><a className="font-bold text-white" href={"tel:"+STORE_PHONE}>0884 211 761</a><a className="break-all text-slate-300" href={"mailto:"+STORE_EMAIL}>{STORE_EMAIL}</a></div>
        </div>
      </section>
      <section className="mt-10"><h2 className="text-2xl font-bold text-[#10203a]">Какво можете да намерите при нас</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[["Струнни","Китари и струнни инструменти"],["Клавишни","Пиана и синтезатори"],["Озвучаване","Професионално озвучаване"],["Микрофони","Микрофони"],["Ударни","Барабани и перкусии"],["Духови","Духови инструменти"],["Студио","Студийно оборудване"],["Аксесоари","Музикални аксесоари"]].map(([category,label])=><Link key={category} href={catalogUrl(category)} className="rounded-lg border border-slate-200 bg-white p-4 font-semibold text-[#10203a] hover:border-blue-500 hover:text-blue-700">{label} →</Link>)}
        </div>
      </section>
      <section className="mt-10 grid gap-5 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-6"><h2 className="text-xl font-bold text-[#10203a]">Получаване от магазина</h2><p className="mt-3 leading-relaxed text-slate-600">При заявка потвърждаваме наличността и условията за получаване. Ако желаете да разгледате конкретен модел на място, обадете ни се предварително.</p><Link className="mt-4 inline-block font-semibold text-blue-700" href="/request">Заявка за поръчка →</Link></div>
        <div className="rounded-xl border border-slate-200 p-6"><h2 className="text-xl font-bold text-[#10203a]">Доставка в България</h2><p className="mt-3 leading-relaxed text-slate-600">Изпращаме с Еконт и Спиди след потвърждение на поръчката. Можете да изберете куриерски офис, адрес или лично получаване.</p><Link className="mt-4 inline-block font-semibold text-blue-700" href="/delivery-payment">Доставка и плащане →</Link></div>
      </section>
    </div>
  </main>;
}
