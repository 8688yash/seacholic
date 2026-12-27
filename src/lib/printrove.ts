import {readCatalogueSnapshot} from "@/lib/catalogue-snapshot";
import {unstable_cache} from "next/cache";
import {createClient} from "@supabase/supabase-js";
import type {Product,PrintroveVariant} from "@/data/products";import {formatProductDescription} from "@/lib/product-content";import {collectionForProduct} from "@/lib/collections";

const base=()=>process.env.PRINTROVE_API_BASE_URL||"https://api.printrove.com/api";
let activeAccessToken="";
let activeRefreshToken="";
let refreshRequest:Promise<string>|null=null;
type ApiVariant={id:number;sku:string|null;product?:{id?:number;name?:string;color?:string|null;size?:string|null;cost?:string|null;cost_price?:string|null;base_price?:string|null;price?:string|null};is_active?:boolean;cost?:string|null;cost_price?:string|null;unit_cost?:string|null;base_price?:string|null;selling_price?:string|null;mockup?:{front_mockup_thumbnail?:string|null;front_mockup?:string|null;back_mockup_thumbnail?:string|null;back_mockup?:string|null}};
type ApiProduct={created_at?:string|null;updated_at?:string|null;id:number;name:string;product?:{id?:number;name?:string|null;description?:string|null;category?:string|null};print_type?:string|null;total_price?:string|null;mockup?:{front_mockup?:string|null;front_mockup_thumbnail?:string|null;back_mockup?:string|null;back_mockup_thumbnail?:string|null};sample_images?:string[];variants?:ApiVariant[];variants_count?:number};
type PriceMap=Record<string,number>;
export type PrintroveProduct=Product & {provider:"printrove";printroveProductId:number;printroveVariants:PrintroveVariant[]};

