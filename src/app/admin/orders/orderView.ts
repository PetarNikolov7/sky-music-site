export const STATUS_OPTIONS = [
  {value:"new",label:"Нова"},
  {value:"contacted",label:"Свързахме се"},
  {value:"confirmed",label:"Потвърдена"},
  {value:"preparing",label:"Подготвя се"},
  {value:"shipped",label:"Изпратена"},
  {value:"completed",label:"Завършена"},
  {value:"cancelled",label:"Отказана"},
] as const;
export const ACTIVE_STATUSES = ["new","contacted","confirmed","preparing","shipped"];
export const ORDER_PAGE_SIZE = 25;
export function statusLabel(status:string){return STATUS_OPTIONS.find(s=>s.value===status)?.label ?? status}
export function statusTone(status:string){
  return ({new:"new",contacted:"progress",confirmed:"confirmed",preparing:"progress",shipped:"shipped",completed:"complete",cancelled:"cancelled"} as Record<string,string>)[status] ?? "unknown";
}
export function fulfillmentLabel(value:string){
  return ({pickup_store:"Вземане от магазина",courier_office:"Куриерски офис",courier_locker:"Автомат",courier_address:"Доставка до адрес",to_confirm:"За уточняване"} as Record<string,string>)[value] ?? value;
}
export function courierLabel(value:string|null){return value ? ({econt:"Еконт",speedy:"Спиди"} as Record<string,string>)[value.toLowerCase()] ?? value : ""}
export function paymentLabel(value:string){
  return ({cash_on_delivery:"Наложен платеж",pay_in_store:"Плащане в магазина",to_confirm:"За уточняване"} as Record<string,string>)[value] ?? value;
}
export function formatDate(value:string|null){
  if(!value || !Number.isFinite(Date.parse(value))) return "—";
  return new Intl.DateTimeFormat("bg-BG",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Sofia"}).format(new Date(value));
}
export function formatPrice(value:number|string|null,currency:string){
  if(value===null||value===undefined||value==="")return "—";
  const n=Number(value);
  return Number.isFinite(n)?new Intl.NumberFormat("bg-BG",{minimumFractionDigits:2,maximumFractionDigits:2}).format(n)+" "+currency:String(value)+" "+currency;
}
type SearchOrder={
  order_number:number;status:string;customer_name:string;customer_phone:string;customer_email:string|null;
  delivery_city:string|null;delivery_address:string|null;customer_note:string|null;admin_note:string|null;
  courier?:string|null;courier_office_name?:string|null;courier_office_address?:string|null;
  order_items:{product_name:string;quantity:number}[]|null;
};
type Params=Record<string,string|string[]|undefined>;
export function parseOrderFilters(params:Params){
  const read=(key:string)=>typeof params[key]==="string"?params[key]:"";
  const raw=read("status"), page=Number(read("page"));
  return {status:raw==="active"||STATUS_OPTIONS.some(s=>s.value===raw)?raw:"all",q:read("q").trim().slice(0,120),page:Number.isSafeInteger(page)&&page>0?page:1};
}
export function filterOrders<T extends SearchOrder>(orders:T[],status:string,q:string){
  const query=q.trim().toLocaleLowerCase("bg-BG");
  const phoneQuery=/^[+\d\s().-]+$/.test(query)?query.replace(/\D/g,""):"";
  return orders.filter(order=>{
    if(status!=="all" && (status==="active"?!ACTIVE_STATUSES.includes(order.status):order.status!==status))return false;
    if(!query)return true;
    if(/^#\d+$/.test(query))return String(order.order_number)===query.slice(1);
    if(phoneQuery.length>=3&&order.customer_phone.replace(/\D/g,"").includes(phoneQuery))return true;
    return [String(order.order_number),order.customer_name,order.customer_phone,order.customer_email,order.delivery_city,order.delivery_address,order.courier_office_name,order.courier_office_address,courierLabel(order.courier??null),order.customer_note,order.admin_note,...(order.order_items??[]).map(i=>i.product_name)].filter(Boolean).join(" ").toLocaleLowerCase("bg-BG").includes(query);
  });
}
export function orderPage<T>(items:T[],requested:number){
  const pages=Math.max(1,Math.ceil(items.length/ORDER_PAGE_SIZE));
  const page=Math.min(pages,Math.max(1,requested));
  const from=(page-1)*ORDER_PAGE_SIZE;
  return {page,pages,from:items.length?from+1:0,to:Math.min(items.length,from+ORDER_PAGE_SIZE),items:items.slice(from,from+ORDER_PAGE_SIZE)};
}
export function orderHref(status:string,q:string,page=1){
  const params=new URLSearchParams();
  if(status!=="all")params.set("status",status);
  if(q.trim())params.set("q",q.trim());
  if(page>1)params.set("page",String(page));
  return "/admin/orders"+(params.size?"?"+params.toString():"");
}
