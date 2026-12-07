/* =========================================================
   back-to-top.js — tombol "kembali ke atas" di pojok kanan bawah.
   Tombolnya dibuat oleh script ini, jadi tidak perlu ditulis
   di HTML setiap halaman. Cukup pasang:
     <script src="back-to-top.js"></script>
   Tombol baru muncul setelah halaman digulir agak ke bawah.
   ========================================================= */
const topButton = document.createElement('button');
topButton.className = 'pixel-btn back-to-top';
topButton.type = 'button';
// Dua versi teks; lang.js + style.css menampilkan yang sesuai bahasa
topButton.innerHTML = '<span aria-hidden="true">▲</span> <span lang="en">Top</span><span lang="id">Atas</span>';
document.body.appendChild(topButton);

// Muncul hanya kalau sudah menggulir lebih dari 400 piksel
function updateTopButton() {
  topButton.classList.toggle('show', window.scrollY > 400);
}
window.addEventListener('scroll', updateTopButton, { passive: true });
updateTopButton();

// Klik = gulir pelan ke paling atas (langsung lompat kalau animasi dimatikan)
topButton.addEventListener('click', () => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
});
