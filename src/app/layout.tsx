import type { Metadata } from "next";
import "./globals.css";
import "./premium.css";
import { StoreProvider } from "@/components/store-provider";
import { ChatWidget } from "@/components/chat-widget";
export const metadata: Metadata = { title: {default:"SEACHOLIC — Ocean-inspired style",template:"%s — SEACHOLIC"}, description:"Discover Seacholic’s ocean-inspired apparel, accessories and everyday pieces.", metadataBase:new URL(process.env.NEXT_PUBLIC_SITE_URL||"http://localhost:3000"), openGraph:{title:"SEACHOLIC — Ocean-inspired style",description:"Discover the Seacholic collection.",type:"website"} };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body><StoreProvider>{children}<ChatWidget/></StoreProvider></body></html>; }
