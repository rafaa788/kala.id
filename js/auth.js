/* =========================================================
   Kala.id — Auth Module (Login, Register, Google, Session)
   Simulasi akun menggunakan localStorage.
   Untuk produksi, ganti bagian BACKEND ADAPTER dengan Supabase.
   ========================================================= */

const AUTH_USERS_KEY = "kala_users";
const AUTH_SESSION_KEY = "kala_session";

/* ---------- Storage ---------- */

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_USERS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
}

function getSession() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_SESSION_KEY));
  } catch {
    return null;
  }
}

function saveSession(user) {
  const session = {
    id: user.id,
    name: user.name,
    email: user.email,
    provider: user.provider || "local",
    loginAt: new Date().toISOString(),
  };
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  return session;
}

function clearSession() {
  localStorage.removeItem(AUTH_SESSION_KEY);
}

/* ---------- Password hash (demo) ---------- */

async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "::kala.id::salt");
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/* ---------- Notice ---------- */

function showNotice(el, message, type = "error") {
  if (!el) return;
  el.textContent = message;
  el.classList.remove("success");
  if (type === "success") el.classList.add("success");
  el.classList.add("show");
}

function hideNotice(el) {
  if (!el) return;
  el.classList.remove("show", "success");
  el.textContent = "";
}

/* ---------- Toggle password ---------- */

function bindPasswordToggle(buttonId, inputId) {
  const btn = document.getElementById(buttonId);
  const input = document.getElementById(inputId);
  if (!btn || !input) return;

  btn.addEventListener("click", () => {
    const hidden = input.type === "password";
    input.type = hidden ? "text" : "password";
    btn.setAttribute(
      "aria-label",
      hidden ? "Sembunyikan password" : "Tampilkan password"
    );
    btn.textContent = hidden ? "◎" : "◉";
  });
}

/* ---------- Validasi ---------- */

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/* =========================================================
   LOGIN PAGE
   ========================================================= */

function initLoginPage() {
  const form = document.getElementById("loginForm");
  if (!form) return;

  const identityInput = document.getElementById("identity");
  const passwordInput = document.getElementById("password");
  const rememberInput = form.querySelector('input[name="remember"]');
  const notice = document.getElementById("notice");

  bindPasswordToggle("togglePassword", "password");

  const existing = getSession();
  if (existing) {
    showNotice(
      notice,
      `Kamu sudah masuk sebagai ${existing.name || existing.email}. Mengalihkan ke beranda...`,
      "success"
    );
    setTimeout(() => {
      window.location.href = "index.html";
    }, 1200);
    return;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideNotice(notice);

    const identity = identityInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    if (!identity || !password) {
      showNotice(notice, "Email/username dan password wajib diisi.");
      return;
    }

    const users = getUsers();
    const user = users.find(
      (u) =>
        u.email.toLowerCase() === identity ||
        (u.username && u.username.toLowerCase() === identity)
    );

    if (!user) {
      showNotice(notice, "Akun tidak ditemukan. Silakan daftar terlebih dahulu.");
      return;
    }

    const hashed = await hashPassword(password);
    if (user.passwordHash !== hashed) {
      showNotice(notice, "Password salah. Coba lagi.");
      return;
    }

    saveSession(user);
    if (rememberInput) {
      localStorage.setItem("kala_remember", rememberInput.checked ? "1" : "0");
    }

    showNotice(
      notice,
      `Selamat datang kembali, ${user.name || user.email}! Mengalihkan...`,
      "success"
    );

    setTimeout(() => {
      window.location.href = "index.html";
    }, 1000);
  });

  document.getElementById("forgotLink")?.addEventListener("click", (event) => {
    event.preventDefault();
    showNotice(
      notice,
      "Fitur reset password belum tersedia di mode demo. Hubungi admin Kala.id."
    );
  });

  document.getElementById("googleLogin")?.addEventListener("click", () => {
    startGoogleAuth("login");
  });
}

/* =========================================================
   REGISTER PAGE
   ========================================================= */

