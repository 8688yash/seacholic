import type {Metadata} from "next";
import {HomePage} from "@/components/storefront";
import {getCachedStorefrontCatalogue} from "@/lib/catalogue";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Ocean-inspired fashion & accessories",description:"Discover ocean-inspired fashion and accessories from SEACHOLIC."};
export default async function Page(){const catalogue=await getCachedStorefrontCatalogue();return <HomePage catalogue={catalogue}/>}
