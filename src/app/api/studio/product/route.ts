import {NextResponse} from "next/server";
import {factoryStudioProduct} from "@/lib/studio";
import {getPrintroveProductById} from "@/lib/printrove";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const id=new URL(request.url).searchParams.get("id")||"";
 if(!/^(studio-mf-[a-z0-9-]+|printrove-\d+)$/.test(id))return NextResponse.json({error:"Invalid product."},{status:400});
 try{
  const product=id.startsWith("studio-mf-")?factoryStudioProduct(id):await getPrintroveProductById(id);
  if(!product)return NextResponse.json({error:"This product is unavailable."},{status:404});
  return NextResponse.json({product});
 }catch{return NextResponse.json({error:"The product variants could not be loaded. Please retry."},{status:502})}
}
