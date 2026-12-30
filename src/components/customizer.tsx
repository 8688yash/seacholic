"use client";
import Link from "next/link";
import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import dynamic from "next/dynamic";
import {Box,Check,ChevronDown,Download,Eye,Grid3X3,ImagePlus,Layers,Maximize2,Move,Redo2,RotateCcw,Search,ShoppingBag,SlidersHorizontal,Trash2,Type,Undo2,Upload,X,Copy,ArrowUp,ArrowDown} from "lucide-react";
import {studioTemplates,placements,supportedPlacements,type StudioTemplate,type StudioLayer,type Placement} from "@/lib/studio";
import {artworkFile,readStudioFile,renderStudioArt} from "@/lib/studio-art";
import {useStore,type Customization} from "@/components/store-provider";
import type {Product} from "@/data/products";

const Scene=dynamic(()=>import("@/components/studio-scene"),{ssr:false,loading:()=> <div className="pro-stage-loading">Preparing 3D preview…</div>});
const initial=studioTemplates.find(t=>t.id==="studio-mf-men-s-220-gsm-dropshoulder-oversized-t-shirt")||studioTemplates[0];
const groups=["All products","Apparel","Accessories"] as const;
const apparel=new Set(["tee","polo","hoodie","ziphoodie","sweatshirt","jacket","shorts"]);
const money=(n:number)=>"₹"+n.toLocaleString("en-IN",{maximumFractionDigits:2});
const uid=()=>crypto.randomUUID();
type History={past:StudioLayer[][];present:StudioLayer[];future:StudioLayer[][]};
type Drag={id:string;x:number;y:number};
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));

