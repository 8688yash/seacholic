import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {createServerClient} from "@supabase/ssr";
import {createClient} from "@supabase/supabase-js";
import {dispatchPaidOrder} from "@/lib/paid-order-fulfilment";

export async function POST(req:Request){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,key=process.env.SUPABASE_SERVICE_ROLE_KEY,emails=process.env.ADMIN_EMAILS || "";
 if(!url||!anon||!key||!emails)return NextResponse.json({error:"Admin access is not configured."},{status:503});
 const jar=await cookies();const auth=createServerClient(url,anon,{cookies:{getAll:()=>jar.getAll(),setAll:cs=>{try{cs.forEach(({name,value,options})=>jar.set(name,value,options))}catch{}}}});
 const {data:{user}}=await auth.auth.getUser();
 if(!user?.email||!emails.split(",").map(x=>x.trim().toLowerCase()).includes(user.email.toLowerCase()))return NextResponse.json({error:"Admin access required."},{status:403});
 try{
  const {orderId}=await req.json();
  if(typeof orderId!=="string"||!/^[-a-f0-9]{36}$/i.test(orderId))return NextResponse.json({error:"A valid order ID is required."},{status:400});
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:order,error}=await db.from("orders").select("status").eq("id",orderId).single();
  if(error||!["paid","completed"].includes(order?.status))return NextResponse.json({error:"A confirmed paid order is required."},{status:400});
  return NextResponse.json(await dispatchPaidOrder(db,orderId));
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Fulfilment retry failed."},{status:502})}
}
