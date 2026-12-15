import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** null when the .env.local file is missing: the app then runs in local mode (data stays in this browser). */
export const supabase = url && key ? createClient(url, key) : null;
