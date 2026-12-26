import type {SupabaseClient} from "@supabase/supabase-js";
import {randomBytes} from "node:crypto";

export async function affiliateAdminData(db:SupabaseClient){
 const [applications,profiles,ledger,clicks]=await Promise.all([
  db.from("affiliate_applications").select("*").order("created_at",{ascending:false}).limit(500),
  db.from("affiliate_profiles").select("*").order("created_at",{ascending:false}).limit(500),
  db.from("commission_ledger").select("*").order("created_at",{ascending:false}).limit(1000),
  db.from("affiliate_clicks").select("affiliate_id,created_at").order("created_at",{ascending:false}).limit(1000)
 ]);
 for(const result of [applications,profiles,ledger,clicks])if(result.error)throw result.error;
 return {applications:applications.data||[],profiles:profiles.data||[],ledger:ledger.data||[],clicks:clicks.data||[]};
}
export async function reviewAffiliate(db:SupabaseClient,actor:string,body:Record<string,unknown>){
 const id=String(body.id||""),action=String(body.action||"");
 if(action==="approve"||action==="reject"){
  const {data:app,error}=await db.from("affiliate_applications").select("*").eq("id",id).single();
  if(error||!app||app.status!=="pending")throw new Error("Application is no longer pending.");
  if(action==="approve"){
   const code=String(body.code||"").trim().toUpperCase()||"SEA-"+randomBytes(4).toString("hex").toUpperCase();
   if(!/^[A-Z0-9-]{3,32}$/.test(code))throw new Error("Use 3–32 letters, numbers or hyphens for the code.");
   let invited:string|null=null;
   if(app.invited_by_code){const {data}=await db.from("affiliate_profiles").select("user_id").eq("referral_code",app.invited_by_code).eq("status","approved").maybeSingle();invited=data?.user_id||null}
   const {error:profileError}=await db.from("affiliate_profiles").upsert({user_id:app.user_id,status:"approved",referral_code:code,invited_by_affiliate_id:invited,commission_basis_points:2000},{onConflict:"user_id"});
   if(profileError)throw new Error("Could not issue the code. It may already be in use.");
  }
  const {error:updateError}=await db.from("affiliate_applications").update({status:action==="approve"?"approved":"rejected",reviewed_by:actor,reviewed_at:new Date().toISOString(),review_note:String(body.note||"").slice(0,500)}).eq("id",id);
  if(updateError)throw updateError;
 }else if(action==="suspend"||action==="resume"){
  const {error}=await db.from("affiliate_profiles").update({status:action==="suspend"?"suspended":"approved"}).eq("user_id",id);if(error)throw error;
 }else if(action==="approve-commission"||action==="mark-paid"||action==="reverse-commission"){
  const {error}=await db.from("commission_ledger").update({status:action==="approve-commission"?"approved":action==="mark-paid"?"paid":"reversed"}).eq("id",id).in("status",action==="approve-commission"?["pending"]:action==="mark-paid"?["approved"]:["pending","approved","paid"]);if(error)throw error;
 }else throw new Error("Unknown affiliate action.");
}
