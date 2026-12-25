import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  if (!rawUrl) return NextResponse.json({ error: "Supabase sign-in URL is missing in Netlify Production." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  if (rawUrl.includes("*") || !/^https?:\/\//i.test(rawUrl)) return NextResponse.json({ error: "Supabase sign-in URL is masked or invalid in Netlify Production." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  if (!anonKey) return NextResponse.json({ error: "Supabase anon key is missing in Netlify Production." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  if (anonKey.includes("*")) return NextResponse.json({ error: "Supabase anon key is masked in Netlify Production." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("invalid configuration");
    return NextResponse.json({ url: url.toString().replace(/\/$/, ""), anonKey }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Supabase sign-in URL is malformed in Netlify Production." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
