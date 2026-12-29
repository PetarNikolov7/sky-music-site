"use client";
import { useFormStatus } from "react-dom";
import { deleteProductImage } from "./actions";
function DeleteButton(){const {pending}=useFormStatus();return <button className="admin-btn admin-danger" type="submit" disabled={pending}>{pending?"Премахване…":"Изтрий"}</button>;}
export default function ImageDeleteForm({productId,imageId}:{productId:string;imageId:string}){
  return <form action={deleteProductImage.bind(null,productId,imageId)} onSubmit={event=>{if(!window.confirm("Да премахнем ли тази снимка от продукта и Storage? Това не може да се отмени."))event.preventDefault();}}><DeleteButton/></form>;
}
