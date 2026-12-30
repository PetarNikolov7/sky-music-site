import type {Metadata} from "next";
import Link from "next/link";
import AdminShell from "@/app/admin/components/AdminShell";
import {requireAdmin} from "@/app/admin/lib/requireAdmin";
import {ACTIVE_STATUSES,STATUS_OPTIONS,courierLabel,filterOrders,formatDate,fulfillmentLabel,orderHref,orderPage,parseOrderFilters,statusLabel,statusTone} from "./orderView";
import "./orders.css";

export const metadata:Metadata={title:"Поръчки – администрация",robots:{index:false,follow:false}};
type OrderRow={
  id:string;order_number:number;status:string;customer_name:string;customer_phone:string;customer_email:string|null;
  fulfillment_method:string;courier:string|null;delivery_city:string|null;delivery_address:string|null;
  courier_office_name:string|null;courier_office_address:string|null;customer_note:string|null;admin_note:string|null;
  submitted_at:string;order_items:{product_name:string;quantity:number}[]|null;
};
const LIMIT=1000;
export default async function AdminOrdersPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const params=await searchParams;
  const {supabase,user,adminProfile}=await requireAdmin();
  const {status,q,page}=parseOrderFilters(params);
  const {data,error,count}=await supabase.from("orders").select(
    "id,order_number,status,customer_name,customer_phone,customer_email,fulfillment_method,courier,delivery_city,delivery_address,courier_office_name,courier_office_address,customer_note,admin_note,submitted_at,order_items(product_name,quantity)",
    {count:"exact"}
  ).order("submitted_at",{ascending:false}).order("id",{ascending:false}).range(0,LIMIT-1);
  const orders=(data??[]) as unknown as OrderRow[];
  const result=filterOrders(orders,status,q),view=orderPage(result,page);
  const total=count??orders.length;
  const stats=[
    {status:"new",label:"Нови",value:orders.filter(o=>o.status==="new").length,hint:"Чакат контакт"},
    {status:"active",label:"Активни",value:orders.filter(o=>ACTIVE_STATUSES.includes(o.status)).length,hint:"Включва новите"},
    {status:"completed",label:"Завършени",value:orders.filter(o=>o.status==="completed").length,hint:"Приключени"},
    {status:"cancelled",label:"Отказани",value:orders.filter(o=>o.status==="cancelled").length,hint:"Запазена история"},
  ];
  return <AdminShell activePage="orders" title="Поръчки" description="Заявки от онлайн магазина" userEmail={user.email} displayName={adminProfile.displayName}>
    {typeof params.deleted==="string"&&<p className="admin-notice" role="status">Поръчка #{params.deleted} беше изтрита.</p>}
    {params.error&&<p className="admin-warning" role="alert">Възникна грешка при действие с поръчка.</p>}
    {error?<div className="admin-warning" role="alert">Поръчките не можаха да се заредят. Опитай отново. <Link className="admin-btn" href="/admin/orders">Презареди</Link></div>:<>
      {total>orders.length&&<p className="admin-warning">Заредени са най-новите {orders.length} от {total} поръчки. Търсенето и броячите обхващат само заредените.</p>}
      <div className="admin-stats admin-order-stats">{stats.map(s=><Link className={"admin-stat "+(status===s.status?"accent":"")} key={s.status} href={orderHref(s.status,q)} aria-current={status===s.status?"page":undefined}><span>{s.label}</span><strong>{s.value}</strong><small>{s.hint}</small></Link>)}</div>
      <section className="admin-panel admin-order-filter" aria-label="Филтри на поръчки">
        <form action="/admin/orders" className="admin-form-fields">
          <label>Търсене<input type="search" name="q" maxLength={120} defaultValue={q} placeholder="Номер, клиент, телефон, продукт…"/></label>
          <label>Статус<select name="status" defaultValue={status}><option value="all">Всички</option><option value="active">Активни</option>{STATUS_OPTIONS.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
          <button className="admin-btn primary" type="submit">Търси</button><Link className="admin-btn" href="/admin/orders">Изчисти</Link>
        </form>
      </section>
      {result.length===0?<div className="admin-empty"><h3>{orders.length?"Няма резултати":"Все още няма поръчки"}</h3><p>{orders.length?"Промени търсенето или статуса.":"Новите заявки от сайта ще се появяват тук."}</p>{orders.length>0&&<Link className="admin-btn" href="/admin/orders">Всички поръчки</Link>}</div>:
      <section className="admin-list admin-order-list" aria-label="Списък с поръчки">
        <div className="admin-list-caption"><span><strong>{view.from}–{view.to}</strong> от {result.length} поръчки{status!=="all"||q?" по филтър":""}</span><Link href="/admin/orders" className="admin-btn">Всички ({orders.length})</Link></div>
        <div className="admin-order-grid admin-order-head" aria-hidden="true"><span>Поръчка / статус</span><span>Продукти</span><span>Клиент</span><span>Доставка</span><span>Действия</span></div>
        {view.items.map(o=>{
          const items=o.order_items??[], first=items[0], units=items.reduce((sum,i)=>sum+i.quantity,0);
          return <article className={"admin-order-grid "+(o.status==="new"?"admin-order-unread":"")} key={o.id}>
            <div className="admin-order-identity"><Link href={"/admin/orders/"+o.id} className="admin-order-number">#{o.order_number}</Link><span className={"admin-order-status "+statusTone(o.status)}>{statusLabel(o.status)}</span><small>{formatDate(o.submitted_at)}</small></div>
            <div><strong>{first?.product_name??"Без продукт"}</strong>{items.length>0&&<small>{units} бр.{items.length>1?" · +"+(items.length-1)+" артикула":""}</small>}{o.customer_note&&<small>Бележка от клиент</small>}{o.admin_note&&<small className="admin-order-note">Вътрешна бележка</small>}</div>
            <div><strong>{o.customer_name}</strong><small><a className="admin-order-contact" href={"tel:"+o.customer_phone}>{o.customer_phone}</a></small>{o.customer_email&&<small>{o.customer_email}</small>}</div>
            <div><strong>{fulfillmentLabel(o.fulfillment_method)}</strong><small>{[courierLabel(o.courier),o.delivery_city].filter(Boolean).join(" · ")}</small>{o.courier_office_name&&<small>{o.courier_office_name}</small>}</div>
            <div className="admin-row-actions"><Link className="admin-btn primary" href={"/admin/orders/"+o.id}>Отвори</Link><a className="admin-btn" href={"tel:"+o.customer_phone}>Обади се</a></div>
          </article>
        })}
        {view.pages>1&&<nav aria-label="Страници с поръчки" className="admin-pagination">{view.page>1?<Link className="admin-btn" href={orderHref(status,q,view.page-1)}>← Назад</Link>:<span className="admin-btn disabled">← Назад</span>}<span>Страница {view.page} / {view.pages}</span>{view.page<view.pages?<Link className="admin-btn" href={orderHref(status,q,view.page+1)}>Напред →</Link>:<span className="admin-btn disabled">Напред →</span>}</nav>}
      </section>}
    </>}
  </AdminShell>;
}
