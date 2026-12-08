import { createClient } from "@supabase/supabase-js";

/** Server-side client, or null when Supabase isn't set up. Never import this from a client component. */
export function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}
