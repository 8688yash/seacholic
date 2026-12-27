import listingSeed from "@/data/merchfactory-listing-seed.json";
import factoryStorefront from "@/data/merchfactory-storefront.json";
import {readCatalogueSnapshot} from "@/lib/catalogue-snapshot";
import type {Product} from "@/data/products";
import mockupManifest from "./merchfactory-mockups.json";

type FactoryVariant={sku:string;size:string;[key:string]:unknown};
type FactoryProduct={created_at?:string|null;updated_at?:string|null;id:string;name:string;base_product:string|null;color:string|null;status:string;collection:string|null;variants:FactoryVariant[];[key:string]:unknown};
type FactoryOrder={id:string;order_ref:string;status:string;shipping?:{awb?:string|null;tracking_url?:string|null}};
type Page={data:FactoryProduct[];has_more:boolean;next_cursor:string|null};
type ListingDetails={image?:string;price?:number;category?:string;description?:string};
type LocalMockupSet={key:string;name:string;views:Record<string,string>};
const localMockups=new Map((mockupManifest.products as LocalMockupSet[]).map(set=>[set.key,set.views]));

export function isMerchFactoryOrderingEnabled(){return Boolean(process.env.MERCHFACTORY_API_KEY)}

async function factoryApi<T>(path:string,body?:unknown):Promise<T>{
  const key=process.env.MERCHFACTORY_API_KEY;
  if(!key)throw new Error("Merch Factory REST API key is not configured.");
  const res=await fetch(`https://www.merchfactory.in/api/v1${path}`,{
    method:body===undefined?"GET":"POST",cache:"no-store",signal:AbortSignal.timeout(body===undefined?15000:75000),
    headers:{Authorization:`Bearer ${key}`,...(body===undefined?{}:{"Content-Type":"application/json"})},
    ...(body===undefined?{}:{body:JSON.stringify(body)})
  });
  const data=await res.json().catch(()=>null);
  if(!res.ok)throw new Error(`Merch Factory ${res.status}: ${String(data?.error?.message||"Request failed").slice(0,350)}`);
  return data as T;
}

