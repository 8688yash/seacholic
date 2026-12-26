import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {createServerClient} from "@supabase/ssr";
import Razorpay from "razorpay";

export const dynamic="force-dynamic";

export async function GET(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const emails=(process.env.ADMIN_EMAILS||"").split(",").map(value=>value.trim().toLowerCase()).filter(Boolean);
  if(!url||!anon)return NextResponse.json({ok:false,stage:"configuration",message:"Admin sign-in is not configured."},{status:503});
  if(!process.env.RAZORPAY_KEY_ID||!process.env.RAZORPAY_KEY_SECRET)return NextResponse.json({ok:false,stage:"configuration",message:"Razorpay Key ID or Key Secret is missing from the server environment."},{status:503});
  const jar=await cookies();
  const auth=createServerClient(url,anon,{cookies:{getAll:()=>jar.getAll(),setAll:items=>{try{items.forEach(({name,value,options})=>jar.set(name,value,options))}catch{}}}});
  const {data:{user}}=await auth.auth.getUser();
  if(!user?.email||!emails.includes(user.email.toLowerCase()))return NextResponse.json({ok:false,stage:"admin_access",message:"Sign in with the Seacholic admin account first."},{status:403});
  const keyId=process.env.RAZORPAY_KEY_ID;
  const mode=keyId?.startsWith("rzp_live_")?"live":keyId?.startsWith("rzp_test_")?"test":"unrecognized";
  try{
    const razorpay=new Razorpay({key_id:keyId!,key_secret:process.env.RAZORPAY_KEY_SECRET!});
    await razorpay.orders.all({count:1});
    return NextResponse.json({ok:true,stage:"credentials",message:"Razorpay accepted the server credentials.",mode,webhookConfigured:Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),liveCheckoutEnabled:process.env.LIVE_CHECKOUT_ENABLED==="true"});
  }catch(error){
    const status=Number((error as {statusCode?:number})?.statusCode||0);
    const message=status===401?"Razorpay rejected the Key ID and Key Secret. They must be a matching pair from the same Razorpay mode.":status===403?"Razorpay authenticated the request but this account cannot access the Orders API.":"Could not reach Razorpay Orders API. Check the Netlify function log and try again.";
    return NextResponse.json({ok:false,stage:status===401?"credentials":status===403?"permissions":"provider_connection",message,mode,status:status||null,webhookConfigured:Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),liveCheckoutEnabled:process.env.LIVE_CHECKOUT_ENABLED==="true"},{status:502});
  }
}
