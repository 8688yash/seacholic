import {createClient} from "@supabase/supabase-js";
import {dispatchPaidOrder} from "../../src/lib/paid-order-fulfilment";

export const config={schedule:"*/15 * * * *"};
export default async function retryFulfilment(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return;
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:jobs,error}=await db.from("fulfilment_jobs").select("order_id,status,provider_order_id")
  .in("status",["failed","partial","queued","submitting"]).order("created_at",{ascending:true}).limit(10);
 if(error){console.error("Could not load fulfilment retry queue.");return}
 for(const job of jobs||[]){
  if(job.provider_order_id)continue;
  const {data:order}=await db.from("orders").select("status").eq("id",job.order_id).maybeSingle();
  if(!order||!["paid","completed"].includes(order.status))continue;
  try{await dispatchPaidOrder(db,job.order_id)}catch{console.error("Fulfilment retry needs attention",job.order_id)}
 }
}