export function Customizer(){
 const {add,setCartOpen}=useStore();
 const [template,setTemplate]=useState<StudioTemplate>(initial);
 const [product,setProduct]=useState<Product|null>(null);
 const [productError,setProductError]=useState("");
 const [reload,setReload]=useState(0);
 const [color,setColor]=useState(initial.colors[0]?.name||"Standard");
 const [size,setSize]=useState(initial.sizes[0]||"ONE SIZE");
 const [query,setQuery]=useState("");const [group,setGroup]=useState<typeof groups[number]>("All products");
 const [source,setSource]=useState("All suppliers");const [limit,setLimit]=useState(30);
 const [view,setView]=useState<Placement>("front");const [mode,setMode]=useState<"3d"|"flat">("3d");
 const [zoom,setZoom]=useState(100);const [grid,setGrid]=useState(true);const [reference,setReference]=useState(false);
 const [history,setHistory]=useState<History>({past:[],present:[],future:[]});
 const [selected,setSelected]=useState("");const [drag,setDrag]=useState<Drag|null>(null);
 const dragStart=useRef<{id:string;dx:number;dy:number}|null>(null);
 const [art,setArt]=useState<Partial<Record<Placement,HTMLCanvasElement>>>({});
 const [text,setText]=useState("");const [font,setFont]=useState("sans");const [ink,setInk]=useState("#ffffff");
 const [panel,setPanel]=useState<"Artwork"|"Layers">("Artwork");
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");const [error,setError]=useState("");
 const upload=useRef<HTMLInputElement>(null);const draft=useRef<HTMLInputElement>(null);
 const layers=history.present;
 const previewLayers=useMemo(()=>drag?layers.map(l=>l.id===drag.id?{...l,x:drag.x,y:drag.y}:l):layers,[layers,drag]);
 const selectedLayer=layers.find(l=>l.id===selected);
 const allowed=useMemo(()=>supportedPlacements(template.shape),[template.shape]);
 const currentColor=template.colors.find(c=>c.name===color)?.hex||"#b5b9ba";
 const colors=template.colors;
 const sizes=useMemo(()=>{
  if(product?.provider==="printrove"&&product.printroveVariants?.length){
   return [...new Set(product.printroveVariants.filter(v=>v.color===color).map(v=>v.size))];
  }
  return template.sizes;
 },[product,color,template]);
 const variant=product?.printroveVariants?.find(v=>v.color===color&&v.size===size);
 const price=variant?.price??template.price;
 const matching=useMemo(()=>studioTemplates.filter(t=>
  (group==="All products"||(group==="Apparel"?apparel.has(t.shape):!apparel.has(t.shape)))&&
  (source==="All suppliers"||t.source===source)&&
  (t.name+" "+t.shape+" "+t.source).toLowerCase().includes(query.trim().toLowerCase())
 ),[group,source,query]);
 function commit(next:StudioLayer[]){
  setHistory(h=>({past:[...h.past,h.present].slice(-40),present:next,future:[]}));
  setMessage("");setError("");
 }
 const undo=useCallback(()=>setHistory(h=>h.past.length?{
  past:h.past.slice(0,-1),present:h.past[h.past.length-1],future:[h.present,...h.future]
 }:h),[]);
 const redo=useCallback(()=>setHistory(h=>h.future.length?{
  past:[...h.past,h.present],present:h.future[0],future:h.future.slice(1)
 }:h),[]);
 function update(id:string,patch:Partial<StudioLayer>){commit(layers.map(l=>l.id===id?{...l,...patch}:l))}
 function selectTemplate(t:StudioTemplate){
  setTemplate(t);setProduct(null);setColor(t.colors[0]?.name||"Standard");setSize(t.sizes[0]||"ONE SIZE");
  setView("front");setReference(false);setMessage("");setError("");
 }
 useEffect(()=>{
  const controller=new AbortController();setProductError("");setProduct(null);
  fetch("/api/studio/product?id="+encodeURIComponent(template.sourceProductId),{signal:controller.signal})
   .then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||"Could not load product.");return data.product as Product})
   .then(p=>{
    setProduct(p);
    if(p.printroveVariants?.length){
     const first=p.printroveVariants.find(v=>v.color===template.colors[0]?.name)||p.printroveVariants[0];
     setColor(first.color);setSize(first.size);
    }
   }).catch(e=>{if(e.name!=="AbortError")setProductError(e.message||"Could not load product.")});
  return ()=>controller.abort();
 },[template,reload]);
 useEffect(()=>{
  let active=true;
  Promise.all(placements.map(async p=>[p,previewLayers.some(l=>l.placement===p)?await renderStudioArt(previewLayers,p,640):undefined] as const))
   .then(entries=>{if(active)setArt(Object.fromEntries(entries))})
   .catch(()=>{if(active)setError("An artwork image could not be previewed.")});
  return ()=>{active=false};
 },[previewLayers]);
 useEffect(()=>{
  function keys(e:KeyboardEvent){
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();if(e.shiftKey)redo();else undo()}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="y"){e.preventDefault();redo()}
  }
  window.addEventListener("keydown",keys);return ()=>window.removeEventListener("keydown",keys);
 },[undo,redo]);
 async function uploadImages(files:FileList|null){
  if(!files)return;
  const next:StudioLayer[]=[];
  try{
   for(const file of Array.from(files)){
    if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>4*1024*1024)throw new Error("Choose PNG, JPG or WebP files under 4 MB.");
    const src=await readStudioFile(file);
    next.push({id:uid(),kind:"image",src,placement:view,x:.5,y:.5,width:.68,rotation:0,opacity:1});
   }
   if(next.length){commit([...layers,...next]);setSelected(next[next.length-1].id);setPanel("Layers")}
  }catch(e){setError(e instanceof Error?e.message:"Could not read artwork.")}
  if(upload.current)upload.current.value="";
 }
 function addText(){
  if(!text.trim()){setError("Enter text to add a layer.");return}
  const layer:StudioLayer={id:uid(),kind:"text",text:text.trim().slice(0,80),font,color:ink,placement:view,x:.5,y:.5,width:.7,rotation:0,opacity:1};
  commit([...layers,layer]);setSelected(layer.id);setText("");setPanel("Layers");
 }
 function remove(id:string){commit(layers.filter(l=>l.id!==id));if(selected===id)setSelected("")}
 function duplicate(id:string){
  const l=layers.find(x=>x.id===id);if(!l)return;
  const copy={...l,id:uid(),x:clamp(l.x+.05,0,1),y:clamp(l.y+.05,0,1)};
  commit([...layers,copy]);setSelected(copy.id);
 }
 function reorder(id:string,direction:number){
  const next=[...layers],i=next.findIndex(l=>l.id===id),j=i+direction;
  if(i<0||j<0||j>=next.length)return;
  [next[i],next[j]]=[next[j],next[i]];commit(next);
 }
 function startDrag(e:React.PointerEvent<HTMLDivElement>){
  if(mode!=="flat")return;
  const rect=e.currentTarget.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
  const candidates=layers.filter(l=>l.placement===view).slice().reverse();
  const hit=candidates.find(l=>Math.abs(l.x-x)<l.width/2&&Math.abs(l.y-y)<l.width*.65)||candidates.find(l=>l.id===selected);
  if(!hit)return;
  e.currentTarget.setPointerCapture(e.pointerId);setSelected(hit.id);setPanel("Layers");
  dragStart.current={id:hit.id,dx:x-hit.x,dy:y-hit.y};setDrag({id:hit.id,x:hit.x,y:hit.y});
 }
 function moveDrag(e:React.PointerEvent<HTMLDivElement>){
  const start=dragStart.current;if(!start)return;
  const r=e.currentTarget.getBoundingClientRect();
  setDrag({id:start.id,x:clamp((e.clientX-r.left)/r.width-start.dx,0,1),y:clamp((e.clientY-r.top)/r.height-start.dy,0,1)});
 }
 function endDrag(){
  if(drag&&dragStart.current)update(drag.id,{x:drag.x,y:drag.y});
  dragStart.current=null;setDrag(null);
 }
 function changeColor(name:string){
  setColor(name);
  const next=product?.printroveVariants?.find(v=>v.color===name);
  setSize(next?.size||template.sizes[0]||"ONE SIZE");
 }
 function changeView(v:Placement){setView(v);const l=layers.find(x=>x.placement===v);setSelected(l?.id||"")}
 function saveDraft(){
  const blob=new Blob([JSON.stringify({version:1,templateId:template.id,layers,color,size})],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="seacholic-studio-draft.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 async function openDraft(file?:File){
  if(!file)return;
  try{
   if(file.size>25*1024*1024)throw new Error("Draft is too large.");
   const data=JSON.parse(await file.text()),t=studioTemplates.find(x=>x.id===data.templateId);
   if(data.version!==1||!t||!Array.isArray(data.layers)||data.layers.length>40)throw new Error("Invalid studio draft.");
   const valid=data.layers.every((l:StudioLayer)=>l&&typeof l.id==="string"&&placements.includes(l.placement)&&
    ["image","text"].includes(l.kind)&&[l.x,l.y,l.width,l.rotation,l.opacity].every(Number.isFinite)&&
    (l.kind==="image"?typeof l.src==="string"&&/^data:image\/(png|jpeg|webp);base64,/.test(l.src):typeof l.text==="string"));
   if(!valid)throw new Error("Invalid studio layers.");
   selectTemplate(t);commit(data.layers);setSelected(data.layers[0]?.id||"");setView(data.layers[0]?.placement||"front");
   if(t.colors.some(c=>c.name===data.color))setColor(data.color);if(t.sizes.includes(data.size))setSize(data.size);
   setMessage("Draft restored.");
  }catch(e){setError(e instanceof Error?e.message:"Could not open draft.")}
  if(draft.current)draft.current.value="";
 }
 async function addToBag(){
  if(!layers.length){setError("Add artwork or text before ordering.");return}
  if(!product){setError("The product is still loading.");return}
  if(product.provider==="printrove"&&!variant){setError("Choose an available colour and size.");return}
  setBusy(true);setError("");setMessage("");
  try{
   const designId=uid(),artwork:Partial<Record<Placement,string>>={};
   for(const side of placements){
    if(!layers.some(l=>l.placement===side))continue;
    const file=await artworkFile(layers,side),form=new FormData();
    form.set("file",file);form.set("placement",side);form.set("designId",designId);
    const response=await fetch("/api/studio/upload",{method:"POST",body:form});const data=await response.json();
    if(!response.ok)throw new Error(data.error||"Artwork upload failed.");artwork[side]=data.path;
   }
   const customization:Customization={designId,name:"",rank:"",vessel:"",message:"Studio artwork",printColor:ink,font:"maritime",placement:"front",artwork};
   add({...product,name:template.name+" · Custom",image:template.reference||"/studio/blank.svg"},size,customization,color);
   setMessage("Custom piece added to your bag. Your print files will be reviewed before production.");
  }catch(e){setError(e instanceof Error?e.message:"Could not prepare your order.")}
  finally{setBusy(false)}
 }
 return <main className="studio-pro">
  <div className="pro-topbar">
   <div className="pro-brand"><span className="pro-brand-icon"><Box size={21}/></span><div><b>SEACHOLIC STUDIO</b><small>PRODUCT DESIGN WORKSPACE</small></div></div>
   <div className="pro-top-actions"><button onClick={()=>draft.current?.click()}><Upload size={15}/> Open draft</button><button onClick={saveDraft}><Download size={15}/> Save draft</button>
    <button className="pro-order" onClick={addToBag} disabled={busy||!product}>{busy?"Preparing…":<><ShoppingBag size={16}/> Add to bag</>}</button></div>
   <input ref={draft} type="file" accept=".json,application/json" hidden onChange={e=>void openDraft(e.target.files?.[0])}/>
  </div>
  <div className="uniform-studio-links"><b>Merchant Navy Uniform Studio</b><Link href="/customise/uniform?item=shirt">Personalise shirt →</Link><Link href="/customise/uniform?item=set">Personalise uniform set →</Link></div>
  <div className="pro-workspace">
   <aside className="pro-library">
    <div className="pro-panel-title"><span>01 / LIBRARY</span><h2>Blank products</h2><p>Choose a supplier blank to start designing.</p></div>
    <label className="pro-search"><Search size={16}/><input value={query} onChange={e=>{setQuery(e.target.value);setLimit(30)}} placeholder="Search blanks" aria-label="Search blank products"/></label>
    <div className="pro-chips">{groups.map(g=><button key={g} className={g===group?"active":""} onClick={()=>{setGroup(g);setLimit(30)}}>{g}</button>)}</div>
    <label className="pro-select-label">Supplier<select value={source} onChange={e=>{setSource(e.target.value);setLimit(30)}}>{["All suppliers","merchfactory","printrove"].map(s=><option key={s} value={s}>{s==="merchfactory"?"Merch Factory":s==="printrove"?"Printrove":s}</option>)}</select></label>
    <div className="pro-library-count">{matching.length} blank configurations</div>
    <div className="pro-product-list">{matching.slice(0,limit).map(t=><button key={t.id} className={"pro-product "+(t.id===template.id?"active":"")} onClick={()=>selectTemplate(t)}>
     <span className="pro-thumb">{t.reference?<img src={t.reference} alt="" loading="lazy"/>:<Box size={22}/>}</span>
     <span><b>{t.name}</b><small>{t.source==="printrove"?"Printrove":"Merch Factory"} · {t.colors.length} colours</small></span>{t.id===template.id&&<Check size={15}/>}
    </button>)}{limit<matching.length&&<button className="pro-more" onClick={()=>setLimit(n=>n+30)}>Show more blanks <ChevronDown size={14}/></button>}
    {!matching.length&&<p className="pro-muted">No matching blanks.</p>}</div>
   </aside>
   <section className="pro-center">
    <div className="pro-stage-header"><div><span className="pro-eyebrow">LIVE PREVIEW</span><h1>{template.name}</h1></div><span className="pro-live"><i/> Live render</span></div>
    <div className="pro-stage">
     <div className="pro-stage-tools"><div className="pro-segment"><button className={mode==="3d"?"active":""} onClick={()=>setMode("3d")}><Box size={15}/> 3D</button><button className={mode==="flat"?"active":""} onClick={()=>setMode("flat")}><Move size={15}/> Edit flat</button></div>
      <div className="pro-icon-tools"><button title="Undo" aria-label="Undo" disabled={!history.past.length} onClick={undo}><Undo2 size={16}/></button><button title="Redo" aria-label="Redo" disabled={!history.future.length} onClick={redo}><Redo2 size={16}/></button><button title="Toggle stage grid" aria-label="Toggle stage grid" className={grid?"active":""} onClick={()=>setGrid(!grid)}><Grid3X3 size={16}/></button></div>
     </div>
     <div className={"pro-stage-body "+(grid?"with-grid":"")}>
      <Scene shape={template.shape} color={currentColor} art={art} view={view} mode={mode} zoom={zoom} grid={grid}/>
      {mode==="flat"&&<div className="pro-art-hit" style={{height:(32*zoom/100)+"%"}} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} aria-label="Drag artwork to position it">
       {layers.some(l=>l.placement===view)&&<span className="pro-art-boundary"/>}
      </div>}
      <div className="pro-stage-caption">{mode==="3d"?"Drag to rotate · Scroll to zoom":"Select and drag artwork to position"}</div>
     </div>
     <div className="pro-stage-bottom"><div className="pro-segment">{allowed.map(v=><button key={v} className={view===v?"active":""} onClick={()=>changeView(v)}>{v[0].toUpperCase()+v.slice(1)}{layers.some(l=>l.placement===v)&&<i/>}</button>)}</div>
      <label className="pro-zoom"><Maximize2 size={14}/><input type="range" min="75" max="145" value={zoom} onChange={e=>setZoom(Number(e.target.value))} aria-label="Preview zoom"/><span>{zoom}%</span></label>
     </div>
    </div>
    <div className="pro-reference"><div><span className="pro-eyebrow">SUPPLIER REFERENCE</span><p>Preview is an approximate 3D representation. Final placement is reviewed before production.</p></div>
     {template.reference&&<button onClick={()=>setReference(true)}><Eye size={15}/> View photo</button>}</div>
   </section>
   <aside className="pro-inspector">
    <div className="pro-panel-title"><span>02 / CONFIGURE</span><h2>Design controls</h2></div>
    <div className="pro-section"><div className="pro-section-label"><b>Colour</b><span>{color}</span></div>
     <div className="pro-swatches">{colors.map(c=><button key={c.name} title={c.name} aria-label={c.name} aria-pressed={color===c.name} className={color===c.name?"active":""} style={{background:c.hex}} onClick={()=>changeColor(c.name)}/>)}</div>
    </div>
    <div className="pro-section"><div className="pro-section-label"><b>Size / model</b></div>
     <select value={size} onChange={e=>setSize(e.target.value)}>{(sizes.length?sizes:["ONE SIZE"]).map(s=><option key={s}>{s}</option>)}</select>
    </div>
    <div className="pro-section">
     <div className="pro-segment pro-full">{(["Artwork","Layers"] as const).map(p=><button key={p} className={panel===p?"active":""} onClick={()=>setPanel(p)}>{p==="Artwork"?<ImagePlus size={15}/>:<Layers size={15}/>} {p}</button>)}</div>
     {panel==="Artwork"?<>
      <button className="pro-upload" onClick={()=>upload.current?.click()}><Upload size={18}/><b>Upload artwork</b><small>PNG, JPG or WebP · up to 4 MB</small></button>
      <input ref={upload} hidden type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={e=>void uploadImages(e.target.files)}/>
      <div className="pro-text-tool"><label>Text layer</label><input placeholder="Enter text" value={text} maxLength={80} onChange={e=>setText(e.target.value)}/>
       <div><select value={font} onChange={e=>setFont(e.target.value)} aria-label="Text font"><option value="sans">Sans</option><option value="serif">Serif</option><option value="mono">Mono</option></select><input type="color" value={ink} onChange={e=>setInk(e.target.value)} aria-label="Text colour"/><button onClick={addText}><Type size={15}/> Add</button></div></div>
     </>:<>
      <div className="pro-layer-list">{layers.slice().reverse().map(l=><div className={"pro-layer "+(selected===l.id?"active":"")} key={l.id}>
       <button onClick={()=>{setSelected(l.id);setView(l.placement)}}>{l.kind==="text"?<Type size={15}/>:<ImagePlus size={15}/>}<span>{l.kind==="text"?l.text:"Image artwork"}<small>{l.placement}</small></span></button>
       <button title="Duplicate layer" onClick={()=>duplicate(l.id)}><Copy size={14}/></button><button title="Delete layer" onClick={()=>remove(l.id)}><Trash2 size={14}/></button>
      </div>)}{!layers.length&&<p className="pro-muted">Add artwork or text to create a layer.</p>}</div>
      {selectedLayer&&<div className="pro-properties"><div className="pro-section-label"><b>Layer properties</b><SlidersHorizontal size={14}/></div>
       <label>Print area<select value={selectedLayer.placement} onChange={e=>{const v=e.target.value as Placement;update(selected,{placement:v});setView(v)}}>{allowed.map(v=><option key={v}>{v}</option>)}</select></label>
       {([{key:"x",label:"Horizontal",min:0,max:1,step:.01},{key:"y",label:"Vertical",min:0,max:1,step:.01},{key:"width",label:"Scale",min:.05,max:1,step:.01},{key:"rotation",label:"Rotation",min:-180,max:180,step:1},{key:"opacity",label:"Opacity",min:.1,max:1,step:.01}] as const).map(f=><label key={f.key}><span>{f.label}<b>{f.key==="rotation"?selectedLayer[f.key]+"°":Math.round(selectedLayer[f.key]*100)+"%"}</b></span><input type="range" min={f.min} max={f.max} step={f.step} value={selectedLayer[f.key]} onChange={e=>update(selected,{[f.key]:Number(e.target.value)})}/></label>)}
       <div className="pro-reorder"><button onClick={()=>reorder(selected,1)}><ArrowUp size={14}/> Raise</button><button onClick={()=>reorder(selected,-1)}><ArrowDown size={14}/> Lower</button></div>
      </div>}
     </>}
    </div>
    <div className="pro-summary"><div><span>Product</span><b>{money(price)}</b></div><div><span>Artwork review</span><b>₹250</b></div><div className="pro-total"><span>Estimated item total</span><b>{money(price+250)}</b></div>
     <button className="pro-order" disabled={busy||!product} onClick={addToBag}><ShoppingBag size={16}/> {busy?"Preparing artwork…":"Add custom piece"}</button>
     {productError&&<p className="pro-error">{productError} <button onClick={()=>setReload(n=>n+1)}>Retry</button></p>}
     {error&&<p className="pro-error" role="alert">{error}</p>}
     {message&&<p className="pro-success" role="status">{message} <button onClick={()=>setCartOpen(true)}>View bag</button></p>}
    </div>
   </aside>
  </div>
  {reference&&<div className="pro-modal" role="dialog" aria-modal="true" aria-label="Supplier reference photo" onClick={()=>setReference(false)}><div onClick={e=>e.stopPropagation()}><button className="pro-modal-close" onClick={()=>setReference(false)} aria-label="Close"><X size={20}/></button><img src={template.reference} alt="Supplier reference photo"/><p>Supplier reference · colour and fit may vary from the 3D preview.</p></div></div>}
 </main>;
}

