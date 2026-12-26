const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const notice = document.getElementById("notice");
const loginForm = document.getElementById("loginForm");

function showNotice(message) {
  notice.textContent = message;
  notice.classList.add("show");
}

togglePassword.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePassword.setAttribute(
    "aria-label",
    isHidden ? "Sembunyikan password" : "Tampilkan password"
  );
  togglePassword.textContent = isHidden ? "◎" : "◉";
});

// UI prototype: sambungkan bagian ini ke API autentikasi Kala.id.
loginForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const identity = document.getElementById("identity").value.trim();
  const password = passwordInput.value;

  if (!identity || !password) {
    showNotice("Email/username dan password wajib diisi.");
    return;
  }

  showNotice(
    "Tampilan login sudah siap. Hubungkan form ini ke backend autentikasi Kala.id untuk memproses akun."
  );
});

document.getElementById("forgotLink").addEventListener("click", (event) => {
  event.preventDefault();
  showNotice("Hubungkan tautan ini ke halaman reset password Kala.id.");
});

document.getElementById("registerLink").addEventListener("click", (event) => {
  event.preventDefault();
  showNotice("Hubungkan tautan ini ke halaman pendaftaran akun Kala.id.");
});

document.getElementById("googleLogin").addEventListener("click", () => {
  showNotice(
    "Login Google memerlukan konfigurasi OAuth pada backend atau penyedia autentikasi."
  );
});