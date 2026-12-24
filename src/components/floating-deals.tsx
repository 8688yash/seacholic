"use client";
import {useState} from "react";
import Link from "next/link";
import {ArrowRight,Tag,X} from "lucide-react";
export function FloatingDeals(){const [visible,setVisible]=useState(true);if(!visible)return null;return <aside className="floating-deal" aria-label="New customer offer"><button className="floating-deal-close" aria-label="Dismiss offer" onClick={()=>setVisible(false)}><X size={13}/></button><span className="floating-deal-icon"><Tag size={15}/></span><div><small>NEW TO THE CREW?</small><b>Flat 15% off</b><span>Use code FIRST15</span></div><Link href="/offers#first-voyage" aria-label="See first-order offer"><ArrowRight size={17}/></Link></aside>}
