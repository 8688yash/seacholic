import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {randomUUID} from "node:crypto";

export const runtime="nodejs";
const bucket="studio-artwork";
const placements=["front","back","sleeve"] as const;
type Placement=typeof placements[number];

function extension(type:string){return type==="image/png"?"png":type==="image/jpeg"?"jpg":type==="image/webp"?"webp":""}
function validSignature(bytes:Uint8Array,type:string){
  if(type==="image/png")return bytes.length>8&&bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71;
  if(type==="image/jpeg")return bytes.length>3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
  if(type==="image/webp")return bytes.length>12&&String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";
  return false;
}

export async function POST(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)return NextResponse.json({error:"Artwork storage is not configured yet."},{status:503});
  try{
    const form=await request.formData();const file=form.get("file");const placement=String(form.get("placement")||"") as Placement;const designId=String(form.get("designId")||"");
    if(!(file instanceof File)||!placements.includes(placement)||! /^[0-9a-f-]{36}$/i.test(designId))return NextResponse.json({error:"Choose a valid artwork file and placement."},{status:400});
    if(file.size<1||file.size>4*1024*1024)return NextResponse.json({error:"Artwork files must be between 1 byte and 4 MB."},{status:413});
    const ext=extension(file.type);const bytes=new Uint8Array(await file.arrayBuffer());if(!ext||!validSignature(bytes,file.type))return NextResponse.json({error:"Upload a valid PNG, JPG or WebP image."},{status:415});
    const path=`${designId}/${placement}.${ext}`;const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
    let {error}=await db.storage.from(bucket).upload(path,bytes,{contentType:file.type,upsert:true,cacheControl:"3600"});
    if(error){
      // A private bucket migration may not have been applied yet. Create the
      // same restricted bucket at first upload, then retry once.
      await db.storage.createBucket(bucket,{public:false,fileSizeLimit:4*1024*1024,allowedMimeTypes:["image/png","image/jpeg","image/webp"]});
      ({error}=await db.storage.from(bucket).upload(path,bytes,{contentType:file.type,upsert:true,cacheControl:"3600"}));
      if(error)throw error;
    }
    return NextResponse.json({path:`${bucket}/${path}`},{headers:{"Cache-Control":"no-store"}});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Artwork upload failed."},{status:500})}
}
