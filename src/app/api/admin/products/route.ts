import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {createServerClient} from "@supabase/ssr";
import {createClient} from "@supabase/supabase-js";
import {products,type Product} from "@/data/products";
import {getMerchFactoryStorefrontProducts} from "@/lib/merchfactory";
import {getPrintroveAdminCatalogueProducts} from "@/lib/printrove";
import {mergeProductOverrides} from "@/lib/catalogue";

async function authorize(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,key=process.env.SUPABASE_SERVICE_ROLE_KEY,emails=process.env.ADMIN_EMAILS || "";
  if(!url||!anon||!key||!emails)return{error:NextResponse.json({error:"Admin access needs Supabase URL, public key, server key and ADMIN_EMAILS."},{status:503})};
  const jar=await cookies();const auth=createServerClient(url,anon,{cookies:{getAll:()=>jar.getAll(),setAll:cs=>{try{cs.forEach(({name,value,options})=>jar.set(name,value,options))}catch{}}}});
  const {data:{user}}=await auth.auth.getUser();const allowed=emails.split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
  if(!user?.email||!allowed.includes(user.email.toLowerCase()))return{error:NextResponse.json({error:"Admin access required."},{status:403})};
  return{db:createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}),user};
}
let sourceCache:{at:number;products:Product[]}|null=null;
async function sourceCatalogue(){
  if(sourceCache&&Date.now()-sourceCache.at<30_000)return sourceCache.products;
  const bounded=<T,>(promise:Promise<T>,fallback:T,label:string)=>new Promise<T>(resolve=>{const timer=setTimeout(()=>{console.warn(`${label} admin catalogue timed out`);resolve(fallback)},12_000);promise.then(resolve,error=>{console.error(`${label} admin catalogue failed:`,error instanceof Error?error.message:"unknown error");resolve(fallback)}).finally(()=>clearTimeout(timer))});
  // Admin pricing needs product and variant data, but not the slow per-product
  // mockup enrichment used by the storefront. A provider timeout must not blank
  // the whole inventory screen.
  const [printrove,merchfactory]=await Promise.all([
    bounded(getPrintroveAdminCatalogueProducts(),[] as Product[],"Printrove"),
    bounded(getMerchFactoryStorefrontProducts(),[] as Product[],"Merch Factory")
  ]);
  const source=[...products,...printrove,...merchfactory];
  sourceCache={at:Date.now(),products:source};
  const printroveCount=printrove.length,merchFactoryCount=merchfactory.length;
  console.info("Admin product catalogue loaded",{store:products.length,printrove:printroveCount,merchfactory:merchFactoryCount,total:source.length});
  return source;
}

