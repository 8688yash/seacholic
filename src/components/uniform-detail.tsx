"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useStore,type Customization} from "@/components/store-provider";
import {uniformOptions,shirtSizes,waistSizes,type UniformOption} from "@/lib/uniform";
import type {Product} from "@/data/products";
export function UniformDetail({product:p,studio=false}:{product:Product;studio?:boolean}){
 const {add}=useStore();
 const [size,setSize]=useState("M"),[waist,setWaist]=useState("32"),[color,setColor]=useState(p.color);
 const [option,setOption]=useState<UniformOption|"">("");const [first,setFirst]=useState(""),[second,setSecond]=useState("");
 const [font,setFont]=useState<"maritime"|"serif"|"mono">("maritime"),[placement,setPlacement]=useState("Left chest");
 const [logo,setLogo]=useState<File|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const shirt=p.id!=="uniform-trousers",set=p.id==="uniform-set",fee=uniformOptions.find(o=>o.id===option)?.fee||0;
 const [photo,setPhoto]=useState(p.image);
 const [preview,setPreview]=useState(false);
 useEffect(()=>{setPreview(Boolean(option))},[option,first,second,font,placement,logo]);
 const [logoPreview,setLogoPreview]=useState("");
 useEffect(()=>{if(!logo)return;const url=URL.createObjectURL(logo);setLogoPreview(url);return()=>URL.revokeObjectURL(url)},[logo]);
 async function submit(e:React.FormEvent){e.preventDefault();setError("");
  if(option&&(!first.trim()||(option==="multiple"&&!second.trim())||(option==="logo"&&!logo))){setError("Complete the selected embroidery details.");return}
  setBusy(true);
  try{let custom:Customization|undefined;
   if(option){const designId=crypto.randomUUID();let artwork:Customization["artwork"];
    if(option==="logo"&&logo){const form=new FormData();form.set("file",logo);form.set("placement","front");form.set("designId",designId);const res=await fetch("/api/studio/upload",{method:"POST",body:form});const data=await res.json();if(!res.ok)throw new Error(data.error||"Logo upload failed.");artwork={front:data.path}}
    custom={designId,name:first.trim(),rank:option==="multiple"?second.trim():"",vessel:placement,message:"uniform:"+option,printColor:"#172b42",font,placement:"front",...(artwork?{artwork}:{})};
   }
   add(p,set?size+" / "+waist:p.id==="uniform-trousers"?waist:size,custom,color);
  }catch(err){setError(err instanceof Error?err.message:"Could not add item.")}
  finally{setBusy(false)}
 }
 return <main className="uniform-page">
 <div className="uniform-crumb"><Link href="/shop">Shop</Link> / Merchant Navy Uniform</div>
 <div className="uniform-grid"><section className="uniform-gallery">
 {shirt&&option&&<div className="uniform-view-switch"><button type="button" aria-pressed={preview} onClick={()=>setPreview(true)}>Live embroidery preview</button><button type="button" aria-pressed={!preview} onClick={()=>setPreview(false)}>Product photos</button></div>}
 {shirt&&option&&preview?<div className="uniform-live-photo">
 <img className="uniform-main-photo" src="/uniforms/collection-2.jpeg" alt="Blank shirt with your embroidery preview"/>
 <div className="uniform-live-stitch" style={{left:placement==="Left chest"?"65%":"35%",fontFamily:font==="serif"?"Georgia":font==="mono"?"monospace":"Arial"}}>
 {option==="logo"&&logoPreview&&<img src={logoPreview} alt="Uploaded logo"/>}
 <b>{first||"Your text"}</b>{option==="multiple"&&<small>{second||"Second text"}</small>}
 </div><span>Live preview · approximate placement</span></div>:<img className="uniform-main-photo" src={photo} alt={p.name}/>}
 <div className="uniform-thumbs">{[...new Set([p.image,...(p.galleryImages||[])])].map(src=><button type="button" key={src} onClick={()=>{setPhoto(src);setPreview(false)}} aria-label="View product photo" aria-pressed={photo===src&&!preview}><img src={src} alt=""/></button>)}</div></section>
 <section><div className="uniform-kicker">{studio?"SEACHOLIC UNIFORM STUDIO":"MERCHANT NAVY COLLECTION"}</div><h1>{p.name}</h1><p>{p.description}</p><h2>₹{p.price.toLocaleString("en-IN")}</h2>
 <form className="uniform-form" onSubmit={submit}>
 {shirt&&<label>Shirt size<select value={size} onChange={e=>setSize(e.target.value)}>{shirtSizes.map(s=><option key={s}>{s}</option>)}</select></label>}
 {p.id!=="uniform-shirt"&&<><label>Waist size<select value={waist} onChange={e=>setWaist(e.target.value)}>{waistSizes.map(s=><option key={s}>{s}</option>)}</select></label><label>Trouser colour<select value={color} onChange={e=>{setColor(e.target.value);setPhoto(e.target.value==="Grey"?"/uniforms/trousers-grey.jpeg":"/uniforms/trousers-black.jpeg")}}><option>Black</option><option>Grey</option></select></label></>}
 {shirt&&<fieldset><legend>Shirt embroidery</legend><label className="uniform-choice"><input type="radio" name="package" checked={!option} onChange={()=>setOption("")}/> Plain shirt · ₹0 extra</label>
 {uniformOptions.map(o=><label className="uniform-choice" key={o.id}><input type="radio" name="package" checked={option===o.id} onChange={()=>setOption(o.id)}/> {o.label} · +₹{o.fee}</label>)}
 {option&&<div className="uniform-fields"><label>Primary text<input required maxLength={18} value={first} onChange={e=>setFirst(e.target.value)} placeholder="Name or rank"/></label>
 {option==="multiple"&&<label>Second text<input required maxLength={20} value={second} onChange={e=>setSecond(e.target.value)} placeholder="Designation"/></label>}
 {option==="logo"&&<label>Logo artwork<input required type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setLogo(e.target.files?.[0]||null)}/></label>}
 <label>Font<select value={font} onChange={e=>setFont(e.target.value as typeof font)}><option value="maritime">Block</option><option value="serif">Serif</option><option value="mono">Monospace</option></select></label>
 <label>Placement<select value={placement} onChange={e=>setPlacement(e.target.value)}><option>Left chest</option><option>Right chest</option></select></label>
 <button type="button" className="uniform-preview-link" onClick={()=>{setPreview(true);document.querySelector(".uniform-gallery")?.scrollIntoView({behavior:"smooth",block:"nearest"})}}>View embroidery on shirt ↑</button>
 </div>}</fieldset>}
 <div className="uniform-total"><span>Base ₹{p.price} + embroidery ₹{fee}</span><strong>₹{p.price+fee}</strong></div>
 {error&&<p role="alert">{error}</p>}<button className="button button-dark" disabled={busy}>{busy?"Preparing…":"Add to bag"}</button>
 </form>{shirt&&!studio&&<p><Link href={"/customise/uniform?item="+(set?"set":"shirt")}>Open in Uniform Studio →</Link></p>}
 <p>Personalised orders are reviewed before production. Confirm spelling and placement before ordering.</p>
 {p.id==="uniform-trousers"&&<Link href="/products/merchant-navy-complete-uniform-set">Explore the complete set →</Link>}
 </section></div></main>
}

