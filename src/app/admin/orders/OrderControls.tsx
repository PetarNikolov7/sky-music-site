"use client";
import {useState} from "react";
import {useFormStatus} from "react-dom";
import {STATUS_OPTIONS} from "./orderView";
import {deleteOrder,updateOrderStatusAndNote} from "./actions";

function SaveButton({danger=false}:{danger?:boolean}){
  const {pending}=useFormStatus();
  return <button type="submit" className={"admin-btn "+(danger?"admin-danger":"primary")} disabled={pending}>{pending?"Запазване…":danger?"Изтрий окончателно":"Запази промяната"}</button>;
}
export function OrderEditForm({id,status,adminNote}:{id:string;status:string;adminNote:string|null}){
  const [selected,setSelected]=useState(status);
  return <form className="admin-form-fields admin-order-form" action={updateOrderStatusAndNote}>
    <input type="hidden" name="order_id" value={id}/>
    <label>Статус<select name="status" value={selected} onChange={e=>setSelected(e.target.value)}>{!STATUS_OPTIONS.some(s=>s.value===status)&&<option value={status}>{status}</option>}{STATUS_OPTIONS.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
    <label>Вътрешна бележка<textarea name="admin_note" rows={5} defaultValue={adminNote??""} placeholder="Информация за обработката…"/><small>Видима само в администрацията.</small></label>
    {selected!==status&&<label>Бележка към статуса<input name="status_note" placeholder="Напр. Потвърдена по телефона"/><small>Записва се в историята при промяната.</small></label>}
    <SaveButton/>
  </form>;
}
export function OrderDeleteForm({id,number}:{id:string;number:number}){
  return <details className="admin-panel admin-order-danger">
    <summary>Окончателно изтриване</summary>
    <p className="admin-muted">Само за тестови, грешни или спам заявки. За реална отказана поръчка избери статус „Отказана“.</p>
    <form action={deleteOrder} className="admin-form-fields admin-order-form" onSubmit={e=>{if(!window.confirm("Окончателно изтриване на поръчка #"+number+" и историята ѝ?"))e.preventDefault()}}>
      <input type="hidden" name="order_id" value={id}/><input type="hidden" name="order_number" value={number}/>
      <label>Въведи номер {number}<input name="delete_confirmation" inputMode="numeric" required pattern={String(number)} autoComplete="off" placeholder={String(number)}/></label>
      <SaveButton danger/>
    </form>
  </details>;
}