function retailPrices():PriceMap{try{return JSON.parse(process.env.PRINTROVE_RETAIL_PRICES_JSON||"{}")}catch{return {}}}
const wait=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
async function refreshAccessToken():Promise<string>{
  const refreshToken=activeRefreshToken||process.env.PRINTROVE_REFRESH_TOKEN;
  if(!refreshToken)throw new Error("Printrove rejected the access token and no refresh token is configured.");
  if(refreshRequest)return refreshRequest;
  refreshRequest=(async()=>{
    const response=await fetch(`${base()}/external/token/refresh`,{method:"POST",cache:"no-store",signal:AbortSignal.timeout(8000),headers:{"Content-Type":"application/json"},body:JSON.stringify({refresh_token:refreshToken})});
    const body=await response.json().catch(()=>({})) as {access_token?:string;refresh_token?:string};
    if(!response.ok||!body.access_token)throw new Error(`Printrove token refresh failed (${response.status}). Update both Printrove tokens in Netlify.`);
    activeAccessToken=body.access_token;activeRefreshToken=body.refresh_token||refreshToken;return activeAccessToken;
  })().finally(()=>{refreshRequest=null});
  return refreshRequest;
}
async function api<T>(path:string,init:RequestInit={}):Promise<T>{
  const initial=activeAccessToken||process.env.PRINTROVE_ACCESS_TOKEN;
  if(!initial)throw new Error("Printrove is not configured. Add PRINTROVE_ACCESS_TOKEN on the server.");
  let token=initial;
  let retry=0;
  let refreshed=false;
  for(let attempt=0;attempt<5;attempt++){
    const response=await fetch(`${base()}${path}`,{...init,cache:"no-store",signal:AbortSignal.timeout(8000),headers:{Authorization:`Bearer ${token}`,...(init.body?{"Content-Type":"application/json"}:{}),...init.headers}});
    if(response.status===401&&!refreshed&&process.env.PRINTROVE_REFRESH_TOKEN){token=await refreshAccessToken();refreshed=true;continue}
    if((response.status===429||response.status>=500)&&retry<3){await wait(250*(2**retry++));continue}
    let body:Record<string,unknown>={};try{body=await response.json()}catch{}
    if(!response.ok)throw new Error(response.status===401?"Printrove rejected its access token and refresh token. Update both tokens in Netlify.":String(body.message||body.error||`Printrove API returned ${response.status}.`));
    return body as T;
  }
  throw new Error("Printrove API request failed after retries.");
}
function slug(s:string){return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"product"}
function categorizePrintroveProduct(name:string,source:string,description:string){const text=`${name} ${source} ${description}`.toLowerCase();if(/hoodie|sweatshirt|sweater|pullover/.test(text))return "Hoodies";if(/t[ -]?shirts?|\btees?\b|polo|tank top|jersey/.test(text))return "Shirts";if(/mug|bottle|sipper|tumbler|flask|drinkware|travel cup/.test(text))return "Drinkware";if(/cap|hat|beanie|headwear/.test(text))return "Caps & Headwear";if(/tote|backpack|duffel|\bbag\b|pouch|wallet/.test(text))return "Bags & Carry";if(/poster|wall art|canvas print|art print/.test(text))return "Wall Art";if(/phone case|mobile cover|laptop sleeve|tech accessory/.test(text))return "Tech Accessories";if(/notebook|journal|stationery|writing pad/.test(text))return "Stationery";if(/cushion|pillow|blanket|home decor/.test(text))return "Home & Living";const category=source.trim();if(!category)return "Accessories";if(/^(clothing|apparel|fashion)$/i.test(category))return "Apparel";if(/^(accessory|accessories)$/i.test(category))return "Accessories";if(/^(home|home decor|home & living)$/i.test(category))return "Home & Living";return category}
const deckRanks=["Deck Cadet","Master","Chief Officer","3rd Officer","2nd Officer","Bosun","Ordinary Seaman"];
const engineRanks=["Chief Engineer","2nd Engineer","3rd Engineer","4th Engineer","Engine Cadet / Trainee Marine Engineer","Electro Technical Officer"];
function merchandising(name:string,source:string,description:string,printType:string){
  const text=`${name} ${source} ${description}`.toLowerCase();
  const rankText=text.replace(/\bmaster\s+(?:mobile|phone|smartphone|iphone)\b/g,"");
  const rankRules:Array<[RegExp,string]>=[
    [/electro[- ]technical officer/,"Electro Technical Officer"],
    [/engine cadet|trainee marine engineer|marine engineering cadet|\b(?:eto|ec)\b/,"Engine Cadet / Trainee Marine Engineer"],
    [/chief engineer|\bce\b/,"Chief Engineer"],[/(?:2nd|second) engineer/,"2nd Engineer"],[/(?:3rd|third) engineer/,"3rd Engineer"],[/(?:4th|fourth) engineer|\b4e\b/,"4th Engineer"],
    [/deck cadet|\bdc\b/,"Deck Cadet"],[/chief officer|\bc0\b|\bco\b/,"Chief Officer"],[/(?:2nd|second) officer|\b2o\b|\b20\b/,"2nd Officer"],[/(?:3rd|third) officer|\b3o\b/,"3rd Officer"],[/bosun|boatswain|\bboss\b/,"Bosun"],[/ordinary seaman|\bos\b/,"Ordinary Seaman"],[/master mariner|\bmm\b|\bmaster\b|\bcaptain\b/,"Master"]
  ];
  const rank=rankRules.find(([pattern])=>pattern.test(rankText))?.[1]||"All Crew";
  const department=engineRanks.includes(rank)?"Engine Department":deckRanks.includes(rank)?"Deck Department":"All Crew";
  const garmentRules:Array<[RegExp,string]>=[[/bomber jacket|flight jacket/,"Bomber Jacket"],[/oversized.{0,20}(?:t[ -]?shirt|tee)|(?:t[ -]?shirt|tee).{0,20}oversized/,"Oversized T-Shirt"],[/polo/,"Polo Shirt"],[/hoodie|pullover/,"Hoodie"],[/sweatshirt|crewneck/,"Sweatshirt"],[/long[- ]sleeve.{0,15}(?:t[ -]?shirt|tee)/,"Long Sleeve T-Shirt"],[/t[ -]?shirts?|\btee\b|jersey|tank top/,"T-Shirt"],[/jacket|outerwear/,"Jacket"],[/mug|bottle|sipper|tumbler|flask|drinkware/,"Drinkware"],[/cap|hat|beanie/,"Headwear"],[/tote|backpack|duffel|\bbag\b|pouch|wallet/,"Bag & Carry"],[/poster|wall art|canvas print|art print/,"Wall Art"],[/phone case|mobile cover|laptop sleeve/,"Tech Accessories"],[/notebook|journal|stationery|writing pad/,"Stationery"]];
  const garmentType=garmentRules.find(([pattern])=>pattern.test(`${text} ${printType.toLowerCase()}`))?.[1]||categorizePrintroveProduct(name,source,description);
  const cleaned=name.replace(/\b(unisex|men'?s|women'?s|regular fit|relaxed fit|oversized|premium|classic)\b/gi," ").replace(/\b(t[ -]?shirts?|tees?|polo|hoodies?|sweatshirts?|bomber jackets?|jackets?|mm|3o|2o|20|c0|co|ce|4e|boss|os|eto|ec|dc|master mariner|deck cadet|chief officer|chief engineer|ordinary seaman|bosun)\b/gi," ").replace(/[|·–—-]+/g," ").replace(/\s+/g," ").trim();
  const design=cleaned.length>2&&!/^(basic|classic|standard|cotton|apparel|clothing|product)$/i.test(cleaned)?cleaned:"";
  return{department,rank,garmentType,name:`${rank==="All Crew"?(department==="All Crew"?"Crew":department.split(" ")[0]+" Crew"):rank} ${garmentType}${design?` — ${design}`:""}`};
}

