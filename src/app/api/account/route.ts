import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";

export async function GET(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bearer=request.headers.get("authorization")||"";
  const token=bearer.startsWith("Bearer ")?bearer.slice(7):"";
  if(!url||!anon||!token)return NextResponse.json({error:"Sign in to view your account."},{status:401});
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(token);
  if(error||!user)return NextResponse.json({error:"Your sign-in session expired. Sign in again."},{status:401});
  const displayName=String(user.user_metadata?.full_name||user.user_metadata?.name||user.user_metadata?.given_name||"");
  if(!service)return NextResponse.json({profile:{displayName,email:user.email||""},orders:[],ordersAvailable:false});
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:profile}=await db.from("profiles").select("display_name").eq("id",user.id).maybeSingle();
  const fields="id,order_number,status,total_paise,created_at";
  const queries=[db.from("orders").select(fields).eq("user_id",user.id).order("created_at",{ascending:false}).limit(25)];
  if(user.email)queries.push(db.from("orders").select(fields).eq("email",user.email.toLowerCase()).order("created_at",{ascending:false}).limit(25));
  const results=await Promise.all(queries);
  const found=new Map<string,any>();
  // Keep the signed-in account usable even if an older Supabase project has not
  // had the optional commerce tables installed yet. Never turn this into a page
  // crash or show internal database details to a customer.
  if(results.some(result=>result.error))return NextResponse.json({profile:{displayName:profile?.display_name||displayName,email:user.email||""},orders:[],ordersAvailable:false});
  for(const result of results)for(const row of result.data||[])found.set(row.id,row);
  const orders=[...found.values()].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).slice(0,25);
  let itemsByOrder:Record<string,any[]>={};
  if(orders.length){const {data:items,error:itemError}=await db.from("order_items").select("order_id,item_snapshot,quantity").in("order_id",orders.map(x=>x.id));if(itemError)return NextResponse.json({profile:{displayName:profile?.display_name||displayName,email:user.email||""},orders:[],ordersAvailable:false});for(const item of items||[])(itemsByOrder[item.order_id]??=[]).push({snapshot:item.item_snapshot,quantity:item.quantity})}
  return NextResponse.json({profile:{displayName:profile?.display_name||displayName,email:user.email||""},orders:orders.map(order=>({...order,items:itemsByOrder[order.id]||[]})),ordersAvailable:true});
}
