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
// The bundled index is available immediately. If the supplier's catalogue
// size changes, refresh every page in the background and replace it only
// after all pages have arrived successfully.
let refresh:Promise<Product[]|null>|null=null;
function refreshIfChanged(index:IndexData):Promise<Product[]|null>{
 if(refresh)return refresh;
 refresh=(async()=>{
   const getPage=async(page:number)=>{
     const response=await fetch(`/api/catalogue/printrove?page=${page}&preview=1`);
     if(!response.ok)throw new Error("Catalogue refresh unavailable");
     return response.json() as Promise<{products:Product[];pages:number;totalProducts:number|null}>;
   };
   const first=await getPage(1);
   if(first.totalProducts===null||first.totalProducts===index.sourceTotal)return null;
   if(!Number.isInteger(first.pages)||first.pages<1||first.pages>1000)return null;
   const pages:Product[][]=[first.products];let next=2;
   await Promise.all(Array.from({length:4},async()=>{
     while(next<=first.pages){const page=next++;const result=await getPage(page);if(result.totalProducts!==first.totalProducts)throw new Error("Catalogue changed during refresh");pages[page-1]=result.products}
   }));
   const unique=new Map(pages.flat().map(p=>[p.id,p]));
   return unique.size>0&&unique.size>=Math.min(first.totalProducts,index.products.length)?Array.from(unique.values()):null;
 })().catch(()=>null);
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
   void refreshIfChanged(index).then(updated=>{if(active&&updated)setProducts(updated)});
  })
    .catch(()=>{if(active)setStatus("error")});
   return ()=>{active=false};
 },[attempt]);
 return <Context.Provider value={{products,status,retry:()=>{setStatus("loading");setAttempt(n=>n+1)}}}>{children}</Context.Provider>;
}
export function usePrintroveCatalogue(){return useContext(Context)}
