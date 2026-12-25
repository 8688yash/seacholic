"use client";
import Link from "next/link";
import {UserRound} from "lucide-react";
import {useEffect,useState} from "react";
import type {Session} from "@supabase/supabase-js";import {optionalSupabaseBrowserClient} from "@/lib/supabase-browser";
export function AccountNav(){const [session,setSession]=useState<Session|null>(null);useEffect(()=>{let active=true;let subscription:{unsubscribe:()=>void}|undefined;void (async()=>{const client=await optionalSupabaseBrowserClient();if(!client||!active)return;client.auth.getSession().then(({data})=>{if(active)setSession(data.session)});const {data}=client.auth.onAuthStateChange((_event,current)=>setSession(current));subscription=data.subscription})();return()=>{active=false;subscription?.unsubscribe()}},[]);const label=session?(session.user.user_metadata?.given_name||session.user.user_metadata?.name?.split(" ")[0]||"Account"):"Sign in";return <Link href="/account" aria-label={session?"My account":"Sign in"} className="account-link"><UserRound size={19}/><span>{label}</span></Link>}
