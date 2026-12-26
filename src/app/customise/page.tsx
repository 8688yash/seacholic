import type {Metadata} from "next";
import {Customizer} from "@/components/customizer";
import {Footer,Header} from "@/components/storefront";
export const metadata:Metadata={title:"Custom Studio",description:"Design your own Seacholic pieces with live 3D previews and custom artwork."};
export default function Page(){return <><Header/><Customizer/><Footer/></>}
