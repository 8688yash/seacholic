"use client";
import {useState} from "react";
export function FulfilmentRetry({orders}:{orders:Array<{order_id:string;provider:string;status:string}>}){
 const [busy,setBusy]=useState("");const [message,setMessage]=useState("");
 async function retry(id:string){
  setBusy(id);setMessage("");
  try{
   const res=await fetch("/api/admin/fulfilment/retry",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderId:id})});
   const data=await res.json();if(!res.ok)throw new Error(data.error||"Retry failed.");
   setMessage(data.status==="partial"?"Some provider submissions still need attention.":"Retry completed. Status: "+String(data.status));
  }catch(error){setMessage(error instanceof Error?error.message:"Retry failed.")}
  finally{setBusy("")}
 }
 if(!orders.length)return null;
 return <section className="fulfilment-retries"><h2>Orders needing attention</h2>
  {orders.map(o=><div key={o.order_id}><span>{o.order_id} · {o.provider} · {o.status}</span><button className="button button-dark" disabled={Boolean(busy)} onClick={()=>retry(o.order_id)}>{busy===o.order_id?"Retrying…":"Retry"}</button></div>)}
  {message&&<p role="status">{message}</p>}
 </section>
}
