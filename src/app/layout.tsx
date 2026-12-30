import {Suspense} from "react";
import {AffiliateAttribution} from "@/components/affiliate-attribution";
import {PrintroveCatalogueProvider} from "@/components/printrove-catalogue-provider";
import type { Metadata } from "next";
import "./globals.css";
import "./premium.css";
import "./studio.css";
import "./uniform.css";
import "./affiliate-workspace.css";
import "./order-confirmation.css";
import { StoreProvider } from "@/components/store-provider";
import { ChatWidget } from "@/components/chat-widget";
const siteUrl = (() => {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      return new URL(configured.startsWith("http://") || configured.startsWith("https://") ? configured : `https://${configured}`);
    } catch {
      // Fall back to the canonical store URL when a deploy setting is malformed.
    }
  }
  return new URL("https://seacholic.in");
})();

export const metadata: Metadata = { title: {default:"SEACHOLIC — Ocean-inspired style",template:"%s — SEACHOLIC"}, description:"Discover Seacholic’s ocean-inspired apparel, accessories and everyday pieces.", metadataBase:siteUrl, openGraph:{title:"SEACHOLIC — Ocean-inspired style",description:"Discover the Seacholic collection.",type:"website"} };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body><Suspense fallback={null}><AffiliateAttribution/></Suspense><StoreProvider><PrintroveCatalogueProvider>{children}<ChatWidget/></PrintroveCatalogueProvider></StoreProvider></body></html>; }
