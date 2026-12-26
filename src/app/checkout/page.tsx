import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {createServerClient} from "@supabase/ssr";
import {InfoPage} from "@/components/storefront";

export const dynamic="force-dynamic";
export const metadata={title:"Checkout"};

export default async function Page(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!url||!anon)redirect("/account?next=%2Fcheckout");
  const jar=await cookies();
  const auth=createServerClient(url,anon,{cookies:{getAll:()=>jar.getAll(),setAll:values=>{try{values.forEach(({name,value,options})=>jar.set(name,value,options))}catch{}}}});
  const {data:{user}}=await auth.auth.getUser();
  if(!user)redirect("/account?next=%2Fcheckout");
  return <InfoPage kind="checkout"/>;
}
