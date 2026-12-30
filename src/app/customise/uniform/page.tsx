import {Shell} from "@/components/storefront";
import {UniformDetail} from "@/components/uniform-detail";
import {uniformProducts} from "@/lib/uniform";
export default async function Page({searchParams}:{searchParams:Promise<{item?:string}>}){
 const {item}=await searchParams;
 return <Shell><UniformDetail studio product={uniformProducts.find(p=>p.id===(item==="set"?"uniform-set":"uniform-shirt"))!}/></Shell>
}

