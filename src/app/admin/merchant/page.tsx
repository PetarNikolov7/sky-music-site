import type { Metadata } from "next";
import Link from "next/link";
import AdminShell from "@/app/admin/components/AdminShell";
import { requireAdmin } from "@/app/admin/lib/requireAdmin";
import { fieldLabels, summarizeMerchantCatalog, type MerchantReviewProduct } from "@/lib/merchant/catalogReview";

export const metadata: Metadata = {
  title: "Google Merchant Center – проверка",
  robots: { index: false, follow: false },
};

export default async function MerchantReviewPage() {
  const { supabase, user, adminProfile } = await requireAdmin();
  const products: MerchantReviewProduct[] = [];
  let failed = false;
  const batchSize = 200;

  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase.from("products")
      .select("id,slug,name,short_description,description,price_amount,currency,brands(name),categories(name),subcategories(name),product_images(storage_path)")
      .eq("is_published", true)
      .order("id", { ascending: true })
      .range(offset, offset + batchSize - 1);
    if (error || !data) { failed = true; break; }
    products.push(...(data as unknown as MerchantReviewProduct[]));
    if (data.length < batchSize) break;
  }

  const report = failed ? null : summarizeMerchantCatalog(products);
  return <AdminShell activePage="dashboard" title="Google Merchant Center" description="Вътрешна проверка на публикувания каталог преди интеграция с Google." userEmail={user.email} displayName={adminProfile.displayName}>
    <div className="admin-workbar"><div><h2>Подготовка на каталога</h2><p>Не изпращаме продукти или данни към Google.</p></div><Link prefetch={false} href="/admin" className="admin-btn">Към таблото</Link></div>
    <div className="admin-warning" role="status"><strong>Интеграцията е на пауза.</strong> Наличността се потвърждава с доставчика след заявка. За Shopping е необходимо да разполагаме с актуална наличност, съвпадаща цена и завършена онлайн покупка. Нито една стока не е разрешена за експортиране на този етап.</div>
    {failed ? <p className="admin-warning" role="alert">Каталогът не можа да се зареди изцяло. Опитайте отново; непълни резултати не се показват.</p> : report && <>
      <div className="admin-stats">
        {[
          ["Публикувани", report.total, "Проверени записи"],
          ["Основни данни", report.basicComplete, "Попълнени полета, не одобрени оферти"],
          ["За преглед", report.incomplete.length, "Липсващи или невалидни полета"],
          ["За изпращане", report.approvedForExport, "Интеграцията не е активирана"],
        ].map(([label, count, note]) => <div key={label} className="admin-stat"><span>{label}</span><strong>{count}</strong><small>{note}</small></div>)}
      </div>
      <div className="admin-dashboard-grid">
        <section className="admin-panel"><div className="admin-panel-heading"><h2>Проверени полета</h2></div>
          <div className="admin-quick-links">{report.fields.map(field => <div key={field.key} className="py-2 border-b border-white/10"><strong>{field.label}</strong><p className="admin-muted">{field.missing ? field.missing + " за преглед" : "Попълнено във всички проверени записи"}</p></div>)}</div>
          <p className="admin-muted mt-4">Проверяваме наличието и основния формат на данните, не достъпността на снимките, баркодовете, точността на описанията или одобрението от Google.</p>
        </section>
        <section className="admin-panel"><div className="admin-panel-heading"><h2>Преди активиране</h2></div>
          <ul className="list-disc pl-5 space-y-3">
            <li>Потвърдени и актуални наличности и цени.</li>
            <li>Завършване на покупката онлайн; наложен платеж е допустим.</li>
            <li>Условия, цена и срок на доставката.</li>
            <li>Проверка на идентификатори (GTIN/MPN), състояние и изображения.</li>
          </ul>
          <p className="mt-4"><a className="admin-btn" href="https://support.google.com/merchants/answer/7052112" target="_blank" rel="noreferrer">Изисквания на Google ↗</a></p>
        </section>
      </div>
      <section className="admin-panel mt-6"><div className="admin-panel-heading"><h2>Продукти за преглед</h2><Link prefetch={false} className="admin-btn" href="/admin/products">Всички продукти</Link></div>
        {report.incomplete.length ? <>
          <p className="admin-muted mb-3">Показани до 30 от {report.incomplete.length} продукта с непълни основни данни.</p>
          <div className="admin-quick-links">{report.incomplete.slice(0,30).map(row => <Link prefetch={false} key={row.id} href={"/admin/products/"+encodeURIComponent(row.id)+"/edit"}><strong>{row.name}</strong><small>{row.missing.map(key => fieldLabels[key]).join(" · ")}</small></Link>)}</div>
        </> : <p className="admin-muted">{report.total ? "Основните полета са попълнени. Остават проверките за продажба и наличност." : "Няма публикувани продукти."}</p>}
      </section>
    </>}
  </AdminShell>;
}
