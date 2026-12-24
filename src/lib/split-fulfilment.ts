import type {SupabaseClient} from "@supabase/supabase-js";
import {createHash} from "node:crypto";
import {createPrintroveOrder} from "@/lib/printrove";
import {createMerchFactoryOrder,isMerchFactoryOrderingEnabled} from "@/lib/merchfactory";

type Provider="printrove"|"merchfactory";
type Line={item_snapshot:Record<string,unknown>;quantity:number;unit_price_paise:number};
function printroveKey(orderId:string){
  const hex=createHash("sha256").update("seacholic:printrove:"+orderId).digest("hex").slice(0,32).split("");
  hex[12]="4";hex[16]="8";const h=hex.join("");
  return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join("-");
}
function addressParts(line:string,max:number,fallback=""){
  const parts:string[]=[];let current="";
  for(const word of line.trim().split(/\s+/).filter(Boolean)){
    if(word.length>max)throw new Error("A shipping address word is too long.");
    const next=current?current+" "+word:word;
    if(next.length>max){parts.push(current);current=word}else current=next;
  }
  if(current)parts.push(current);
  if(parts.length===1&&fallback)parts.push(fallback.slice(0,max));
  return parts;
}
export async function submitSplitOrder(db:SupabaseClient,orderId:string){
  const {data:order,error}=await db.from("orders").select("id,order_number,customer_name,email,phone,shipping_address,total_paise,discount_paise,status").eq("id",orderId).single();
  if(error||!order||!["paid","completed"].includes(order.status))throw new Error("A confirmed paid order is required.");
  const {data:raw,error:lineError}=await db.from("order_items").select("item_snapshot,quantity,unit_price_paise").eq("order_id",orderId);
  if(lineError||!raw?.length)throw new Error("Order items could not be loaded.");
  const lines=raw as Line[];
  const providers=[...new Set(lines.map(l=>String(l.item_snapshot?.fulfillment_provider)))];
  if(providers.length!==2||!providers.every(p=>p==="printrove"||p==="merchfactory"))throw new Error("This order cannot be split automatically.");
  const {error:insertError}=await db.from("fulfilment_parts").upsert(providers.map(provider=>({order_id:orderId,provider,status:"queued"})),{onConflict:"order_id,provider",ignoreDuplicates:true});
  if(insertError)throw new Error("Fulfilment parts are unavailable. Apply the fulfilment parts migration.");
  const results=await Promise.all(providers.map(async name=>{
    const provider=name as Provider;
    const {data:part,error:partError}=await db.from("fulfilment_parts").select("status,provider_order_id").eq("order_id",orderId).eq("provider",provider).single();
    if(partError)throw partError;
    if(part?.provider_order_id)return {provider,status:"submitted"};
    const selected=lines.filter(l=>l.item_snapshot.fulfillment_provider===provider);
    try{
      const address=(order.shipping_address||{}) as Record<string,string>;
      if(!address.line1||!address.city||!address.state||!/^\d{6}$/.test(address.pincode||"")||!order.phone||!order.email)throw new Error("Shipping details need review.");
      let id="",reference="";
      if(provider==="printrove"){
        const parts=addressParts(address.line1,55);
        if(parts.length>3)throw new Error("Printrove address is too long.");
        const customer:Record<string,string>={name:String(order.customer_name).slice(0,55),email:order.email,number:order.phone,address1:parts[0]||"",city:address.city,state:address.state,pincode:address.pincode,country:"India"};
        if(parts[1])customer.address2=parts[1];if(parts[2])customer.address3=parts[2];
        const allRetail=lines.reduce((s,l)=>s+l.unit_price_paise*l.quantity,0);
        const retail=selected.reduce((s,l)=>s+l.unit_price_paise*l.quantity,0);
        const discounted=Math.max(1,retail-Math.round(Number(order.discount_paise||0)*retail/Math.max(1,allRetail)));
        const order_products=selected.map(l=>({template_variant_id:Number(l.item_snapshot.printrove_variant_id),quantity:l.quantity}));
        if(order_products.some(l=>!Number.isInteger(l.template_variant_id)||l.template_variant_id<=0))throw new Error("Missing Printrove variant.");
        reference=order.order_number+"-P";
        const result=await createPrintroveOrder({reference_number:reference,retail_price:Number((discounted/100).toFixed(2)),cod:false,shipping_mode:"printrove",customer,order_products},printroveKey(orderId));
        id=String(result.order?.id||"");
      }else{
        if(!isMerchFactoryOrderingEnabled())throw new Error("Merch Factory ordering is paused.");
        const parts=addressParts(address.line1,120,address.city);
        if(parts.length>2||!parts[1])throw new Error("Merch Factory address is too long.");
        const items=selected.map(l=>({sku:String(l.item_snapshot.merchfactory_sku||""),quantity:l.quantity}));
        if(items.length>20||items.some(l=>!l.sku)||selected.some(l=>l.item_snapshot.customization))throw new Error("Invalid Merch Factory items.");
        reference="SEA-"+orderId.replace(/-/g,"");
        const allRetail=lines.reduce((s,l)=>s+l.unit_price_paise*l.quantity,0);
        const retail=selected.reduce((s,l)=>s+l.unit_price_paise*l.quantity,0);
        const declared=Math.max(1,retail-Math.round(Number(order.discount_paise||0)*retail/Math.max(1,allRetail)));
        const result=await createMerchFactoryOrder({order_ref:reference,payment_method:"prepaid",order_value:declared/100,customer:{name:order.customer_name,phone:order.phone,email:order.email,address1:parts[0],address2:parts[1],pincode:address.pincode},items});
        id=String(result.data?.id||"");
      }
      if(!id)throw new Error("Provider did not return an order ID; retry with the same reference.");
      const {error:updateError}=await db.from("fulfilment_parts").update({status:"submitted",provider_order_id:id,provider_reference:reference,last_error:null,updated_at:new Date().toISOString()}).eq("order_id",orderId).eq("provider",provider);
      if(updateError)throw updateError;
      return {provider,status:"submitted"};
    }catch(e){
      const message=e instanceof Error?e.message:"Provider submission failed.";
      await db.from("fulfilment_parts").update({status:"failed",last_error:message.slice(0,500),updated_at:new Date().toISOString()}).eq("order_id",orderId).eq("provider",provider).is("provider_order_id",null);
      return {provider,status:"failed"};
    }
  }));
  const status=results.every(r=>r.status==="submitted")?"submitted":"partial";
  const {error:jobError}=await db.from("fulfilment_jobs").upsert({order_id:orderId,provider:"mixed",status,last_error:status==="partial"?"One or more provider submissions need retry.":null},{onConflict:"order_id"});
  if(jobError)throw jobError;
  return {status,parts:results};
}
