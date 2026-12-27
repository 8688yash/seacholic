import {NextResponse} from "next/server";
import {getMerchFactoryStorefrontProducts} from "@/lib/merchfactory";
import {getPrintroveFreshEdges,getPrintroveStorefrontProducts} from "@/lib/printrove";
import {selectNewArrivals} from "@/lib/new-arrivals";
import {printrovePreview} from "@/lib/printrove-preview";
export const dynamic="force-dynamic";
export async function GET(){
 const results=await Promise.allSettled([getMerchFactoryStorefrontProducts(),getPrintroveFreshEdges(),getPrintroveStorefrontProducts()]);
 const rows=results.flatMap(r=>r.status==="fulfilled"?r.value:[]);
 const products=selectNewArrivals(rows,60).map(p=>p.provider==="printrove"?printrovePreview(p):p);
 return NextResponse.json({products},{headers:{"Cache-Control":"public, max-age=60, stale-while-revalidate=120"}});
}
