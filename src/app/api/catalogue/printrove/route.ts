import {NextResponse} from "next/server";
import {getPrintroveProductPage} from "@/lib/printrove";

export const dynamic="force-dynamic";
export async function GET(request:Request){
  const page=Number(new URL(request.url).searchParams.get("page")||"2");
  if(!Number.isInteger(page)||page<1||page>1000)return NextResponse.json({error:"Invalid catalogue page."},{status:400});
  try{return NextResponse.json(await getPrintroveProductPage(page),{headers:{"Cache-Control":"public, max-age=60, stale-while-revalidate=300"}})}
  catch(error){console.error("Printrove catalogue page failed",{page,message:error instanceof Error?error.message:"unknown error"});return NextResponse.json({error:"Printrove products could not be loaded right now. Please retry."},{status:502})}
}