const productDetailCache=new Map<number,{product:ApiProduct;expiresAt:number}>();
function hasVariantImages(product:ApiProduct){return Boolean(product.variants?.length)&&product.variants!.every(v=>Boolean(v.mockup?.front_mockup||v.mockup?.front_mockup_thumbnail||v.mockup?.back_mockup||v.mockup?.back_mockup_thumbnail))}
async function getPrintroveLibraryProducts(includeDetails=true):Promise<ApiProduct[]>{const perPage=20;const first=await api<{products?:ApiProduct[];meta?:{last_page?:number}}>(`/external/products?page=1&per_page=${perPage}`);const pages=[Array.isArray(first.products)?first.products:[]];const last=Math.min(1000,Math.max(1,Number(first.meta?.last_page||1)));let page=2;const pageWorkers=Array.from({length:12},async()=>{while(page<=last){const current=page++;const data=await api<{products?:ApiProduct[]}>(`/external/products?page=${current}&per_page=${perPage}`);pages[current-1]=Array.isArray(data.products)?data.products:[]}});await Promise.all(pageWorkers);const all=pages.flat();if(!includeDetails)return all;const output=[...all];let next=0;const workers=Array.from({length:6},async()=>{while(next<all.length){const index=next++;const product=all[index];if(hasVariantImages(product))continue;const cached=productDetailCache.get(product.id);if(cached&&cached.expiresAt>Date.now()){output[index]=cached.product;continue}try{const detail=await api<{product?:ApiProduct}>(`/external/products/${product.id}`);if(detail.product){output[index]=detail.product;productDetailCache.set(product.id,{product:detail.product,expiresAt:Date.now()+10*60*1000})}}catch(error){console.error(`Printrove product details unavailable for ${product.id}:`,error instanceof Error?error.message:"unknown error")}}});await Promise.all(workers);return output}

