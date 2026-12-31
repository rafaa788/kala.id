/* Masuk, daftar, reset password, profil, bantuan. */
function authView(register) {
  if (S.user) return go('#/akun');
  app().innerHTML = `<div class="panel narrow small"><h1>${register ? 'Daftar akun' : 'Masuk'}</h1>
    <form data-form="${register ? 'daftar' : 'masuk'}" class="form" novalidate>
      ${register ? field('name', 'Nama lengkap', '', 'autocomplete="name"') : ''}
      ${field('email', 'Email', '', 'type="email" autocomplete="username"')}
      ${field('password', 'Password', '', `type="password" autocomplete="${register ? 'new-password' : 'current-password'}"`)}
      ${register ? field('confirm', 'Ulangi password', '', 'type="password" autocomplete="new-password"') : ''}
      <p class="error" id="form-error" role="alert"></p>
      <button class="btn primary block" type="submit">${register ? 'Daftar' : 'Masuk'}</button>
    </form>
    <p>${register ? 'Sudah punya akun? <a href="#/masuk">Masuk</a>' : 'Belum punya akun? <a href="#/daftar">Daftar</a>'}</p>
    ${register ? '' : S.backend.demo ? '<button class="link" data-act="sample">Masuk sebagai akun contoh</button>' : '<button class="link" data-act="forgot">Lupa password?</button>'}
    <p id="google"></p></div>`;
  S.backend.googleEnabled?.().then(on => { if (on && $('#google')) $('#google').innerHTML = '<button class="btn block" data-act="google">Lanjut dengan Google</button>'; });
}
VIEWS.masuk = () => authView(false);
VIEWS.daftar = () => authView(true);

async function afterLogin() {
  await reload();
  const next = S.after; S.after = null;
  go(next || '#/');
}
const showError = m => { $('#form-error').textContent = m; };
FORMS.masuk = async form => {
  const email = form.email.value.trim(), password = form.password.value;
  if (!email || !password) return showError('Email dan password wajib diisi.');
  try { await S.backend.signIn(email, password); } catch (e) { return showError(friendlyError(e)); }
  await afterLogin();
};
FORMS.daftar = async form => {
  const name = form.elements.name.value.trim(), email = form.email.value.trim(), password = form.password.value;
  if (!name || !email || !password) return showError('Semua kolom wajib diisi.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return showError('Format email tidak valid.');
  if (password.length < 6) return showError('Password minimal 6 karakter.');
  if (password !== form.confirm.value) return showError('Konfirmasi password tidak sama.');
  let result;
  try { result = await S.backend.signUp(name, email, password); } catch (e) { return showError(friendlyError(e)); }
  if (result.needConfirm) return showError('Cek email untuk konfirmasi, lalu masuk.');
  await afterLogin();
};
ACTIONS.sample = async () => { await S.backend.signIn('contoh@kala.id', 'contoh123'); await afterLogin(); };
ACTIONS.forgot = async () => {
  const email = $('[name=email]').value.trim();
  if (!email) return showError('Isi email dulu, lalu klik Lupa password.');
  try { await S.backend.resetPassword(email); showError('Tautan reset sudah dikirim ke email.'); } catch (e) { showError(friendlyError(e)); }
};
ACTIONS.google = async () => { try { await S.backend.signInGoogle(); } catch (e) { showError(friendlyError(e)); } };

VIEWS['sandi-baru'] = () => {
  if (!S.recovery) return go('#/akun');
  app().innerHTML = `<form data-form="sandi" class="panel form narrow small"><h1>Password baru</h1>${field('password', 'Password baru (minimal 6 karakter)', '', 'type="password" autocomplete="new-password"')}<button class="btn primary" type="submit">Simpan</button></form>`;
};
FORMS.sandi = async form => {
  if (form.password.value.length < 6) return toast('Password minimal 6 karakter.');
  await S.backend.updatePassword(form.password.value); S.recovery = false; toast('Password diperbarui'); go('#/');
};

VIEWS.akun = () => {
  if (!S.user) return needLogin('Masuk untuk melihat profil.');
  const p = S.profile;
  app().innerHTML = `<div class="narrow"><h1>Akun</h1>
    <form data-form="profil" class="panel form" novalidate><p class="muted">${esc(S.user.email)}</p>
      ${field('name', 'Nama', p.name)}${field('phone', 'Nomor HP', p.phone, 'type="tel"')}
      <label>Alamat<textarea name="address" rows="3">${esc(p.address)}</textarea></label>
      <div class="two">${field('city', 'Kota / kabupaten', p.city)}${field('postal', 'Kode pos', p.postal, 'inputmode="numeric" maxlength="5"')}</div>
      <label>Pembayaran utama<select name="payment">${CONFIG.PAYMENTS.map(m => `<option ${m === p.payment ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
      <button class="btn primary" type="submit">Simpan profil</button></form>
    <p><a href="#/pesanan">Riwayat pesanan</a> · <a href="#/bantuan">Bantuan</a></p>
    <button class="btn" data-act="logout">Keluar akun</button></div>`;
};
FORMS.profil = async form => {
  const next = Object.fromEntries(new FormData(form));
  Object.keys(next).forEach(k => next[k] = next[k].trim());
  if (!next.name) return toast('Nama wajib diisi.');
  if (next.phone && !/^(\+62|62|0)8\d{7,11}$/.test(next.phone.replace(/[\s-]/g, ''))) return toast('Nomor HP tidak valid.');
  if (next.postal && !/^\d{5}$/.test(next.postal)) return toast('Kode pos 5 digit.');
  await S.backend.saveProfile(next); S.profile = next; toast('Profil tersimpan');
};
ACTIONS.logout = async () => {
  await saveQueue; await S.backend.signOut();
  S.voucher = null; await reload(); go('#/'); toast('Kamu sudah keluar');
};

VIEWS.bantuan = () => {
  const faq = [['Bagaimana cara bayar?', 'Buka pesanan berstatus Menunggu pembayaran lalu tekan Bayar. Saat ini masih simulasi.'], ['Kapan pesanan dikirim?', 'Status berubah menjadi Dikirim setelah penjual memprosesnya.'], ['Bisa membatalkan?', 'Bisa selama belum dibayar.'], ['Kapan bisa memberi review?', 'Setelah kamu menekan Pesanan diterima dan status menjadi Selesai.']];
  app().innerHTML = `<div class="narrow"><h1>Bantuan</h1>${faq.map(([q, a]) => `<details class="panel"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`;
};
