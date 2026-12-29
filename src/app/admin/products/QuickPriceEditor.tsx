"use client";
import { useFormStatus } from "react-dom";
import { saveQuickPrice } from "./quickPriceAction";
import { normalizePrice } from "./quickPricePolicy";
import type { ProductFilters } from "./listFilters";

function SaveButton() {
  const {pending} = useFormStatus();
  return <button className="admin-btn primary" type="submit" disabled={pending}>{pending ? "Запазване…" : "Запази"}</button>;
}
export default function QuickPriceEditor({id,name,price,currency,version,formattedPrice,filters,retry}:{
  id:string; name:string; price:number|string|null; currency:string|null; version:string|null;
  formattedPrice:string; filters:ProductFilters; retry:boolean;
}) {
  const current = normalizePrice(price,true);
  if (!current || !version || (currency!=="EUR" && currency!=="BGN")) return <strong className="admin-amount">{formattedPrice}</strong>;
  return <div className="admin-quick-price">
    <strong className="admin-amount">{formattedPrice}</strong>
    <details open={retry || undefined}>
      <summary aria-label={"Промени цената на "+name}>Промени цена</summary>
      <form action={saveQuickPrice}>
        <input type="hidden" name="product_id" value={id}/>
        <input type="hidden" name="previous_price" value={current}/>
        <input type="hidden" name="currency" value={currency}/>
        <input type="hidden" name="version" value={version}/>
        {(["q","category","brand","status","sort","page"] as const).map(key=><input key={key} type="hidden" name={"filter_"+key} value={filters[key]}/>)}
        <label>Нова цена ({currency})
          <input name="new_price" type="text" inputMode="decimal" defaultValue={current.replace(".",",")} maxLength={13} required pattern="[0-9]{1,10}([.,][0-9]{1,2})?" aria-label={"Нова цена на "+name+" в "+currency}/>
        </label>
        <SaveButton/>
      </form>
    </details>
  </div>;
}
