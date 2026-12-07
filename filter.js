/* =========================================================
   filter.js — tombol filter, dipakai di halaman Hewan dan Negara.
   Cara pakai di HTML:
     - tombol:  <button data-group="africa" aria-pressed="false">Africa</button>
                (data-group="all" untuk tombol "semua")
     - entri:   <article class="entry" data-group="africa"> ... </article>
   Saat tombol diklik, entri yang data-group-nya tidak cocok disembunyikan.
   ========================================================= */
const filterButtons = document.querySelectorAll('.filters button');
const filterEntries = document.querySelectorAll('.entry[data-group]');

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const group = button.dataset.group;
    // Tandai tombol yang diklik sebagai aktif, yang lain tidak
    filterButtons.forEach((b) => b.setAttribute('aria-pressed', b === button ? 'true' : 'false'));
    // Sembunyikan entri yang grupnya tidak cocok
    filterEntries.forEach((entry) => {
      entry.hidden = group !== 'all' && entry.dataset.group !== group;
    });
  });
});
