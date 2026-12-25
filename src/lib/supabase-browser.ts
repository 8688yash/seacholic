import { createBrowserClient } from "@supabase/ssr";

export async function optionalSupabaseBrowserClient() {
  try {
    const response = await fetch("/api/auth/config", { cache: "no-store" });
    const config = await response.json();
    if (!response.ok || !config.url || !config.anonKey) return null;
    return createBrowserClient(config.url, config.anonKey);
  } catch {
    return null;
  }
}
