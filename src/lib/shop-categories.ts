import type {Product} from "@/data/products";
export const shopCategories=["Merchant Navy Uniform","T-Shirt","Oversized T-Shirt","Polo Shirt","Hoodie","Sweatshirt","Full Sleeve Shirts","Jacket","Bomber Jacket","Accessories","Mobile Covers"] as const;
export function matchesStyleCategory(product:Product,requested:string){
 const type=String(product.garmentType||product.category||"").toLowerCase();const details=`${product.name} ${product.category} ${product.garmentType||""} ${product.material}`.toLowerCase();
 if(requested==="Merchant Navy Uniform")return product.collection==="Merchant Navy Uniform";
 if(requested==="Accessories")return /accessor|drinkware|bags? & carry|headwear|wall art|stationery|home & living/.test(type)||/\b(accessor|cap|hat|mug|bottle|tote|bag|poster|notebook|phone case|mobile cover)\b/.test(details);
 if(requested==="Mobile Covers")return /mobile (?:covers?|cases?)|phone (?:covers?|cases?)|smartphone cases?|cell phone cases?/.test(details);
 if(requested==="Full Sleeve Shirts")return /full[- ]sleeve|long[- ]sleeve/.test(details);
 const normalized=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/s$/," ").trim();
 if(normalized(type)===normalized(requested))return true;
 if(["T-Shirt","T-Shirts"].includes(requested))return /^shirts?$/.test(type)||(/\b(t[ -]?shirt|tee|jersey|tank top)\b/.test(details)&&!/hoodie|sweatshirt/.test(details));
 if(requested==="Hoodie")return /hoodie|pullover/.test(details);
 if(requested==="Sweatshirt")return /sweatshirt|crewneck/.test(details);
 if(requested==="Jacket")return /jacket|outerwear/.test(details);
 return false;
}