const printrovePageCache=new Map<number,{at:number;products:PrintroveProduct[];pages:number;totalProducts:number|null}>();
function mapPrintroveProduct(p:ApiProduct,defaultRetail:number):PrintroveProduct|null{
  const active=(p.variants||[]).filter(v=>v.is_active!==false&&Number.isInteger(v.id));
  const baseFor=(v:ApiVariant)=>[v.base_price,v.product?.base_price,v.product?.price,v.selling_price].map(Number).find(value=>Number.isFinite(value)&&value>0)||0;
  const explicitFor=(v:ApiVariant)=>[v.cost,v.cost_price,v.unit_cost,v.product?.cost,v.product?.cost_price].map(Number).find(value=>Number.isFinite(value)&&value>0)||0;
  const basePrices=active.map(baseFor).filter(value=>value>0);const templateCost=Number(p.total_price||0);const printAdjustment=templateCost>0&&basePrices.length?Math.max(0,templateCost-Math.max(...basePrices)):0;
  const variants=active.map(v=>{const size=v.product?.size||"ONE SIZE";const color=v.product?.color||"Standard";const explicitCost=explicitFor(v);const baseCost=baseFor(v);const raw=explicitCost||(baseCost?baseCost+printAdjustment:templateCost);const price=raw>0?Number((raw*2).toFixed(2)):Number((defaultRetail*2).toFixed(2));const mock=v.mockup;const images=[...new Set([mock?.front_mockup||mock?.front_mockup_thumbnail,mock?.back_mockup||mock?.back_mockup_thumbnail].filter((x):x is string=>Boolean(x)))];return{v,size,color,price,image:images[0]||"",images}}).filter(x=>Number.isFinite(x.price)&&x.price>0);
  if(!variants.length)return null;
  const first=variants[0];const colors=[...new Set(variants.map(v=>v.color))];const sizes=[...new Set(variants.map(v=>v.size).filter(s=>s!=="ONE SIZE"))];const baseName=p.name||p.product?.name||"Maritime essential";const description=formatProductDescription(p.product?.description||"Made to order for everyday life at sea and ashore.");const shop=merchandising(baseName,p.product?.category||"",description,p.print_type||"");
  const codeMatch=`${baseName} ${p.product?.name||""} ${(p.variants||[]).map(variant=>variant.sku||"").join(" ")}`.match(/\bsc2[\s_-]*[a-z]{2}[\s_-]*\d{3}\b/i);const designCode=codeMatch?.[0]?.toUpperCase().replace(/[\s_]+/g,"-");
  const audienceText=`${baseName} ${p.product?.name||""}`.toLowerCase();const audience:Product["audience"]=/\b(women'?s?|woman|ladies|female)\b/.test(audienceText)?"Women":/\b(kids?|children|child|toddler|youth|boys?|girls?)\b/.test(audienceText)?"Kids":/\bmen'?s?|\bmale\b/.test(audienceText)?"Men":"All";
  const collectionProduct={name:baseName,category:shop.garmentType,collection:"",department:shop.department,rank:shop.rank,description,designCode};const collection=collectionForProduct(collectionProduct);
  const collections=collection==="Rank Collection"&&Number(designCode?.match(/-(\d{3})$/)?.[1])>=6&&Number(designCode?.match(/-(\d{3})$/)?.[1])<=12?[collection,"Engine Room Collection"]:[collection];
  return{listedAt:typeof p.created_at==="string"?p.created_at:undefined,id:`printrove-${p.id}`,slug:`${slug(baseName)}-${p.id}`,name:shop.name,category:shop.garmentType,garmentType:shop.garmentType,department:shop.department,rank:shop.rank,designCode,collection,collections,price:Math.min(...variants.map(v=>v.price)),audience,color:colors[0],colors,sizes:sizes.length?sizes:undefined,image:first.image||"/editorial/category-tshirt.png",tag:"Printrove · Made to order",description,material:p.print_type||"Printrove made-to-order",rating:0,provider:"printrove",printroveProductId:p.id,printroveVariants:variants.map(x=>({variantId:x.v.id,sku:x.v.sku||"",color:x.color,size:x.size,price:x.price,image:x.image,images:x.images}))};
}

async function fetchPrintroveProductPage(page=1):Promise<{products:PrintroveProduct[];page:number;pages:number;totalProducts:number|null}>{
  if(!process.env.PRINTROVE_ACCESS_TOKEN)return{products:[],page,pages:0,totalProducts:null};
  const safePage=Math.max(1,Math.floor(page));const cached=printrovePageCache.get(safePage);if(cached&&Date.now()-cached.at<5*60*1000)return{products:cached.products,page:safePage,pages:cached.pages,totalProducts:cached.totalProducts};
  const first=await api<{products?:ApiProduct[];meta?:{last_page?:number;total?:number}}>(`/external/products?page=${safePage}&per_page=20`);const rows=Array.isArray(first.products)?first.products:[];const pages=Math.max(1,Number(first.meta?.last_page||safePage));const hydrated=[...rows];let next=0;
  const workers=Array.from({length:8},async()=>{while(next<rows.length){const index=next++;const product=rows[index];if(product.variants?.some(v=>Number.isInteger(v.id)))continue;try{const detail=await api<{product?:ApiProduct}>(`/external/products/${product.id}`);if(detail.product)hydrated[index]=detail.product}catch(error){console.warn("Printrove product detail unavailable",{id:product.id,message:error instanceof Error?error.message:"unknown error"})}}});await Promise.all(workers);
  const defaultRetail=Math.max(1,Number(process.env.PRINTROVE_DEFAULT_RETAIL_PRICE||1299));const products=hydrated.map(product=>mapPrintroveProduct(product,defaultRetail)).filter((product):product is PrintroveProduct=>Boolean(product));
  const totalProducts=first.meta?.total!=null&&Number.isFinite(Number(first.meta.total))?Number(first.meta.total):null;
  printrovePageCache.set(safePage,{at:Date.now(),products,pages,totalProducts});return{products,page:safePage,pages,totalProducts};
}

type PrintrovePageResult=Awaited<ReturnType<typeof fetchPrintroveProductPage>>;
const pageRequests=new Map<number,Promise<PrintrovePageResult>>();
const cachedFetchPrintrovePage=unstable_cache(fetchPrintroveProductPage,["seacholic-printrove-page-v1"],{revalidate:300});
export function getPrintroveProductPage(page=1):Promise<PrintrovePageResult>{
  const safePage=Math.max(1,Math.floor(page));
  const existing=pageRequests.get(safePage);if(existing)return existing;
  const request=cachedFetchPrintrovePage(safePage).finally(()=>pageRequests.delete(safePage));
  pageRequests.set(safePage,request);return request;
}

let bundledProducts:PrintroveProduct[]|null=null;
export function getBundledPrintroveProducts():PrintroveProduct[]{
  if(bundledProducts)return bundledProducts;
  const price=Math.max(1,Number(process.env.PRINTROVE_DEFAULT_RETAIL_PRICE||1299));
  bundledProducts=readCatalogueSnapshot<ApiProduct>("printrove-catalogue.json").map(p=>mapPrintroveProduct(p,price)).filter((p):p is PrintroveProduct=>Boolean(p));
  return bundledProducts;
}
export async function getPrintroveAdminCatalogueProducts():Promise<PrintroveProduct[]>{return(await getPrintroveProductPage(1)).products}
export async function getPrintroveProductById(productId:string):Promise<PrintroveProduct|null>{
 const bundled=getBundledPrintroveProducts().find(p=>p.id===productId);if(bundled)return bundled;
 if(!process.env.PRINTROVE_ACCESS_TOKEN)return null;const match=productId.match(/(?:^|-)printrove-(\d+)$/)||productId.match(/^(\d+)$/);const id=Number(match?.[1]);if(!Number.isInteger(id)||id<=0)return null;const cached=[...printrovePageCache.values()].flatMap(page=>page.products).find(product=>product.printroveProductId===id);if(cached)return cached;const detail=await api<{product?:ApiProduct}>(`/external/products/${id}`);if(!detail.product)return null;return mapPrintroveProduct(detail.product,Math.max(1,Number(process.env.PRINTROVE_DEFAULT_RETAIL_PRICE||1299)))}

let catalogueProbe:{at:number;result:Record<string,unknown>}|null=null;
export async function getPrintroveCatalogueProbe():Promise<Record<string,unknown>>{
  if(catalogueProbe&&Date.now()-catalogueProbe.at<60_000)return catalogueProbe.result;
  if(!process.env.PRINTROVE_ACCESS_TOKEN)return{configured:false,reachable:false,message:"Printrove access token is missing."};
  try{
    const first=await api<{products?:ApiProduct[];meta?:{last_page?:number}}>("/external/products?page=1&per_page=20");
    const list=Array.isArray(first.products)?first.products:[];
    const result={configured:true,reachable:true,firstPageProducts:list.length,pages:Number(first.meta?.last_page||0),productsWithVariants:list.filter(p=>Array.isArray(p.variants)&&p.variants.some(v=>Number.isInteger(v.id))).length,activeVariantsOnFirstPage:list.reduce((sum,p)=>sum+(p.variants||[]).filter(v=>v.is_active!==false).length,0)};
    catalogueProbe={at:Date.now(),result};return result;
  }catch(error){const result={configured:true,reachable:false,message:error instanceof Error?error.message:"Printrove catalogue request failed."};catalogueProbe={at:Date.now(),result};return result}
}

async function savedRetailPrices(){const local=retailPrices();if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY)return local;try{const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});const {data,error}=await db.from("printrove_variant_prices").select("variant_id,retail_price_paise");if(error)throw error;for(const row of data||[]){const price=Number(row.retail_price_paise)/100;if(price>0)local[String(row.variant_id)]=price}return local}catch(error){console.error("Printrove admin prices unavailable:",error instanceof Error?error.message:"unknown error");return local}}

