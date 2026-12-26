import {AffiliateProducts,AffiliateShare} from "@/components/affiliate-products";
import {Header,Footer} from "@/components/storefront";
import {cookies} from "next/headers";import {createServerClient} from "@supabase/ssr";import {createClient} from "@supabase/supabase-js";import {redirect} from "next/navigation";import Link from "next/link";import {Anchor,ArrowRight,Link2} from "lucide-react";
export const dynamic="force-dynamic";
export default async function AffiliateDashboard(){if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)redirect("/affiliate/login");const jar=await cookies();const auth=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{cookies:{getAll:()=>jar.getAll(),setAll:cs=>{try{cs.forEach(({name,value,options})=>jar.set(name,value,options))}catch{}}}});const {data:{user}}=await auth.auth.getUser();if(!user)redirect("/affiliate/login");if(!process.env.SUPABASE_SERVICE_ROLE_KEY)return <main className="admin-gate"><div className="admin-gate-card"><Anchor/><h1>Affiliate portal is being connected.</h1><p>Account access is ready; commission data needs the server database key.</p><Link href="/affiliate" className="button button-dark">Programme details</Link></div></main>;const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});const {data:profile}=await db.from("affiliate_profiles").select("referral_code,status,commission_basis_points").eq("user_id",user.id).maybeSingle();if(!profile||profile.status!=="approved")return <main className="admin-gate"><div className="admin-gate-card"><Anchor/><span className="eyebrow">AFFILIATE ACCESS</span><h1>{profile?.status==="pending"?"Your application is in review.":"No approved affiliate account found."}</h1><p>{profile?.status==="pending"?"We’ll let you know when your account is approved.":"Apply to join the SEACHOLIC affiliate crew, then return here after approval."}</p><Link href="/affiliate" className="button button-dark">Programme details <ArrowRight size={16}/></Link></div></main>;const [{data:entries,error},{count:clicks},{count:sales}]=await Promise.all([
 db.from("commission_ledger").select("amount_paise,status,created_at,commission_type,order_id").eq("affiliate_id",user.id).order("created_at",{ascending:false}).limit(1000),
 db.from("affiliate_clicks").select("id",{count:"exact",head:true}).eq("affiliate_id",user.id),
 db.from("commission_ledger").select("id",{count:"exact",head:true}).eq("affiliate_id",user.id).eq("commission_type","direct").neq("status","reversed")
 ]);
 const ledger=entries||[];
 const pending=ledger.filter(x=>x.status==="pending").reduce((n,x)=>n+x.amount_paise,0);
 const approved=ledger.filter(x=>x.status==="approved").reduce((n,x)=>n+x.amount_paise,0);
 const paid=ledger.filter(x=>x.status==="paid").reduce((n,x)=>n+x.amount_paise,0);
 const month=new Date();month.setUTCDate(1);month.setUTCHours(0,0,0,0);
 const monthSales=ledger.filter(x=>x.commission_type==="direct"&&x.status!=="reversed"&&new Date(x.created_at)>=month).length;
 const rate=monthSales<5?20:monthSales<15?25:monthSales<30?30:35;
 const money=(n:number)=>"₹"+(n/100).toLocaleString("en-IN");
 return <><Header/><main className="aff-page aff-dashboard"><section className="aff-dash-hero"><span className="aff-kicker">SEACHOLIC / PARTNER DASHBOARD</span><h1>Your partner workspace.</h1><p>Signed in as {user.email}</p></section>
 <div className="aff-metric-grid">{[
 ["Referral clicks",String(clicks||0)],["Attributed orders",String(sales||0)],["Pending",money(pending)],["Approved",money(approved)],["Paid",money(paid)]
 ].map(([label,value])=><article key={label}><span>{label}</span><b>{value}</b></article>)}</div>
 <section className="aff-progress"><span className="aff-kicker">MONTHLY PROGRESS</span><h2>{monthSales} direct sales · {rate}% next-sale rate</h2><div><i style={{width:Math.min(100,monthSales/31*100)+"%"}}/></div><p>Monthly tiers reset at the start of each UTC month. Commission is calculated when a paid order is recorded.</p></section>
 <AffiliateShare code={profile.referral_code}/><AffiliateProducts code={profile.referral_code}/>
 <section className="aff-statement"><span className="aff-kicker">COMMISSION ACTIVITY</span><h2>Your statement</h2>{error&&<p>Statement unavailable. Please contact support.</p>}
 {ledger.length?ledger.map((x,i)=><div className="aff-admin-row" key={i}><span>{new Date(x.created_at).toLocaleDateString("en-IN")} · {x.commission_type.replace("_"," ")}</span><span>{x.status}</span><b>{money(x.amount_paise)}</b></div>):<p>Eligible paid orders will appear here.</p>}</section>
 </main><Footer/></>
}
