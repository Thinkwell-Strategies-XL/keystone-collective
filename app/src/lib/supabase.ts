// Web: the browser keeps the session, and email links / Google sign-in return with it in the URL.
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL, WEB_BASE } from './config';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    autoRefreshToken: true,
    persistSession: typeof window !== 'undefined',
    detectSessionInUrl: true,
  },
});

// Where Supabase sends people back to after an email link or Google sign-in.
export const redirectTo = () => (typeof window !== 'undefined' ? window.location.origin + WEB_BASE + '/' : undefined);
