import type {MetadataRoute} from "next";
export default function robots():MetadataRoute.Robots{
 const base="https://seacholic.in";
 return {rules:{userAgent:"*",allow:"/",disallow:["/admin","/account","/checkout","/affiliate/dashboard"]},sitemap:base+"/sitemap.xml"};
}
