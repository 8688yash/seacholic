import type {Metadata} from "next";import {Customizer} from "@/components/customizer";import {Footer,Header} from "@/components/storefront";
export const metadata:Metadata={title:"Custom Studio · Personalize maritime apparel",description:"Create a made-for-you SEACHOLIC apparel piece in the Custom Studio."};
export default function Page(){return <><Header/><Customizer/><Footer/></>}
