import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import AdminShell from "@/app/admin/components/AdminShell";
import {requireAdmin} from "@/app/admin/lib/requireAdmin";
import {OrderDeleteForm,OrderEditForm} from "../OrderControls";
import {courierLabel,formatDate,formatPrice,fulfillmentLabel,paymentLabel,statusLabel,statusTone} from "../orderView";
import "../orders.css";

export const metadata:Metadata={title:"Детайл на поръчка – администрация",robots:{index:false,follow:false}};
type Order={
  id:string;order_number:number;status:string;source:string;customer_name:string;customer_phone:string;customer_email:string|null;
  fulfillment_method:string;courier:string|null;delivery_city:string|null;delivery_address:string|null;
  courier_office_id:string|null;courier_office_name:string|null;courier_office_address:string|null;payment_method:string;
  delivery_price_amount:number|string|null;currency:string;customer_note:string|null;admin_note:string|null;
  submitted_at:string;confirmed_at:string|null;shipped_at:string|null;completed_at:string|null;updated_at:string;
};
type Item={id:string;product_name:string;product_sku:string|null;quantity:number;unit_price_amount:number|string|null;currency:string};
type Event={id:string;previous_status:string|null;new_status:string;note:string|null;created_at:string};
function Info({label,value}:{label:string;value:React.ReactNode}){
  return <div className="admin-order-info"><dt>{label}</dt><dd>{value??"—"}</dd></div>;
}
export default async function AdminOrderDetailPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{updated?:string;error?:string}>}){
  const {id}=await params,messages=await searchParams;
  const {supabase,user,adminProfile}=await requireAdmin();
  const {data:orderData,error:orderError}=await supabase.from("orders").select("*").eq("id",id).maybeSingle();
  if(orderError||!orderData)notFound();
  const order=orderData as Order;
  const [itemResult,eventResult]=await Promise.all([
    supabase.from("order_items").select("id, product_name, product_sku, quantity, unit_price_amount, currency").eq("order_id",id).order("created_at",{ascending:true}),
    supabase.from("order_status_events").select("id, previous_status, new_status, note, created_at").eq("order_id",id).order("created_at",{ascending:false})
  ]);
  const items=(itemResult.data??[]) as Item[],events=(eventResult.data??[]) as Event[];
  return <AdminShell activePage="orders" title={"Поръчка #"+order.order_number} description={"Получена: "+formatDate(order.submitted_at)} userEmail={user.email} displayName={adminProfile.displayName}>
    <div className="admin-workbar"><div className="admin-actions"><Link href="/admin/orders" className="admin-btn">← Поръчки</Link><span className={"admin-order-status "+statusTone(order.status)}>{statusLabel(order.status)}</span></div><div className="admin-actions"><a className="admin-btn primary" href={"tel:"+order.customer_phone}>Обади се на клиента</a>{order.customer_email&&<a className="admin-btn" href={"mailto:"+order.customer_email}>Имейл</a>}</div></div>
    {messages.updated&&<p role="status" className="admin-notice">Промените са запазени.</p>}
    {messages.error&&<p role="alert" className="admin-warning">{messages.error}</p>}
    <div className="admin-order-detail">
      <section className="admin-panel admin-order-products">
        <div className="admin-panel-heading"><h2>Продукти</h2>{!itemResult.error&&<span className="admin-muted">{items.length} артикула</span>}</div>
        {itemResult.error?<p className="admin-warning">Продуктите не можаха да се заредят.</p>:items.length===0?<p className="admin-muted">Няма записани продукти.</p>:<div className="admin-order-items">
          {items.map(item=><div key={item.id} className="admin-order-item"><div><strong>{item.product_name}</strong>{item.product_sku&&<small>SKU: {item.product_sku}</small>}</div><span>{item.quantity} бр.</span><div><strong>{formatPrice(item.unit_price_amount,item.currency)}</strong><small>единична цена</small></div></div>)}
        </div>}
      </section>
      <section className="admin-panel admin-order-manage">
        <div className="admin-panel-heading"><h2>Обработка на поръчката</h2></div>
        <OrderEditForm key={order.id+":"+order.status+":"+order.updated_at} id={order.id} status={order.status} adminNote={order.admin_note}/>
      </section>
      <section className="admin-panel admin-order-delivery">
        <div className="admin-panel-heading"><h2>Клиент и доставка</h2></div>
        <dl className="admin-order-info-grid">
          <Info label="Клиент" value={order.customer_name}/><Info label="Телефон" value={<a href={"tel:"+order.customer_phone} className="admin-order-contact">{order.customer_phone}</a>}/>
          <Info label="Имейл" value={order.customer_email?<a href={"mailto:"+order.customer_email} className="admin-order-contact">{order.customer_email}</a>:null}/>
          <Info label="Получаване" value={fulfillmentLabel(order.fulfillment_method)}/>
          {order.courier&&<Info label="Куриер" value={courierLabel(order.courier)}/>}
          {order.delivery_city&&<Info label="Град" value={order.delivery_city}/>}
          {order.delivery_address&&<Info label="Адрес" value={order.delivery_address}/>}
          {order.courier_office_name&&<Info label="Офис / автомат" value={order.courier_office_name}/>}
          {order.courier_office_address&&<Info label="Адрес на офис / автомат" value={order.courier_office_address}/>}
          {order.courier_office_id&&<Info label="Код на офис / автомат" value={order.courier_office_id}/>}
          <Info label="Плащане" value={paymentLabel(order.payment_method)}/>
          <Info label="Цена за доставка" value={order.delivery_price_amount===null?"За уточняване":formatPrice(order.delivery_price_amount,order.currency)}/>
        </dl>
        {order.customer_note&&<div className="admin-order-customer-note"><h3>Бележка от клиента</h3><p>{order.customer_note}</p></div>}
      </section>
      <section className="admin-panel admin-order-history">
        <div className="admin-panel-heading"><h2>История на статусите</h2></div>
        {eventResult.error?<p className="admin-warning">Историята не можа да се зареди.</p>:events.length===0?<p className="admin-muted">Няма записана история.</p>:<ol className="admin-order-timeline">{events.map(event=><li key={event.id}><span className={"admin-order-status "+statusTone(event.new_status)}>{statusLabel(event.new_status)}</span><small>{formatDate(event.created_at)}{event.previous_status?" · от "+statusLabel(event.previous_status):""}</small>{event.note&&<p>{event.note}</p>}</li>)}</ol>}
      </section>
      <details className="admin-panel admin-order-extra"><summary>Допълнителна информация</summary><dl className="admin-order-info-grid"><Info label="Източник" value={order.source}/><Info label="Потвърдена на" value={formatDate(order.confirmed_at)}/><Info label="Изпратена на" value={formatDate(order.shipped_at)}/><Info label="Завършена на" value={formatDate(order.completed_at)}/><Info label="Последно обновяване" value={formatDate(order.updated_at)}/></dl></details>
      <OrderDeleteForm id={order.id} number={order.order_number}/>
    </div>
  </AdminShell>;
}
