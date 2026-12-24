import type {SupabaseClient} from "@supabase/supabase-js";
import {createMerchFactoryOrder,isMerchFactoryOrderingEnabled} from "@/lib/merchfactory";

export async function submitMerchFactoryOrder(db:SupabaseClient,orderId:string){
  if(!isMerchFactoryOrderingEnabled())throw new Error("Merch Factory ordering is paused.");
  const {data:order,error}=await db.from("orders").select("id,order_number,customer_name,email,phone,shipping_address,total_paise,status").eq("id",orderId).single();
  if(error||!order||!["paid","completed"].includes(order.status))throw new Error("A confirmed paid order is required.");
  const {data:rows,error:itemsError}=await db.from("order_items").select("item_snapshot,quantity").eq("order_id",orderId);
  if(itemsError||!rows?.length)throw new Error("Order items could not be loaded.");
  const items=rows.map(row=>({sku:String(row.item_snapshot?.merchfactory_sku||""),quantity:Number(row.quantity)}));
  if(rows.some(row=>row.item_snapshot?.fulfillment_provider!=="merchfactory"||row.item_snapshot?.customization)||items.some(i=>!i.sku||!Number.isInteger(i.quantity)||i.quantity<1)||items.length>20)throw new Error("Order requires valid Merch Factory SKU mappings.");
  const address=(order.shipping_address||{}) as Record<string,string>;
  const line=String(address.line1||"").trim();const words=line.split(/\s+/);let address1="";let address2="";
  for(const word of words){if(!address2&&(address1?`${address1} ${word}`:word).length<=120)address1+=(address1?" ":"")+word;else address2+=(address2?" ":"")+word}
  if(!address2)address2=String(address.landmark||address.city||"").trim();
  if(!address1||address1.length>120||!address2||address2.length>120||!/^\d{6}$/.test(String(address.pincode||""))||!order.phone||!order.email)throw new Error("Shipping details need review before sending to Merch Factory.");
  const reference=`SEA-${String(order.id).replace(/-/g,"")}`;
  const {data:prior,error:priorError}=await db.from("fulfilment_jobs").select("attempts,status,provider_order_id").eq("order_id",orderId).maybeSingle();
  if(priorError)throw priorError;
  if(prior?.provider_order_id&&prior.status!=="failed")return{status:prior.status,providerOrderId:prior.provider_order_id,alreadySubmitted:true};
  const {error:jobError}=await db.from("fulfilment_jobs").upsert({order_id:orderId,provider:"merchfactory",provider_reference:reference,status:"submitting",attempts:Number(prior?.attempts||0)+1,last_error:null},{onConflict:"order_id"});
  if(jobError)throw jobError;
  try{
    const result=await createMerchFactoryOrder({order_ref:reference,payment_method:"prepaid",order_value:Number(order.total_paise)/100,customer:{name:order.customer_name,phone:order.phone,email:order.email,address1,address2,pincode:address.pincode},items});
    if(!result.data?.id)throw new Error("Merch Factory did not return an order ID. Retry with the same reference.");
    const {error:updateError}=await db.from("fulfilment_jobs").update({provider_order_id:result.data.id,status:"submitted",last_error:null}).eq("order_id",orderId);
    if(updateError)throw updateError;
    return{status:"submitted",providerOrderId:result.data.id};
  }catch(error){
    const message=error instanceof Error?error.message:"Merch Factory submission failed.";
    await db.from("fulfilment_jobs").update({status:"failed",last_error:message.slice(0,500)}).eq("order_id",orderId);throw error;
  }
}
