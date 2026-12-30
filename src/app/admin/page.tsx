import type { Metadata } from "next";
import Link from "next/link";
import AdminShell from "@/app/admin/components/AdminShell";
import { requireAdmin } from "@/app/admin/lib/requireAdmin";

export const metadata: Metadata = { title: "Административно табло", robots: { index: false, follow: false } };
const labels: Record<string,string> = {new:"Нова",contacted:"Свързахме се",confirmed:"Потвърдена",preparing:"Подготвя се",shipped:"Изпратена",completed:"Завършена",cancelled:"Отказана"};
export default async function AdminDashboardPage() {
  const {supabase,user,adminProfile}=await requireAdmin();
  const [total, published, hidden, incoming, active, recent] = await Promise.all([
    supabase.from("products").select("id",{count:"exact",head:true}),
    supabase.from("products").select("id",{count:"exact",head:true}).eq("is_published",true),
    supabase.from("products").select("id",{count:"exact",head:true}).eq("is_published",false),
    supabase.from("orders").select("id",{count:"exact",head:true}).eq("status","new"),
    supabase.from("orders").select("id",{count:"exact",head:true}).in("status",["new","contacted","confirmed","preparing","shipped"]),
    supabase.from("orders").select("id,order_number,status,submitted_at").order("submitted_at",{ascending:false}).limit(5),
  ]);
  const stats=[
    {label:"Нови поръчки",data:incoming,href:"/admin/orders?status=new",sub:"За обработка",accent:true},
    {label:"Активни поръчки",data:active,href:"/admin/orders?status=active",sub:"В процес на обработка"},
    {label:"Публикувани продукти",data:published,href:"/admin/products?status=published",sub:"Видими в магазина"},
    {label:"Скрити продукти",data:hidden,href:"/admin/products?status=hidden",sub:"Чернови и непубликувани"},
  ];
  return <AdminShell activePage="dashboard" title="Табло" description="Преглед на магазина и текущите задачи." userEmail={user.email} displayName={adminProfile.displayName}>
    <div className="admin-workbar"><div><h2>Преглед на магазина</h2><p>{total.error||total.count===null?"Броят на продуктите не е наличен":total.count.toLocaleString("bg-BG")+" продукта общо"}</p></div><Link prefetch={false} href="/admin/products/new" className="admin-btn primary">+ Добави продукт</Link></div>
    <div className="admin-stats">{stats.map(stat=><Link prefetch={false} key={stat.label} href={stat.href} className={"admin-stat "+(stat.accent?"accent":"")}><span>{stat.label}</span><strong>{stat.data.error||stat.data.count===null?"—":stat.data.count.toLocaleString("bg-BG")}</strong><small>{stat.data.error?"Неуспешно зареждане":stat.sub}</small></Link>)}</div>
    <div className="admin-dashboard-grid">
      <section className="admin-panel"><div className="admin-panel-heading"><h2>Последни поръчки</h2><Link prefetch={false} href="/admin/orders" className="admin-btn">Всички поръчки</Link></div>
        {recent.error ? <p className="admin-warning" role="alert">Поръчките не можаха да се заредят.</p> : !recent.data?.length ? <p className="admin-muted">Все още няма поръчки.</p> : <div className="admin-recent-orders">{recent.data.map(order=><Link prefetch={false} key={order.id} href={"/admin/orders/"+order.id}><div><strong>№{order.order_number}</strong><small>{new Intl.DateTimeFormat("bg-BG",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Sofia"}).format(new Date(order.submitted_at))}</small></div><span className={"admin-pill "+(order.status==="new"?"is-live":"is-hidden")}>{labels[order.status]??order.status}</span><span aria-hidden="true">→</span></Link>)}</div>}
      </section>
      <section className="admin-panel"><div className="admin-panel-heading"><h2>Бързи действия</h2></div><div className="admin-quick-links">
        <Link prefetch={false} href="/admin/products"><strong>Управление на продукти</strong><small>Редакция, цени, снимки и характеристики</small></Link>
        <Link prefetch={false} href="/admin/products/new"><strong>Нов продукт</strong><small>Добавяне към каталога</small></Link>
        <Link prefetch={false} href="/admin/products/readiness"><strong>Проверка на каталога</strong><small>Непълни продукти и липсващи данни</small></Link>
        <Link prefetch={false} href="/admin/orders?status=new"><strong>Обработка на поръчки</strong><small>Преглед на новите заявки</small></Link>
        <Link prefetch={false} href="/admin/merchant"><strong>Google Merchant Center</strong><small>Проверка на продуктовите данни преди интеграция</small></Link>
      </div></section>
    </div>
  </AdminShell>;
}