let catalogueCache:PrintroveProduct[]=[];let catalogueCachedAt=0;let catalogueRequest:Promise<PrintroveProduct[]>|null=null;
// Refresh the catalogue edges without downloading thousands of products on
// every storefront request. The bundled catalogue remains available offline.
export async function getPrintroveFreshEdges():Promise<PrintroveProduct[]>{
 if(!process.env.PRINTROVE_ACCESS_TOKEN)return [];
 const first=await getPrintroveProductPage(1);
 const last=first.pages>1?await getPrintroveProductPage(first.pages).catch(()=>null):null;
 return [...new Map([...first.products,...(last?.products||[])].map(p=>[p.id,p])).values()];
}
export async function getPrintroveStorefrontProducts():Promise<PrintroveProduct[]>{
 const bundled=getBundledPrintroveProducts();
 if(!process.env.PRINTROVE_ACCESS_TOKEN)return bundled;
 if(catalogueCache.length&&Date.now()-catalogueCachedAt<120000)return catalogueCache;
 if(catalogueRequest)return catalogueRequest;
 catalogueRequest=(async()=>{
  try{
   const edges=await getPrintroveFreshEdges();
   const merged=[...new Map([...bundled,...edges].map(p=>[p.id,p])).values()];
   catalogueCache=merged;catalogueCachedAt=Date.now();return merged;
  }catch(error){console.error("Printrove catalogue refresh failed",error instanceof Error?error.message:"Unknown error");return catalogueCache.length?catalogueCache:bundled}
  finally{catalogueRequest=null}
 })();
 return catalogueRequest;
}

