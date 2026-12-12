import { createClient } from '@supabase/supabase-js';
import { getEnv } from './env';

const env = getEnv();

// Klien Supabase di browser hanya dipakai untuk login (Supabase Auth).
// Semua data diambil lewat API Hono, bukan langsung dari database.
// Klien ini menyimpan sesi di localStorage dan memperbarui token sendiri
// sebelum kedaluwarsa.
export const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY);
