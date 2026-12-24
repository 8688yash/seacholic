import type {Metadata} from "next";
import {ShopPage} from "@/components/storefront";
import {getStorefrontCatalogue} from "@/lib/catalogue";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Shop maritime apparel & gifts",description:"Explore SEACHOLIC apparel, accessories and gifts inspired by the ocean."};
export default async function Page(){const catalogue=await getStorefrontCatalogue();return <ShopPage catalogue={catalogue}/>}
