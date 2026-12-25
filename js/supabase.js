/* ============================================
   KALA.ID — SUPABASE CLIENT
   ============================================ */

const SUPABASE_URL = 'https://sjofbqiqvzujifrtyaeg.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_thg9LqXS7C4JdTX1oAFoxQ_kiQs6jFl';

let supabase = null;

async function initSupabase() {
    if (supabase) return supabase;
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
        }
    });
    return supabase;
}

async function getCurrentUser() {
    const sb = await initSupabase();
    const { data: { user } } = await sb.auth.getUser();
    return user;
}

async function signUp(email, password, fullName) {
    const sb = await initSupabase();
    return sb.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } }
    });
}

async function signIn(email, password) {
    const sb = await initSupabase();
    return sb.auth.signInWithPassword({ email, password });
}

async function signOut() {
    const sb = await initSupabase();
    return sb.auth.signOut();
}