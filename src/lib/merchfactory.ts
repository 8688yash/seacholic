import type {Product} from "@/data/products";
import mockupViews from "@/data/merchfactory-mockups.json";

type FactoryProduct={id:string;name:string;base_product:string|null;color:string|null;status:string;collection:string|null;variants:Array<{sku:string;size:string}>};
type FactoryOrder={id:string;order_ref:string;status:string;shipping?:{awb?:string|null;tracking_url?:string|null}};
type Page={data:FactoryProduct[];has_more:boolean;next_cursor:string|null};
type ListingDetails={image?:string;price?:number;category?:string;description?:string};
const rankArtwork:Record<string,string>={
  "SC-RK-001":"Deck-Cadet","SC-RK-002":"Trainee-Marine-Engineer","SC-RK-003":"Engine-Cadet","SC-RK-004":"Third-Officer","SC-RK-005":"Second-Officer","SC-RK-006":"Chief-Officer","SC-RK-007":"Master-Captain","SC-RK-008":"Fourth-Engineer","SC-RK-009":"Third-Engineer","SC-RK-010":"Second-Engineer","SC-RK-011":"Chief-Engineer","SC-RK-012":"Electro-Technical-Officer","SC-RK-013":"Bosun","SC-RK-014":"Able-Seafarer-Deck","SC-RK-015":"Able-Seafarer-Engine","SC-RK-016":"Ordinary-Seafarer","SC-RK-017":"Radio-Officer-GMDSS","SC-RK-018":"Navigation-Officer","SC-RK-019":"Marine-Superintendent","SC-RK-020":"Merchant-Navy-Professional"
};
function artworkFor(p:FactoryProduct){
  const code=p.name.match(/SC-RK-\d{3}/i)?.[0]?.toUpperCase();
  const name=code?rankArtwork[code]:undefined;
  if(!code||!name)return "";
  const tone=/white|light/i.test(p.color||"")?"LIGHT":"DARK";
  return `/designs/collection-1/01_Rank/${code}_${name}_FOR-${tone}.png`;
}
function mockupsFor(p:FactoryProduct){
  const code=p.name.match(/SC2?-RK-\d{3}/i)?.[0]?.toUpperCase();
  const light=/white|light|cream|natural|beige|yellow/i.test(p.color||"");
  const key=code?`${code}-${light?"light":"dark"}`:(light?"generic-light":"");
  const views=(mockupViews as Record<string,Record<string,string>>)[key]||{};
  return [views.Front,views.Back,views["Left Sleeve"],views["Right Sleeve"]].filter((image):image is string=>Boolean(image));
}

export function isMerchFactoryOrderingEnabled(){return process.env.MERCHFACTORY_ORDERS_ENABLED==="true"&&Boolean(process.env.MERCHFACTORY_API_KEY)}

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
function categoryFor(text:string){if(/hoodie|sweatshirt/i.test(text))return "Hoodie";if(/t[ -]?shirt|\btee\b/i.test(text))return "T-Shirt";if(/polo/i.test(text))return "Polo Shirt";return "Apparel"}
let cached:{at:number;products:Product[]}|null=null;
let pending:Promise<Product[]>|null=null;
export async function getMerchFactoryStorefrontProducts():Promise<Product[]> {
  if(!process.env.MERCHFACTORY_API_KEY)return [];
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
      const details=listingDetails();const defaultPrice=Number(process.env.MERCHFACTORY_DEFAULT_PRICE||709);
      const products:Product[]=all.flatMap(p=>{
        const d=details[p.id]||{};const price=Number(d.price||defaultPrice);const images=mockupsFor(p);const image=String(images[0]||d.image||artworkFor(p)).trim();
        const variants=(p.variants||[]).filter(v=>typeof v.sku==="string"&&v.sku&&typeof v.size==="string"&&v.size);
        if(p.status!=="active"||!variants.length)return [];
        const category=String(d.category||categoryFor(`${p.name} ${p.base_product||""}`));
        const color=p.color||"Standard";
        return [{id:`merchfactory-${p.id}`,slug:`${p.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"product"}-mf-${p.id}`,name:p.name,category,collection:p.collection||"Seacholic Collection",garmentType:category,price:Number.isFinite(price)&&price>0?Math.round(price):0,color,colors:[color],sizes:[...new Set(variants.map(v=>v.size))],image,...(images.length?{images}:{}),tag:"Made to order",description:d.description||`${p.name} is printed to order.`,material:p.base_product||"Made to order",rating:0,provider:"merchfactory" as const,merchFactoryProductId:p.id,merchFactoryVariants:variants}];
      });
      cached={at:Date.now(),products};return products;
    }catch(error){console.error("Merch Factory catalogue unavailable:",error instanceof Error?error.message:"Unknown error");return cached?.products||[]}
    finally{pending=null}
  })();return pending;
}
export function resolveMerchFactoryVariant(product:Product,size?:string){
  return product.merchFactoryVariants?.find(v=>v.size===(size||product.sizes?.[0]))?.sku||null;
}
export async function createMerchFactoryOrder(payload:unknown){return factoryApi<{data:FactoryOrder;duplicate:boolean}>("/orders",payload)}
export async function checkMerchFactoryCatalogue(){
  try{const result=await factoryApi<Page>("/products?limit=1");return {ok:Array.isArray(result.data),message:"Catalogue request completed."}}
  catch(error){return {ok:false,message:error instanceof Error?error.message:"Catalogue request failed."}}
}
