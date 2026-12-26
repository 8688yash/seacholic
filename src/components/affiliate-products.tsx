"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {Copy,ArrowUpRight,Search,Check,Package} from "lucide-react";
import type {Product} from "@/data/products";
export function AffiliateProducts({code}:{code?:string}){
 const [products,setProducts]=useState<Product[]>([]),[query,setQuery]=useState(""),[limit,setLimit]=useState(8),[copied,setCopied]=useState(""),[failed,setFailed]=useState(false);
 useEffect(()=>{Promise.all([fetch("/catalogue/printrove-index.json").then(r=>{if(!r.ok)throw Error();return r.json()}),fetch("/catalogue/affiliate-factory.json").then(r=>r.json())]).then(([d,f])=>setProducts([...f.slice(0,1),...(d.products||[]).slice(0,3),...f.slice(1),...(d.products||[]).slice(3)] as Product[])).catch(()=>setFailed(true))},[]);
 const filtered=useMemo(()=>products.filter(p=>(p.name+" "+p.category+" "+p.collection).toLowerCase().includes(query.toLowerCase())),[products,query]);
 async function copy(p:Product){const url=new URL("/products/"+p.slug,window.location.origin);if(code)url.searchParams.set("ref",code);try{await navigator.clipboard.writeText(url.toString());setCopied(p.id);setTimeout(()=>setCopied(""),1800)}catch{setCopied("")}}
 return <section className="aff-products"><div className="aff-section-head"><div><span className="aff-kicker">PRODUCT MARKETPLACE</span><h2>{code?"Choose products to share":"Explore the collection"}</h2><p>Discover maritime apparel and gifts to introduce to your audience.</p></div><Package size={26}/></div>
  <label className="aff-search"><Search size={17}/><input value={query} onChange={e=>{setQuery(e.target.value);setLimit(8)}} placeholder="Search products or collections"/></label>
  <div className="aff-product-grid">{filtered.slice(0,limit).map(p=><article key={p.id}><div className="aff-product-image">{p.image&&<img src={p.image} alt={p.name} loading="lazy"/>}</div><div className="aff-product-info"><small>{p.collection||p.category}</small><h3>{p.name}</h3><b>₹{Number(p.price).toLocaleString("en-IN")}</b><div><Link href={"/products/"+p.slug+(code?"?ref="+encodeURIComponent(code):"")}>View <ArrowUpRight size={14}/></Link>{code&&<button onClick={()=>void copy(p)}>{copied===p.id?<Check size={14}/>:<Copy size={14}/>} {copied===p.id?"Copied":"Copy link"}</button>}</div></div></article>)}</div>
  {failed&&<p>Products could not be loaded. Please refresh this page.</p>}{!failed&&!products.length&&<p>Loading products…</p>}{products.length>0&&!filtered.length&&<p>No matching products.</p>}
  {limit<filtered.length&&<button className="aff-secondary" onClick={()=>setLimit(n=>n+16)}>Show more products</button>}
 </section>;
}
export function AffiliateShare({code}:{code:string}){
 const [copied,setCopied]=useState(false);
 async function copy(){try{await navigator.clipboard.writeText(window.location.origin+"/?ref="+encodeURIComponent(code));setCopied(true);setTimeout(()=>setCopied(false),1800)}catch{}}
 return <div className="aff-share"><div><span className="aff-kicker">YOUR REFERRAL CODE</span><h3>{code}</h3><p>Share your store link or copy individual product links below.</p></div><button className="aff-primary" onClick={()=>void copy()}>{copied?<Check size={16}/>:<Copy size={16}/>} {copied?"Copied":"Copy store link"}</button></div>
}
