"use client";
import type {ReactNode} from "react";
import {useFormStatus} from "react-dom";

export function SpecSubmit({children,danger=false,primary=false}:{children:ReactNode;danger?:boolean;primary?:boolean}){
  const {pending}=useFormStatus();
  return <button type="submit" className={"admin-btn"+(primary?" primary":"")+(danger?" admin-danger":"")} disabled={pending}>{pending?"Запазване…":children}</button>;
}
export function ConfirmSpecForm({action,message,children,className}:{action:(data:FormData)=>Promise<void>;message:string;children:ReactNode;className?:string}){
  return <form action={action} className={className} onSubmit={event=>{if(!window.confirm(message))event.preventDefault();}}>{children}</form>;
}
