import type {Product} from "@/data/products";
import {collectionsForProduct} from "@/lib/collections";

// Cards need one price and image per colour. The product page retrieves the
// complete variants when a shopper opens a product.
export function printrovePreview(p:Product):Product{
 const collections=collectionsForProduct(p);
 const colors=new Map<string,NonNullable<Product["printroveVariants"]>[number]>();
 for(const v of p.printroveVariants||[]){
   const previous=colors.get(v.color);
   if(!previous||v.price<previous.price)colors.set(v.color,v);
 }
 return {...p,collection:collections[0]||"Maritime Collection",collections,
   description:"",printroveVariants:[...colors.values()].map(v=>({
     variantId:v.variantId,sku:"",color:v.color,size:v.size,price:v.price,image:v.image
   }))};
}
