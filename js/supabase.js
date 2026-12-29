/* ============================================
   KALA.ID — SUPABASE CLIENT
   ============================================ */

const SUPABASE_URL = 'https://sjofbqiqvzujifrtyaeg.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_thg9LqXS7C4JdTX1oAFoxQ_kiQs6jFl';

let sbPromise = null;

function initSupabase() {
    if (!sbPromise) {
        sbPromise = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')
            .then(({ createClient }) => createClient(SUPABASE_URL, SUPABASE_ANON_KEY));
    }
    return sbPromise;
}
