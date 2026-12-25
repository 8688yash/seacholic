import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {createServerClient} from "@supabase/ssr";
import {createClient} from "@supabase/supabase-js";

const statuses=["needs_review","approved_for_print","in_production","shipped","delivered","cancelled"] as const;
export async function POST(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,key=process.env.SUPABASE_SERVICE_ROLE_KEY,emails=process.env.ADMIN_EMAILS || "";
  if(!url||!anon||!key||!emails)return NextResponse.json({error:"Admin access is not configured."},{status:503});
  const jar=await cookies();const auth=createServerClient(url,anon,{cookies:{getAll:()=>jar.getAll(),setAll:cs=>{try{cs.forEach(({name,value,options})=>jar.set(name,value,options))}catch{}}}});
  const {data:{user}}=await auth.auth.getUser();const allowed=emails.split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);if(!user?.email||!allowed.includes(user.email.toLowerCase()))return NextResponse.json({error:"Admin access required."},{status:403});
  try{
    const body=await request.json();const orderId=String(body.orderId||"");const status=String(body.status||"");const trackingNumber=String(body.trackingNumber||"").trim();const trackingUrl=String(body.trackingUrl||"").trim();
    if(!/^[0-9a-f-]{36}$/i.test(orderId)||!statuses.includes(status as typeof statuses[number])||trackingNumber.length>100||trackingUrl.length>500)return NextResponse.json({error:"Enter a valid custom order status and tracking details."},{status:400});
    if(trackingUrl){let parsed:URL;try{parsed=new URL(trackingUrl)}catch{return NextResponse.json({error:"Tracking link must be a valid HTTPS URL."},{status:400})}if(parsed.protocol!=="https:")return NextResponse.json({error:"Tracking link must use HTTPS."},{status:400})}
    const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const {data:order,error}=await db.from("orders").select("id,status").eq("id",orderId).maybeSingle();if(error||!order)return NextResponse.json({error:"Order not found."},{status:404});
    const {data:items,error:itemError}=await db.from("order_items").select("item_snapshot").eq("order_id",orderId);if(itemError)throw itemError;const custom=(items||[]).some(row=>Boolean((row.item_snapshot as any)?.customization?.artwork));if(!custom)return NextResponse.json({error:"Manual review updates are only available for custom artwork orders."},{status:400});
    const patch={order_id:orderId,provider:"manual",status,tracking_number:trackingNumber||null,tracking_url:trackingUrl||null,last_error:null};const {error:saveError}=await db.from("fulfilment_jobs").upsert(patch,{onConflict:"order_id"});if(saveError)throw saveError;
    try{await db.from("admin_audit_log").insert({actor_id:user.id,action:"custom_order.status",entity_type:"order",entity_id:orderId,detail:{status,trackingNumber,trackingUrl}})}catch{}
    return NextResponse.json({saved:true,status,trackingNumber,trackingUrl});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Could not update custom order."},{status:500})}
}
