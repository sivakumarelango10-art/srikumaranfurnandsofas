/**
 * TEMPLATE FOR ELANGO (frontend/) — Browser Supabase client (@supabase/ssr).
 * Copy into frontend/utils/supabase/client.ts after pulling frontend/.
 * Uses ONLY the public publishable key — NEVER any secret/service-role key.
 */
import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const createClient = () => {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  }
  return createBrowserClient(supabaseUrl, supabaseKey);
};