function initRegisterPage() {
  const form = document.getElementById("registerForm");
  if (!form) return;

  const nameInput = document.getElementById("fullName");
  const emailInput = document.getElementById("regEmail");
  const passwordInput = document.getElementById("regPassword");
  const confirmInput = document.getElementById("regConfirm");
  const notice = document.getElementById("notice");

  bindPasswordToggle("toggleRegPassword", "regPassword");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideNotice(notice);

    const name = nameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    const confirm = confirmInput.value;

    if (!name || !email || !password || !confirm) {
      showNotice(notice, "Semua kolom wajib diisi.");
      return;
    }

    if (!isValidEmail(email)) {
      showNotice(notice, "Format email tidak valid.");
      return;
    }

    if (password.length < 6) {
      showNotice(notice, "Password minimal 6 karakter.");
      return;
    }

    if (password !== confirm) {
      showNotice(notice, "Konfirmasi password tidak sama.");
      return;
    }

    const users = getUsers();
    if (users.some((u) => u.email.toLowerCase() === email)) {
      showNotice(notice, "Email sudah terdaftar. Silakan login.");
      return;
    }

    const passwordHash = await hashPassword(password);
    const newUser = {
      id: "usr_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      name,
      email,
      username: email.split("@")[0],
      passwordHash,
      provider: "local",
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    saveUsers(users);
    saveSession(newUser);

    showNotice(
      notice,
      `Akun berhasil dibuat. Selamat datang, ${name}! Mengalihkan...`,
      "success"
    );

    setTimeout(() => {
      window.location.href = "index.html";
    }, 1200);
  });

  document.getElementById("googleRegister")?.addEventListener("click", () => {
    startGoogleAuth("register");
  });
}

/* =========================================================
   GOOGLE AUTH (demo)
   ========================================================= */

function startGoogleAuth(mode) {
  const notice = document.getElementById("notice");

  const demoEmail = "google.user@kala.id";
  const demoName = "Google User";

  const users = getUsers();
  let user = users.find((u) => u.email === demoEmail);

  if (!user) {
    user = {
      id: "ggl_" + Date.now().toString(36),
      name: demoName,
      email: demoEmail,
      username: "googleuser",
      passwordHash: null,
      provider: "google",
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    saveUsers(users);
  }

  saveSession(user);

  showNotice(
    notice,
    mode === "register"
      ? "Akun Google berhasil terhubung (mode demo). Mengalihkan..."
      : "Login Google berhasil (mode demo). Mengalihkan...",
    "success"
  );

  setTimeout(() => {
    window.location.href = "index.html";
  }, 1200);
}

/* =========================================================
   INDEX PAGE INTEGRATION
   ========================================================= */

function initIndexAuth() {
  const session = getSession();
  const isIndexPage = !!document.getElementById("tab-home") || !!document.getElementById("desktop-tab-home");

  if (isIndexPage && !session) {
    window.location.href = "kala-login.html";
    return;
  }

  if (!session) return;

  const displayName = session.name || session.email;
  const initials = displayName
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  /* Mobile profile */
  const mobileProfile = document.querySelector("#tab-profile .bg-charcoal");
  if (mobileProfile) {
    const nameEl = mobileProfile.querySelector("h2");
    const emailEl = mobileProfile.querySelector("p");
    const avatarEl = mobileProfile.querySelector(".w-14.h-14");
    if (nameEl) nameEl.textContent = displayName;
    if (emailEl) emailEl.textContent = session.email;
    if (avatarEl) avatarEl.textContent = initials;
  }

  /* Desktop profile */
  const desktopProfile = document.querySelector("#desktop-tab-profile .bg-charcoal");
  if (desktopProfile) {
    const nameEl = desktopProfile.querySelector("h2");
    const emailEl = desktopProfile.querySelector("p");
    const avatarEl = desktopProfile.querySelector(".w-20.h-20");
    if (nameEl) nameEl.textContent = displayName;
    if (emailEl) emailEl.textContent = session.email;
    if (avatarEl) avatarEl.textContent = initials;
  }

  /* Logout buttons */
  document.querySelectorAll("button").forEach((btn) => {
    if (btn.textContent.trim() === "Keluar Akun") {
      btn.addEventListener("click", () => {
        clearSession();
        window.location.href = "kala-login.html";
      });
    }
  });
}

/* =========================================================
   INIT
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  initLoginPage();
  initRegisterPage();
  initIndexAuth();
});

window.KalaAuth = {
  getSession,
  clearSession,
  getUsers,
  saveSession,
};