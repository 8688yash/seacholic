import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {createServerClient} from "@supabase/ssr";
import {createClient} from "@supabase/supabase-js";
import {getPrintroveAdminVariants} from "@/lib/printrove";

async function authorize(){
  if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||!process.env.SUPABASE_SERVICE_ROLE_KEY||!process.env.ADMIN_EMAILS)return{error:NextResponse.json({error:"Admin access is not configured."},{status:503})};
  const jar=await cookies();
  const auth=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{cookies:{getAll:()=>jar.getAll(),setAll:cs=>{try{cs.forEach(({name,value,options})=>jar.set(name,value,options))}catch{}}}});
  const {data:{user}}=await auth.auth.getUser();
  const allowed=process.env.ADMIN_EMAILS.split(",").map(x=>x.trim().toLowerCase());
  if(!user?.email||!allowed.includes(user.email.toLowerCase()))return{error:NextResponse.json({error:"Admin access required."},{status:403})};
  return{db:createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}})};
}

export async function GET(){
  const access=await authorize();if("error" in access)return access.error;
  try{return NextResponse.json({variants:await getPrintroveAdminVariants()})}catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Could not load Printrove variants."},{status:502})}
}

export async function POST(req:Request){
  const access=await authorize();if("error" in access)return access.error;
  try{
    const body=await req.json();const prices=body?.prices;
    if(!Array.isArray(prices)||prices.length>1000)return NextResponse.json({error:"Send a valid price list."},{status:400});
    const rows=[] as Array<{variant_id:string;product_id:number;sku:string;retail_price_paise:number}>;
    const deletions=[] as string[];
    for(const item of prices){
      const variantId=String(item?.variantId||"");const amount=Number(item?.price);
      if(!/^\d+$/.test(variantId)||!Number.isInteger(Number(item?.productId))||!Number.isFinite(amount)||amount<0||amount>100000)return NextResponse.json({error:"Each price must be between ₹0 and ₹100,000."},{status:400});
      if(amount===0){deletions.push(variantId);continue}
      rows.push({variant_id:variantId,product_id:Number(item.productId),sku:String(item.sku||"").slice(0,120),retail_price_paise:Math.round(amount*100)});
    }
    if(rows.length){const {error}=await access.db.from("printrove_variant_prices").upsert(rows,{onConflict:"variant_id"});if(error)throw error}
    if(deletions.length){const {error}=await access.db.from("printrove_variant_prices").delete().in("variant_id",deletions);if(error)throw error}
    return NextResponse.json({saved:rows.length,cleared:deletions.length});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Could not save prices. Apply the Supabase schema and retry."},{status:500})}
}
