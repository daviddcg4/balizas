import { createClient } from '@supabase/supabase-js';

// Reemplazar estas variables con las de tu proyecto de Supabase (https://supabase.com/)
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project-url.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
