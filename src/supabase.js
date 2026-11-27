
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Remove an accidental /rest/v1 suffix from the project URL.
const cleanUrl = url
  ? url.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "")
  : null;

export const supabase =
  cleanUrl && anonKey
    ? createClient(cleanUrl, anonKey)
    : null;
