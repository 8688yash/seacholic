import type {SupabaseClient} from "@supabase/supabase-js";
import {affiliateRateForSale,RECRUIT_OVERRIDE_BPS} from "@/lib/affiliate-rates";

export async function recordAffiliateClick(db:SupabaseClient,code:string){
 const {data:profile,error}=await db.from("affiliate_profiles").select("user_id").eq("referral_code",code).eq("status","approved").maybeSingle();
 if(error||!profile)return null;
 const {data,error:insertError}=await db.from("affiliate_clicks").insert({affiliate_id:profile.user_id,referral_code:code}).select("id").single();
 if(insertError)throw insertError;
 return data.id as string;
}
export async function attributeAffiliateOrder(db:SupabaseClient,orderId:string,clickId:unknown,buyerId:string|null,buyerEmail:string){
 if(typeof clickId!=="string"||!/^[0-9a-f-]{36}$/i.test(clickId))return;
 const {data:click}=await db.from("affiliate_clicks").select("affiliate_id,referral_code,created_at").eq("id",clickId).maybeSingle();
 if(!click||click.affiliate_id===buyerId||Date.now()-new Date(click.created_at).getTime()>30*86400000)return;
 const {data:profile}=await db.from("affiliate_profiles").select("status").eq("user_id",click.affiliate_id).maybeSingle();
 if(profile?.status!=="approved")return;
 const {data:application}=await db.from("affiliate_applications").select("email").eq("user_id",click.affiliate_id).maybeSingle();
 if(application?.email?.trim().toLowerCase()===buyerEmail.trim().toLowerCase())return;
 const {error}=await db.from("affiliate_attributions").insert({order_id:orderId,affiliate_id:click.affiliate_id,referral_code:click.referral_code,clicked_at:click.created_at});
 if(error&&error.code!=="23505")throw error;
}
export async function recordPaidAffiliateCommission(db:SupabaseClient,orderId:string){
 const {data:attribution,error}=await db.from("affiliate_attributions").select("affiliate_id").eq("order_id",orderId).maybeSingle();
 if(error)throw error;
 if(!attribution)return;
 const {data:order}=await db.from("orders").select("subtotal_paise,discount_paise,status").eq("id",orderId).single();
 if(!order||!["paid","completed"].includes(order.status))return;
 const {data:profile}=await db.from("affiliate_profiles").select("status,invited_by_affiliate_id").eq("user_id",attribution.affiliate_id).single();
 if(profile?.status!=="approved")return;
 const {data:existing}=await db.from("commission_ledger").select("id").eq("order_id",orderId).eq("affiliate_id",attribution.affiliate_id).eq("commission_type","direct").maybeSingle();
 if(existing)return;
 const month=new Date();month.setUTCDate(1);month.setUTCHours(0,0,0,0);
 const {count}=await db.from("commission_ledger").select("id",{count:"exact",head:true}).eq("affiliate_id",attribution.affiliate_id).eq("commission_type","direct").neq("status","reversed").gte("created_at",month.toISOString());
 const bps=affiliateRateForSale((count||0)+1).bps;
 const net=Math.max(0,Number(order.subtotal_paise)-Number(order.discount_paise));
 const rows:{affiliate_id:string;order_id:string;commission_type:string;rate_basis_points:number;amount_paise:number;status:string}[]=[{affiliate_id:attribution.affiliate_id,order_id:orderId,commission_type:"direct",rate_basis_points:bps,amount_paise:Math.round(net*bps/10000),status:"pending"}];
 if(profile.invited_by_affiliate_id)rows.push({affiliate_id:profile.invited_by_affiliate_id,order_id:orderId,commission_type:"recruit_override",rate_basis_points:RECRUIT_OVERRIDE_BPS,amount_paise:Math.round(net*RECRUIT_OVERRIDE_BPS/10000),status:"pending"});
 const {error:insertError}=await db.from("commission_ledger").upsert(rows,{onConflict:"affiliate_id,order_id,commission_type",ignoreDuplicates:true});
 if(insertError)throw insertError;
}

