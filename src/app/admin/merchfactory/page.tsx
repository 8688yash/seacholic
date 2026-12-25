import {cookies} from "next/headers";
import {createServerClient} from "@supabase/ssr";
import {redirect} from "next/navigation";
import Link from "next/link";
import {getMerchFactoryStorefrontProducts,isMerchFactoryOrderingEnabled,checkMerchFactoryCatalogue} from "@/lib/merchfactory";
import {createClient} from "@supabase/supabase-js";
import {FulfilmentRetry} from "@/components/fulfilment-retry";

export const dynamic="force-dynamic";
export default async function MerchFactoryAdmin(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,emails=process.env.ADMIN_EMAILS || "";
  if(!url||!anon||!emails)return <main className="admin-gate"><div className="admin-gate-card"><h1>Admin access is not configured.</h1><Link href="/admin">Back to admin</Link></div></main>;
  const jar=await cookies();const auth=createServerClient(url,anon,{cookies:{getAll:()=>jar.getAll(),setAll:cs=>{try{cs.forEach(({name,value,options})=>jar.set(name,value,options))}catch{}}}});
  const {data:{user}}=await auth.auth.getUser();if(!user)redirect("/account?next=/admin/merchfactory");
  if(!user.email||!emails.split(",").map(x=>x.trim().toLowerCase()).includes(user.email.toLowerCase()))return <main className="admin-gate"><div className="admin-gate-card"><h1>Access restricted.</h1><Link href="/admin">Back to admin</Link></div></main>;
  const [products,connection]=await Promise.all([getMerchFactoryStorefrontProducts(),checkMerchFactoryCatalogue()]);
  let retries:Array<{order_id:string;provider:string;status:string}>=[];
  if(process.env.SUPABASE_SERVICE_ROLE_KEY){
   const db=createClient(url,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
   const {data}=await db.from("fulfilment_jobs").select("order_id,provider,status").in("provider",["merchfactory","mixed"]).in("status",["failed","partial"]).limit(20);
   retries=data||[];
  }
  return <main className="admin-gate"><div className="admin-gate-card"><Link href="/admin">← Back to admin</Link><p className="eyebrow">MERCH FACTORY</p><h1>Merch Factory integration</h1><p>REST API key {process.env.MERCHFACTORY_API_KEY?"configured":"missing"}. Automatic ordering {isMerchFactoryOrderingEnabled()?"enabled":"paused"}.</p><p>Catalogue connection {connection.ok?"working":"needs attention"}. {connection.message}</p><p>{products.length} active supplier products. Listings without a manual price use ₹{Number(process.env.MERCHFACTORY_DEFAULT_PRICE||1299).toLocaleString("en-IN")} and a garment-category preview image until you add product-specific listing details. Products refresh within 15 seconds.</p><Link href="/admin/products" className="button button-dark">Manage products</Link> <Link href="/shop" className="button button-outline">View storefront</Link><FulfilmentRetry orders={retries}/></div></main>;
}
