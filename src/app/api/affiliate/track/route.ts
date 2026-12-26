import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {recordAffiliateClick} from "@/lib/affiliate-business";
export async function POST(req:Request){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return NextResponse.json({error:"Tracking is unavailable."},{status:503});
 try{
  const {code}=await req.json();
  if(typeof code!=="string"||!/^[A-Z0-9-]{3,32}$/.test(code))return NextResponse.json({error:"Invalid referral."},{status:400});
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const clickId=await recordAffiliateClick(db,code);
  return clickId?NextResponse.json({clickId}):NextResponse.json({error:"Referral is not active."},{status:404});
 }catch{return NextResponse.json({error:"Could not record referral."},{status:500})}
}
