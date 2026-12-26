import printroveIndex from "../../public/catalogue/printrove-index.json";
import type {MetadataRoute} from "next";
import {getCachedStorefrontCatalogue} from "@/lib/catalogue";
import {storefrontCollections} from "@/lib/collections";
export const dynamic="force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const base="https://seacholic.in";
 const catalogue=await getCachedStorefrontCatalogue();
 const paths=["","/shop","/about","/offers","/affiliate","/support",
   ...storefrontCollections.map(c=>"/shop?collection="+encodeURIComponent(c.name)),
   ...catalogue.map(p=>"/products/"+encodeURIComponent(p.slug)),
   ...printroveIndex.products.map(p=>"/products/"+encodeURIComponent(p.slug))];
 return [...new Set(paths)].map(path=>({url:base+path,changeFrequency:"weekly",priority:path===""?1:0.7}));
}
