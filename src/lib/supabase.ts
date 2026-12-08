import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Default from env or localStorage if configured dynamically via UI
const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
const envAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

const storedUrl = typeof window !== 'undefined' ? localStorage.getItem('sentinel_supabase_url') : null;
const storedAnonKey = typeof window !== 'undefined' ? localStorage.getItem('sentinel_supabase_anon_key') : null;

export const supabaseUrl = storedUrl || envUrl;
export const supabaseAnonKey = storedAnonKey || envAnonKey;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('https://') &&
    supabaseUrl.includes('.supabase.co')
  );
}

// Create real or dummy client to prevent instantiation crashes
let clientInstance: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (clientInstance) return clientInstance;

  const url = supabaseUrl || 'https://placeholder-pantry.supabase.co';
  const key = supabaseAnonKey || 'placeholder-anon-key';

  clientInstance = createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  return clientInstance;
}

export function updateSupabaseConfig(url: string, key: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('sentinel_supabase_url', url.trim());
    localStorage.setItem('sentinel_supabase_anon_key', key.trim());
    clientInstance = null; // reset client instance
    window.location.reload();
  }
}
