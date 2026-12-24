"use client";
import Link from "next/link";
import {UserRound} from "lucide-react";
import {useEffect,useState} from "react";
import {createBrowserClient} from "@supabase/ssr";import type {Session} from "@supabase/supabase-js";
export function AccountNav(){const [session,setSession]=useState<Session|null>(null);useEffect(()=>{const url=process.env.NEXT_PUBLIC_SUPABASE_URL;const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!url||!key)return;const client=createBrowserClient(url,key);client.auth.getSession().then(({data})=>setSession(data.session));const {data}=client.auth.onAuthStateChange((_event,current)=>setSession(current));return()=>data.subscription.unsubscribe()},[]);const label=session?(session.user.user_metadata?.given_name||session.user.user_metadata?.name?.split(" ")[0]||"Account"):"Sign in";return <Link href="/account" aria-label={session?"My account":"Sign in"} className="account-link"><UserRound size={19}/><span>{label}</span></Link>}
