"use client";
import {useEffect,useState} from "react";
import {Check,RefreshCw} from "lucide-react";
type Application={id:string;user_id:string;full_name:string;email:string;profession:string;city:string;social_url:string;status:string;created_at:string};
type Profile={user_id:string;referral_code:string;status:string};
type Entry={id:string;affiliate_id:string;amount_paise:number;status:string;order_id:string};
type Data={applications:Application[];profiles:Profile[];ledger:Entry[];clicks:{affiliate_id:string}[]};
export function AffiliateAdmin(){
 const [data,setData]=useState<Data|null>(null),[codes,setCodes]=useState<Record<string,string>>({}),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 async function load(){try{const r=await fetch("/api/admin/products?affiliate=1",{cache:"no-store"});const d=await r.json();if(!r.ok)throw Error(d.error);setData(d)}catch(e){setMessage(e instanceof Error?e.message:"Could not load affiliate data.")}}
 useEffect(()=>{void load()},[]);
 async function act(action:string,id:string){setBusy(true);setMessage("");try{const r=await fetch("/api/admin/products",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,id,code:codes[id]})});const d=await r.json();if(!r.ok)throw Error(d.error);setMessage("Affiliate record updated.");await load()}catch(e){setMessage(e instanceof Error?e.message:"Update failed.")}finally{setBusy(false)}}
 return <section className="aff-admin" id="affiliate-review"><div className="aff-section-head"><div><span className="aff-kicker">PARTNER OPERATIONS</span><h2>Affiliate management</h2><p>Review applications, issue referral codes and reconcile commissions.</p></div><button className="aff-secondary" onClick={()=>void load()}><RefreshCw size={15}/> Refresh</button></div>
  {message&&<p role="status">{message}</p>}{!data?<p>Loading affiliate records…</p>:<>
  <h3>Applications</h3>{data.applications.filter(a=>a.status==="pending").map(a=><article key={a.id} className="aff-admin-row"><div><b>{a.full_name}</b><p>{a.email} · {a.profession} · {a.city}</p>{a.social_url&&<p>{a.social_url}</p>}</div><div><input placeholder="Code (optional)" value={codes[a.id]||""} onChange={e=>setCodes({...codes,[a.id]:e.target.value.toUpperCase()})}/><button disabled={busy} onClick={()=>void act("approve",a.id)}><Check size={14}/> Approve</button><button disabled={busy} onClick={()=>void act("reject",a.id)}>Reject</button></div></article>)}
  {!data.applications.some(a=>a.status==="pending")&&<p>No pending applications.</p>}
  <h3>Partners and progress</h3>{data.profiles.map(p=><article key={p.user_id} className="aff-admin-row"><div><b>{p.referral_code}</b><p>{data.applications.find(a=>a.user_id===p.user_id)?.full_name||"Affiliate"} · {p.status} · {data.clicks.filter(c=>c.affiliate_id===p.user_id).length} recent clicks · {new Set(data.ledger.filter(l=>l.affiliate_id===p.user_id).map(l=>l.order_id)).size} recent sales</p></div><button disabled={busy} onClick={()=>void act(p.status==="approved"?"suspend":"resume",p.user_id)}>{p.status==="approved"?"Suspend":"Resume"}</button></article>)}
  <h3>Commission queue</h3>{data.ledger.filter(l=>l.status==="pending"||l.status==="approved").map(l=><article key={l.id} className="aff-admin-row"><div><b>₹{(l.amount_paise/100).toLocaleString("en-IN")}</b><p>{data.profiles.find(p=>p.user_id===l.affiliate_id)?.referral_code||"Affiliate"} · {l.status}</p></div><button disabled={busy} onClick={()=>void act(l.status==="pending"?"approve-commission":"mark-paid",l.id)}>{l.status==="pending"?"Approve":"Mark paid"}</button><button disabled={busy} onClick={()=>void act("reverse-commission",l.id)}>Reverse</button></article>)}
  <small>Recent records are limited to 500 applications and partners, and 1,000 clicks and commissions. Mark paid after transferring funds.</small></>}
 </section>;
}