export async function GET(){
  const access=await authorize();if("error" in access)return access.error;
  try{
    const source=await sourceCatalogue();
    const result=await access.db.from("product_admin_overrides").select("product_id,product_data,active,inventory_count,updated_at");
    if(result.error){
      // Listing remains useful when the optional overrides table has not been
      // installed yet. Edits still report a clear save error until migration.
      const visible=source.map(p=>({...p,active:p.provider==="merchfactory"?Boolean(p.image&&p.price>0):true}));
      return NextResponse.json({products:visible.filter(p=>p.name&&p.slug),categories:[...new Set(visible.map(p=>p.category).filter(Boolean))],overrides:0,pricingStorageAvailable:false,warning:"Products loaded from the connected providers. Apply the product admin schema in Supabase to save price and image edits."});
    }
    const overrides=result.data||[];const visible=mergeProductOverrides(source,overrides as any);const inactive=overrides.filter(x=>!x.active).map(row=>{const base=source.find(x=>x.id===row.product_id);return base?{...base,...row.product_data,id:base.id,active:false,inventoryCount:row.inventory_count}:({...row.product_data,id:row.product_id,active:false,inventoryCount:row.inventory_count} as Product)});const sourceIds=new Set(source.map(p=>p.id));const savedFallback=overrides.filter(row=>row.active&&!sourceIds.has(row.product_id)).map(row=>({...row.product_data,id:row.product_id,active:true,inventoryCount:row.inventory_count} as Product));const combined=[...visible.map(p=>({...p,active:p.provider==="merchfactory"?Boolean(p.image&&p.price>0):true})),...savedFallback,...inactive];return NextResponse.json({products:combined.filter(p=>p.name&&p.slug),categories:[...new Set(combined.map(p=>p.category).filter(Boolean))],overrides:overrides.length,pricingStorageAvailable:true,providerCounts:{store:products.length,printrove:source.filter(p=>p.provider==="printrove").length,merchfactory:source.filter(p=>p.provider==="merchfactory").length}});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Could not load the connected product catalogues."},{status:503})}
}

export async function PATCH(request:Request){const access=await authorize();if("error" in access)return access.error;try{const body=await request.json();const updates=Array.isArray(body?.updates)?body.updates:[];if(!updates.length||updates.length>500)return NextResponse.json({error:"Choose between 1 and 500 products for a bulk price update."},{status:400});const clean=updates.map((entry:any)=>({id:String(entry?.id||"").trim(),price:Number(entry?.price)}));if(clean.some((entry:any)=>!entry.id||!Number.isFinite(entry.price)||entry.price<1||entry.price>100000))return NextResponse.json({error:"Every product needs a valid selling price from ₹1 to ₹100,000."},{status:400});const unique=[...new Map(clean.map((entry:any)=>[entry.id,Math.round(entry.price)])).entries()].map(([id,price])=>({id,price:Number(price)}));const source=await sourceCatalogue();const {data:oldRows,error:oldError}=await access.db.from("product_admin_overrides").select("product_id,product_data,active,inventory_count").in("product_id",unique.map(x=>x.id));if(oldError)throw oldError;const oldById=new Map((oldRows||[]).map((row:any)=>[row.product_id,row]));const merged=mergeProductOverrides(source,(oldRows||[]) as any);const productsToSave:Product[]=[];for(const update of unique){const base=source.find(x=>x.id===update.id);const existing=oldById.get(update.id) as any;const current=merged.find(x=>x.id===update.id)||((base&&existing)?({...base,...existing.product_data,id:base.id} as Product):undefined);if(!current)return NextResponse.json({error:"One or more selected products are no longer in the catalogue. Refresh the list and try again."},{status:409});const next={...current,price:update.price,...(current.printroveVariants?{printroveVariants:current.printroveVariants.map(v=>({...v,price:update.price}))}:{})};productsToSave.push(next);if(next.provider==="printrove"&&next.printroveVariants?.length){const rows=next.printroveVariants.map(v=>({variant_id:String(v.variantId),product_id:Number(next.printroveProductId),sku:v.sku||"",retail_price_paise:update.price*100}));const {error}=await access.db.from("printrove_variant_prices").upsert(rows,{onConflict:"variant_id"});if(error)throw error}}
    const rows=productsToSave.map(product=>{const prior=oldById.get(product.id) as any;return{product_id:product.id,product_data:product,active:prior?.active!==false,inventory_count:prior?.inventory_count??product.inventoryCount??null,updated_by:access.user.id,updated_at:new Date().toISOString()}});const {error}=await access.db.from("product_admin_overrides").upsert(rows,{onConflict:"product_id"});if(error)throw error;try{await access.db.from("admin_audit_log").insert({actor_id:access.user.id,action:"product.bulk_price",entity_type:"product",detail:{count:rows.length,category:String(body?.category||"").slice(0,80)}})}catch{}return NextResponse.json({saved:rows.length,products:productsToSave.map(p=>({id:p.id,price:p.price}))})}catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Could not apply the bulk prices."},{status:500})}}

export async function POST(request:Request){const access=await authorize();if("error" in access)return access.error;try{const body=await request.json();const product=body?.product as Record<string,any>;if(!product||typeof product!=="object")return NextResponse.json({error:"Product details are required."},{status:400});const id=String(product.id||"").trim();const name=String(product.name||"").trim();const category=String(product.category||"").trim();const collection=String(product.collection||"").trim();const price=Number(product.price);const slug=String(product.slug||name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")).trim().toLowerCase();if(!id||id.length>120||!name||name.length>120||!category||category.length>60||!collection||collection.length>80||!slug||slug.length>140||!Number.isFinite(price)||price<1||price>100000)return NextResponse.json({error:"Enter a product name, category, collection, valid URL slug and price (₹1–₹100,000)."},{status:400});const inventory=body.inventoryCount===null||body.inventoryCount===""?null:Number(body.inventoryCount);if(inventory!==null&&(!Number.isInteger(inventory)||inventory<0||inventory>1000000))return NextResponse.json({error:"Inventory must be blank for unlimited or a whole number from 0 to 1,000,000."},{status:400});const description=String(product.description||"").trim();const image=String(product.image||"").trim();if(!description||description.length>5000||!image||image.length>1000)return NextResponse.json({error:"Add a product description and image URL or image reference."},{status:400});const source=await sourceCatalogue();const original=source.find(x=>x.id===id);const colors=Array.isArray(product.colors)?product.colors.map((x:unknown)=>String(x).trim()).filter(Boolean).slice(0,50):[];const sizes=Array.isArray(product.sizes)?product.sizes.map((x:unknown)=>String(x).trim()).filter(Boolean).slice(0,100):[];const data:Record<string,unknown>={...(original||{}),id,slug,name,category,collection,price:Math.round(price),...(Number(product.compareAt)>price?{compareAt:Math.round(Number(product.compareAt))}:{compareAt:undefined}),color:String(product.color||colors[0]||"Standard").trim().slice(0,80),...(colors.length?{colors}:{}),...(sizes.length?{sizes}:{}),image,tag:String(product.tag||"").trim().slice(0,60),description,material:String(product.material||"Made to order").trim().slice(0,160),rating:original?.rating||0};
    if(original?.provider==="printrove"&&Array.isArray(original.printroveVariants)){data.printroveVariants=original.printroveVariants.map(v=>({...v,price:Math.round(price)}));data.price=Math.round(price)}
    const active=body.active===true;const {error}=await access.db.from("product_admin_overrides").upsert({product_id:id,product_data:data,active,inventory_count:inventory,updated_by:access.user.id,updated_at:new Date().toISOString()},{onConflict:"product_id"});if(error)throw error;
    if(original?.provider==="printrove"&&Array.isArray(original.printroveVariants)){const rows=original.printroveVariants.map(v=>({variant_id:String(v.variantId),product_id:Number(original.printroveProductId),sku:v.sku||"",retail_price_paise:Math.round(price*100)}));const {error:priceError}=await access.db.from("printrove_variant_prices").upsert(rows,{onConflict:"variant_id"});if(priceError)throw priceError}
    try{await access.db.from("admin_audit_log").insert({actor_id:access.user.id,action:"product.save",entity_type:"product",entity_id:id,detail:{name,category,active,price}})}catch{}
    return NextResponse.json({saved:true,product:{...data,active,inventoryCount:inventory}})
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Could not save the product. Check the product admin and Printrove price tables."},{status:500})}}
