import {unstable_cache} from "next/cache";
import {createClient} from "@supabase/supabase-js";
import {products,type Product} from "@/data/products";
import {getMerchFactoryStorefrontProducts,getMerchFactorySnapshotProducts} from "@/lib/merchfactory";
import {getPrintroveStorefrontProducts,getBundledPrintroveProducts} from "@/lib/printrove";

type ProductOverride={product_id:string;product_data:Partial<Product>;active:boolean;inventory_count:number|null};
export function mergeProductOverrides(source:Product[],overrides:ProductOverride[]):Product[]{
  const byId=new Map(overrides.map(row=>[row.product_id,row]));
  const used=new Set<string>();
  const merged:Product[]=[];
  for(const product of source){const row=byId.get(product.id);used.add(product.id);if(row?.active===false)continue;const manualPrice=row?.product_data?.manualPriceOverride===true;const data={...product,...(row?.product_data||{}),id:product.id,manualPriceOverride:Boolean(manualPrice)};if(product.provider==="merchfactory"){data.id=product.id;data.provider=product.provider;data.merchFactoryProductId=product.merchFactoryProductId;data.merchFactoryVariants=product.merchFactoryVariants;data.color=product.color;data.colors=product.colors;data.sizes=product.sizes;if(!manualPrice)data.price=product.price;}if(product.provider==="printrove"){data.id=product.id;data.provider=product.provider;data.printroveProductId=product.printroveProductId;data.printroveVariants=product.printroveVariants?.map(variant=>manualPrice?({...variant,price:Number(row?.product_data?.price)||product.price}):variant);data.printroveVariantIdBySize=product.printroveVariantIdBySize;data.printroveSkuBySize=product.printroveSkuBySize;if(!manualPrice)data.price=product.price;else data.price=Number(row?.product_data?.price)||product.price;}if(row?.inventory_count!==null&&row?.inventory_count!==undefined)data.inventoryCount=row.inventory_count;merged.push(data)}
  for(const row of overrides){if(used.has(row.product_id)||!row.active)continue;const data={...row.product_data,id:row.product_id} as Product;if(data.id&&data.slug&&data.name&&Number.isFinite(data.price)&&data.image)merged.push({...data,inventoryCount:row.inventory_count})}
  return merged;
}

function publicCatalogue(source:Product[]){
  const groups=new Map<string,Product[]>();
  for(const p of source){
    if(p.provider==="merchfactory"&&(!p.image||!Number.isFinite(p.price)||p.price<1))continue;
    const key=p.provider||"store";const group=groups.get(key)||[];group.push(p);groups.set(key,group);
  }
  const lists=[...groups.values()];const result:Product[]=[];
  for(let i=0;lists.some(list=>i<list.length);i++)for(const list of lists)if(list[i])result.push(list[i]);
  return result;
}
export async function getStorefrontCatalogue():Promise<Product[]>{
  const withTimeout=<T,>(promise:Promise<T>,fallback:T)=>Promise.race([promise,new Promise<T>(resolve=>setTimeout(()=>resolve(fallback),9000))]);
  const [printrove,merchFactory]=await Promise.all([
    withTimeout(getPrintroveStorefrontProducts(),getBundledPrintroveProducts()),
    withTimeout(getMerchFactoryStorefrontProducts(),getMerchFactorySnapshotProducts())
  ]);
  const source=[...products,...printrove,...merchFactory];
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)return publicCatalogue(source);
  try{const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const {data,error}=await db.from("product_admin_overrides").select("product_id,product_data,active,inventory_count");if(error)throw error;return publicCatalogue(mergeProductOverrides(source,(data||[]) as ProductOverride[]))}catch(error){console.error("Admin product overrides unavailable:",error instanceof Error?error.message:"unknown error");return publicCatalogue(source)}
}

export const getCachedStorefrontCatalogue=unstable_cache(getStorefrontCatalogue,["seacholic-storefront-catalogue-v2"],{revalidate:300});