function listingDetails():Record<string,ListingDetails>{
  try{const parsed=JSON.parse(process.env.MERCHFACTORY_LISTINGS_JSON||"{}");return parsed&&typeof parsed==="object"&&!Array.isArray(parsed)?parsed:{}}catch{return {}}
}
function supplierCosts():Record<string,number>{
  try{const parsed=JSON.parse(process.env.MERCHFACTORY_SUPPLIER_COSTS_JSON||"{}");const extra=JSON.parse(process.env.MERCHFACTORY_SUPPLIER_COSTS_EXTRA_JSON||"{}");return {...(parsed&&typeof parsed==="object"&&!Array.isArray(parsed)?parsed:{}),...(extra&&typeof extra==="object"&&!Array.isArray(extra)?extra:{})} as Record<string,number>}catch{return {}}
}
function supplierPrice(source:Record<string,unknown>):number{for(const key of ["unit_cost","cost_price","unit_price","cost","base_price","price_paise","price_inr","price","selling_price_inr","selling_price"]){const value=Number(source[key]);if(Number.isFinite(value)&&value>0)return key.endsWith("_paise")?value/100:value}return 0}
function categoryFor(text:string){if(/bomber|flight jacket/i.test(text))return "Bomber Jacket";if(/jacket|outerwear/i.test(text))return "Jacket";if(/oversized.{0,20}(?:t[ -]?shirt|tee)|(?:t[ -]?shirt|tee).{0,20}oversized/i.test(text))return "Oversized T-Shirt";if(/full[- ]sleeve|long[- ]sleeve/i.test(text))return "Full Sleeve Shirts";if(/hoodie|pullover/i.test(text))return "Hoodie";if(/sweatshirt|crewneck/i.test(text))return "Sweatshirt";if(/polo/i.test(text))return "Polo Shirt";if(/t[ -]?shirt|\btee\b/i.test(text))return "T-Shirt";if(/mobile cover|phone case/i.test(text))return "Mobile Covers";return "Accessories"}
function localMockupGallery(name:string):string[]{
  const key=name.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const views=localMockups.get(key);
  if(!views)return [];
  return ["Front","Back","Left Sleeve","Right Sleeve"].flatMap(view=>views[view]?[views[view]]:[]);
}
function merchFactoryMockups(product:FactoryProduct,listing:ListingDetails):string[]{
  const seed=(listingSeed as Product[]).find(p=>p.merchFactoryProductId===product.id);
  if(seed?.galleryImages?.length)return seed.galleryImages;
  const local=localMockupGallery(product.name);
  if(local.length)return local;
  const found:string[]=[];const seen=new Set<string>();
  const imageUrl=(value:string)=>/^https?:\/\//i.test(value)||/^\/(?!\/)/.test(value);
  const visit=(value:unknown,key="",depth=0)=>{
    if(depth>6||value==null)return;
    if(typeof value==="string"){
      if(imageUrl(value)&&/(image|mockup|preview|front|back|side|sleeve|gallery)/i.test(key)&&!seen.has(value)){seen.add(value);found.push(value)}
      return;
    }
    if(Array.isArray(value)){for(const item of value)visit(item,key,depth+1);return}
    if(typeof value==="object")for(const [childKey,child] of Object.entries(value as Record<string,unknown>))visit(child,childKey,depth+1);
  };
  visit(listing,"listing");visit(product);
  return found.slice(0,8);
}
function mapFactoryProducts(all:FactoryProduct[]):Product[]{
      const details=listingDetails();const costs=supplierCosts();const configuredPrice=Number(process.env.MERCHFACTORY_DEFAULT_PRICE||0);const defaultPrice=configuredPrice>0?configuredPrice:1299;
      return all.flatMap(p=>{
        const d=details[p.id]||{};const configuredCost=Number(costs[p.id]||0);const variantBasePrices=(p.variants||[]).map(supplierPrice).filter(value=>value>0);const providerBase=configuredCost||supplierPrice(p)|| (variantBasePrices.length?Math.min(...variantBasePrices):0);const configuredBase=Number(d.price||defaultPrice);const price=Number(((providerBase||configuredBase)*2).toFixed(2));
        const variants=(p.variants||[]).filter(v=>typeof v.sku==="string"&&v.sku&&typeof v.size==="string"&&v.size).map(v=>{const cost=configuredCost||supplierPrice(v);return{sku:v.sku,size:v.size,...(cost>0?{price:Number((cost*2).toFixed(2))}:{})}});
        if(p.status!=="active"||!variants.length)return [];
        const category=String(d.category||categoryFor(`${p.name.replace(/_/g," ")} ${p.base_product||""}`));
        const mockups=merchFactoryMockups(p,d);const image=String(mockups[0]||d.image||(/hoodie|sweatshirt/i.test(category)?"/editorial/category-hoodie.png":/polo/i.test(category)?"/editorial/category-polo.png":"/editorial/category-tshirt.png")).trim();
        const color=p.color||"Standard";
        return [{listedAt:typeof p.created_at==="string"?p.created_at:undefined,id:`merchfactory-${p.id}`,slug:`${p.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"product"}-mf-${p.id}`,name:p.name,category,collection:p.collection||"Seacholic Collection",department:"All Crew",audience:"All" as const,rank:/rank|cadet|captain|officer|engineer|bosun/i.test(p.name)?p.name:"All Crew",garmentType:category,price:Number.isFinite(price)&&price>0?Math.round(price):0,color,colors:[color],sizes:[...new Set(variants.map(v=>v.size))],image,galleryImages:mockups.length?mockups:[image],tag:"Made to order",description:d.description||`${p.name} is printed to order.`,material:p.base_product||"Made to order",rating:0,provider:"merchfactory" as const,merchFactoryProductId:p.id,merchFactoryVariants:variants}];
      });
}
let cached:{at:number;products:Product[]}|null=null;
let pending:Promise<Product[]>|null=null;
export function getMerchFactorySnapshotProducts():Product[]{
    const raw=readCatalogueSnapshot<FactoryProduct>("merchfactory-catalogue.json");
    const saved=raw.length?mapFactoryProducts(raw):factoryStorefront as unknown as Product[];
    const ids=new Set(saved.map(p=>p.id));
    return [...saved,...(listingSeed as Product[]).filter(p=>!ids.has(p.id))];
}
export async function getMerchFactoryStorefrontProducts():Promise<Product[]> {
  const fallback=getMerchFactorySnapshotProducts;
  if(!process.env.MERCHFACTORY_API_KEY)return fallback();
  if(cached&&Date.now()-cached.at<120000)return cached.products;
  if(pending)return pending;
  pending=(async()=>{
    try{
      const all:FactoryProduct[]=[];let cursor:string|undefined;const seen=new Set<string>();
      do{
        const query=new URLSearchParams({limit:"100"});if(cursor)query.set("starting_after",cursor);
        const page=await factoryApi<Page>(`/products?${query}`);
        if(!Array.isArray(page.data))throw new Error("Invalid Merch Factory product list.");
        all.push(...page.data);cursor=page.has_more&&page.next_cursor?page.next_cursor:undefined;
        if(cursor&&seen.has(cursor))throw new Error("Repeated Merch Factory cursor.");if(cursor)seen.add(cursor);
      }while(cursor);
      const live=mapFactoryProducts(all);
      // A live response is authoritative for active products. Enrich known
      // listings with their supplier photos and existing display details.
      const previous=new Map(fallback().map(p=>[p.id,p]));
      const products=live.map(p=>{
        const old=previous.get(p.id);
        return old?{...p,image:old.image||p.image,galleryImages:old.galleryImages||p.galleryImages,
          description:old.description||p.description,price:old.price>0?old.price:p.price,
          listedAt:p.listedAt||old.listedAt}:p;
      });
      const ids=new Set(products.map(p=>p.id));
      const inactive=new Set(all.filter(p=>p.status!=="active").map(p=>"merchfactory-"+p.id));
      const withSeed=[...products,...(listingSeed as Product[]).filter(p=>!ids.has(p.id)&&!inactive.has(p.id))];
      cached={at:Date.now(),products:withSeed};return withSeed;
    }catch(error){
      console.error("Merch Factory catalogue refresh failed:",error instanceof Error?error.message:"Unknown error");
      return cached?.products||fallback();
    }finally{pending=null}
  })();
  return pending;
}
export function resolveMerchFactoryVariant(product:Product,size?:string){
  return product.merchFactoryVariants?.find(v=>v.size===(size||product.sizes?.[0]))?.sku||null;
}
export function merchFactoryVariantPrice(product:Product,size?:string){
  return product.merchFactoryVariants?.find(v=>v.size===(size||product.sizes?.[0]))?.price??product.price;
}
export async function createMerchFactoryOrder(payload:unknown){return factoryApi<{data:FactoryOrder;duplicate:boolean}>("/orders",payload)}
export async function checkMerchFactoryCatalogue(){
  try{const result=await factoryApi<Page>("/products?limit=1");return {ok:Array.isArray(result.data),message:"Catalogue request completed."}}
  catch(error){return {ok:false,message:error instanceof Error?error.message:"Catalogue request failed."}}
}
