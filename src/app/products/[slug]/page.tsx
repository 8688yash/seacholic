import type {Metadata} from "next";import {notFound} from "next/navigation";import {ProductPage} from "@/components/storefront";import {getStorefrontCatalogue} from "@/lib/catalogue";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const p=(await getStorefrontCatalogue()).find(x=>x.slug===slug);return p?{title:p.name,description:p.description,openGraph:p.image.startsWith("http")?{images:[p.image]}:undefined}:{title:"Product not found"}}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const catalogue=await getStorefrontCatalogue();const product=catalogue.find(x=>x.slug===slug);if(!product)notFound();return <ProductPage product={product} catalogue={catalogue}/>}

