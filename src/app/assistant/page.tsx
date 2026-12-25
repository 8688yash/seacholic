import type {Metadata} from "next";
import {Footer,Header} from "@/components/storefront";
import {AssistantPage} from "@/components/assistant-page";
export const metadata:Metadata={title:"Ask the SEACHOLIC assistant",description:"Get help finding Seacholic products, offers, collections and order support."};
export default function Page(){return <><Header/><AssistantPage/><Footer/></>}
