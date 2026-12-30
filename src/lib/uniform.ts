import {uniformAccessories} from "@/lib/uniform-accessories";
import type {Product} from "@/data/products";
export const uniformOptions = [
 {id:"single",label:"Single text",fee:99},
 {id:"multiple",label:"Multiple text",fee:200},
 {id:"logo",label:"Logo + text",fee:499}
] as const;
export type UniformOption=typeof uniformOptions[number]["id"];
export const shirtSizes=["S","M","L","XL","XXL","XXXL"];
export const waistSizes=["28","30","32","34","36","38","40"];
export const uniformProducts:Product[]=[
 {id:"uniform-shirt",slug:"merchant-navy-formal-uniform-shirt",name:"Merchant Navy Formal Uniform Shirt",category:"Formal Shirt",collection:"Merchant Navy Uniform",collections:["Merchant Navy Uniform"],price:999,color:"White",colors:["White"],sizes:shirtSizes,image:"/uniforms/collection-2.jpeg",galleryImages:["/uniforms/collection-2.jpeg","/uniforms/collection-1.jpeg","/uniforms/collection-3.jpeg","/uniforms/shirt-model.jpeg","/uniforms/cadet-model.jpeg"],description:"A white maritime uniform shirt. Add your name, rank or logo with optional paid embroidery.",material:"Formal uniform",rating:0},
 {id:"uniform-trousers",slug:"merchant-navy-formal-uniform-trousers",name:"Merchant Navy Formal Uniform Trousers",category:"Trousers",collection:"Merchant Navy Uniform",collections:["Merchant Navy Uniform"],price:999,color:"Black",colors:["Black","Grey"],sizes:waistSizes,image:"/uniforms/trousers-black.jpeg",galleryImages:["/uniforms/trousers-black.jpeg","/uniforms/trousers-grey.jpeg"],description:"Classic formal trousers for the maritime uniform. Choose a colour and waist size.",material:"Formal uniform",rating:0},
 {id:"uniform-set",slug:"merchant-navy-complete-uniform-set",name:"Merchant Navy Complete Uniform Set",category:"Uniform Set",collection:"Merchant Navy Uniform",collections:["Merchant Navy Uniform"],price:1699,color:"Black",colors:["Black","Grey"],sizes:shirtSizes.flatMap(s=>waistSizes.map(w=>s+" / "+w)),image:"/uniforms/set-model.jpeg",galleryImages:["/uniforms/set-model.jpeg","/uniforms/shirt-model.jpeg","/uniforms/trousers-black.jpeg","/uniforms/trousers-grey.jpeg"],description:"A white formal shirt and trousers together. Select the shirt and waist sizes separately. Embroidery is available on the shirt only.",material:"Formal uniform",rating:0}
];
export function uniformFee(message?:string){return uniformOptions.find(o=>message===`uniform:${o.id}`)?.fee??250}
export function isUniform(id:string){return [...uniformProducts,...uniformAccessories].some(p=>p.id===id)}

