/* ============================================
   Sweet Layers — Supabase Config
   ============================================ */

const SUPABASE_URL = 'https://qxlponvkqxtqmvnylvku.supabase.co';
const SUPABASE_KEY = 'sb_publishable_NHQHO1YcKLb9WU9yHkgXcg_gbAPQSIr';

// Initialize Supabase client
// Use 'db' as client name to avoid shadowing window.supabase
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
console.log('✅ Supabase client initialized');
