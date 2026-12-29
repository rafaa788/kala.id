/* =========================================================
   Kala.id — Login, Daftar, Google, Reset Password (Supabase Auth)
   ========================================================= */

const HOME_URL = new URL("index.html", location.href).href;
const LOGIN_URL = new URL("kala-login.html", location.href).href;

function showNotice(message, type = "error") {
  const el = document.getElementById("notice");
  if (!el) return;
  el.textContent = message;
  el.classList.toggle("success", type === "success");
  el.classList.add("show");
}

function translateError(error) {
  const msg = error?.message || "Terjadi kesalahan.";
  if (/invalid login credentials/i.test(msg)) return "Email atau password salah.";
  if (/email not confirmed/i.test(msg)) return "Email belum dikonfirmasi. Cek kotak masuk / spam.";
  if (/already registered/i.test(msg)) return "Email sudah terdaftar. Silakan login.";
  if (/rate limit/i.test(msg)) return "Terlalu banyak percobaan. Coba lagi nanti.";
  return msg;
}

function bindPasswordToggle(buttonId, inputId) {
  const btn = document.getElementById(buttonId);
  const input = document.getElementById(inputId);
  btn?.addEventListener("click", () => {
    const hidden = input.type === "password";
    input.type = hidden ? "text" : "password";
    btn.textContent = hidden ? "◎" : "◉";
  });
}

async function loginWithGoogle() {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_ANON_KEY } });
    const settings = await res.json();
    if (!settings.external?.google) {
      showNotice("Login Google belum diaktifkan. Gunakan email dulu.");
      return;
    }
    const sb = await initSupabase();
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: HOME_URL } });
    if (error) showNotice(translateError(error));
  } catch {
    showNotice("Tidak bisa terhubung. Cek koneksi internet.");
  }
}

async function initAuthPage() {
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  if (!loginForm && !registerForm) return;

  bindPasswordToggle("togglePassword", "password");
  bindPasswordToggle("toggleRegPassword", "regPassword");
  document.getElementById("googleLogin")?.addEventListener("click", loginWithGoogle);
  document.getElementById("googleRegister")?.addEventListener("click", loginWithGoogle);

  const value = (id) => document.getElementById(id).value;
  const recovering = location.hash.includes("type=recovery");

  // Pasang handler form lebih dulu supaya halaman tidak reload saat tombol ditekan cepat
  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = value("identity").trim();
    const password = value("password");
    if (!email || !password) return showNotice("Email dan password wajib diisi.");
    const sb = await initSupabase();
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return showNotice(translateError(error));
    location.href = HOME_URL;
  });

  document.getElementById("forgotLink")?.addEventListener("click", async (e) => {
    e.preventDefault();
    const email = value("identity").trim();
    if (!email) return showNotice("Isi email kamu dulu, lalu klik Lupa Password.");
    const sb = await initSupabase();
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: LOGIN_URL });
    showNotice(error ? translateError(error) : "Link reset password sudah dikirim ke email.", error ? "error" : "success");
  });

  registerForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = value("fullName").trim();
    const email = value("regEmail").trim();
    const password = value("regPassword");
    if (!name || !email || !password) return showNotice("Semua kolom wajib diisi.");
    if (password.length < 6) return showNotice("Password minimal 6 karakter.");
    if (password !== value("regConfirm")) return showNotice("Konfirmasi password tidak sama.");
    const sb = await initSupabase();
    const { data, error } = await sb.auth.signUp({
      email, password,
      options: { data: { full_name: name }, emailRedirectTo: HOME_URL },
    });
    if (error) return showNotice(translateError(error));
    if (data.session) location.href = HOME_URL;
    else showNotice("Cek email kamu untuk konfirmasi, lalu login.", "success");
  });

  const sb = await initSupabase();
  const { data: { session } } = await sb.auth.getSession();

  if (recovering && session) {
    const password = prompt("Masukkan password baru (minimal 6 karakter):");
    if (password) {
      const { error } = await sb.auth.updateUser({ password });
      if (error) return showNotice(translateError(error));
      location.href = HOME_URL;
    }
    return;
  }
  if (session) location.href = HOME_URL;
}

document.addEventListener("DOMContentLoaded", initAuthPage);
