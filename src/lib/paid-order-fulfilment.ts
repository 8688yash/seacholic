import {recordPaidAffiliateCommission} from "@/lib/affiliate-business";
import type {SupabaseClient} from "@supabase/supabase-js";
import {submitPrintroveOrder} from "@/lib/printrove-fulfilment";
import {submitSplitOrder} from "@/lib/split-fulfilment";
import {submitMerchFactoryOrder} from "@/lib/merchfactory-fulfilment";
import {submitQikinkOrder} from "@/lib/qikink-fulfilment";
async function dispatchOrderToProvider(db:SupabaseClient,orderId:string){try{await recordPaidAffiliateCommission(db,orderId)}catch(error){console.error("Affiliate commission needs reconciliation",error)}const {data:rows,error}=await db.from("order_items").select("item_snapshot").eq("order_id",orderId);if(error||!rows?.length)throw new Error("The paid order has no fulfilment lines.");const snapshots=rows.map((row:any)=>(row.item_snapshot||{}) as Record<string,any>);const hasCustomerArtwork=snapshots.some(snapshot=>Boolean(snapshot.customization?.artwork));if(hasCustomerArtwork){await db.from("fulfilment_jobs").upsert({order_id:orderId,provider:"manual",status:"needs_review",last_error:null},{onConflict:"order_id"});return{status:"needs_review"}}const providers=new Set(snapshots.map(snapshot=>String(snapshot.fulfillment_provider||"manual")));if(providers.size===2&&providers.has("printrove")&&providers.has("merchfactory"))return submitSplitOrder(db,orderId);if(providers.size!==1){await db.from("fulfilment_jobs").upsert({order_id:orderId,provider:"manual",status:"needs_mapping",last_error:"The order contains products from more than one fulfilment provider."},{onConflict:"order_id"});return{status:"needs_mapping"}}const provider=[...providers][0];if(provider==="merchfactory")return submitMerchFactoryOrder(db,orderId);if(provider==="printrove")return submitPrintroveOrder(db,orderId);if(provider==="qikink")return submitQikinkOrder(db,orderId);await db.from("fulfilment_jobs").upsert({order_id:orderId,provider:"manual",status:"needs_mapping",last_error:"This product has no fulfilment provider SKU mapping."},{onConflict:"order_id"});return{status:"needs_mapping"}}

export async function dispatchPaidOrder(db:SupabaseClient,orderId:string){
 try{return await dispatchOrderToProvider(db,orderId)}
 catch(error){
  const {data:job}=await db.from("fulfilment_jobs").select("provider,provider_order_id,attempts").eq("order_id",orderId).maybeSingle();
  if(!job?.provider_order_id){
   const message=error instanceof Error?error.message:"Provider submission failed.";
   await db.from("fulfilment_jobs").upsert({order_id:orderId,provider:job?.provider||"pending",status:"failed",attempts:Number(job?.attempts||0),last_error:message.slice(0,500)},{onConflict:"order_id"});
  }
  throw error;
 }
}
