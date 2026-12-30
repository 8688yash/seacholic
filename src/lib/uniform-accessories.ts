import type {Product} from "@/data/products";
const epaulettes: [string,string,string][] = [
 ["third-officer-hard","Third Officer","Hard"],
 ["third-engineer-hard","Third Engineer","Hard"],
 ["second-officer-hard","Second Officer","Hard"],
 ["second-engineer-hard","Second Engineer","Hard"],
 ["eto-cadet-hard","ETO Cadet","Hard"],
 ["eto-2-hard","ETO 2","Hard"],
 ["engine-cadet-hard","Engine Cadet","Hard"],
 ["electro-technical-officer-hard","Electro Technical Officer","Hard"],
 ["deck-cadet-hard","Deck Cadet","Hard"],
 ["chief-officer-hard","Chief Officer","Hard"],
 ["chief-engineer-hard","Chief Engineer","Hard"],
 ["captain-hard","Captain / Master","Hard"],
 ["captain-soft","Captain / Master","Soft"],
 ["third-officer-soft","Third Officer","Soft"],
 ["second-officer-soft","Second Officer","Soft"],
];
export const uniformAccessories:Product[]=[
 ...epaulettes.map(([slug,rank,kind]):Product=>({
  id:"uniform-accessory-"+slug,slug:"merchant-navy-"+slug+"-epaulettes",
  name:rank+" · "+kind+" Epaulettes",category:"Epaulettes",garmentType:"Uniform Accessories",
  collection:"Merchant Navy Uniform",collections:["Merchant Navy Uniform"],price:650,color:"Black",
  image:"/uniforms/accessories/"+slug+".jpeg",description:kind+" Merchant Navy rank epaulettes for "+rank+". Refer to the product photo for the insignia.",
  material:kind+" epaulettes",rating:0
 })),
 ...[
  ["captain-cap-black","Merchant Navy Cap · Black","Black",799],
  ["captain-cap-white","Merchant Navy Cap · White","White",799],
  ["white-belt","Merchant Navy White Belt","White",499]
 ].map(([slug,name,color,price]):Product=>({
  id:"uniform-accessory-"+slug,slug:"merchant-navy-"+slug,name:String(name),category:slug==="white-belt"?"Belt":"Cap",garmentType:"Uniform Accessories",
  collection:"Merchant Navy Uniform",collections:["Merchant Navy Uniform"],price:Number(price),color:String(color),
  image:"/uniforms/accessories/"+slug+".jpeg",description:"Merchant Navy uniform accessory in "+color+".",
  material:"Uniform accessory",rating:0
 }))
];
