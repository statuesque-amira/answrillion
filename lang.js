/* =========================================================
   lang.js — tombol ganti bahasa (English ⇄ Bahasa Indonesia).

   CARA KERJANYA
   Setiap teks ditulis dua kali di HTML, satu per bahasa:
       <p lang="en">Hello!</p>
       <p lang="id">Halo!</p>
   Script ini hanya mengganti <html lang="..."> di atas halaman.
   style.css lalu menyembunyikan semua elemen yang bahasanya
   tidak sedang dipakai. Jadi untuk menambah teks baru, cukup
   tulis dua versinya berdampingan seperti contoh di atas.

   Teks yang tidak bisa diberi <span> (judul tab, alt gambar,
   aria-label) diberi versi Indonesianya lewat atribut:
       <html data-title-id="Judul tab dalam bahasa Indonesia">
       <img alt="Flag of Tuvalu" data-alt-id="Bendera Tuvalu">
       <canvas aria-label="Plants" data-label-id="Tumbuhan">

   Pilihan bahasa disimpan di browser (localStorage), jadi
   tetap sama saat pindah halaman atau membuka situs lagi.

   PENTING: pasang script ini di dalam <head>, supaya bahasa
   sudah benar sebelum halaman tampil (tidak "berkedip").
   ========================================================= */
const LANG_KEY = 'answrillion-lang';
const html = document.documentElement;
const titleEn = document.title;   // judul asli (bahasa Inggris)

function getSavedLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'id') return saved;
  } catch (e) { /* localStorage bisa diblokir; abaikan saja */ }
  // Belum pernah memilih? Ikuti bahasa browser.
  return (navigator.language || '').toLowerCase().startsWith('id') ? 'id' : 'en';
}

// Ganti satu atribut (alt / aria-label) sesuai bahasa.
// Versi Inggrisnya disimpan dulu supaya bisa dikembalikan.
function swapAttribute(attr, dataName, lang) {
  document.querySelectorAll(`[data-${dataName}]`).forEach((el) => {
    if (el.dataset.en === undefined) el.dataset.en = el.getAttribute(attr) || '';
    el.setAttribute(attr, lang === 'id' ? el.getAttribute(`data-${dataName}`) : el.dataset.en);
  });
}

function setLang(lang) {
  html.lang = lang;   // ini yang dibaca oleh style.css
  document.title = (lang === 'id' && html.dataset.titleId) ? html.dataset.titleId : titleEn;
  try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* abaikan */ }

  if (document.body) {
    swapAttribute('alt', 'alt-id', lang);
    swapAttribute('aria-label', 'label-id', lang);
  }

  const button = document.querySelector('.lang-switch');
  if (button) {
    button.setAttribute('aria-label', lang === 'id' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia');
    button.querySelectorAll('[data-code]').forEach((s) => s.classList.toggle('on', s.dataset.code === lang));
  }
}

// 1) Langsung pasang bahasa, sebelum halaman digambar
setLang(getSavedLang());

// 2) Setelah HTML selesai dibaca: buat tombolnya di ujung menu
document.addEventListener('DOMContentLoaded', () => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pixel-btn lang-switch';
  button.innerHTML = '<span data-code="en">EN</span><span aria-hidden="true">·</span><span data-code="id">ID</span>';
  button.addEventListener('click', () => setLang(html.lang === 'id' ? 'en' : 'id'));

  const nav = document.querySelector('.site-header nav');
  (nav || document.body).appendChild(button);

  setLang(html.lang);   // sekarang alt & aria-label juga ikut diganti
});
