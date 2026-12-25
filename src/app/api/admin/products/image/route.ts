import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {createServerClient} from "@supabase/ssr";
import {createClient} from "@supabase/supabase-js";
import {randomUUID} from "node:crypto";

export const runtime="nodejs";
const bucket="product-images";
const extFor=(type:string)=>type==="image/png"?"png":type==="image/jpeg"?"jpg":type==="image/webp"?"webp":"";
function valid(bytes:Uint8Array,type:string){if(type==="image/png")return bytes.length>8&&bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71;if(type==="image/jpeg")return bytes.length>3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;if(type==="image/webp")return bytes.length>12&&String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";return false}

export async function POST(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,key=process.env.SUPABASE_SERVICE_ROLE_KEY,emails=process.env.ADMIN_EMAILS||"";
  if(!url||!anon||!key||!emails)return NextResponse.json({error:"Product image storage is not configured."},{status:503});
  try{const jar=await cookies();const auth=createServerClient(url,anon,{cookies:{getAll:()=>jar.getAll(),setAll:cs=>{try{cs.forEach(({name,value,options})=>jar.set(name,value,options))}catch{}}}});const {data:{user}}=await auth.auth.getUser();const allowed=emails.split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);if(!user?.email||!allowed.includes(user.email.toLowerCase()))return NextResponse.json({error:"Admin access required."},{status:403});
    const form=await request.formData();const file=form.get("file");const productId=String(form.get("productId")||"").trim();if(!(file instanceof File)||!productId||productId.length>120)return NextResponse.json({error:"Choose an image for a valid product."},{status:400});if(file.size<1||file.size>8*1024*1024)return NextResponse.json({error:"Product images must be 8 MB or smaller."},{status:413});const ext=extFor(file.type);const bytes=new Uint8Array(await file.arrayBuffer());if(!ext||!valid(bytes,file.type))return NextResponse.json({error:"Upload a PNG, JPG or WebP image."},{status:415});
    const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const {data:bucketInfo,error:bucketError}=await db.storage.getBucket(bucket);if(bucketError||!bucketInfo){const {error}=await db.storage.createBucket(bucket,{public:true,fileSizeLimit:8*1024*1024,allowedMimeTypes:["image/png","image/jpeg","image/webp"]});if(error&& !/already exists|duplicate/i.test(error.message))throw error}else if(!bucketInfo.public){const {error}=await db.storage.updateBucket(bucket,{public:true,fileSizeLimit:8*1024*1024,allowedMimeTypes:["image/png","image/jpeg","image/webp"]});if(error)throw error}
    const safeId=Buffer.from(productId).toString("base64url");const path=`products/${safeId}/${randomUUID()}.${ext}`;const {error:uploadError}=await db.storage.from(bucket).upload(path,bytes,{contentType:file.type,upsert:true,cacheControl:"31536000"});if(uploadError)throw uploadError;const {data}=db.storage.from(bucket).getPublicUrl(path);return NextResponse.json({url:data.publicUrl},{headers:{"Cache-Control":"no-store"}})
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Product image upload failed."},{status:500})}
}
