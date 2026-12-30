export type PrintroveVariant={variantId:number;sku:string;color:string;size:string;price:number;image:string;images?:string[]};
export type MerchFactoryVariant={sku:string;size:string;price?:number};
export type Product = { listedAt?:string; id:string; slug:string; name:string; category:string; collection:string; collections?:string[]; designCode?:string; department?:string; audience?:"Men"|"Women"|"Kids"|"All"; rank?:string; garmentType?:string; price:number; manualPriceOverride?:boolean; compareAt?:number; color:string; colors?:string[]; sizes?:string[]; image:string; galleryImages?:string[]; tag?:string; description:string; material:string; rating:number; provider?:"printrove"|"merchfactory"; merchFactoryProductId?:string; merchFactoryVariants?:MerchFactoryVariant[]; inventoryCount?:number|null; printroveProductId?:number; printroveVariants?:PrintroveVariant[]; printroveVariantIdBySize?:Record<string,number>; printroveSkuBySize?:Record<string,string> };
import {uniformAccessories} from "@/lib/uniform-accessories";
import {uniformProducts} from "@/lib/uniform";
export const products: Product[] = [...uniformProducts,...uniformAccessories];
export const collections = ["All","Deck Department","Engine Department","All Crew"];