export async function resolvePrintroveVariant(productId:string,size?:string,color?:string){const products=await getPrintroveStorefrontProducts();const product=products.find(p=>p.id===productId)||await getPrintroveProductById(productId);if(!product)return null;const variant=product.printroveVariants.find(v=>v.color===(color||product.colors?.[0])&&v.size===(size||product.sizes?.[0]||"ONE SIZE"));if(!variant)return null;return{product,variantId:variant.variantId,sku:variant.sku,size:variant.size,color:variant.color,price:variant.price,image:variant.image}}
export async function getPrintroveAdminVariants(){if(!process.env.PRINTROVE_ACCESS_TOKEN)return[];const prices=await savedRetailPrices();const products=await getPrintroveLibraryProducts();return products.flatMap(p=>(p.variants||[]).filter(v=>v.is_active!==false).map(v=>({variantId:String(v.id),productId:p.id,productName:p.name||p.product?.name||"Printrove product",color:v.product?.color||"Standard",size:v.product?.size||"ONE SIZE",sku:v.sku||"",price:Number(prices[String(v.id)]||prices[v.sku||""]||v.selling_price||0),image:v.mockup?.front_mockup||v.mockup?.front_mockup_thumbnail||v.mockup?.back_mockup||v.mockup?.back_mockup_thumbnail||""}))).sort((a,b)=>a.productName.localeCompare(b.productName)||a.color.localeCompare(b.color)||a.size.localeCompare(b.size))}
export async function createPrintroveOrder(payload:Record<string,unknown>,idempotencyKey:string){return api<{status:string;order:{id:number;orderNumber:string;status:string;totalAmount:string}}>('/external/orders',{method:"POST",headers:{"Idempotency-Key":idempotencyKey},body:JSON.stringify(payload)})}
export async function getPrintroveStores(){return api<{stores:Array<{id:number;platform:string;name:string;url:string;connection_status:string;can_push:boolean}>}>("/external/stores")}
export async function getPrintroveAccountSummary(){const prices=await savedRetailPrices();const items=await getPrintroveLibraryProducts();const stores=await getPrintroveStores();const variants=items.flatMap(p=>(p.variants||[]).map(v=>({id:v.id,sku:v.sku||"",active:v.is_active!==false,priced:Number(v.selling_price||prices[String(v.id)]||prices[v.sku||""]||0)>0})));return{productCount:items.length,variantCount:variants.length,activeVariants:variants.filter(v=>v.active).length,unpricedVariants:variants.filter(v=>v.active&&!v.priced).length,stores:stores.stores.map(s=>({id:s.id,platform:s.platform,status:s.connection_status,canPush:s.can_push}))}}






