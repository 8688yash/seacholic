"use client";
import {createContext,useContext,useEffect,useState} from "react";
import type {Product} from "@/data/products";

type IndexData={sourceTotal:number|null;pages:number;products:Product[]};
type CatalogueState={products:Product[];status:"loading"|"ready"|"error";retry:()=>void};
const Context=createContext<CatalogueState>({products:[],status:"loading",retry:()=>{}});
let pending:Promise<IndexData>|null=null;
function loadIndex(){
 if(!pending)pending=fetch("/catalogue/printrove-index.json").then(async response=>{
   if(!response.ok)throw new Error("Catalogue unavailable");
   const data=await response.json();
   if(!Array.isArray(data.products)||!data.products.length)throw new Error("Catalogue unavailable");
   return data as IndexData;
 }).catch(error=>{pending=null;throw error});
 return pending;
}
// Refresh both ends of the supplier list so additions are discovered even
// when the supplier does not change its total or changes the sort direction.
let refresh:Promise<Product[]|null>|null=null;
function refreshEdges(index:IndexData):Promise<Product[]|null>{
 if(refresh)return refresh;
 refresh=(async()=>{
  const getPage=async(page:number)=>{
   const response=await fetch(`/api/catalogue/printrove?page=${page}&preview=1`);
   if(!response.ok)throw new Error("Catalogue refresh unavailable");
   return response.json() as Promise<{products:Product[];pages:number}>;
  };
  const first=await getPage(1);
  const last=first.pages>1?await getPage(first.pages).catch(()=>null):null;
  return Array.from(new Map([...index.products,...first.products,...(last?.products||[])].map(p=>[p.id,p])).values());
 })().catch(()=>null).finally(()=>{refresh=null});
 return refresh;
}
export function PrintroveCatalogueProvider({children}:{children:React.ReactNode}){
 const [products,setProducts]=useState<Product[]>([]);
 const [status,setStatus]=useState<CatalogueState["status"]>("loading");
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>{
   let active=true;
   loadIndex().then(index=>{
   if(active){setProducts(index.products);setStatus("ready")}
   void refreshEdges(index).then(updated=>{if(active&&updated)setProducts(updated)});
  })
    .catch(()=>{if(active)setStatus("error")});
   return ()=>{active=false};
 },[attempt]);
 return <Context.Provider value={{products,status,retry:()=>{setStatus("loading");setAttempt(n=>n+1)}}}>{children}</Context.Provider>;
}
export function usePrintroveCatalogue(){return useContext(Context)}
