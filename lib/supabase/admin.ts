// SERVER ONLY. Never import into a client component. Uses the service-role key.
import { createClient } from "@supabase/supabase-js";
export function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
export async function emailOf(userId: string): Promise<string | null> {
  const c = adminClient(); if (!c) return null;
  const { data } = await c.auth.admin.getUserById(userId);
  return data.user?.email ?? null;
}
