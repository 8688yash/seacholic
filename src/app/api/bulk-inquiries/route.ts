import {randomUUID} from "node:crypto";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";

export const runtime="nodejs";
const clean=(value:unknown,max:number)=>typeof value==="string"?value.trim().slice(0,max):"";
export async function POST(request:Request){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return NextResponse.json({error:"The enquiry form is temporarily unavailable. Please email seacholic@gmail.com or support@seacholic.in."},{status:503});
 try{const body=await request.json();if(clean(body.website,200))return NextResponse.json({received:true});const name=clean(body.name,80),organisation=clean(body.organisation,100),email=clean(body.email,254).toLowerCase(),phone=clean(body.phone,24),interest=clean(body.interest,80),message=clean(body.message,1200),quantity=Number(body.quantity);if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||phone.replace(/\D/g,"").length<8||!Number.isInteger(quantity)||quantity<10||quantity>5000||!interest||message.length<10)return NextResponse.json({error:"Please check your contact details, quantity and order description."},{status:400});const reference=`BULK-${randomUUID().slice(0,8).toUpperCase()}`;const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const {error}=await db.from("admin_audit_log").insert({actor_id:null,action:"bulk_order.inquiry",entity_type:"bulk_inquiry",entity_id:reference,detail:{reference,name,organisation,email,phone,quantity,interest,message}});if(error)throw error;return NextResponse.json({received:true,reference})}catch{return NextResponse.json({error:"We couldn’t save your enquiry just now. Please try again or email seacholic@gmail.com or support@seacholic.in."},{status:500})}
}
