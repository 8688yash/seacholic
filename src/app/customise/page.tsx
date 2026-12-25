import type {Metadata} from "next";import {Customizer} from "@/components/customizer";import {Footer,Header} from "@/components/storefront";import {getStorefrontCatalogue} from "@/lib/catalogue";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Custom Studio · Upload artwork for apparel",description:"Choose SEACHOLIC apparel, upload front, back or sleeve artwork, pay securely and send your order for review."};
export default async function Page(){const catalogue=await getStorefrontCatalogue();return <><Header/><Customizer catalogue={catalogue}/><Footer/></>}
