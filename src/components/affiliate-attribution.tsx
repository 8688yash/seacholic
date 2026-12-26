"use client";
import {useEffect} from "react";
import {useSearchParams} from "next/navigation";
export function AffiliateAttribution(){
 const search=useSearchParams().toString();
 useEffect(()=>{
  const code=new URLSearchParams(search).get("ref")?.toUpperCase();
  if(!code||!/^[A-Z0-9-]{3,32}$/.test(code))return;
  const marker="seacholic-ref-visit";
  if(sessionStorage.getItem(marker)===code)return;
  fetch("/api/affiliate/track",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})})
   .then(async r=>{if(!r.ok)return;const {clickId}=await r.json();if(clickId){sessionStorage.setItem(marker,code);localStorage.setItem("seacholic-affiliate",JSON.stringify({clickId,at:Date.now()}))}}).catch(()=>{});
 },[search]);
 return null;
}
export function affiliateClickId(){
 try{const value=JSON.parse(localStorage.getItem("seacholic-affiliate")||"null");return value&&Date.now()-value.at<30*86400000?value.clickId:undefined}catch{return undefined}
}
