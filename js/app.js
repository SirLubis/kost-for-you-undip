/* =========================================================
   Kost For You (Undip Edition) — logika WebGIS
   Data   : window.KOSDEKAT (dibuat oleh scripts/3_analisis_spasial.py)
   Library: Leaflet, Leaflet.markercluster, Leaflet.heat
   Struktur file ini:
     0. Data & fungsi bantu
     1. Ikon & navigasi halaman (router)
     2. Halaman Overview
     3. Halaman Peta (peta, filter, daftar, layer, alat ukur, detail, bandingkan)
     4. Halaman Statistik
     5. Halaman Katalog
     6. Halaman Panduan & Tentang
     7. Ekspor data
   ========================================================= */

/* =========================================================
   0. DATA & FUNGSI BANTU
   ========================================================= */
const DATA = window.KOSDEKAT;
const KOS = DATA.kos.features;
const FAKULTAS = DATA.fakultas.features;
const FASILITAS = DATA.fasilitas.features;
const ZONA = DATA.zona.features;
const RUTE = DATA.rute;
const P = (id) => KOS.find(f => f.properties.id === id);

// Kategori harga (fitur kurasi)
const KATEGORI = [
  { id: 'hemat',     nama: 'Hemat',     ket: '< Rp800rb',     min: 0,       max: 799999,   warna: '#0E9F6E' },
  { id: 'menengah',  nama: 'Menengah',  ket: 'Rp800rb–1,2jt', min: 800000,  max: 1200000,  warna: '#2563EB' },
  { id: 'nyaman',    nama: 'Nyaman',    ket: 'Rp1,2–1,8jt',   min: 1200001, max: 1800000,  warna: '#D97706' },
  { id: 'eksklusif', nama: 'Eksklusif', ket: '> Rp1,8jt',     min: 1800001, max: Infinity, warna: '#DB2777' },
];
// kos dari direktori belum punya harga -> kategori abu-abu "Cek harga"
const KAT_CEK = { id: 'cek', nama: 'Cek harga', ket: 'harga belum ada', warna: '#94A3B8' };
const KAT_SEMUA = [...KATEGORI, KAT_CEK];
const kat = (harga) => harga == null ? KAT_CEK : KATEGORI.find(k => harga >= k.min && harga <= k.max);
const adaHarga = (p) => p.harga_bulan != null;
const KOS_HARGA = () => KOS.map(f => f.properties).filter(adaHarga);
const hargaTeks = (p, pendek) => adaHarga(p) ? (pendek ? rpPendek(p.harga_bulan) : rupiah(p.harga_bulan)) : 'Cek harga';

const FAS = {
  makan: { nama: 'Makan', warna: '#E11D48' },       minimarket: { nama: 'Minimarket', warna: '#2563EB' },
  laundry: { nama: 'Laundry', warna: '#0891B2' },   kesehatan: { nama: 'Apotek/klinik', warna: '#16A34A' },
  ibadah: { nama: 'Ibadah', warna: '#7C3AED' },     atm: { nama: 'ATM/bank', warna: '#CA8A04' },
  fotokopi: { nama: 'Fotokopi', warna: '#64748B' }, halte: { nama: 'Halte', warna: '#EA580C' },
};

const $ = (id) => document.getElementById(id);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rupiah = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const rpPendek = (n) => n >= 1e6 ? 'Rp' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + 'jt' : 'Rp' + Math.round(n / 1000) + 'rb';
const angka = (n, d = 0) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: d, minimumFractionDigits: d });
const median = (arr) => { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const fakNama = (kode) => FAKULTAS.find(f => f.properties.kode === kode)?.properties.nama || kode;
const jarakTeks = (m) => m >= 1000 ? angka(m / 1000, 2) + ' km' : Math.round(m) + ' m';

function labelTanjakan(naik) {
  if (naik < 10) return { teks: 'Datar', kelas: 'b-green', level: 0 };
  if (naik < 25) return { teks: 'Sedikit menanjak', kelas: 'b-green', level: 1 };
  if (naik < 45) return { teks: 'Lumayan menanjak', kelas: 'b-amber', level: 2 };
  return { teks: 'Menanjak berat', kelas: 'b-red', level: 3 };
}
const kelasHarga = (label) => label === 'Di bawah rata-rata' ? 'b-green' : label === 'Wajar' ? 'b-blue' : label === 'Di atas rata-rata' ? 'b-amber' : '';

function toast(teks) {
  const t = $('toast'); t.textContent = teks; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 2200);
}

/* =========================================================
   1. IKON & NAVIGASI HALAMAN
   ========================================================= */
const IKON = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  map: '<path d="M9 3 3 6v15l6-3 6 3 6-3V3l-6 3-6-3z"/><path d="M9 3v15M15 6v15"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 16v-5M12 16V8M17 16v-9"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/>',
  story: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  ruler: '<path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>',
  buffer: '<circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/><circle cx="12" cy="12" r="2"/>',
  crosshair: '<circle cx="12" cy="12" r="8"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  locate: '<path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  expand: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  compare: '<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  external: '<path d="M14 3h7v7M21 3l-9 9M19 14v6H4V5h6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  walk: '<circle cx="13" cy="4" r="2"/><path d="m9 20 3-6 3 3v4M6 12l3-4 4 1 3 3"/>',
  mountain: '<path d="m3 20 6-10 4 6 3-4 5 8z"/>',
  tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>',
  moon: '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M16 13h2M3 10h18"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  play: '<path d="M7 4v16l13-8z"/>',
};
const ico = (nama) => `<i data-ico="${nama}"><svg viewBox="0 0 24 24">${IKON[nama] || ''}</svg></i>`;
function pasangIkon(root = document) {
  $$('i[data-ico]', root).forEach(el => { if (!el.firstChild) el.innerHTML = `<svg viewBox="0 0 24 24">${IKON[el.dataset.ico] || ''}</svg>`; });
}

const HALAMAN = {
  overview: { judul: 'Overview', tag: 'Ringkasan' },
  peta: { judul: 'Peta Interaktif', tag: 'Ruang Kerja WebGIS' },
  ideal: { judul: 'Cari Kos Ideal', tag: 'SPK · metode SAW' },
  cerita: { judul: 'Cerita Kos', tag: 'Story Map' },
  statistik: { judul: 'Statistik', tag: 'Analisis Kuantitatif' },
  katalog: { judul: 'Katalog Data', tag: 'Inventaris & Atribut' },
  panduan: { judul: 'Panduan Maba', tag: 'Literasi' },
  tentang: { judul: 'Metode & Tentang', tag: 'Dokumentasi' },
};
const sudahDibuat = {};

function router() {
  const nama = (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'overview';
  const hal = HALAMAN[nama] ? nama : 'overview';
  $$('.page').forEach(p => p.classList.toggle('active', p.dataset.page === hal));
  $$('#navUtama a').forEach(a => a.classList.toggle('active', a.dataset.nav === hal));
  geserGlider();
  document.title = 'Kost For You — Undip Edition';   // judul tab selalu nama website
  document.body.classList.remove('menu-open');
  if (!$('modal').hidden) tutupModal();
  if (hal !== 'peta') document.body.classList.remove('fullmap');
  window.scrollTo(0, 0);
  animasiMasuk(hal);
  if (hal !== 'overview') document.body.classList.remove('di-hero');

  if (!sudahDibuat[hal]) { sudahDibuat[hal] = true; ({ overview: buatOverview, peta: buatPeta, ideal: buatIdeal, cerita: buatCerita, statistik: buatStatistik, katalog: buatKatalog, panduan: buatPanduan, tentang: buatTentang })[hal](); }
  if (hal === 'overview') { heroTerakhir = -1; tbAktif = -2; $$('.page-home [data-ungkap]').forEach(el => el.classList.remove('tampak')); requestAnimationFrame(() => { tbPeta && tbPeta.invalidateSize(); gulirBeranda(); }); }
  if (hal === 'ideal') setTimeout(() => rkMap && rkMap.invalidateSize(), 60);
  if (hal === 'cerita') setTimeout(() => stUlang && stUlang(), 80);
  if (hal === 'peta') {
    setTimeout(() => {
      map.invalidateSize();
      if (antrianKos) { pilihKos(antrianKos); antrianKos = null; }
      else if (perluSinkronUI) gambarUlang();
    }, 60);
  }
}
/* ---------- animasi: pil menu yang bergeser & elemen yang muncul bergantian ---------- */
function geserGlider(instan) {
  const g = $('navGlider'), a = document.querySelector('#navUtama a.active');
  if (!g) return;
  if (!a) { g.style.opacity = 0; return; }
  if (instan) g.classList.add('instan');
  g.style.opacity = 1;
  g.style.width = a.offsetWidth + 'px';
  g.style.height = a.offsetHeight + 'px';
  g.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
  // di HP menu bisa digeser ke samping: pastikan menu aktif terlihat
  const nav = $('navUtama');
  if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: instan ? 'auto' : 'smooth' });
  if (instan) requestAnimationFrame(() => requestAnimationFrame(() => g.classList.remove('instan')));
}
const SUSUN = '.page-head, .wrap > .card, .wrap > .grid-2 > .card, .wrap > .grid-3 > *, .sec-title, .sec-sub, .st-paper, .st-card, .kpi-row > .kpi';
function animasiMasuk(hal) {
  const page = document.querySelector(`.page[data-page="${hal}"]`);
  if (!page) return;
  // dijalankan setelah isi halaman dibuat (beberapa halaman baru diisi saat pertama dibuka)
  requestAnimationFrame(() => {
    page.querySelectorAll(SUSUN).forEach(el => { el.setAttribute('data-ungkap', ''); el.classList.remove('tampak'); });
    ungkap(page);
  });
}
// angka KPI "menghitung naik" dari 0 (hanya untuk angka bulat biasa)
function hitungNaik(root) {
  root.querySelectorAll('.kpi b').forEach(b => {
    const asli = b.dataset.asli || b.textContent.trim();
    b.dataset.asli = asli;
    if (!/^\d+$/.test(asli)) return;
    const target = +asli, t0 = performance.now(), lama = 900;
    const langkah = (t) => {
      const k = Math.min((t - t0) / lama, 1), e = 1 - Math.pow(1 - k, 3);
      b.textContent = Math.round(target * e);
      if (k < 1) requestAnimationFrame(langkah); else b.textContent = asli;
    };
    requestAnimationFrame(langkah);
    setTimeout(() => { b.textContent = asli; }, lama + 400);   // pengaman: angka akhir pasti benar
  });
}

let antrianKos = null;
function bukaDiPeta(id) { antrianKos = id; if (location.hash === '#/peta') router(); else location.hash = '#/peta'; }

function pasangKerangka() {
  pasangIkon();
  // navbar: bayangan saat halaman digulir, glider ikut saat ukuran layar berubah
  let jadwalG = 0;
  const cekGulir = () => {
    document.body.classList.toggle('scrolled', window.scrollY > 8);
    if (jadwalG) return;
    jadwalG = requestAnimationFrame(() => {
      jadwalG = 0;
      const maks = document.documentElement.scrollHeight - innerHeight;
      $('gulirBar').style.transform = `scaleX(${maks > 0 ? (scrollY / maks).toFixed(4) : 0})`;
      const pg = document.querySelector('.page.active');
      if (pg && pg.dataset.page !== 'overview') ungkap(pg);
    });
  };
  addEventListener('scroll', cekGulir, { passive: true }); cekGulir();
  addEventListener('resize', () => geserGlider(true));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => geserGlider(true));
  $$('[data-foot]').forEach(f => {
    f.innerHTML = `<div class="kaki-atas">
        <a class="kaki-merek" href="#/" aria-label="Kost For You, ke beranda"><svg class="kaki-tanda" viewBox="0 0 32 32" aria-hidden="true"><path pathLength="1" d="M4.5 15.5 16 6l11.5 9.5"/><path pathLength="1" d="M8.5 13.6V25.5h15V13.6"/><path pathLength="1" d="M13.6 25.5v-6.2h4.8v6.2"/></svg>
          <span><b>Kost For You</b><small>Undip Edition</small></span></a>
        <p class="kaki-moto">Membantu mahasiswa baru Universitas Diponegoro Tembalang memilih kos dari waktu jalan kaki nyata ke fakultas.</p>
        <nav class="kaki-kolom" aria-label="Tautan kaki halaman">
          <div><b>Jelajah</b><a href="#/peta">Peta kos</a><a href="#/ideal">Kos Ideal</a><a href="#/cerita">Cerita Kos</a></div>
          <div><b>Data</b><a href="#/statistik">Statistik</a><a href="#/katalog">Katalog data</a><a href="#/tentang">Metode</a></div>
          <div><b>Bantuan</b><a href="#/panduan">Panduan maba</a><a href="https://github.com/SirLubis/kost-for-you-undip" target="_blank" rel="noopener">Kode sumber ↗</a></div>
        </nav></div>
      <p class="kaki-besar" aria-hidden="true">KOST FOR YOU</p>
      <div class="kaki-bawah"><span class="kaki-jam"><i></i>Semarang · <b data-jam>--.--.--</b> WIB</span><span>Data diambil ${esc(KOS[0].properties.tanggal_ambil)}</span>
        <span>Sumber: Mamikos (halaman publik), direktori publik + Google Maps, © kontributor OpenStreetMap, Copernicus DEM · Peta dasar © Esri</span></div>`;
    f.setAttribute('data-ungkap', '');
    pecahHuruf(f.querySelector('.kaki-besar'));
  });
  const jam = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const tikJam = () => { const t = jam.format(new Date()); $$('[data-jam]').forEach(b => { b.textContent = t; }); };
  tikJam(); setInterval(tikJam, 1000);
  // sorotan lembut mengikuti kursor di atas kartu
  document.addEventListener('pointermove', (e) => {
    const k = e.target.closest && e.target.closest('.card, .rk-card, .guide-card, .st-card');
    if (!k) return;
    const r = k.getBoundingClientRect();
    k.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px'); k.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
  }, { passive: true });
  // angka yang ditulis di HTML selalu disamakan dengan data
  const nAngka = { kos: KOS.length, fak: FAKULTAS.length, harga: KOS_HARGA().length };
  $$('[data-n]').forEach(el => { el.textContent = nAngka[el.dataset.n]; });
  $('btnTur').addEventListener('click', () => mulaiTur(0));
  // tombol Presentasi tersembunyi dulu. Munculkan/sembunyikan: tekan P, buka alamat dengan ?presentasi, atau ketuk logo 5x cepat (HP)
  const aturTombolTur = (tampil) => { document.body.classList.toggle('tur-siap', tampil); try { localStorage.setItem('kfy-presentasi', tampil ? '1' : '0'); } catch { } };
  let simpanTur = null; try { simpanTur = localStorage.getItem('kfy-presentasi'); } catch { }
  aturTombolTur(/[?&]presentasi\b/.test(location.search) || simpanTur === '1');
  const ganti = () => aturTombolTur(!document.body.classList.contains('tur-siap'));
  document.addEventListener('keydown', (e) => { if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && turAktif < 0) ganti(); });
  let ketuk = []; document.querySelector('.brand').addEventListener('click', () => { const t = Date.now(); ketuk = ketuk.filter(x => t - x < 2000).concat(t); if (ketuk.length >= 5) { ketuk = []; ganti(); } });
  // modal
  $('modalX').addEventListener('click', tutupModal);
  $('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') tutupModal(); });
  document.addEventListener('keydown', (e) => {
    if (turAktif >= 0 && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) {
      if (e.key === 'ArrowRight') return langkahTur(turAktif + 1);
      if (e.key === 'ArrowLeft') return langkahTur(turAktif - 1);
      if (e.key === 'Escape') return selesaiTur();
    }
    if (e.key !== 'Escape') return;
    if (!$('modal').hidden) return tutupModal();
    if (window.map && !$('detail').hidden) tutupDetail();
    else if (state.tool) setTool(null);
  });
  $$('[data-export]').forEach(b => b.addEventListener('click', () => ekspor(b.dataset.export, b.closest('[data-page="katalog"]') ? hasilKatalog() : hasilFilter())));
  window.addEventListener('hashchange', router);
}
function bukaModal(html) { $('modalIsi').innerHTML = html; pasangIkon($('modalIsi')); $('modal').hidden = false; }
function tutupModal() { $('modal').hidden = true; }

/* =========================================================
   2. HALAMAN OVERVIEW
   ========================================================= */
function buatOverview() {
  const harga = KOS_HARGA().map(p => p.harga_bulan);
  const a24 = KOS.filter(f => f.properties.akses_24_jam).length;
  const dekat = KOS.filter(f => Object.values(f.properties.ke_fakultas).some(v => v.jalan_menit <= 10)).length;
  $('ovKpi').innerHTML = [
    ['Kos terpetakan', KOS.length, `${harga.length} lengkap + ${KOS.length - harga.length} cek harga`],
    ['Fakultas tujuan', FAKULTAS.length, 'titik gedung dari OSM'],
    ['Median harga', rpPendek(median(harga)), `${rpPendek(Math.min(...harga))} – ${rpPendek(Math.max(...harga))} / bulan`],
    ['Akses 24 jam', a24, 'tanpa jam malam (tercantum)'],
    ['≤ 10 menit jalan', dekat, 'ke minimal satu fakultas'],
    ['Fasilitas sekitar', FASILITAS.length, 'makan, laundry, ATM, halte'],
  ].map(([l, v, k]) => `<div class="kpi"><span>${l}</span><b>${v}</b><small>${k}</small></div>`).join('');

  // kelas harga: kartu berwarna yang sedikit miring mengikuti kursor
  $('ovKategori').innerHTML = KAT_SEMUA.map((k, i) => {
    const isi = KOS.filter(f => kat(f.properties.harga_bulan).id === k.id).map(f => f.properties);
    return `<button type="button" class="kat-card pola-${i}" style="--w:${k.warna}" data-kat="${k.id}" data-ungkap>
      <span class="kc-label">${k.ket}</span>
      <span class="kc-nama">${k.nama}</span>
      <span class="kc-angka">${isi.length}<small>kos</small></span>
      <span class="kc-ket">${k.id === 'cek' ? 'titik dari direktori publik' : 'median ' + rpPendek(median(isi.map(p => p.harga_bulan)))}</span>
      <span class="kc-buka">Buka di peta →</span></button>`;
  }).join('');
  $$('#ovKategori .kat-card').forEach(b => {
    b.addEventListener('click', () => { state.kategori = new Set([b.dataset.kat]); perluSinkronUI = true; location.hash = '#/peta'; });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      b.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg'); b.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg');
    });
    b.addEventListener('pointerleave', () => { b.style.removeProperty('--rx'); b.style.removeProperty('--ry'); });
  });

  $('ovDataset').innerHTML = tabelDataset();
  buatHeroBeranda();
  buatTerbang();
  buatStrip();
  siapManifes();
  buatPenutup();
  addEventListener('scroll', jadwalBeranda, { passive: true });
  addEventListener('resize', jadwalBeranda);
}

/* ---------- beranda: animasi yang mengikuti gulir layar ---------- */
const DIAM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const batas = (x) => Math.min(1, Math.max(0, x));
const halus = (x) => x * x * (3 - 2 * x);                       // kurva masuk-keluar yang lembut
// 0 saat bagian atas section menyentuh atas layar, 1 saat bagian bawahnya menyentuh bawah layar
function kemajuan(el) { const r = el.getBoundingClientRect(); return batas(-r.top / Math.max(1, r.height - innerHeight)); }
let jadwalB = 0;
function jadwalBeranda() { if (!jadwalB) jadwalB = requestAnimationFrame(() => { jadwalB = 0; gulirBeranda(); }); }
function gulirBeranda() {
  const aktif = document.querySelector('.page[data-page="overview"].active');
  document.body.classList.toggle('di-hero', !!aktif && scrollY < $('ovHero').offsetHeight - innerHeight * .9);
  if (!aktif) return;
  heroGulir(DIAM() ? 1 : kemajuan($('ovHero')));
  manifesGulir();
  terbangGulir();
  stripGulir();
  caraGulir();
  penutupGulir();
  ungkap(aktif);
}
// elemen bertanda data-ungkap muncul saat masuk layar
function ungkap(root) {
  let n = 0;
  root.querySelectorAll('[data-ungkap]:not(.tampak)').forEach(el => {
    if (DIAM() || el.getBoundingClientRect().top < innerHeight * .9) {
      el.style.setProperty('--tunda', Math.min(n++, 8) * 70 + 'ms');
      el.classList.add('tampak');
      if (el.id === 'ovAngka') hitungNaik(el);
    }
  });
}

// 1. pembuka: mozaik citra satelit buatan sendiri.
//    Leaflet memuat ulang ubin setiap kali tingkat zoom berganti, sehingga gambar pecah saat digulir.
//    Di sini setiap tingkat zoom dimuat SEKALI di awal, lalu hanya diperbesar/diperkecil oleh kartu grafis
//    (transform). Tingkat yang lebih rendah selalu ada di bawahnya sebagai cadangan, jadi tidak pernah kosong.
const PROYEKSI = (lng, lat) => { const s = Math.sin(lat * Math.PI / 180); return [(lng + 180) / 360, .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)]; };
const HP = { W: 0, H: 0, dpr: 1, lapis: {}, tingkat: [], titik: [], fak: [], antre: [] };
let heroPusat, heroJarak = [];
function pecahHuruf(el) {
  let i = 0;
  el.innerHTML = [...el.textContent].map(c => c === ' ' ? ' ' : `<span class="huruf" style="--i:${i++}" aria-hidden="true">${esc(c)}</span>`).join('');
}
function buatHeroBeranda() {
  let n = 0;
  $$('#ovHero [data-pecah]').forEach(el => { pecahHuruf(el); el.querySelectorAll('.huruf').forEach(h => h.style.setProperty('--i', n++)); });
  gantiKata();
  const ks = FAKULTAS.map(f => f.geometry.coordinates);
  const lng = ks.reduce((a, c) => a + c[0], 0) / ks.length, lat = ks.reduce((a, c) => a + c[1], 0) / ks.length;
  heroPusat = L.latLng(lat, lng);
  HP.lat = lat; HP.pusat = PROYEKSI(lng, lat);
  KOS.forEach(f => {
    const [x, y] = f.geometry.coordinates;
    heroJarak.push(heroPusat.distanceTo([y, x]));
    HP.titik.push(PROYEKSI(x, y));
  });
  HP.fak = FAKULTAS.map(f => PROYEKSI(...f.geometry.coordinates));
  $('heroPeta').innerHTML = '<div class="hp-geser"><div class="hp-mozaik"></div><canvas class="hp-kanvas"></canvas></div>';
  HP.mozaik = $('heroPeta').querySelector('.hp-mozaik');
  HP.kanvas = $('heroPeta').querySelector('canvas'); HP.ctx = HP.kanvas.getContext('2d');
  ukurHero();
  let tunda = 0;
  addEventListener('resize', () => { clearTimeout(tunda); tunda = setTimeout(ukurHero, 150); });
  // peta sedikit bergeser mengikuti kursor, seperti melihat dari jendela pesawat
  const stage = $('ovHero').querySelector('.hero-stage'), geser = $('heroPeta').querySelector('.hp-geser');
  stage.addEventListener('pointermove', (e) => {
    if (DIAM() || e.pointerType === 'touch') return;
    const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
    geser.style.transform = `translate3d(${(-x * 22).toFixed(1)}px, ${(-y * 16).toFixed(1)}px, 0)`;
  });
  stage.addEventListener('pointerleave', () => { geser.style.transform = ''; });
  requestAnimationFrame(() => requestAnimationFrame(() => $('ovHero').classList.add('siap')));
}
const zoomUntuk = (r) => Math.log2(156543.03 * Math.cos(HP.lat * Math.PI / 180) * Math.min(HP.W, HP.H) / (4.5 * r));
function ukurHero() {
  const el = $('heroPeta'), W = el.clientWidth, H = el.clientHeight;
  if (!W || !H || (Math.abs(W - HP.W) < 40 && Math.abs(H - HP.H) < 120)) return;     // abaikan bilah alamat HP yang naik-turun
  HP.W = W; HP.H = H; HP.dpr = Math.min(2, devicePixelRatio || 1);
  HP.kanvas.width = W * HP.dpr; HP.kanvas.height = H * HP.dpr;
  HP.zMin = zoomUntuk(8000); HP.zMaks = zoomUntuk(1000);
  HP.tingkat = []; for (let z = Math.round(HP.zMin); z <= Math.min(18, Math.round(HP.zMaks)); z++) HP.tingkat.push(z);
  HP.mozaik.innerHTML = ''; HP.lapis = {}; HP.antre = [...HP.tingkat];
  HP.tingkat.forEach(z => { const d = document.createElement('div'); d.className = 'hp-lapis'; d.style.zIndex = z; HP.mozaik.appendChild(d); HP.lapis[z] = { el: d, status: 0 }; });
  muatBerikut();
  heroTerakhir = -1; heroGulir(DIAM() ? 1 : kemajuan($('ovHero')));
}
// tingkat dimuat satu per satu dari yang paling jauh; tingkat yang sedang dibutuhkan diprioritaskan
function muatBerikut(utama) {
  if (utama != null && HP.lapis[utama] && !HP.lapis[utama].status) HP.antre = [utama, ...HP.antre.filter(z => z !== utama)];
  if (HP.memuat) return;
  const z = HP.antre.find(t => HP.lapis[t] && !HP.lapis[t].status);
  if (z == null) { if (!HP.prefetch) { HP.prefetch = true; setTimeout(siapkanTerbang, 300); } return; }
  HP.memuat = true;
  muatLapis(z).then(() => { HP.memuat = false; muatBerikut(); });
}
function muatLapis(z) {
  const L0 = HP.lapis[z]; L0.status = 1;
  const n = 2 ** z * 256, cx = HP.pusat[0] * n, cy = HP.pusat[1] * n;
  const sMin = 2 ** (Math.max(HP.zMin, z - .5) - z);                 // skala terkecil saat tingkat ini dipakai
  const hw = HP.W / 2 / sMin + 40, hh = HP.H / 2 / sMin + 40;          // +40: ruang untuk geseran kursor
  const tugas = [];
  for (let ty = Math.floor((cy - hh) / 256); ty <= Math.floor((cy + hh) / 256); ty++) {
    for (let tx = Math.floor((cx - hw) / 256); tx <= Math.floor((cx + hw) / 256); tx++) {
      const img = new Image();
      img.alt = ''; img.decoding = 'async'; img.draggable = false;
      img.style.left = (tx * 256 - cx) + 'px'; img.style.top = (ty * 256 - cy) + 'px';
      tugas.push(new Promise(ok => { img.onload = () => { img.classList.add('ok'); ok(); }; img.onerror = () => ok(); setTimeout(ok, 6000); }));
      img.src = `${ESRI}World_Imagery/MapServer/tile/${z}/${ty}/${tx}`;
      L0.el.appendChild(img);
    }
  }
  return Promise.all(tugas).then(() => { L0.status = 2; heroTerakhir = -1; jadwalBeranda(); });
}
let heroTerakhir = -1;
function heroGulir(p) {
  const box = $('heroPeta');
  if (HP.W && (Math.abs(box.clientWidth - HP.W) >= 40 || Math.abs(box.clientHeight - HP.H) >= 120)) return ukurHero();   // ukuran layar berubah (putar HP, zoom browser)
  if (!HP.W || Math.abs(p - heroTerakhir) < .0005) return;
  heroTerakhir = p;
  const e = halus(batas((p - .1) / .68));
  const r = 8000 * Math.pow(1000 / 8000, e);                          // 8 km → 1 km, terasa seperti zoom
  const Z = zoomUntuk(r);
  // tingkat terbaik: yang terdekat dengan zoom sekarang (diperkecil s/d 0,7× atau diperbesar s/d 1,4×)
  const terbaik = Math.min(HP.tingkat[HP.tingkat.length - 1], Math.max(HP.tingkat[0], Math.round(Z)));
  const siapPenuh = HP.lapis[terbaik] && HP.lapis[terbaik].status === 2;
  HP.tingkat.forEach(z => {
    const L0 = HP.lapis[z];
    const tampil = z <= terbaik && (z >= terbaik - 1 || !siapPenuh) && L0.status;
    L0.el.style.display = tampil ? '' : 'none';
    if (tampil) L0.el.style.transform = `translate3d(${HP.W / 2}px, ${HP.H / 2}px, 0) scale(${2 ** (Z - z)})`;
  });
  if (!siapPenuh) muatBerikut(terbaik);
  gambarHero(Z, r);
  $('hudRadius').innerHTML = angka(r / 1000, 1) + '<small>km</small>';
  $('hudKos').textContent = heroJarak.filter(d => d <= r).length;
  const hero = $('ovHero');
  hero.style.setProperty('--judul', (1 - batas(p / .22)).toFixed(3));
  hero.style.setProperty('--hud', (batas((p - .06) / .1) * (1 - batas((p - .86) / .1))).toFixed(3));
  const cap = batas((p - .74) / .16);
  hero.style.setProperty('--cap', cap.toFixed(3));
  hero.classList.toggle('cap-aktif', cap > .5);
  hero.style.setProperty('--p', p.toFixed(3));
}
// lingkaran radius dan titik kos digambar di kanvas: kos di dalam lingkaran menyala, di luar meredup
function gambarHero(Z, r) {
  const { ctx, W, H, dpr } = HP, k = 256 * 2 ** Z, [X0, Y0] = HP.pusat;
  const sx = (x) => W / 2 + (x - X0) * k, sy = (y) => H / 2 + (y - Y0) * k;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  const rpx = r / (156543.03 * Math.cos(HP.lat * Math.PI / 180) / 2 ** Z);
  ctx.beginPath(); ctx.arc(W / 2, H / 2, rpx, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fill();
  ctx.setLineDash([7, 7]); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke(); ctx.setLineDash([]);
  HP.titik.forEach(([x, y], i) => {
    const dalam = heroJarak[i] <= r;
    ctx.beginPath(); ctx.arc(sx(x), sy(y), dalam ? 3.6 : 2.6, 0, Math.PI * 2);
    ctx.fillStyle = dalam ? '#FF5A3C' : 'rgba(255,255,255,.55)'; ctx.fill();
    if (dalam) { ctx.lineWidth = 1.2; ctx.strokeStyle = '#fff'; ctx.stroke(); }
  });
  HP.fak.forEach(([x, y]) => {
    ctx.beginPath(); ctx.arc(sx(x), sy(y), 4.6, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#111'; ctx.stroke();
  });
}
// kata kedua judul berganti: kampus → FT → FK → ... (huruf berbalik keluar-masuk)
function gantiKata() {
  const el = document.querySelector('#ovHero .hero-ganti'); if (!el) return;
  const kata = ['kampus.', ...FAKULTAS.map(f => f.properties.kode).filter(k => k !== 'REKTORAT' && k !== 'SV').map(k => k + '.')];
  let i = 0;
  const isi = (w) => [...w].map((c, j) => `<span class="ganti-h" style="--j:${j}">${esc(c)}</span>`).join('');
  el.innerHTML = `<span class="ganti-isi">${isi(kata[0])}</span>`;
  if (DIAM()) return;
  setInterval(() => {
    if (document.hidden || !document.querySelector('.page[data-page="overview"].active') || scrollY > innerHeight * .5) return;
    const lama = el.querySelector('.ganti-isi');
    i = (i + 1) % kata.length;
    lama.classList.add('keluar');
    const baru = document.createElement('span'); baru.className = 'ganti-isi masuk'; baru.innerHTML = isi(kata[i]);
    el.style.width = el.offsetWidth + 'px';
    setTimeout(() => {
      lama.remove(); el.appendChild(baru);
      el.style.width = baru.offsetWidth + 'px';
      requestAnimationFrame(() => requestAnimationFrame(() => baru.classList.remove('masuk')));
      setTimeout(() => { el.style.width = ''; }, 700);
    }, 380);
  }, 2600);
}

// ubin peta gelap untuk tiap fakultas diunduh lebih dulu (diam-diam, setelah citra pembuka selesai),
// supaya saat "terbang" antar fakultas peta langsung tajam
function siapkanTerbang() {
  if (!tbData.length) return;
  const W = innerWidth, H = innerHeight, sudah = new Set();
  const ambil = (lat, lng, z) => {
    z = Math.min(16, Math.round(z));
    const n = 2 ** z * 256, [X, Y] = PROYEKSI(lng, lat), cx = X * n, cy = Y * n;
    for (let ty = Math.floor((cy - H / 2) / 256); ty <= Math.floor((cy + H / 2) / 256); ty++)
      for (let tx = Math.floor((cx - W / 2) / 256); tx <= Math.floor((cx + W / 2) / 256); tx++) {
        const k = `${z}/${ty}/${tx}`; if (sudah.has(k)) continue; sudah.add(k);
        new Image().src = `${ESRI}Canvas/World_Dark_Gray_Base/MapServer/tile/${k}`;
      }
  };
  ambil(heroPusat.lat, heroPusat.lng, 14.6);
  tbData.forEach(x => { ambil(x.ll[0], x.ll[1], 15.9); ambil(x.ll[0], x.ll[1], 15); });
}

// manifesto: kalimat menyala kata demi kata saat dibaca, dengan gambar kecil di tengah kalimat
function siapManifes() {
  const el = $('manifesTeks'); if (!el) return;
  [...el.childNodes].forEach(nd => {
    if (nd.nodeType !== 3) return;
    const frag = document.createDocumentFragment();
    nd.textContent.split(/(\s+)/).forEach(w => {
      if (!w) return;
      if (/^\s+$/.test(w)) frag.appendChild(document.createTextNode(' '));
      else { const s = document.createElement('span'); s.className = 'kata'; s.textContent = w; frag.appendChild(s); }
    });
    el.replaceChild(frag, nd);
  });
  // gambar sisipan: citra satelit kampus, garis tanjakan, dan foto kos dari sumber
  const n = 2 ** 16, [X, Y] = PROYEKSI(heroPusat.lng, heroPusat.lat);
  const kosFoto = KOS.map(f => f.properties).find(p => p.foto && p.foto.length && ratingG(p));
  const isi = {
    satelit: `<img src="${ESRI}World_Imagery/MapServer/tile/16/${Math.floor(Y * n)}/${Math.floor(X * n)}" alt="" loading="lazy">`,
    tanjakan: `<svg viewBox="0 0 120 48" aria-hidden="true"><path d="M2 44 C 20 42, 28 40, 40 32 S 62 14, 74 16 S 98 8, 118 4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M2 44 C 20 42, 28 40, 40 32 S 62 14, 74 16 S 98 8, 118 4 V48 H2Z" fill="currentColor" opacity=".18"/></svg>`,
    kos: kosFoto ? `<img src="${esc(kosFoto.foto[0].kecil)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : '',
  };
  el.querySelectorAll('[data-gbr]').forEach(g => { g.innerHTML = isi[g.dataset.gbr] || ''; });
  HP.kata = [...el.querySelectorAll('.kata, .gbr')];
}
function manifesGulir() {
  const sec = $('ovManifes'); if (!sec || !HP.kata) return;
  const r = sec.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const t = $('manifesTeks').getBoundingClientRect();
  const p = DIAM() ? 1 : batas((innerHeight * .85 - t.top) / (t.height + innerHeight * .4));
  const nyala = Math.round(p * HP.kata.length);
  HP.kata.forEach((k, i) => k.classList.toggle('on', i < nyala));
}

// cara kerja: rute dari kos ke kampus tergambar sendiri, langkah yang sedang dibaca menyala
function caraGulir() {
  const sec = document.querySelector('.blok-cara'); if (!sec) return;
  const r = sec.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = DIAM() ? 1 : batas((innerHeight * .6 - r.top) / (r.height - innerHeight * .4));
  sec.style.setProperty('--rute', (1 - p).toFixed(3));
  const langkah = $$('.blok-cara .flow-item');
  let aktif = 0;
  langkah.forEach((el, i) => { if (el.getBoundingClientRect().top < innerHeight * .58) aktif = i; });
  langkah.forEach((el, i) => el.classList.toggle('aktif', i === aktif));
  $$('.blok-cara .rute-titik').forEach((t, i) => t.classList.toggle('on', p >= [.02, .34, .64, .94][i]));
}

// penutup: jendela citra satelit melebar penuh, lalu ajakan memilih fakultas
function buatPenutup() {
  const jendela = $('finJendela'); if (!jendela) return;
  const z = 16, n = 2 ** z, [X, Y] = PROYEKSI(heroPusat.lng, heroPusat.lat), cx = X * n * 256, cy = Y * n * 256;
  let h = '';
  for (let ty = Math.floor(cy / 256) - 3; ty <= Math.floor(cy / 256) + 3; ty++)
    for (let tx = Math.floor(cx / 256) - 5; tx <= Math.floor(cx / 256) + 5; tx++)
      h += `<img src="${ESRI}World_Imagery/MapServer/tile/${z}/${ty}/${tx}" alt="" loading="lazy" style="left:${tx * 256 - cx}px;top:${ty * 256 - cy}px">`;
  jendela.querySelector('.fin-mozaik').innerHTML = h;
  $('finFak').innerHTML = FAKULTAS.map(f => f.properties).filter(p => p.kode !== 'REKTORAT')
    .sort((a, b) => a.kode.localeCompare(b.kode))
    .map(p => `<button type="button" data-fak="${esc(p.kode)}" title="${esc(p.nama)}">${esc(p.kode)}</button>`).join('');
  $$('#finFak [data-fak]').forEach(b => b.onclick = () => { state.fakultas = b.dataset.fak; state.waktuMaks = 15; perluSinkronUI = true; location.hash = '#/peta'; });
}
function penutupGulir() {
  const sec = $('ovFinale'); if (!sec) return;
  const r = sec.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = DIAM() ? 1 : halus(batas(kemajuan(sec) / .7));
  sec.style.setProperty('--buka', p.toFixed(3));
  sec.classList.toggle('terbuka', p > .85);
}

// strip: kartu sedikit miring mengikuti kecepatan gulir, ada penghitung kartu
let stripY = 0, stripMiring = 0, stripJalan = 0;
function stripCondong() {
  const d = scrollY - stripY; stripY = scrollY;
  stripMiring += (Math.max(-7, Math.min(7, d * .12)) - stripMiring) * .25;
  $('stripIsi').style.setProperty('--miring', stripMiring.toFixed(2) + 'deg');
  if (Math.abs(stripMiring) > .05) { cancelAnimationFrame(stripJalan); stripJalan = requestAnimationFrame(stripCondong); }
}

// 4. terbang dari fakultas ke fakultas (fakultas dengan kos terdekat terbanyak)
let tbPeta, tbLapis, tbData = [], tbAktif = -2;
function buatTerbang() {
  tbData = FAKULTAS.map(f => {
    const kode = f.properties.kode;
    const dekat = KOS.map(k => k.properties).filter(p => p.ke_fakultas[kode].jalan_menit <= 15);
    const termurah = dekat.filter(adaHarga).sort((a, b) => a.harga_bulan - b.harga_bulan)[0];
    const tercepat = [...dekat].sort((a, b) => a.ke_fakultas[kode].jalan_menit - b.ke_fakultas[kode].jalan_menit)[0];
    return { kode, nama: f.properties.nama, ll: [f.geometry.coordinates[1], f.geometry.coordinates[0]], dekat, termurah, tercepat };
  }).filter(x => x.kode !== 'REKTORAT').sort((a, b) => b.dekat.length - a.dekat.length).slice(0, 6);
  $('ovTerbang').style.setProperty('--langkah', tbData.length + 1);
  tbPeta = L.map('terbangPeta', { zoomSnap: 0, zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false }).setView(heroPusat, 14.6);
  L.tileLayer(ESRI + 'Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 16, keepBuffer: 6, updateWhenZooming: false }).addTo(tbPeta);
  tbLapis = L.layerGroup().addTo(tbPeta);
  $('terbangTab').innerHTML = tbData.map((x, i) => `<button type="button" role="tab" data-i="${i}" aria-selected="false"><b>${esc(x.kode)}</b><span>${x.dekat.length} kos</span></button>`).join('');
  $$('#terbangTab button').forEach(b => b.onclick = () => keLangkahTerbang(+b.dataset.i));
  tampilTerbang(DIAM() ? 0 : -1);
}
function keLangkahTerbang(i) {
  const sec = $('ovTerbang');
  if (DIAM() || innerWidth <= 900 && getComputedStyle(sec.querySelector('.terbang-stage')).position !== 'sticky') return tampilTerbang(i);
  const per = (sec.offsetHeight - innerHeight) / (tbData.length + 1);
  scrollTo({ top: sec.offsetTop + per * (i + 1.5), behavior: 'smooth' });
}
function terbangGulir() {
  const sec = $('ovTerbang');
  if (!tbPeta || DIAM()) return;
  const r = sec.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const i = Math.min(tbData.length - 1, Math.floor(kemajuan(sec) * (tbData.length + 1)) - 1);
  tampilTerbang(i);
}
function tampilTerbang(i) {
  if (i === tbAktif) return;
  tbAktif = i;
  tbPeta.invalidateSize({ pan: false });
  $('ovTerbang').classList.toggle('mulai', i < 0);
  $$('#terbangTab button').forEach(b => b.setAttribute('aria-selected', +b.dataset.i === i));
  tbLapis.clearLayers();
  const x = tbData[i];
  const dekatId = new Set(x ? x.dekat.map(p => p.id) : []);
  KOS.forEach(f => {
    const on = dekatId.has(f.properties.id);
    L.circleMarker([f.geometry.coordinates[1], f.geometry.coordinates[0]], on
      ? { radius: 5, weight: 1.5, color: '#fff', fillColor: '#E8452A', fillOpacity: 1, interactive: false }
      : { radius: 3, weight: 0, fillColor: '#8b8680', fillOpacity: x ? .45 : .9, interactive: false }).addTo(tbLapis);
  });
  if (!x) { tbPeta.flyTo(heroPusat, 14.6, { duration: .9 }); $('terbangCap').innerHTML = ''; return; }
  L.marker(x.ll, { interactive: false, icon: L.divIcon({ className: 'denyut', html: '<i></i><i></i><b></b>', iconSize: [18, 18] }) }).addTo(tbLapis);
  tbPeta.flyTo(x.ll, 15.9, { duration: 1.1 });
  const m = (p) => angka(p.ke_fakultas[x.kode].jalan_menit);
  $('terbangCap').innerHTML = `<div class="tc-isi">
    <p class="eyebrow-k">${String(i + 1).padStart(2, '0')} / ${String(tbData.length).padStart(2, '0')}</p>
    <h3>${esc(x.kode)}</h3><p class="tc-nama">${esc(x.nama)}</p>
    <dl class="tc-stat"><div><dt>Kos ≤ 15 menit</dt><dd>${x.dekat.length}</dd></div>
      ${x.tercepat ? `<div><dt>Paling dekat</dt><dd>${m(x.tercepat)}′</dd></div>` : ''}
      ${x.termurah ? `<div><dt>Termurah</dt><dd>${rpPendek(x.termurah.harga_bulan)}</dd></div>` : ''}</dl>
    ${x.termurah ? `<p class="tc-catat">Termurah: ${esc(x.termurah.nama)}, ${m(x.termurah)} menit jalan kaki.</p>` : ''}
    <button type="button" class="btn btn-primary" data-fak="${esc(x.kode)}">Lihat kos ${esc(x.kode)} di peta <i data-ico="arrow"></i></button></div>`;
  pasangIkon($('terbangCap'));
  $('terbangCap').querySelector('[data-fak]').onclick = (e) => { state.fakultas = e.currentTarget.dataset.fak; state.waktuMaks = 15; perluSinkronUI = true; location.hash = '#/peta'; };
}

// 5. strip kos berfoto yang bergeser ke samping
function buatStrip() {
  const pilih = KOS.map(f => f.properties).filter(p => p.foto && p.foto.length && ratingG(p) && adaHarga(p))
    .map(p => ({ p, d: fakTerdekat(p) })).sort((a, b) => a.d[1].jalan_menit - b.d[1].jalan_menit).slice(0, 10);
  $('stripIsi').innerHTML = pilih.map(({ p, d }) => {
    const k = kat(p.harga_bulan);
    return `<button type="button" class="strip-kartu" data-kos="${esc(p.id)}">
      <span class="sk-foto"><img src="${esc(p.foto[0].besar || p.foto[0].kecil)}" alt="Foto ${esc(p.nama)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()"><em>${angka(d[1].jalan_menit)}′ ke ${esc(d[0])}</em></span>
      <span class="sk-kat" style="--w:${k.warna}">${k.nama}</span>
      <b>${esc(p.nama)}</b>
      <small>${rpPendek(p.harga_bulan)}/bulan · ★ ${String(p.gmaps.rating).replace('.', ',')} (${p.gmaps.ulasan} ulasan)</small></button>`;
  }).join('') + `<a class="strip-kartu strip-akhir" href="#/peta"><span>Semua <b>${KOS.length}</b> kos ada di peta</span><i data-ico="arrow"></i></a>`;
  pasangIkon($('stripIsi'));
  $$('#stripIsi [data-kos]').forEach(b => b.onclick = () => bukaDiPeta(b.dataset.kos));
}
// kartu strip selalu muat utuh di layar: tinggi foto = sisa tinggi panggung setelah judul & teks kartu
function ukurStrip() {
  const sec = $('ovStrip'), rel = sec.querySelector('.strip-rel'), isi = $('stripIsi');
  if (getComputedStyle(sec.querySelector('.strip-stage')).position !== 'sticky') { isi.style.removeProperty('--fotoH'); ukurStrip.k = ''; return; }
  if (!rel.clientHeight) return;
  const fh = Math.max(170, Math.min(rel.clientHeight - 92, 470, innerWidth * .3));
  isi.style.setProperty('--fotoH', Math.round(fh) + 'px');
  ukurStrip.k = innerWidth + 'x' + innerHeight;
}
function stripGulir() {
  const sec = $('ovStrip'), isi = $('stripIsi');
  if (ukurStrip.k !== innerWidth + 'x' + innerHeight) ukurStrip();
  if (DIAM() || getComputedStyle(sec.querySelector('.strip-stage')).position !== 'sticky') { isi.style.transform = ''; return; }
  const p = kemajuan(sec), geser = Math.max(0, isi.scrollWidth - isi.parentElement.clientWidth);
  isi.style.transform = `translate3d(${(-geser * halus(p)).toFixed(1)}px,0,0)`;
  $('stripBar').style.transform = `scaleX(${p.toFixed(3)})`;
  const n = isi.querySelectorAll('[data-kos]').length;
  $('stripNo').textContent = String(1 + Math.round(p * (n - 1))).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
}

const DATASET = [
  ['Kos lengkap (harga & fasilitas)', 'Mamikos (halaman publik)', 'Titik', '66', 'Nama, tipe, harga, fasilitas, aturan, koordinat. Tanpa nama/kontak pemilik.', 'Diambil 15 Des 2026'],
  ['Kos tambahan (cek harga)', 'Direktori publik smg.lokanesia.com → titik Google Maps', 'Titik', '31', 'Hanya nama, alamat, koordinat. Harga & fasilitas belum ada; nomor telepon tidak diambil.', 'Diambil 15 Des 2026'],
  ['Jaringan jalan', 'OpenStreetMap (Overpass API)', 'Garis', '9.127 ruas', 'Dasar perhitungan rute (Dijkstra) dan zona jangkauan.', 'Diambil 15 Des 2026'],
  ['Foto kos (alamat URL)', 'Mamikos', 'Tautan gambar', '514', 'Foto tidak disalin; dimuat langsung dari sumber. Kos direktori memakai Street View Google.', 'Diambil 15 Des 2026'],
  ['Foto kampus (alamat URL)', 'Wikimedia Commons (lisensi CC BY / CC BY-SA)', 'Tautan gambar', '8', 'Dipakai di halaman Cerita; nama pemotret & lisensi tertulis di bawah setiap foto. Foto tidak disalin.', 'Diambil 16 Des 2026'],
  ['Bukit & gedung 3D (peta Cerita)', 'AWS Terrain Tiles (Mapzen) · OpenStreetMap via OpenFreeMap', 'Raster & poligon', '—', 'Hanya untuk tampilan 3D peta Cerita; tidak dipakai dalam perhitungan.', 'Dimuat langsung'],
  ['Gedung fakultas', 'OpenStreetMap + Nominatim', 'Titik', '13', 'FSM memakai "Gedung Dekanat FMIPA" (nama lama FSM) di OSM.', 'Diambil 15 Des 2026'],
  ['Fasilitas sekitar', 'OpenStreetMap (Overpass API)', 'Titik', '867', 'Makan, minimarket, laundry, kesehatan, ibadah, ATM, fotokopi, halte.', 'Diambil 15 Des 2026'],
  ['Ketinggian (DEM)', 'Copernicus GLO-90 via Open-Meteo', 'Raster (grid 60×60)', '3.600 sel', 'Resolusi 90 m; dipakai untuk tanjakan rute & fungsi Tobler.', 'Diambil 15 Des 2026'],
];
function tabelDataset() {
  return `<thead><tr><th>Dataset</th><th>Sumber</th><th>Geometri</th><th>Jumlah</th><th>Catatan</th><th>Status</th></tr></thead><tbody>` +
    DATASET.map(d => `<tr><td><b>${d[0]}</b><small class="mono">EPSG:4326 (WGS84)</small></td><td>${d[1]}</td><td>${d[2]}</td><td class="num">${d[3]}</td><td>${d[4]}</td><td><span class="badge b-green">${d[5]}</span></td></tr>`).join('') + '</tbody>';
}

/* =========================================================
   3. HALAMAN PETA
   ========================================================= */
const state = {
  fakultas: 'FT', moda: 'jalan', kategori: new Set(), tipe: '', waktuMaks: 999,
  hMin: 500000, hMax: 3000000, ac: false, km: false, wifi: false, a24: false, datar: false, wajar: false, rating: false,
  cari: '', urut: 'waktu', mode: 'titik', basemap: 'jalan', zona: true, fak: true, fas: new Set(),
  terpilih: null, banding: [], tool: null, bufferR: 400,
};
let perluSinkronUI = false;
let map, lyrKos, lyrZona, lyrFak, lyrFas, lyrRute, lyrSekitar, lyrAlat, lyrLokasi;

const perj = (p) => p.ke_fakultas[state.fakultas];
const menit = (p) => state.moda === 'jalan' ? perj(p).jalan_menit : perj(p).motor_menit;
const totFas = (p) => Object.values(p.fasilitas_sekitar_400m).reduce((a, b) => a + b, 0);

// Peta dasar Esri: tidak butuh API key dan tetap tampil walau index.html dibuka langsung (file://)
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
const BASEMAP = {
  jalan: { nama: 'Jalan', lapis: [[ESRI + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}', 18]] },
  abu: { nama: 'Abu-abu', lapis: [[ESRI + 'Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', 16], [ESRI + 'Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', 16]] },
  topo: { nama: 'Topografi', lapis: [[ESRI + 'World_Topo_Map/MapServer/tile/{z}/{y}/{x}', 18]] },
  satelit: { nama: 'Satelit', lapis: [[ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', 18], [ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', 18], [ESRI + 'Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}', 18]] },
};
const basemapLayer = {};
Object.entries(BASEMAP).forEach(([k, b]) => {
  basemapLayer[k] = L.layerGroup(b.lapis.map(([url, nz]) => L.tileLayer(url, { maxZoom: 20, maxNativeZoom: nz, attribution: 'Peta dasar © Esri, HERE, Garmin, © OpenStreetMap' })));
});

function buatPeta() {
  map = L.map('map', { zoomControl: false, preferCanvas: false, minZoom: 12 }).setView([-7.052, 110.437], 15);
  window.map = map;
  basemapLayer[state.basemap].addTo(map);
  lyrZona = L.layerGroup().addTo(map);
  lyrFas = L.layerGroup().addTo(map);
  lyrFak = L.layerGroup().addTo(map);
  lyrRute = L.layerGroup().addTo(map);
  lyrSekitar = L.layerGroup().addTo(map);
  lyrAlat = L.layerGroup().addTo(map);
  lyrLokasi = L.layerGroup().addTo(map);
  L.control.scale({ metric: true, imperial: false, position: 'bottomright' }).addTo(map);
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');

  map.on('mousemove', (e) => { $('coords').textContent = `WGS84: ${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}`; });
  map.on('click', klikPeta);
  map.on('dblclick', (e) => { if (state.tool === 'jarak') { L.DomEvent.stop(e); selesaiUkur(); } });

  // tombol peta kanan
  $('btnZoomIn').onclick = () => map.zoomIn();
  $('btnZoomOut').onclick = () => map.zoomOut();
  $('btnHome').onclick = tampilanAwal;
  $('btnFull').onclick = () => { document.body.classList.toggle('fullmap'); setTimeout(() => map.invalidateSize(), 120); };
  $('btnLokasi').onclick = lokasiSaya;

  // tab panel
  $$('.tab').forEach(t => t.addEventListener('click', () => bukaTab(t.dataset.tab)));
  $('btnLihatDaftar').onclick = () => bukaTab('daftar');

  // dock histogram
  $('btnDock').onclick = () => { $('dock').classList.toggle('closed'); aturTinggiDock(); };
  if (window.innerWidth <= 900) $('dock').classList.add('closed');
  ['hMin', 'hMax'].forEach(id => $(id).addEventListener('input', () => {
    let a = +$('hMin').value, b = +$('hMax').value;
    if (a > b) { if (id === 'hMin') a = b; else b = a; $('hMin').value = a; $('hMax').value = b; }
    state.hMin = a; state.hMax = b; gambarUlang();
  }));

  // toolbar alat ukur
  $$('#toolbar [data-tool]').forEach(b => b.addEventListener('click', () => setTool(state.tool === b.dataset.tool ? null : b.dataset.tool)));
  $('btnHapus').onclick = () => { lyrAlat.clearLayers(); ukur = []; setTool(null); $('btnHapus').hidden = true; };

  pasangKontrolFilter();
  pasangKontrolLayer();
  sinkronUI();
  gambarUlang();
  setTimeout(() => { map.invalidateSize(); tampilanAwal(); aturTinggiDock(); }, 80);
}

function tampilanAwal() {
  const batas = L.latLngBounds(KOS.concat(FAKULTAS).map(f => [f.geometry.coordinates[1], f.geometry.coordinates[0]]));
  const lebar = window.innerWidth > 900;
  map.fitBounds(batas, lebar ? { paddingTopLeft: [30, 90], paddingBottomRight: [70, 170] } : { padding: [20, 20] });
}
function aturTinggiDock() {
  const h = window.innerWidth > 900 ? 0 : 0;
  $('map').parentElement.style.setProperty('--dock-h', h + 'px');
}
function bukaTab(nama) {
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === nama));
  $$('.tab-body').forEach(b => { b.hidden = b.dataset.body !== nama; });
}

/* ---------- kontrol filter ---------- */
function pasangKontrolFilter() {
  const sel = $('selFakultas');
  sel.innerHTML = FAKULTAS.map(f => f.properties).sort((a, b) => a.nama.localeCompare(b.nama))
    .map(p => `<option value="${esc(p.kode)}">${esc(p.nama)} (${esc(p.kode)})</option>`).join('');
  sel.onchange = () => gantiFakultas(sel.value);

  $$('[data-moda]').forEach(b => b.addEventListener('click', () => {
    state.moda = b.dataset.moda; sinkronUI(); gambarUlang(); if (state.terpilih) pilihKos(state.terpilih, { tanpaZoom: true });
  }));
  $('chipHarga').innerHTML = KAT_SEMUA.map(k => {
    const n = KOS.filter(f => kat(f.properties.harga_bulan).id === k.id).length;
    return `<button type="button" class="kat-chip" style="color:${k.warna}" data-kat="${k.id}"><span class="dot" style="background:${k.warna}"></span><span><b>${k.nama}</b><small>${k.ket}</small></span><span class="n">${n}</span></button>`;
  }).join('');
  $$('#chipHarga .kat-chip').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.kat; state.kategori.has(id) ? state.kategori.delete(id) : state.kategori.add(id);
    sinkronUI(); gambarUlang();
  }));
  $$('#segTipe button').forEach(b => b.addEventListener('click', () => { state.tipe = b.dataset.tipe; sinkronUI(); gambarUlang(); }));
  $$('#segWaktu button').forEach(b => b.addEventListener('click', () => { state.waktuMaks = +b.dataset.w; sinkronUI(); gambarUlang(); }));
  [['cbAC', 'ac'], ['cbKM', 'km'], ['cbWifi', 'wifi'], ['cb24', 'a24'], ['cbDatar', 'datar'], ['cbWajar', 'wajar'], ['cbRating', 'rating']]
    .forEach(([id, k]) => $(id).addEventListener('change', (e) => { state[k] = e.target.checked; gambarUlang(); }));
  $('inpCari').addEventListener('input', (e) => { state.cari = e.target.value.trim().toLowerCase(); gambarUlang(); });
  $('selUrut').onchange = (e) => { state.urut = e.target.value; gambarUlang(); };
  $('btnReset').onclick = () => {
    Object.assign(state, { kategori: new Set(), tipe: '', waktuMaks: 999, hMin: 500000, hMax: 3000000, ac: false, km: false, wifi: false, a24: false, datar: false, wajar: false, rating: false, cari: '' });
    $('inpCari').value = ''; sinkronUI(); gambarUlang(); toast('Filter dikembalikan ke awal');
  };
}

// samakan tampilan tombol dengan isi `state` (dipanggil setelah state berubah dari luar)
function sinkronUI() {
  $('selFakultas').value = state.fakultas;
  $$('[data-moda]').forEach(b => b.classList.toggle('active', b.dataset.moda === state.moda));
  $$('#chipHarga .kat-chip').forEach(b => b.classList.toggle('active', state.kategori.has(b.dataset.kat)));
  $$('#segTipe button').forEach(b => b.classList.toggle('active', b.dataset.tipe === state.tipe));
  $$('#segWaktu button').forEach(b => b.classList.toggle('active', +b.dataset.w === state.waktuMaks));
  [['cbAC', 'ac'], ['cbKM', 'km'], ['cbWifi', 'wifi'], ['cb24', 'a24'], ['cbDatar', 'datar'], ['cbWajar', 'wajar'], ['cbRating', 'rating']].forEach(([id, k]) => { $(id).checked = state[k]; });
  $('hMin').value = state.hMin; $('hMax').value = state.hMax;
}

function gantiFakultas(kode) {
  state.fakultas = kode; sinkronUI(); gambarUlang();
  if (state.terpilih) pilihKos(state.terpilih, { tanpaZoom: true });
  else {
    const f = FAKULTAS.find(x => x.properties.kode === kode);
    map.flyTo([f.geometry.coordinates[1], f.geometry.coordinates[0]], 15, { duration: .6 });
  }
}

/* ---------- rating Google Maps ---------- */
const ratingG = (p) => (p.gmaps && p.gmaps.rating) || null;
// Skor untuk mengurutkan: rata-rata "disesuaikan" (Bayesian) supaya 5,0 dari 1 ulasan
// tidak mengalahkan 4,9 dari 46 ulasan. Rumus: (n·R + 5·4,5) / (n + 5).
const skorRating = (p) => ratingG(p) ? (p.gmaps.ulasan * p.gmaps.rating + 5 * 4.5) / (p.gmaps.ulasan + 5) : 0;
const bintang = (r) => { const n = Math.round(r * 2) / 2; return '★'.repeat(Math.floor(n)) + (n % 1 ? '⯪' : '') + '☆'.repeat(5 - Math.ceil(n)); };
const ratingChip = (p) => ratingG(p) ? `<span class="rate-chip ${p.gmaps.ulasan < 5 ? 'sedikit' : ''}" title="Rating Google Maps dari ${p.gmaps.ulasan} ulasan">★ ${String(p.gmaps.rating).replace('.', ',')} <small>(${p.gmaps.ulasan})</small></span>` : '';
function ratingHTML(p) {
  const g = p.gmaps;
  const mk = p.rating ? `<div class="rate-src"><b>Mamikos</b><span>★ ${String(p.rating).replace('.', ',')}</span><small>${p.jumlah_ulasan} ulasan</small></div>` : '';
  if (!g || !g.rating) return `<div class="rate-box kosong"><div class="rate-main"><span class="rate-num">–</span><div><b>Belum ada rating Google</b><small>${g ? 'Tempatnya ada di Google Maps, tapi belum ada yang memberi bintang.' : 'Kos ini belum ditemukan di Google Maps.'}</small></div></div>${mk}</div>`;
  const catatan = g.ulasan < 5 ? 'Ulasannya masih sedikit, jadi belum terlalu bisa dijadikan patokan.'
    : g.rating >= 4.5 ? 'Penghuni umumnya puas.' : g.rating >= 4 ? 'Cukup baik, tetap baca ulasannya.' : 'Banyak keluhan. Baca ulasannya dulu sebelum memilih.';
  return `<div class="rate-box">
    <div class="rate-main"><span class="rate-num">${String(g.rating).replace('.', ',')}</span>
      <div><span class="rate-stars">${bintang(g.rating)}</span><small>${g.ulasan} ulasan di Google Maps · ${catatan}</small></div></div>
    ${mk}
    <a class="btn btn-sm" href="${esc(g.url)}" target="_blank" rel="noopener">Baca ulasan di Google Maps ↗</a>
  </div>`;
}

/* ---------- filter ---------- */
function lolos(p) {
  const k = kat(p.harga_bulan);
  if (state.kategori.size && !state.kategori.has(k.id)) return false;
  const sliderPenuh = state.hMin <= BIN_MIN && state.hMax >= BIN_MAX;
  if (adaHarga(p) ? (p.harga_bulan < state.hMin || p.harga_bulan > state.hMax) : !sliderPenuh) return false;
  if (state.tipe && p.tipe !== state.tipe) return false;
  if (menit(p) > state.waktuMaks) return false;
  if (state.ac && !p.ac) return false;
  if (state.km && !p.km_dalam) return false;
  if (state.wifi && !p.wifi) return false;
  if (state.a24 && !p.akses_24_jam) return false;
  if (state.datar && perj(p).naik_m >= 45) return false;
  if (state.wajar && (!adaHarga(p) || p.label_harga === 'Di atas rata-rata')) return false;
  if (state.rating && !(ratingG(p) >= 4.5 && p.gmaps.ulasan >= 5)) return false;
  if (state.cari && !(`${p.nama} ${p.tipe} ${p.kecamatan} ${p.alamat || ''}`.toLowerCase().includes(state.cari))) return false;
  return true;
}
// kos tanpa harga selalu di belakang saat diurutkan berdasarkan harga
const NA = (v, cadangan) => v == null ? cadangan : v;
const URUT = {
  waktu: (a, b) => menit(a) - menit(b),
  murah: (a, b) => NA(a.harga_bulan, 1e12) - NA(b.harga_bulan, 1e12),
  mahal: (a, b) => NA(b.harga_bulan, -1) - NA(a.harga_bulan, -1),
  naik: (a, b) => perj(a).naik_m - perj(b).naik_m,
  fasilitas: (a, b) => totFas(b) - totFas(a),
  rasio: (a, b) => NA(a.harga_rasio, 99) - NA(b.harga_rasio, 99),
  rating: (a, b) => skorRating(b) - skorRating(a),
};
const hasilFilter = () => KOS.map(f => f.properties).filter(lolos).sort(URUT[state.urut]);

/* ---------- gambar semua lapisan ---------- */
function gambarUlang() {
  if (!map) return;
  if (perluSinkronUI) { perluSinkronUI = false; sinkronUI(); }
  const hasil = hasilFilter();
  const ids = new Set(hasil.map(p => p.id));
  gambarZona(); gambarFakultas(); gambarKos(ids); gambarFasilitas();
  gambarDaftar(hasil); gambarStatAktif(hasil); gambarHistogram(ids); gambarStatus(hasil);
  $('tabCount').textContent = hasil.length;
  $('btnLihatJumlah').textContent = hasil.length;
}

function gambarZona() {
  lyrZona.clearLayers();
  if (!state.zona || state.moda !== 'jalan') return;
  const isi = { 15: .10, 10: .15, 5: .24 };
  ZONA.filter(z => z.properties.fakultas === state.fakultas).sort((a, b) => b.properties.menit - a.properties.menit)
    .forEach(z => L.geoJSON(z, { interactive: false, style: { color: '#2563EB', weight: 1, opacity: .45, fillColor: '#2563EB', fillOpacity: isi[z.properties.menit] } }).addTo(lyrZona));
}

function gambarFakultas() {
  lyrFak.clearLayers();
  if (!state.fak) return;
  FAKULTAS.forEach(f => {
    const [lng, lat] = f.geometry.coordinates, p = f.properties, sel = p.kode === state.fakultas;
    L.marker([lat, lng], { icon: L.divIcon({ className: '', html: `<span class="pin-fak ${sel ? 'sel' : ''}">${esc(p.kode)}</span>`, iconSize: [0, 0] }), zIndexOffset: sel ? 900 : 400 })
      .bindTooltip(`${esc(p.nama)}<br><small>klik untuk jadikan tujuan</small>`, { direction: 'top', offset: [0, -10] })
      .on('click', () => gantiFakultas(p.kode)).addTo(lyrFak);
  });
}

function ikonKos(p) {
  const sel = state.terpilih === p.id, cmp = state.banding.includes(p.id);
  return L.divIcon({ className: '', html: `<div class="pin-kos ${sel ? 'sel' : ''} ${cmp ? 'cmp' : ''}" style="background:${kat(p.harga_bulan).warna}"></div>`, iconSize: [16, 16], iconAnchor: [8, 8] });
}
function tooltipKos(p) {
  return `<div class="tip-kos"><b>${esc(p.nama)}</b>${adaHarga(p) ? rupiah(p.harga_bulan) + '/bln' : 'harga belum ada'} ·${angka(menit(p), 1)} mnt ${state.moda === 'jalan' ? 'jalan kaki' : 'motor'} ke ${esc(state.fakultas)}</div>`;
}
function gambarKos(ids) {
  if (lyrKos) map.removeLayer(lyrKos);
  const fitur = KOS.filter(f => ids.has(f.properties.id));
  if (state.mode === 'heat' && L.heatLayer) {
    lyrKos = L.layerGroup([
      L.heatLayer(fitur.map(f => [f.geometry.coordinates[1], f.geometry.coordinates[0], 1]), { radius: 30, blur: 22, maxZoom: 16, minOpacity: .35, gradient: { .2: '#93C5FD', .45: '#2563EB', .7: '#D97706', 1: '#DC2626' } }),
    ]);
    // titik kecil tetap bisa diklik di atas heatmap
    fitur.forEach(f => L.circleMarker([f.geometry.coordinates[1], f.geometry.coordinates[0]], { radius: 3, color: '#0F172A', weight: 1, fillColor: '#fff', fillOpacity: 1 })
      .bindTooltip(tooltipKos(f.properties)).on('click', () => pilihKos(f.properties.id)).addTo(lyrKos));
  } else {
    lyrKos = state.mode === 'klaster' && L.markerClusterGroup
      ? L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 45, iconCreateFunction: (c) => { const n = c.getChildCount(), s = n < 5 ? 34 : n < 15 ? 42 : 50; return L.divIcon({ className: '', html: `<div class="klaster" style="width:${s}px;height:${s}px">${n}</div>`, iconSize: [s, s] }); } })
      : L.layerGroup();
    fitur.forEach(f => {
      const p = f.properties;
      L.marker([f.geometry.coordinates[1], f.geometry.coordinates[0]], { icon: ikonKos(p), zIndexOffset: state.terpilih === p.id ? 2000 : 0, riseOnHover: true })
        .bindTooltip(tooltipKos(p), { direction: 'top', offset: [0, -8] }).on('click', () => pilihKos(p.id)).addTo(lyrKos);
    });
  }
  lyrKos.addTo(map);
}

function gambarFasilitas() {
  lyrFas.clearLayers();
  FASILITAS.forEach(f => {
    const k = f.properties.kategori; if (!state.fas.has(k)) return;
    const [lng, lat] = f.geometry.coordinates;
    L.marker([lat, lng], { icon: L.divIcon({ className: '', html: `<div class="pin-fas" style="background:${FAS[k].warna}"></div>`, iconSize: [10, 10] }) })
      .bindTooltip(`<b>${esc(FAS[k].nama)}</b><br>${esc(f.properties.nama)}`).addTo(lyrFas);
  });
}

// gambar kecil di kartu: foto pertama dari sumber, atau ikon Street View bila kos belum punya foto
const thumbKos = (p) => p.foto && p.foto.length
  ? `<img class="kos-thumb" src="${esc(p.foto[0].kecil)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'kos-thumb kosong',textContent:'foto'}))">`
  : `<span class="kos-thumb kosong" title="Belum ada foto — lihat Street View di detail">360°</span>`;

function kartuKos(p) {
  const j = perj(p), t = labelTanjakan(j.naik_m), k = kat(p.harga_bulan);
  return `<button type="button" class="kos-card has-thumb ${state.terpilih === p.id ? 'active' : ''}" data-id="${p.id}">
    ${thumbKos(p)}<div class="kos-isi">
    <div class="kos-top"><span class="kos-name">${esc(p.nama)}</span><span class="kos-price ${adaHarga(p) ? '' : 'muted'}">${hargaTeks(p, true)}</span></div>
    <div class="kos-meta">${ratingChip(p)}<span class="kat" style="color:${k.warna}">● ${k.nama}</span><span>${esc(p.tipe)}</span>
      <span>${angka(menit(p), 1)} mnt ${state.moda === 'jalan' ? 'jalan' : 'motor'} · ${jarakTeks(j.jarak_m)}</span></div>
    <div class="badges"><span class="badge ${t.kelas}">${t.teks} · ↑${j.naik_m} m</span>${adaHarga(p) ? `<span class="badge ${kelasHarga(p.label_harga)}">${esc(p.label_harga)}</span>` : '<span class="badge">Data dari direktori</span>'}
      ${p.akses_24_jam ? '<span class="badge">24 jam</span>' : ''}${p.ac ? '<span class="badge">AC</span>' : ''}${p.km_dalam ? '<span class="badge">KM dalam</span>' : ''}</div></div></button>`;
}
function gambarDaftar(hasil) {
  $('listInfo').textContent = `${hasil.length} dari ${KOS.length} kos · waktu ke ${fakNama(state.fakultas)} (${state.moda === 'jalan' ? 'jalan kaki' : 'motor'})`;
  $('daftarKos').innerHTML = hasil.length ? hasil.map(kartuKos).join('') : '<div class="empty">Tidak ada kos yang cocok.<br>Coba longgarkan filter atau tekan Reset.</div>';
  $$('#daftarKos .kos-card').forEach(el => {
    el.addEventListener('click', () => pilihKos(el.dataset.id));
    el.addEventListener('mouseenter', () => sorot(el.dataset.id, true));
    el.addEventListener('mouseleave', () => sorot(el.dataset.id, false));
  });
}
// lingkaran sorot sementara saat kartu di-hover
let lyrSorot = null;
function sorot(id, nyala) {
  if (lyrSorot) { map.removeLayer(lyrSorot); lyrSorot = null; }
  if (!nyala) return;
  const f = P(id); lyrSorot = L.circleMarker([f.geometry.coordinates[1], f.geometry.coordinates[0]], { radius: 16, color: '#0F172A', weight: 2, fill: false, dashArray: '3 3', interactive: false }).addTo(map);
}

function gambarStatAktif(hasil) {
  const h = hasil.filter(adaHarga).map(p => p.harga_bulan), w = hasil.map(menit);
  $('statAktif').innerHTML = `
    <div><span>Terfilter</span><b class="accent">${hasil.length}</b><span>dari ${KOS.length} kos</span></div>
    <div><span>Median harga</span><b>${h.length ? rpPendek(median(h)) : '–'}</b><span>per bulan</span></div>
    <div><span>Median waktu</span><b>${hasil.length ? angka(median(w), 1) + '′' : '–'}</b><span>${state.moda === 'jalan' ? 'jalan kaki' : 'motor'} ke ${esc(state.fakultas)}</span></div>
    <div><span>Akses 24 jam</span><b>${hasil.filter(p => p.akses_24_jam).length}</b><span>tanpa jam malam</span></div>`;
}

const BIN = 100000, BIN_MIN = 500000, BIN_MAX = 3000000;
function gambarHistogram(ids) {
  const nBin = (BIN_MAX - BIN_MIN) / BIN + 1;
  const semua = Array(nBin).fill(0), aktif = Array(nBin).fill(0);
  KOS.forEach(f => { const p = f.properties; if (!adaHarga(p)) return; const i =Math.min(nBin - 1, Math.max(0, Math.round((p.harga_bulan - BIN_MIN) / BIN))); semua[i]++; if (ids.has(p.id)) aktif[i]++; });
  const maks = Math.max(...semua);
  $('histo').innerHTML = semua.map((n, i) => {
    const harga = BIN_MIN + i * BIN;
    return `<button type="button" class="${aktif[i] ? '' : 'off'}" style="height:${n ? Math.max(6, n / maks * 100) : 2}%;background:${n ? kat(harga).warna : '#E2E8F0'}" data-h="${harga}" title="${rpPendek(harga)}: ${aktif[i]} dari ${n} kos tampil"></button>`;
  }).join('');
  $$('#histo button').forEach(b => b.addEventListener('click', () => {
    const h = +b.dataset.h; state.hMin = Math.max(BIN_MIN, h - BIN / 2); state.hMax = Math.min(BIN_MAX, h + BIN / 2 - 1);
    if (state.hMin === BIN_MIN) state.hMin = BIN_MIN;
    sinkronUI(); gambarUlang(); toast(`Menampilkan harga sekitar ${rpPendek(h)}`);
  }));
  const penuh = state.hMin <= BIN_MIN && state.hMax >= BIN_MAX;
  $('dockInfo').textContent = penuh ? 'semua harga · geser slider atau klik batang' : `${rpPendek(state.hMin)} – ${rpPendek(state.hMax)}`;
}

function gambarStatus(hasil) {
  $('mapStatus').innerHTML = `<span>Tujuan: <b>${esc(state.fakultas)}</b> · ${state.moda === 'jalan' ? 'jalan kaki' : 'motor'}</span>
    <span>Ditampilkan: <b class="live">${hasil.length}</b> dari ${KOS.length} kos</span>
    <span>Basemap: <b>${BASEMAP[state.basemap].nama}</b></span>
    <span>Mode: <b>${{ titik: 'Titik kategori', klaster: 'Klaster', heat: 'Heatmap' }[state.mode]}</b></span>`;
}

/* ---------- kontrol layer ---------- */
function pasangKontrolLayer() {
  $$('#modeList input').forEach(r => r.addEventListener('change', () => { state.mode = r.value; gambarUlang(); }));
  $('ovZona').onchange = (e) => { state.zona = e.target.checked; gambarZona(); };
  $('ovFak').onchange = (e) => { state.fak = e.target.checked; gambarFakultas(); };
  const hitung = {}; FASILITAS.forEach(f => { hitung[f.properties.kategori] = (hitung[f.properties.kategori] || 0) + 1; });
  $('fasList').innerHTML = Object.entries(FAS).map(([k, v]) => `<label><input type="checkbox" data-fas="${k}"><span class="pin-fas" style="background:${v.warna}"></span>${v.nama}<span class="n">${hitung[k] || 0}</span></label>`).join('');
  $$('#fasList input').forEach(cb => cb.addEventListener('change', () => { cb.checked ? state.fas.add(cb.dataset.fas) : state.fas.delete(cb.dataset.fas); gambarFasilitas(); }));
  // pratinjau kecil tiap peta dasar (satu ubin area Tembalang, zoom 13)
  const ubin = (url) => url.replace('{z}', 13).replace('{y}', 4227).replace('{x}', 6599);
  $('baseList').innerHTML = Object.entries(BASEMAP).map(([k, b]) => `<button type="button" class="base-opt ${k === state.basemap ? 'active' : ''}" data-base="${k}"><img src="${ubin(b.lapis[0][0])}" alt="" loading="lazy">${b.nama}</button>`).join('');
  $$('#baseList .base-opt').forEach(b => b.addEventListener('click', () => {
    map.removeLayer(basemapLayer[state.basemap]); state.basemap = b.dataset.base; basemapLayer[state.basemap].addTo(map);
    basemapLayer[state.basemap].eachLayer(l => l.bringToBack());
    $$('#baseList .base-opt').forEach(x => x.classList.toggle('active', x === b)); gambarStatus(hasilFilter());
  }));
  $('legendKos').innerHTML = KAT_SEMUA.map(k => `<div class="legend-row"><span class="dot" style="background:${k.warna};width:12px;height:12px;border:2px solid #fff;box-shadow:0 0 0 1px #CBD5E1"></span>${k.nama} <span class="muted">${k.ket}</span></div>`).join('');
}

/* ---------- alat ukur (Jarak, Buffer, Koordinat) ---------- */
let ukur = [];
function setTool(nama) {
  state.tool = nama;
  $$('#toolbar [data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === nama));
  map.getContainer().style.cursor = nama ? 'crosshair' : '';
  map.doubleClickZoom[nama === 'jarak' ? 'disable' : 'enable']();
  if (!nama) { $('inspector').hidden = true; return; }
  if (nama === 'jarak') { ukur = []; inspector('Ukur jarak', 'Klik beberapa titik di peta. Klik dua kali atau tekan Selesai untuk berhenti.', '<div class="big-num" id="ukurTotal">0 m</div><div class="row gap" style="margin-top:8px"><button type="button" class="btn btn-sm" id="ukurUlang">Ulang</button><button type="button" class="btn btn-sm btn-primary" id="ukurSelesai">Selesai</button></div>'); $('ukurUlang').onclick = () => { lyrAlat.clearLayers(); ukur = []; $('ukurTotal').textContent = '0 m'; }; $('ukurSelesai').onclick = selesaiUkur; }
  if (nama === 'buffer') {
    inspector('Analisis buffer', 'Pilih radius, lalu klik peta untuk menentukan pusat. Kos dan fasilitas di dalam lingkaran akan dihitung.',
      `<div class="seg" id="segR">${[200, 400, 800, 1000].map(r => `<button type="button" data-r="${r}" class="${r === state.bufferR ? 'active' : ''}">${r} m</button>`).join('')}</div><div id="bufHasil" class="muted small">Belum ada pusat buffer.</div>`);
    $$('#segR button').forEach(b => b.onclick = () => { state.bufferR = +b.dataset.r; $$('#segR button').forEach(x => x.classList.toggle('active', x === b)); if (bufferPusat) analisisBuffer(bufferPusat); });
  }
  if (nama === 'koordinat') inspector('Identifikasi koordinat', 'Klik di mana saja pada peta untuk membaca koordinatnya (WGS 84).', '<div id="kooHasil" class="muted small">Belum ada titik.</div>');
}
function inspector(judul, sub, isi) {
  $('inspector').innerHTML = `<button type="button" class="icon-btn sm x" onclick="setTool(null)" aria-label="Tutup">${ico('x')}</button><h4>${judul}</h4><div class="sub">${sub}</div>${isi}`;
  $('inspector').hidden = false;
}
function klikPeta(e) {
  if (!state.tool) return;
  $('btnHapus').hidden = false;
  if (state.tool === 'jarak') {
    ukur.push(e.latlng);
    L.circleMarker(e.latlng, { radius: 4, color: '#0F172A', fillColor: '#fff', fillOpacity: 1, weight: 2 }).addTo(lyrAlat);
    if (ukur.length > 1) {
      L.polyline(ukur.slice(-2), { color: '#0F172A', weight: 3, dashArray: '6 6' }).addTo(lyrAlat);
      let tot = 0; for (let i = 1; i < ukur.length; i++) tot += ukur[i - 1].distanceTo(ukur[i]);
      $('ukurTotal').textContent = jarakTeks(tot);
      L.tooltip({ permanent: true, direction: 'right', className: 'ukur-label', offset: [8, 0] }).setLatLng(e.latlng).setContent(jarakTeks(tot)).addTo(lyrAlat);
    }
  }
  if (state.tool === 'buffer') analisisBuffer(e.latlng);
  if (state.tool === 'koordinat') {
    const { lat, lng } = e.latlng, dms = (v, pos, neg) => { const a = Math.abs(v), d = Math.floor(a), m = Math.floor((a - d) * 60), s = ((a - d - m / 60) * 3600).toFixed(1); return `${d}°${m}′${s}″ ${v >= 0 ? pos : neg}`; };
    L.circleMarker(e.latlng, { radius: 5, color: '#DC2626', weight: 2, fillColor: '#fff', fillOpacity: 1 }).bindTooltip(`${lat.toFixed(5)}, ${lng.toFixed(5)}`, { permanent: true, direction: 'top', className: 'ukur-label', offset: [0, -6] }).addTo(lyrAlat);
    $('kooHasil').innerHTML = `<table class="d-table"><tr><td>Desimal</td><td class="mono">${lat.toFixed(6)}, ${lng.toFixed(6)}</td></tr><tr><td>DMS</td><td class="mono">${dms(lat, 'LU', 'LS')}<br>${dms(lng, 'BT', 'BB')}</td></tr><tr><td>Ke ${esc(state.fakultas)}</td><td>${jarakTeks(e.latlng.distanceTo(latlngFak(state.fakultas)))} (garis lurus)</td></tr></table><button type="button" class="btn btn-sm" style="margin-top:8px" id="kooSalin">Salin koordinat</button>`;
    $('kooSalin').onclick = () => { navigator.clipboard?.writeText(`${lat.toFixed(6)}, ${lng.toFixed(6)}`); toast('Koordinat disalin'); };
  }
}
function selesaiUkur() { if (state.tool === 'jarak') { setTool(null); toast('Pengukuran selesai'); } }
const latlngFak = (kode) => { const f = FAKULTAS.find(x => x.properties.kode === kode); return L.latLng(f.geometry.coordinates[1], f.geometry.coordinates[0]); };

let bufferPusat = null;
function analisisBuffer(pusat) {
  bufferPusat = pusat;
  lyrAlat.clearLayers();
  const r = state.bufferR;
  L.circle(pusat, { radius: r, color: '#2563EB', weight: 2, dashArray: '6 5', fillColor: '#2563EB', fillOpacity: .07, interactive: false }).addTo(lyrAlat);
  L.circleMarker(pusat, { radius: 4, color: '#2563EB', fillColor: '#fff', fillOpacity: 1, weight: 2 }).addTo(lyrAlat);
  const kosIn = KOS.filter(f => pusat.distanceTo([f.geometry.coordinates[1], f.geometry.coordinates[0]]) <= r).map(f => f.properties);
  const fasIn = {}; FASILITAS.forEach(f => { if (pusat.distanceTo([f.geometry.coordinates[1], f.geometry.coordinates[0]]) <= r) fasIn[f.properties.kategori] = (fasIn[f.properties.kategori] || 0) + 1; });
  $('bufHasil').innerHTML = `<div class="row gap" style="align-items:baseline;margin-top:4px"><span class="big-num">${kosIn.length}</span><span>kos dalam radius ${r} m</span></div>
    <div class="res-grid">${KAT_SEMUA.map(k => `<div><b style="color:${k.warna}">${kosIn.filter(p => kat(p.harga_bulan).id === k.id).length}</b>${k.nama}</div>`).join('')}</div>
    <p class="small" style="margin:8px 0 2px">Median harga: <b>${kosIn.some(adaHarga) ? rupiah(median(kosIn.filter(adaHarga).map(p => p.harga_bulan))) : '–'}</b></p>
    <div class="res-grid">${Object.entries(FAS).map(([k, v]) => `<div><b>${fasIn[k] || 0}</b>${v.nama}</div>`).join('')}</div>`;
  $('btnHapus').hidden = false;
}

function lokasiSaya() {
  if (!navigator.geolocation) return toast('Browser tidak mendukung lokasi');
  toast('Mencari lokasimu…');
  navigator.geolocation.getCurrentPosition((pos) => {
    const ll = [pos.coords.latitude, pos.coords.longitude];
    lyrLokasi.clearLayers();
    L.circle(ll, { radius: pos.coords.accuracy, color: '#2563EB', weight: 1, fillOpacity: .1 }).addTo(lyrLokasi);
    L.circleMarker(ll, { radius: 7, color: '#fff', weight: 3, fillColor: '#2563EB', fillOpacity: 1 }).bindTooltip('Lokasimu').addTo(lyrLokasi);
    const jauh = L.latLng(ll).distanceTo(latlngFak('REKTORAT'));
    if (jauh > 15000) toast(`Kamu sekitar ${angka(jauh / 1000)} km dari Undip — peta tetap di Tembalang`);
    else map.flyTo(ll, 16);
  }, () => toast('Izin lokasi ditolak atau tidak tersedia'), { enableHighAccuracy: true, timeout: 8000 });
}

/* ---------- detail kos ---------- */
function gambarRute(id) {
  lyrRute.clearLayers();
  const pts = (RUTE[id] || {})[state.fakultas];
  if (!pts) return null;
  const ll = pts.map(p => [p[1], p[0]]);
  L.polyline(ll, { color: '#fff', weight: 9, opacity: .85, interactive: false }).addTo(lyrRute);
  return L.polyline(ll, { color: '#0F172A', weight: 4.5, dashArray: state.moda === 'jalan' ? '1 8' : null, lineCap: 'round', interactive: false }).addTo(lyrRute);
}

function pilihKos(id, opsi = {}) {
  const f = P(id); if (!f) return;
  if (lyrProfil) { map.removeLayer(lyrProfil); lyrProfil = null; }
  state.terpilih = id;
  const p = f.properties, [lng, lat] = f.geometry.coordinates;
  gambarUlang();
  const garis = gambarRute(id);
  lyrSekitar.clearLayers();
  L.circle([lat, lng], { radius: 400, color: '#2563EB', weight: 1.5, dashArray: '6 6', fill: false, interactive: false }).addTo(lyrSekitar);
  FASILITAS.forEach(x => {
    const [flng, flat] = x.geometry.coordinates;
    if (map.distance([lat, lng], [flat, flng]) <= 400) {
      const k = FAS[x.properties.kategori];
      L.circleMarker([flat, flng], { radius: 5, color: '#fff', weight: 1.5, fillColor: k.warna, fillOpacity: 1 }).bindTooltip(`<b>${esc(k.nama)}</b><br>${esc(x.properties.nama)}`).addTo(lyrSekitar);
    }
  });
  if (garis && !opsi.tanpaZoom) {
    const lebar = window.innerWidth > 900;
    map.flyToBounds(garis.getBounds().pad(.15), lebar ? { paddingTopLeft: [40, 100], paddingBottomRight: [440, 180], maxZoom: 17, duration: .6 } : { paddingTopLeft: [20, 60], paddingBottomRight: [60, Math.max(20, $('map').clientHeight - (window.innerHeight * .4 - 56))], maxZoom: 17, duration: .6 });
    // di HP: gulir agar peta (bagian atas) terlihat di atas laci detail
    if (!lebar) $('map').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  tampilDetail(p, lat, lng);
  // gulir kartu yang aktif agar terlihat
  const kartu = document.querySelector(`#daftarKos .kos-card[data-id="${id}"]`); if (kartu) kartu.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function profilSVG(pts) {
  if (!pts || pts.length < 2) return '<p>Profil rute tidak tersedia.</p>';
  const W = 360, H = 130, PL = 34, PB = 20;
  const xs = pts.map(p => p[3]), ys = pts.map(p => p[2]);
  const maxX = Math.max(...xs) || 1, minY = Math.min(...ys), maxY = Math.max(...ys), rg = Math.max(maxY - minY, 10);
  const X = (v) => PL + (v / maxX) * (W - PL - 6), Y = (v) => H - PB - ((v - minY) / rg) * (H - PB - 12);
  const garis = pts.map(p => `${X(p[3]).toFixed(1)},${Y(p[2]).toFixed(1)}`).join(' ');
  return `<svg class="prof-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik profil ketinggian rute">
    <defs><linearGradient id="gp" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2563EB" stop-opacity=".28"/><stop offset="1" stop-color="#2563EB" stop-opacity=".02"/></linearGradient></defs>
    <line x1="${PL}" y1="${Y(maxY)}" x2="${W - 6}" y2="${Y(maxY)}" stroke="#EEF1F6"/>
    <polygon points="${X(0)},${H - PB} ${garis} ${X(maxX)},${H - PB}" fill="url(#gp)"/>
    <polyline points="${garis}" fill="none" stroke="#2563EB" stroke-width="2.5" stroke-linejoin="round"/>
    <line x1="${PL}" y1="${H - PB}" x2="${W - 6}" y2="${H - PB}" stroke="#CBD5E1"/>
    <circle cx="${X(0)}" cy="${Y(pts[0][2])}" r="4" fill="#fff" stroke="#0F172A" stroke-width="2"/>
    <circle cx="${X(maxX)}" cy="${Y(pts[pts.length - 1][2])}" r="4" fill="#0F172A"/>
    <text x="0" y="${Y(maxY) + 4}" font-size="10" fill="#64748B" font-family="monospace">${Math.round(maxY)} m</text>
    <text x="0" y="${Y(minY) + 4}" font-size="10" fill="#64748B" font-family="monospace">${Math.round(minY)} m</text>
    <text x="${PL}" y="${H - 5}" font-size="10" fill="#64748B" font-family="monospace">Kos</text>
    <text x="${W - 6}" y="${H - 5}" font-size="10" fill="#64748B" font-family="monospace" text-anchor="end">${esc(state.fakultas)} · ${jarakTeks(maxX)}</text>
    <g class="prof-cur" style="display:none"><line y1="8" y2="${H - PB}" stroke="#0F172A" stroke-dasharray="3 3"/><circle r="5" fill="#DC2626" stroke="#fff" stroke-width="2"/>
      <rect class="prof-tip" rx="5" height="30" width="96" fill="#0F172A"/><text class="prof-t1" font-size="10" fill="#fff" font-family="monospace"></text><text class="prof-t2" font-size="10" fill="#CBD5E1" font-family="monospace"></text></g>
    <rect class="prof-hit" x="${PL}" y="0" width="${W - PL - 6}" height="${H - PB}" fill="transparent" style="cursor:crosshair"/></svg>`;
}

// grafik profil interaktif: arahkan kursor/jari di grafik -> titik merah ikut bergerak di rute pada peta
let lyrProfil = null;
function pasangProfil(pts) {
  const svg = document.querySelector('#detailIsi .prof-svg'); if (!svg || !pts || pts.length < 2) return;
  const W = 360, H = 130, PL = 34, PB = 20;
  const xs = pts.map(p => p[3]), ys = pts.map(p => p[2]);
  const maxX = Math.max(...xs) || 1, minY = Math.min(...ys), rg = Math.max(Math.max(...ys) - minY, 10);
  const X = (v) => PL + (v / maxX) * (W - PL - 6), Y = (v) => H - PB - ((v - minY) / rg) * (H - PB - 12);
  const cur = svg.querySelector('.prof-cur'), hit = svg.querySelector('.prof-hit');
  const gerak = (clientX) => {
    const r = svg.getBoundingClientRect(), vx = (clientX - r.left) / r.width * W;
    const d = Math.max(0, Math.min(maxX, (vx - PL) / (W - PL - 6) * maxX));
    // interpolasi antara dua titik rute terdekat
    let i = pts.findIndex(p => p[3] >= d); if (i <= 0) i = 1;
    const a = pts[i - 1], b = pts[i], t = b[3] > a[3] ? (d - a[3]) / (b[3] - a[3]) : 0;
    const lng = a[0] + (b[0] - a[0]) * t, lat = a[1] + (b[1] - a[1]) * t, el = a[2] + (b[2] - a[2]) * t;
    const cx = X(d), cy = Y(el);
    cur.style.display = '';
    cur.querySelector('line').setAttribute('x1', cx); cur.querySelector('line').setAttribute('x2', cx);
    cur.querySelector('circle').setAttribute('cx', cx); cur.querySelector('circle').setAttribute('cy', cy);
    const tx = cx > W - 110 ? cx - 102 : cx + 6, ty = Math.max(4, cy - 36);
    cur.querySelector('.prof-tip').setAttribute('x', tx); cur.querySelector('.prof-tip').setAttribute('y', ty);
    const t1 = cur.querySelector('.prof-t1'), t2 = cur.querySelector('.prof-t2');
    t1.setAttribute('x', tx + 7); t1.setAttribute('y', ty + 13); t1.textContent = `${Math.round(el)} m dpl`;
    t2.setAttribute('x', tx + 7); t2.setAttribute('y', ty + 25); t2.textContent = `${jarakTeks(d)} dari kos`;
    if (!lyrProfil) lyrProfil = L.circleMarker([lat, lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#DC2626', fillOpacity: 1, interactive: false }).addTo(map);
    else lyrProfil.setLatLng([lat, lng]);
  };
  const keluar = () => { cur.style.display = 'none'; if (lyrProfil) { map.removeLayer(lyrProfil); lyrProfil = null; } };
  hit.addEventListener('mousemove', (e) => gerak(e.clientX));
  hit.addEventListener('touchmove', (e) => { e.preventDefault(); gerak(e.touches[0].clientX); }, { passive: false });
  hit.addEventListener('mouseleave', keluar); hit.addEventListener('touchend', keluar);
}

function tampilDetail(p, lat, lng) {
  const j = perj(p), t = labelTanjakan(j.naik_m), k = kat(p.harga_bulan);
  const semuaFak = Object.entries(p.ke_fakultas).sort((a, b) => a[1].jalan_menit - b[1].jalan_menit);
  const tag = (arr) => arr && arr.length ? `<div class="tags">${arr.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div>` : '<p>Tidak tercantum di sumber.</p>';
  const posisi = Math.max(3, Math.min(97, (p.harga_rasio - .5) / 1 * 100)); // skala 50%–150% dari median
  const dibanding = state.banding.includes(p.id);
  $('detailIsi').innerHTML = `
    <div class="d-head">
      <div><h3>${esc(p.nama)}</h3><div class="badges"><span class="badge" style="background:${k.warna};color:#fff">${k.nama}</span><span class="badge">${esc(p.tipe)}</span><span class="badge">${esc(p.kecamatan)}</span><span class="badge mono">${esc(p.id)}</span></div></div>
      <button type="button" class="icon-btn" id="tutupDetail" aria-label="Tutup detail">${ico('x')}</button>
    </div>
    <div class="d-body">
      ${mediaHTML(p)}
      ${adaHarga(p) ? `<div><div class="d-price">${rupiah(p.harga_bulan)}<small> /bulan</small></div>
        ${p.harga_tahun ? `<p class="muted small">${rupiah(p.harga_tahun)} /tahun</p>` : ''}
        ${p.harga_promo ? `<p class="small" style="color:#B45309">Sedang promo di sumber: ${rupiah(p.harga_promo)} /bulan</p>` : ''}</div>`
      : `<div class="note-cek"><b>Harga & fasilitas belum ada.</b> Kos ini diambil dari direktori publik (titik Google Maps) karena tidak terdaftar di Mamikos. Lokasi, rute, tanjakan, dan fasilitas sekitar tetap dianalisis. Tanyakan harga langsung saat survei.<br><span class="muted small">Alamat: ${esc(p.alamat || '-')}</span></div>`}
      <div class="d-sec"><h4>★ Rating &amp; ulasan penghuni</h4>${ratingHTML(p)}</div>
      <div class="d-actions">
        <button type="button" class="btn btn-sm ${dibanding ? 'btn-soft' : ''}" id="btnBanding">${ico('compare')}${dibanding ? 'Dibandingkan ✓' : 'Bandingkan'}</button>
        <a class="btn btn-sm btn-primary" href="${esc(p.url_sumber)}" target="_blank" rel="noopener">${ico('external')}${adaHarga(p) ? 'Lihat di ' + esc(p.sumber) : 'Buka di Google Maps'}</a>
      </div>

      <div class="d-sec"><h4>${ico('walk')} Perjalanan ke ${esc(fakNama(state.fakultas))}</h4>
        <div class="d-grid">
          <div class="d-metric"><b>${angka(j.jalan_menit, 1)}′</b><span>jalan kaki</span></div>
          <div class="d-metric"><b>${angka(j.motor_menit, 1)}′</b><span>motor (perkiraan)</span></div>
          <div class="d-metric"><b>${jarakTeks(j.jarak_m)}</b><span>jarak lewat jalan</span></div>
        </div></div>

      <div class="d-sec profile"><h4>${ico('mountain')} Cek tanjakan <span class="badge ${t.kelas}">${t.teks}</span></h4>
        <p>Total naik <b>${j.naik_m} m</b>, turun ${j.turun_m} m sepanjang rute jalan kaki.</p>${profilSVG((RUTE[p.id] || {})[state.fakultas])}
        <p class="muted small">Arahkan kursor (atau geser jari) di grafik → titik merah di peta menunjukkan posisi itu di rute.</p></div>

      ${adaHarga(p) ? `<div class="d-sec"><h4>${ico('tag')} Cek harga wajar <span class="badge ${kelasHarga(p.label_harga)}">${esc(p.label_harga)}</span></h4>
        <div class="gauge"><i style="left:${posisi}%"></i></div><div class="gauge-l"><span>murah</span><span>rata-rata ${rpPendek(p.harga_median_sekitar)}</span><span>mahal</span></div>
        <p style="margin-top:6px">Dibanding ${p.pembanding_harga} kos ${p.ac ? 'ber-AC' : 'non-AC'} di sekitarnya, harga ini <b>${Math.round(p.harga_rasio * 100)}%</b> dari harga tengah (median) mereka.</p></div>` : ''}

      <div class="d-sec"><h4>${ico('buffer')} Fasilitas dalam 400 m</h4>
        <div class="fas-grid">${Object.entries(p.fasilitas_sekitar_400m).map(([kk, n]) => `<div class="fas-item"><b style="color:${n ? FAS[kk].warna : '#94A3B8'}">${n}</b>${esc(FAS[kk].nama)}</div>`).join('')}</div>
        <p style="margin-top:6px">Lingkaran putus-putus di peta = radius 400 m (± 5 menit jalan kaki). Sumber: OSM.</p></div>

      <div class="d-sec"><h4>${ico('info')} Info lengkap</h4><table class="d-table">
        <tr><td>Tipe</td><td>${esc(p.tipe)}</td></tr>
        <tr><td>Jam malam</td><td>${esc(p.jam_malam)}</td></tr>
        <tr><td>Ukuran kamar</td><td>${p.ukuran_kamar ? esc(p.ukuran_kamar) + ' m' : 'Tidak tercantum'}</td></tr>
        <tr><td>Tahun bangun</td><td>${esc(p.tahun_bangun || 'Tidak tercantum')}</td></tr>
        <tr><td>Rating Mamikos</td><td>${p.rating ? `★ ${p.rating} (${p.jumlah_ulasan} ulasan)` : 'Belum ada'}</td></tr><tr><td>Rating Google Maps</td><td>${ratingG(p) ? `★ ${p.gmaps.rating} (${p.gmaps.ulasan} ulasan)` : 'Belum ada'}</td></tr>
        <tr><td>Termasuk harga</td><td>${esc((p.termasuk_harga || []).join(', ') || 'Tidak tercantum')}</td></tr>
        ${p.alamat ? `<tr><td>Alamat</td><td>${esc(p.alamat)}</td></tr>` : ''}
        <tr><td>Koordinat</td><td class="mono">${lat.toFixed(5)}, ${lng.toFixed(5)}</td></tr>
        <tr><td>Sumber</td><td><a href="${esc(p.url_sumber)}" target="_blank" rel="noopener">${esc(p.sumber)} ↗</a>${p.url_direktori ? ` · <a href="${esc(p.url_direktori)}" target="_blank" rel="noopener">direktori ↗</a>` : ''}<br><span class="muted small">${p.tanggal_update_sumber ? 'update sumber ' + esc(p.tanggal_update_sumber.slice(0, 10)) + ' · ' : ''}diambil ${esc(p.tanggal_ambil)}</span></td></tr>
      </table></div>
      <div class="d-sec"><h4>Fasilitas kamar</h4>${tag(p.fasilitas_kamar)}</div>
      <div class="d-sec"><h4>Kamar mandi</h4>${tag(p.fasilitas_kamar_mandi)}</div>
      <div class="d-sec"><h4>Fasilitas bersama &amp; parkir</h4>${tag((p.fasilitas_bersama || []).concat(p.parkir || []))}</div>
      <div class="d-sec"><h4>Waktu jalan kaki ke semua fakultas</h4><table class="d-table">
        ${semuaFak.map(([kode, v]) => `<tr><td><a href="javascript:void 0" data-gfak="${kode}">${esc(fakNama(kode))}</a></td><td>${angka(v.jalan_menit, 1)} mnt · ↑${v.naik_m} m</td></tr>`).join('')}
      </table></div>
    </div>`;
  $('detail').hidden = false;
  $('detail').scrollTop = 0;
  $('tutupDetail').onclick = tutupDetail;
  $('btnBanding').onclick = () => toggleBanding(p.id);
  $$('#detailIsi [data-gfak]').forEach(a => a.addEventListener('click', () => gantiFakultas(a.dataset.gfak)));
  pasangProfil((RUTE[p.id] || {})[state.fakultas]);
  pasangMedia(p);
}

/* ---------- foto, Street View, dan citra satelit di detail kos ---------- */
// Foto TIDAK disalin ke proyek: <img> memuat langsung dari server sumber (Mamikos) + keterangan & tautan sumber.
// Street View memakai tampilan sematan Google Maps; titiknya di jalan terdekat, menghadap ke kos.
const svURL = (p) => `https://maps.google.com/maps?layer=c&cbll=${p.street_view.lat},${p.street_view.lng}&cbp=11,${p.street_view.arah},0,0,0&output=svembed`;
const svLink = (p) => `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${p.street_view.lat},${p.street_view.lng}&heading=${p.street_view.arah}`;
function mediaHTML(p) {
  const ada = p.foto && p.foto.length;
  return `<div class="media">
    <div class="media-tabs seg">
      ${ada ? `<button type="button" class="active" data-m="foto">Foto (${p.foto.length})</button>` : ''}
      <button type="button" class="${ada ? '' : 'active'}" data-m="sv">Street View</button>
      <button type="button" data-m="sat">Citra satelit</button>
    </div>
    <div class="media-body" data-mb="foto" ${ada ? '' : 'hidden'}>
      ${ada ? `<div class="galeri"><img id="galUtama" src="${esc(p.foto[0].besar)}" alt="Foto ${esc(p.nama)}" referrerpolicy="no-referrer">
        <button type="button" class="gal-nav kiri" data-geser="-1" aria-label="Foto sebelumnya">‹</button><button type="button" class="gal-nav kanan" data-geser="1" aria-label="Foto berikutnya">›</button>
        <span class="gal-no" id="galNo">1 / ${p.foto.length}</span></div>
        <div class="thumbs">${p.foto.map((f, i) => `<img src="${esc(f.kecil)}" data-i="${i}" class="${i ? '' : 'on'}" alt="" loading="lazy" referrerpolicy="no-referrer">`).join('')}</div>
        <p class="credit">Foto: <a href="${esc(p.url_sumber)}" target="_blank" rel="noopener">${esc(p.sumber)}</a> (pemilik iklan) · ditampilkan langsung dari sumber, tidak disalin · klik foto untuk memperbesar</p>` : ''}
    </div>
    <div class="media-body" data-mb="sv" ${ada ? 'hidden' : ''}>
      <div class="sv-frame" id="svFrame"></div>
      <p class="credit">Street View © Google, diarahkan ke depan kos dari jalan terdekat. Layar hitam = belum ada rekaman di titik ini. <a href="${svLink(p)}" target="_blank" rel="noopener">Buka di Google Maps ↗</a></p>
    </div>
    <div class="media-body" data-mb="sat" hidden>
      <div class="sat-frame" id="satFrame"></div>
      <p class="credit">Citra satelit © Esri, Maxar, Earthstar Geographics. Tanda merah = titik kos.</p>
    </div>
  </div>`;
}
let satMap = null;
function pasangMedia(p) {
  const root = $('detailIsi'), tampil = (m) => {
    $$('.media-tabs button', root).forEach(b => b.classList.toggle('active', b.dataset.m === m));
    $$('.media-body', root).forEach(b => { b.hidden = b.dataset.mb !== m; });
    if (m === 'sv' && !$('svFrame').firstChild) $('svFrame').innerHTML = `<iframe src="${svURL(p)}" title="Street View di depan ${esc(p.nama)}" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe>`;
    if (m === 'sat' && !$('satFrame').dataset.siap) {
      $('satFrame').dataset.siap = 1;
      if (satMap) { satMap.remove(); satMap = null; }
      const [lng, lat] = P(p.id).geometry.coordinates;
      satMap = L.map('satFrame', { zoomControl: false, attributionControl: false }).setView([lat, lng], 18);
      L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 20, maxNativeZoom: 19 }).addTo(satMap);
      L.circleMarker([lat, lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#DC2626', fillOpacity: 1 }).addTo(satMap);
      L.circle([lat, lng], { radius: 25, color: '#fff', weight: 1.5, dashArray: '4 4', fill: false }).addTo(satMap);
    }
  };
  $$('.media-tabs button', root).forEach(b => b.onclick = () => tampil(b.dataset.m));
  if (!(p.foto && p.foto.length)) { tampil('sv'); return; }
  let i = 0;
  const ke = (n) => {
    i = (n + p.foto.length) % p.foto.length;
    $('galUtama').src = p.foto[i].besar; $('galNo').textContent = `${i + 1} / ${p.foto.length}`;
    $$('.thumbs img', root).forEach((t, k) => t.classList.toggle('on', k === i));
  };
  $$('[data-geser]', root).forEach(b => b.onclick = () => ke(i + +b.dataset.geser));
  $$('.thumbs img', root).forEach(t => t.onclick = () => ke(+t.dataset.i));
  $('galUtama').onerror = function () { this.closest('.galeri').classList.add('gagal'); };
  $('galUtama').onclick = () => bukaFoto(p, i);
}
// lihat foto besar (lightbox) di modal, bisa digeser dengan tombol ‹ ›
function bukaFoto(p, i) {
  const gambar = () => {
    bukaModal(`<div class="lightbox"><img src="${esc(p.foto[i].besar)}" alt="Foto ${esc(p.nama)}" referrerpolicy="no-referrer">
      <button type="button" class="gal-nav kiri" id="lbKiri">‹</button><button type="button" class="gal-nav kanan" id="lbKanan">›</button></div>
      <p class="credit" style="text-align:center"><b>${esc(p.nama)}</b> · foto ${i + 1} dari ${p.foto.length} · Foto: <a href="${esc(p.url_sumber)}" target="_blank" rel="noopener">${esc(p.sumber)}</a></p>`);
    $('lbKiri').onclick = () => { i = (i - 1 + p.foto.length) % p.foto.length; gambar(); };
    $('lbKanan').onclick = () => { i = (i + 1) % p.foto.length; gambar(); };
  };
  gambar();
}

function tutupDetail() {
  if (lyrProfil) { map.removeLayer(lyrProfil); lyrProfil = null; }
  $('detail').hidden = true;
  state.terpilih = null;
  lyrRute.clearLayers(); lyrSekitar.clearLayers();
  gambarUlang();
}

/* ---------- bandingkan kos ---------- */
function toggleBanding(id) {
  const i = state.banding.indexOf(id);
  if (i >= 0) state.banding.splice(i, 1);
  else { if (state.banding.length >= 3) return toast('Maksimal 3 kos untuk dibandingkan'); state.banding.push(id); toast('Ditambahkan ke perbandingan'); }
  gambarBaki(); gambarUlang();
  if (state.terpilih) { const f = P(state.terpilih); tampilDetail(f.properties, f.geometry.coordinates[1], f.geometry.coordinates[0]); }
}
function gambarBaki() {
  const t = $('tray');
  if (!state.banding.length) { t.hidden = true; return; }
  t.hidden = false;
  t.innerHTML = `<span>${ico('compare')}</span>${state.banding.map(id => `<span class="ci"><span>${esc(P(id).properties.nama)}</span><button type="button" data-hapus="${id}" aria-label="Hapus">×</button></span>`).join('')}
    <button type="button" class="btn btn-sm btn-primary" id="btnBukaBanding" ${state.banding.length < 2 ? 'disabled title="Pilih minimal 2 kos"' : ''}>Bandingkan (${state.banding.length})</button>`;
  pasangIkon(t);
  $$('#tray [data-hapus]').forEach(b => b.onclick = () => toggleBanding(b.dataset.hapus));
  $('btnBukaBanding').onclick = bukaBanding;
}
function bukaBanding() {
  const ps = state.banding.map(id => P(id).properties);
  // baris: [label, fungsi nilai, fungsi skor (lebih kecil = lebih baik) atau null]
  const baris = [
    ['Foto', p => p.foto && p.foto.length ? `<img class="cmp-foto" src="${esc(p.foto[0].kecil)}" alt="" referrerpolicy="no-referrer">` : `<a href="${svLink(p)}" target="_blank" rel="noopener">Street View ↗</a>`, null],
    ['Harga / bulan', p => hargaTeks(p), p => NA(p.harga_bulan, 1e12)],
    ['Kategori', p => `<span style="color:${kat(p.harga_bulan).warna};font-weight:700">${kat(p.harga_bulan).nama}</span>`, null],
    ['Label harga', p => adaHarga(p) ? `<span class="badge ${kelasHarga(p.label_harga)}">${esc(p.label_harga)}</span>` : '—', p => NA(p.harga_rasio, 99)],
    ['Tipe', p => esc(p.tipe), null],
    [`Jalan kaki ke ${state.fakultas}`, p => angka(p.ke_fakultas[state.fakultas].jalan_menit, 1) + ' mnt', p => p.ke_fakultas[state.fakultas].jalan_menit],
    [`Motor ke ${state.fakultas}`, p => angka(p.ke_fakultas[state.fakultas].motor_menit, 1) + ' mnt', p => p.ke_fakultas[state.fakultas].motor_menit],
    ['Tanjakan (naik)', p => `${p.ke_fakultas[state.fakultas].naik_m} m · ${labelTanjakan(p.ke_fakultas[state.fakultas].naik_m).teks}`, p => p.ke_fakultas[state.fakultas].naik_m],
    ['Fasilitas dalam 400 m', p => totFas(p) + ' titik', p => -totFas(p)],
    ['Jam malam', p => esc(p.jam_malam), null],
    ['AC / KM dalam / WiFi', p => [p.ac ? 'AC' : '—', p.km_dalam ? 'KM dalam' : '—', p.wifi ? 'WiFi' : '—'].join(' · '), p => -(+p.ac + +p.km_dalam + +p.wifi)],
    ['Ukuran kamar', p => p.ukuran_kamar ? esc(p.ukuran_kamar) + ' m' : 'Tidak tercantum', null],
    ['Rating Google', p => ratingG(p) ? `★ ${p.gmaps.rating} (${p.gmaps.ulasan})` : 'Belum ada', p => -skorRating(p)],
  ];
  const isi = baris.map(([lbl, fv, fs]) => {
    const skor = fs ? ps.map(fs) : null, best = skor ? Math.min(...skor) : null, unik = skor && skor.filter(s => s === best).length < ps.length;
    return `<tr><th>${lbl}</th>${ps.map((p, i) => `<td class="${unik && skor[i] === best ? 'best' : ''}">${fv(p)}</td>`).join('')}</tr>`;
  }).join('');
  bukaModal(`<h2>Bandingkan kos</h2><p class="muted">Sel hijau = paling unggul untuk baris itu. Waktu tempuh dihitung ke ${esc(fakNama(state.fakultas))}.</p>
    <div class="table-wrap" style="margin-top:14px"><table class="tbl cmp-table"><thead><tr><th></th>${ps.map(p => `<th style="color:var(--ink);font-size:13px">${esc(p.nama)}</th>`).join('')}</tr></thead><tbody>${isi}
    <tr><th></th>${ps.map(p => `<td><button type="button" class="btn btn-sm" data-lihat="${p.id}">Lihat di peta</button></td>`).join('')}</tr></tbody></table></div>`);
  $$('#modalIsi [data-lihat]').forEach(b => b.onclick = () => { tutupModal(); pilihKos(b.dataset.lihat); });
}

/* =========================================================
   3b. CARI KOS IDEAL — Sistem Pendukung Keputusan metode SAW
   (Simple Additive Weighting) dengan normalisasi min–max
   ========================================================= */
const KRITERIA = [
  { id: 'waktu', nama: 'Dekat ke fakultas', warna: '#3A6EA5', jenis: 'cost', nilai: (p) => p.ke_fakultas[rk.fak].jalan_menit, tampil: (v) => angka(v, 1) + ' mnt jalan' },
  { id: 'harga', nama: 'Harga murah', warna: '#3F8A5F', jenis: 'cost', nilai: (p) => p.harga_bulan, tampil: (v) => rpPendek(v) },
  { id: 'datar', nama: 'Rute tidak menanjak', warna: '#C7772E', jenis: 'cost', nilai: (p) => p.ke_fakultas[rk.fak].naik_m, tampil: (v) => '↑' + v + ' m' },
  { id: 'fasilitas', nama: 'Banyak fasilitas sekitar', warna: '#7A6AA8', jenis: 'benefit', nilai: (p) => totFas(p), tampil: (v) => v + ' fasilitas' },
  { id: 'wajar', nama: 'Harga wajar vs sekitar', warna: '#B5546A', jenis: 'cost', nilai: (p) => p.harga_rasio, tampil: (v) => Math.round(v * 100) + '% median' },
  // rating disesuaikan jumlah ulasan; kos tanpa rating dianggap rata-rata (4,5) supaya tidak dihukum karena belum diulas
  { id: 'rating', nama: 'Rating penghuni bagus', warna: '#D4A72C', jenis: 'benefit', nilai: (p) => ratingG(p) ? skorRating(p) : 4.5, tampil: (v) => '★ ' + angka(v, 2) + ' (disesuaikan)' },
];
const PRESET = {
  seimbang: { bobot: { waktu: 3, harga: 3, datar: 2, fasilitas: 2, wajar: 2, rating: 2 }, budget: 1500000, wajib: [] },
  hemat: { bobot: { waktu: 2, harga: 5, datar: 1, fasilitas: 1, wajar: 3, rating: 1 }, budget: 1000000, wajib: [] },
  capek: { bobot: { waktu: 5, harga: 2, datar: 5, fasilitas: 2, wajar: 1, rating: 1 }, budget: 1800000, wajib: [] },
  nyaman: { bobot: { waktu: 3, harga: 1, datar: 2, fasilitas: 4, wajar: 1, rating: 4 }, budget: 3000000, wajib: ['ac', 'km_dalam'] },
};
const rk = { fak: 'FT', budget: 1500000, tipe: '', wajib: new Set(), bobot: { ...PRESET.seimbang.bobot }, preset: 'seimbang' };
let rkMap = null, rkLyr = null, rkHasil = [];

function hitungIdeal() {
  const kandidat = KOS_HARGA().filter(p => p.harga_bulan <= rk.budget && (!rk.tipe || p.tipe === rk.tipe) && [...rk.wajib].every(w => p[w]));
  const total = KRITERIA.reduce((a, k) => a + rk.bobot[k.id], 0) || 1;
  const rentang = {};
  KRITERIA.forEach(k => { const v = kandidat.map(k.nilai); rentang[k.id] = [Math.min(...v), Math.max(...v)]; });
  return kandidat.map(p => {
    const bagian = KRITERIA.map(k => {
      const [mn, mx] = rentang[k.id], v = k.nilai(p);
      const r = mx === mn ? 1 : (k.jenis === 'cost' ? (mx - v) / (mx - mn) : (v - mn) / (mx - mn)); // 0..1
      return { k, v, r, sumbang: rk.bobot[k.id] * r / total * 100 };
    });
    return { p, bagian, skor: bagian.reduce((a, b) => a + b.sumbang, 0) };
  }).sort((a, b) => b.skor - a.skor);
}

function buatIdeal() {
  const sel = $('rkFak');
  sel.innerHTML = FAKULTAS.map(f => f.properties).sort((a, b) => a.nama.localeCompare(b.nama)).map(p => `<option value="${esc(p.kode)}">${esc(p.nama)} (${esc(p.kode)})</option>`).join('');
  sel.onchange = () => { rk.fak = sel.value; gambarIdeal(true); };
  $('rkBobot').innerHTML = KRITERIA.map(k => `<label class="bobot-row"><span><span class="dot" style="background:${k.warna}"></span>${k.nama}</span>
    <input type="range" min="0" max="5" step="1" data-b="${k.id}" style="--isi:${k.warna}"><b data-bv="${k.id}"></b></label>`).join('');
  $$('#rkBobot input').forEach(i => i.addEventListener('input', () => { rk.bobot[i.dataset.b] = +i.value; rk.preset = ''; sinkronIdeal(); gambarIdeal(); }));
  $('rkBudget').addEventListener('input', (e) => { rk.budget = +e.target.value; rk.preset = ''; sinkronIdeal(); gambarIdeal(); });
  $$('#rkTipe button').forEach(b => b.addEventListener('click', () => { rk.tipe = b.dataset.tipe; sinkronIdeal(); gambarIdeal(); }));
  $$('#rkWajib input').forEach(c => c.addEventListener('change', () => { c.checked ? rk.wajib.add(c.value) : rk.wajib.delete(c.value); rk.preset = ''; gambarIdeal(); }));
  $$('#rkPreset button').forEach(b => b.addEventListener('click', () => terapkanPreset(b.dataset.p)));

  rkMap = L.map('rkMap', { zoomControl: true, scrollWheelZoom: false, attributionControl: true }).setView([-7.051, 110.439], 15);
  L.tileLayer(ESRI + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 18, attribution: 'Peta dasar © Esri' }).addTo(rkMap);
  rkMap.attributionControl.setPrefix(false);
  rkLyr = L.layerGroup().addTo(rkMap);
  sinkronIdeal(); gambarIdeal(true);
}
function terapkanPreset(nama) {
  const pr = PRESET[nama];
  rk.preset = nama; rk.bobot = { ...pr.bobot }; rk.budget = pr.budget; rk.wajib = new Set(pr.wajib);
  if (rkMap) { sinkronIdeal(); gambarIdeal(true); }
}
function sinkronIdeal() {
  $('rkFak').value = rk.fak;
  $('rkBudget').value = rk.budget;
  $('rkBudgetTeks').textContent = rk.budget >= 3000000 ? 'bebas' : rupiah(rk.budget);
  $$('#rkTipe button').forEach(b => b.classList.toggle('active', b.dataset.tipe === rk.tipe));
  $$('#rkWajib input').forEach(c => { c.checked = rk.wajib.has(c.value); });
  $$('#rkPreset button').forEach(b => b.classList.toggle('active', b.dataset.p === rk.preset));
  KRITERIA.forEach(k => { $$(`#rkBobot [data-b="${k.id}"]`)[0].value = rk.bobot[k.id]; $$(`#rkBobot [data-bv="${k.id}"]`)[0].textContent = ['tidak penting', 'sedikit', 'agak', 'penting', 'sangat', 'paling penting'][rk.bobot[k.id]]; });
  $$('.ideal-form input[type=range]').forEach(r => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100).toFixed(1) + '%'));
}

function gambarIdeal(zoom) {
  rkHasil = hitungIdeal();
  const top = rkHasil.slice(0, 5), nHarga = KOS_HARGA().length;
  $('rkInfo').innerHTML = `<b>${rkHasil.length}</b> dari ${nHarga} kos lolos saringan · ${KOS.length - nHarga} kos tanpa data harga tidak ikut dinilai · angka di peta = peringkat`;

  // peta mini
  rkLyr.clearLayers();
  const fk = FAKULTAS.find(f => f.properties.kode === rk.fak), fll = [fk.geometry.coordinates[1], fk.geometry.coordinates[0]];
  rkHasil.slice(5).forEach(h => { const [lng, lat] = P(h.p.id).geometry.coordinates; L.circleMarker([lat, lng], { radius: 4, color: '#fff', weight: 1, fillColor: '#94A3B8', fillOpacity: .9 }).bindTooltip(`${esc(h.p.nama)} · skor ${Math.round(h.skor)}`).addTo(rkLyr); });
  top.slice().reverse().forEach((h, iRev) => {
    const i = top.length - 1 - iRev, [lng, lat] = P(h.p.id).geometry.coordinates, rute = (RUTE[h.p.id] || {})[rk.fak];
    if (rute) L.polyline(rute.map(t => [t[1], t[0]]), { color: i === 0 ? '#0F172A' : '#64748B', weight: i === 0 ? 4 : 2.5, opacity: i === 0 ? .9 : .55, dashArray: '1 7', lineCap: 'round', interactive: false }).addTo(rkLyr);
    L.marker([lat, lng], { icon: L.divIcon({ className: '', html: `<div class="pin-rank ${i === 0 ? 'satu' : ''}">${i + 1}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] }), zIndexOffset: 1000 - i })
      .bindTooltip(`<b>#${i + 1} ${esc(h.p.nama)}</b><br>skor ${Math.round(h.skor)} · ${rupiah(h.p.harga_bulan)}`, { direction: 'top', offset: [0, -12] })
      .on('click', () => $(`rk-${h.p.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })).addTo(rkLyr);
  });
  L.marker(fll, { icon: L.divIcon({ className: '', html: `<span class="pin-fak sel">${esc(rk.fak)}</span>`, iconSize: [0, 0] }), zIndexOffset: 2000 }).addTo(rkLyr);
  if (zoom || top.length) {
    const b = L.latLngBounds([fll, ...top.map(h => { const c = P(h.p.id).geometry.coordinates; return [c[1], c[0]]; })]);
    rkMap.fitBounds(b.pad(.25), { maxZoom: 17 });
  }

  // daftar peringkat
  if (!top.length) { $('rkList').innerHTML = '<div class="empty">Tidak ada kos yang cocok.<br>Naikkan budget, ganti tipe, atau kurangi fasilitas wajib.</div>'; return; }
  $('rkList').innerHTML = `<div class="rk-head"><h3>5 kos paling cocok untukmu</h3><button type="button" class="btn btn-sm btn-tinta" id="rkBanding" ${top.length < 2 ? 'disabled' : ''}>${ico('compare')}Bandingkan 3 teratas</button></div>` +
    top.map((h, i) => { const p = h.p, k = kat(p.harga_bulan), j = p.ke_fakultas[rk.fak], t = labelTanjakan(j.naik_m);
      return `<div class="rk-card ${i === 0 ? 'juara' : ''}" id="rk-${p.id}">
        <div class="rk-rank">${String(i + 1).padStart(2, '0')}</div>
        <div class="rk-foto">${thumbKos(p)}</div>
        <div class="rk-main">
          <div class="rk-top"><b>${esc(p.nama)}${i === 0 ? '<span class="rk-tag">Paling cocok</span>' : ''}</b><span class="rk-skor">${Math.round(h.skor)}<small>/100</small></span></div>
          <div class="kos-meta"><span class="kat" style="color:${k.warna}">● ${k.nama}</span><span>${rupiah(p.harga_bulan)}</span><span>${esc(p.tipe)}</span><span>${angka(j.jalan_menit, 1)} mnt jalan</span><span>${t.teks} (↑${j.naik_m} m)</span><span>${totFas(p)} fasilitas 400 m</span></div>
          <div class="rk-bar">${h.bagian.filter(b => b.sumbang > .3).map(b => `<span style="width:${b.sumbang}%;background:${b.k.warna}" title="${b.k.nama}: +${angka(b.sumbang, 1)} poin (${b.k.tampil(b.v)})"></span>`).join('')}</div>
          <div class="rk-legend">${h.bagian.map(b => `<span title="${b.k.nama}"><i style="background:${b.k.warna}"></i>${b.k.tampil(b.v)}</span>`).join('')}</div>
        </div>
        <button type="button" class="btn btn-sm" data-rkpeta="${p.id}">${ico('map')}Peta</button>
      </div>`; }).join('');
  pasangIkon($('rkList'));
  $$('[data-rkpeta]').forEach(b => b.onclick = () => { state.fakultas = rk.fak; perluSinkronUI = true; bukaDiPeta(b.dataset.rkpeta); });
  $('rkBanding').onclick = () => { state.fakultas = rk.fak; state.banding = top.slice(0, 3).map(h => h.p.id); gambarBaki(); bukaBanding(); };
}

/* =========================================================
   3c. MODE PRESENTASI — tur otomatis langkah demi langkah
   ========================================================= */
let turAktif = -1;
function resetPetaTur() {
  if (!map) return;
  if (!$('detail').hidden) tutupDetail();
  setTool(null); lyrAlat.clearLayers();
  Object.assign(state, { kategori: new Set(), waktuMaks: 999, mode: 'titik', hMin: BIN_MIN, hMax: BIN_MAX, tipe: '', cari: '' });
  $$('#modeList input').forEach(r => { r.checked = r.value === 'titik'; });
  sinkronUI(); gambarUlang();
}
// Tur ±5 menit. "detik" = jatah waktu bicara tiap langkah (total 300 detik).
const kosContohTur = () => {
  const c = hasilFilter().filter(p => adaHarga(p) && p.foto && p.foto.length);
  return [...c].sort((a, b) => skorRating(b) - skorRating(a))[0] || hasilFilter().filter(adaHarga)[0];
};
const TUR = [
  { detik: 20, hash: '#/', fokus: '#heroCap', aksi: () => scrollTo(0, $('ovHero').offsetHeight - innerHeight), judul: 'Masalahnya',
    teks: 'Maba sering memilih kos hanya dari tulisan "dekat Undip". Padahal kampus Tembalang luas dan berbukit. Kost For You menilai kos dari lokasinya: waktu jalan kaki nyata ke fakultas, tanjakan, harga wajar, fasilitas sekitar, dan rating penghuni.' },
  { detik: 20, hash: '#/', fokus: '#ovKategori', judul: 'Data nyata + kurasi harga',
    teks: `${KOS.length} kos: ${KOS_HARGA().length} lengkap dari Mamikos dan ${KOS.length - KOS_HARGA().length} dari direktori publik (abu-abu, harga belum ada). Semuanya dikelompokkan ke 4 kategori harga. Setiap data mencantumkan sumber dan tanggal, tidak ada yang dikarang.` },
  { detik: 25, hash: '#/peta', fokus: '#map', judul: 'Pilih fakultas → zona jangkauan',
    teks: 'Contoh: mahasiswa Fakultas Kedokteran. Area biru = bisa dicapai 5, 10, dan 15 menit jalan kaki. Dihitung mengikuti jalan sungguhan (algoritma Dijkstra), bukan lingkaran jarak lurus.',
    aksi: () => { resetPetaTur(); gantiFakultas('FK'); } },
  { detik: 25, hash: '#/peta', fokus: '#chipHarga', judul: 'Kurasi: filter harga, waktu, rating',
    teks: 'Pilih Hemat + Menengah dan waktu ≤ 20 menit: peta, daftar, dan median harga langsung berubah. Ada juga filter ★ Rating 4,5+ dan urutan rating Google. Temuan: belum ada kos Hemat/Menengah yang ≤ 15 menit jalan kaki dari FK.',
    aksi: () => { bukaTab('filter'); state.kategori = new Set(['hemat', 'menengah']); state.waktuMaks = 20; sinkronUI(); gambarUlang(); } },
  { detik: 25, hash: '#/peta', fokus: '#detail .media', judul: 'Detail kos: foto, Street View, rating',
    teks: 'Klik satu kos: ada galeri foto dari sumber, Street View di depan kos, dan citra satelit. Di bawahnya ada rating Google Maps beserta jumlah ulasan, plus tombol untuk membaca ulasannya langsung.',
    aksi: () => { const h = kosContohTur(); if (h) pilihKos(h.id); } },
  { detik: 20, hash: '#/peta', fokus: '#detail .d-sec.profile', judul: 'Rute & grafik tanjakan',
    teks: 'Rute jalan kaki tergambar di peta. Grafik ini menunjukkan naik-turunnya jalan (fungsi Tobler: makin menanjak, makin lambat). Gerakkan kursor di grafik, titik merah di peta ikut bergerak.',
    aksi: () => { if ($('detail').hidden) { const h = kosContohTur(); if (h) pilihKos(h.id); } } },
  { detik: 20, hash: '#/peta', fokus: '#inspector', judul: 'Alat analisis: Buffer 400 m',
    teks: 'Lingkaran 400 m (± 5 menit jalan) dari gedung FK: berapa kos per kategori harga, median harganya, dan fasilitas apa saja di dalamnya. Ada juga alat ukur jarak dan koordinat.',
    aksi: () => { if (!$('detail').hidden) tutupDetail(); state.bufferR = 400; setTool('buffer'); analisisBuffer(latlngFak('FK')); map.flyTo(latlngFak('FK'), 16, { duration: .6 }); } },
  { detik: 15, hash: '#/peta', fokus: '#map', judul: 'Heatmap kepadatan kos',
    teks: 'Mode heatmap: merah = kos paling padat, biru = jarang. Ada juga mode klaster dan 4 peta dasar (jalan, abu-abu, topografi, satelit).',
    aksi: () => { resetPetaTur(); state.mode = 'heat'; $$('#modeList input').forEach(r => { r.checked = r.value === 'heat'; }); gambarUlang(); tampilanAwal(); } },
  { detik: 20, hash: '#/cerita', fokus: '.st-paper', judul: 'Cerita Kos (Story Map)',
    teks: 'Halaman cerita untuk orang awam: digulir bab demi bab, dan peta di sampingnya ikut bergerak. Semua angka di narasi dihitung langsung dari data.',
    aksi: () => { window.scrollTo(0, 0); } },
  { detik: 20, hash: '#/cerita', fokus: '.bab[data-i="4"] .bab-card', judul: 'Contoh bab: maba Kedokteran',
    teks: (() => {
      const ps = KOS.map(f => f.properties), fk = (p) => p.ke_fakultas.FK.jalan_menit, murah = (p) => adaHarga(p) && ['hemat', 'menengah'].includes(kat(p.harga_bulan).id);
      const n15 = ps.filter(p => fk(p) <= 15), m = ps.filter(murah).sort((a, b) => fk(a) - fk(b))[0];
      const nm = n15.filter(murah).length;
      return `Bab ini menampilkan zona 15 menit dari FK: ada ${n15.length} kos, tetapi ${nm ? 'yang berkategori Hemat/Menengah hanya ' + nm : 'tidak satu pun yang berkategori Hemat/Menengah'}.${m ? ` Kos murah terdekat ${angka(fk(m), 0)} menit jalan kaki.` : ''} Insight seperti ini tidak terlihat di aplikasi kos biasa.`;
    })(),
    aksi: () => { stKeBab && stKeBab(4); } },
  { detik: 15, hash: '#/cerita', fokus: '#stProfil', judul: 'Profil kos pilihan',
    teks: 'Kartu profil dipilih otomatis: rating terbaik di tiap kategori harga, kos yang paling banyak diulas, dan kos terdekat ke FK.' },
  { detik: 25, hash: '#/ideal', fokus: '#rkList', judul: 'Cari Kos Ideal (SPK metode SAW)',
    teks: 'Pengguna mengatur bobot 6 kriteria: waktu, harga, kedataran rute, fasilitas, harga wajar, dan rating. Setiap kos diberi skor 0–100, lalu 5 terbaik tampil di peta dengan rutenya. Contoh: preset "Paling hemat" untuk FK.',
    aksi: () => { rk.fak = 'FK'; terapkanPreset('hemat'); } },
  { detik: 15, hash: '#/statistik', fokus: '#stScatter', judul: 'Statistik',
    teks: 'Grafik harga vs waktu jalan kaki: kos yang dekat tidak selalu mahal. Klik titik mana pun untuk membuka kos itu di peta.' },
  { detik: 15, hash: '#/katalog', fokus: '#ktTabel', judul: 'Katalog data & ekspor',
    teks: 'Tabel atribut semua kos bisa dicari, diurutkan, dan diekspor ke CSV atau GeoJSON (bisa dibuka di QGIS). Sumber dan tanggal pengambilan setiap dataset tercantum.' },
  { detik: 20, hash: '#/tentang', fokus: '#tgMetode', judul: 'Metode, online, & keamanan',
    teks: 'Metode dan keterbatasan ditulis terbuka. Web sudah online di sirlubis.github.io/kost-for-you-undip dengan HTTPS. Web ini statis (tanpa server/database) dan library-nya dikunci SRI. Terima kasih!',
    aksi: () => { if (map) resetPetaTur(); } },
];
const TUR_TOTAL = TUR.reduce((a, s) => a + s.detik, 0);
const mmss = (d) => `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, '0')}`;
let turMulai = 0, turJam = null;
function jamTur() {
  if (turAktif < 0) return;
  const jalan = (Date.now() - turMulai) / 1000;
  const target = TUR.slice(0, turAktif + 1).reduce((a, s) => a + s.detik, 0);
  const el = $('turWaktu');
  el.textContent = `⏱ ${mmss(jalan)} / ${mmss(TUR_TOTAL)}`;
  el.title = `Langkah ini sebaiknya selesai di menit ${mmss(target)}`;
  el.classList.toggle('telat', jalan > target + 5);
}
function mulaiTur(i) {
  turAktif = i; $('tur').hidden = false; document.body.classList.add('tur-on');
  turMulai = Date.now(); clearInterval(turJam); turJam = setInterval(jamTur, 1000);
  langkahTur(i);
}
function selesaiTur() {
  clearInterval(turJam);
  turAktif = -1; $('tur').hidden = true; document.body.classList.remove('tur-on');
  $$('.tur-fokus').forEach(el => el.classList.remove('tur-fokus'));
  if (map) resetPetaTur();
}
function langkahTur(i) {
  if (i < 0) return;
  if (i >= TUR.length) return selesaiTur();
  turAktif = i;
  const s = TUR[i];
  $('turNo').textContent = `Langkah ${i + 1} dari ${TUR.length}`; jamTur();
  $('turJudul').textContent = s.judul; $('turTeks').textContent = s.teks;
  $('turBar').style.width = ((i + 1) / TUR.length * 100) + '%';
  $('turPrev').disabled = i === 0;
  $('turNext').textContent = i === TUR.length - 1 ? 'Selesai ✓' : 'Lanjut →';
  $$('.tur-fokus').forEach(el => el.classList.remove('tur-fokus'));
  const pindah = (location.hash || '#/') !== s.hash;
  if (pindah) location.hash = s.hash;
  setTimeout(() => {
    try { s.aksi && s.aksi(); } catch (e) { console.warn('tur:', e); }
    setTimeout(() => { const el = document.querySelector(s.fokus); if (el) { el.classList.add('tur-fokus'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 250);
  }, pindah ? 450 : 30);
}
function pasangTur() {
  $('turX').onclick = selesaiTur;
  $('turPrev').onclick = () => langkahTur(turAktif - 1);
  $('turNext').onclick = () => langkahTur(turAktif + 1);
}

/* =========================================================
   4. HALAMAN STATISTIK
   ========================================================= */
let stFak = 'FT';
function buatStatistik() {
  const sel = $('stFakultas');
  sel.innerHTML = FAKULTAS.map(f => f.properties).sort((a, b) => a.nama.localeCompare(b.nama)).map(p => `<option value="${esc(p.kode)}">${esc(p.nama)} (${esc(p.kode)})</option>`).join('');
  sel.value = stFak;
  sel.onchange = () => { stFak = sel.value; gambarStatistik(); };
  gambarStatistik();
}
function gambarStatistik() {
  const semua = KOS.map(f => f.properties), w = (p) => p.ke_fakultas[stFak].jalan_menit;
  const ps = semua.filter(adaHarga); // grafik harga hanya memakai kos yang harganya diketahui
  const dlm10 = semua.filter(p => w(p) <= 10).length, datar = semua.filter(p => p.ke_fakultas[stFak].naik_m < 25).length;
  $('stKpi').innerHTML = `
    <div class="kpi"><span>Kos ≤ 10 menit jalan</span><b>${dlm10}</b><small>dari ${semua.length} kos ke ${esc(fakNama(stFak))}</small></div>
    <div class="kpi"><span>Median waktu jalan</span><b>${angka(median(semua.map(w)), 1)}′</b><small>tercepat ${angka(Math.min(...semua.map(w)), 1)} mnt</small></div>
    <div class="kpi"><span>Median harga</span><b>${rpPendek(median(ps.map(p => p.harga_bulan)))}</b><small>${ps.length} kos yang ada harganya</small></div>
    <div class="kpi"><span>Rute relatif datar</span><b>${Math.round(datar / semua.length * 100)}%</b><small>naik &lt; 25 m ke ${esc(stFak)}</small></div>`;

  // scatter harga vs waktu
  const W = 620, H = 330, L0 = 56, B0 = 36, T0 = 12, R0 = 12;
  const xMax = Math.ceil(Math.max(...ps.map(w)) / 5) * 5, yMax = 3000000;
  const X = (v) => L0 + v / xMax * (W - L0 - R0), Y = (v) => H - B0 - v / yMax * (H - B0 - T0);
  let g = '';
  for (let y = 0; y <= yMax; y += 500000) g += `<line x1="${L0}" x2="${W - R0}" y1="${Y(y)}" y2="${Y(y)}" stroke="#EEF1F6"/><text x="${L0 - 8}" y="${Y(y) + 3}" text-anchor="end">${y ? rpPendek(y) : '0'}</text>`;
  for (let x = 0; x <= xMax; x += 5) g += `<line x1="${X(x)}" x2="${X(x)}" y1="${T0}" y2="${H - B0}" stroke="#F3F5F9"/><text x="${X(x)}" y="${H - B0 + 16}" text-anchor="middle">${x}′</text>`;
  g += `<rect x="${X(0)}" y="${T0}" width="${X(10) - X(0)}" height="${H - B0 - T0}" fill="#2563EB" opacity=".05"/><text x="${X(10) - 4}" y="${T0 + 12}" text-anchor="end" style="fill:#2563EB">≤10 mnt</text>`;
  g += `<text x="${(L0 + W) / 2}" y="${H - 4}" text-anchor="middle">waktu jalan kaki ke ${esc(stFak)} (menit)</text>`;
  const dots = ps.map(p => `<circle class="dotp" data-id="${p.id}" cx="${X(w(p)).toFixed(1)}" cy="${Y(p.harga_bulan).toFixed(1)}" r="6" fill="${kat(p.harga_bulan).warna}" fill-opacity=".85" stroke="#fff" stroke-width="1.5"><title>${esc(p.nama)} — ${rupiah(p.harga_bulan)}, ${angka(w(p), 1)} mnt</title></circle>`).join('');
  $('stScatter').innerHTML = `<svg viewBox="0 0 ${W} ${H}">${g}${dots}</svg><div class="chart-legend">${KATEGORI.map(k => `<span><span class="dot" style="background:${k.warna}"></span>${k.nama}</span>`).join('')}</div>`;
  $$('#stScatter .dotp').forEach(c => c.addEventListener('click', () => { state.fakultas = stFak; perluSinkronUI = true; bukaDiPeta(c.dataset.id); }));

  // histogram harga (Rp250rb)
  const bins = []; for (let h = 500000; h <= 3000000; h += 250000) bins.push({ h, n: 0 });
  ps.forEach(p => { const i = Math.min(bins.length - 1, Math.floor((p.harga_bulan - 500000) / 250000)); bins[i].n++; });
  const nMax = Math.max(...bins.map(b => b.n)), HW = 620, HH = 330, bw = (HW - 50) / bins.length;
  const YH = (n) => HH - 36 - n / nMax * (HH - 60);
  let hb = '';
  for (let n = 0; n <= nMax; n += 5) hb += `<line x1="40" x2="${HW}" y1="${YH(n)}" y2="${YH(n)}" stroke="#EEF1F6"/><text x="32" y="${YH(n) + 3}" text-anchor="end">${n}</text>`;
  hb += bins.map((b, i) => `<rect x="${44 + i * bw + 2}" y="${YH(b.n)}" width="${bw - 4}" height="${HH - 36 - YH(b.n)}" rx="4" fill="${kat(b.h + 1).warna}"><title>${rpPendek(b.h)}–${rpPendek(b.h + 250000)}: ${b.n} kos</title></rect>${b.n ? `<text x="${44 + i * bw + bw / 2}" y="${YH(b.n) - 5}" text-anchor="middle" style="fill:#0F172A">${b.n}</text>` : ''}${i % 2 === 0 ? `<text x="${44 + i * bw}" y="${HH - 18}" text-anchor="start">${rpPendek(b.h)}</text>` : ''}`).join('');
  $('stHisto').innerHTML = `<svg viewBox="0 0 ${HW} ${HH}">${hb}</svg>`;

  // median per tipe
  const tipe = ['Putri', 'Putra', 'Campur'].map(t => { const isi = ps.filter(p => p.tipe === t); return { t, n: isi.length, m: median(isi.map(p => p.harga_bulan)) }; });
  const mMax = Math.max(...tipe.map(x => x.m));
  $('stTipe').innerHTML = tipe.map(x => `<div class="rank-row"><span><b>${x.t}</b> <span class="muted">(${x.n} kos)</span></span><span class="num">${rpPendek(x.m)}</span><div class="bar"><span style="width:${x.m / mMax * 100}%"></span></div></div>`).join('');

  // tanjakan
  const lv = [0, 1, 2, 3].map(l => semua.filter(p => labelTanjakan(p.ke_fakultas[stFak].naik_m).level === l).length);
  const warnaLv = ['#0E9F6E', '#65A30D', '#D97706', '#DC2626'], namaLv = ['Datar (<10 m)', 'Sedikit menanjak (10–25 m)', 'Lumayan menanjak (25–45 m)', 'Menanjak berat (>45 m)'];
  $('stTanjak').innerHTML = lv.map((n, i) => `<div class="rank-row"><span>${namaLv[i]}</span><span class="num">${n}</span><div class="bar"><span style="width:${n / semua.length * 100}%;background:${warnaLv[i]}"></span></div></div>`).join('');

  // label harga
  const lab = [['Di bawah rata-rata', '#0E9F6E'], ['Wajar', '#2563EB'], ['Di atas rata-rata', '#D97706']];
  $('stWajar').innerHTML = lab.map(([l, c]) => { const n = ps.filter(p => p.label_harga === l).length; return `<div class="rank-row"><span>${l}</span><span class="num">${n} (${Math.round(n / ps.length * 100)}%)</span><div class="bar"><span style="width:${n / ps.length * 100}%;background:${c}"></span></div></div>`; }).join('') +
    '<p class="muted small">Dibanding median kos sejenis (AC/non-AC) dalam radius 1,5 km. &lt;85% = di bawah, &gt;115% = di atas rata-rata.</p>';

  // per fakultas
  const fk = FAKULTAS.map(f => { const kode = f.properties.kode, ws = semua.map(p => p.ke_fakultas[kode].jalan_menit); return { kode, nama: f.properties.nama, med: median(ws), min: Math.min(...ws), n15: ws.filter(x => x <= 15).length }; }).sort((a, b) => a.med - b.med);
  const fMax = Math.max(...fk.map(x => x.med));
  $('stFak').innerHTML = fk.map(x => `<div class="rank-row"><span class="clickable" data-f="${x.kode}"><b>${esc(x.kode)}</b> · ${esc(x.nama)} <span class="muted">· ${x.n15} kos ≤15′</span></span><span class="num">${angka(x.med, 1)}′ <span class="muted">(min ${angka(x.min, 1)}′)</span></span><div class="bar"><span style="width:${x.med / fMax * 100}%;${x.kode === stFak ? '' : 'opacity:.55'}"></span><em style="left:${x.min / fMax * 100}%"></em></div></div>`).join('');
  $$('#stFak [data-f]').forEach(el => el.addEventListener('click', () => { stFak = el.dataset.f; $('stFakultas').value = stFak; gambarStatistik(); }));

  // fasilitas per kategori
  $('stFas').innerHTML = `<thead><tr><th>Kategori harga</th>${Object.values(FAS).map(v => `<th class="num">${v.nama}</th>`).join('')}</tr></thead><tbody>` +
    KAT_SEMUA.map(k => { const isi = semua.filter(p => kat(p.harga_bulan).id === k.id); return `<tr><td><span class="dot" style="background:${k.warna}"></span> <b>${k.nama}</b> <small style="display:inline">(${isi.length})</small></td>${Object.keys(FAS).map(f => `<td class="num">${isi.length ? angka(isi.reduce((a, p) => a + p.fasilitas_sekitar_400m[f], 0) / isi.length, 1) : '–'}</td>`).join('')}</tr>`; }).join('') + '</tbody>';
}

/* =========================================================
   5. HALAMAN KATALOG
   ========================================================= */
const kt = { cari: '', tipe: '', kunci: 'harga_bulan', arah: 1 };
const KOLOM = [
  ['id', 'ID', p => p.id], ['nama', 'Nama kos', p => p.nama], ['tipe', 'Tipe', p => p.tipe], ['harga_bulan', 'Harga/bln', p => NA(p.harga_bulan, 1e12)],
  ['kat', 'Kategori', p => kat(p.harga_bulan).nama], ['label_harga', 'Label harga', p => p.label_harga], ['jam_malam', 'Jam malam', p => p.jam_malam],
  ['ft', 'Jalan ke FT', p => p.ke_fakultas.FT.jalan_menit], ['rek', 'Jalan ke Widya Puraya', p => p.ke_fakultas.REKTORAT.jalan_menit],
  ['fas', 'Fasilitas 400 m', p => totFas(p)], ['rating', 'Rating Google', p => skorRating(p)], ['kec', 'Kecamatan', p => p.kecamatan],
];
function hasilKatalog() {
  const kol = KOLOM.find(k => k[0] === kt.kunci);
  return KOS.map(f => f.properties)
    .filter(p => (!kt.tipe || p.tipe === kt.tipe) && (!kt.cari || `${p.nama} ${p.tipe} ${p.kecamatan} ${p.id}`.toLowerCase().includes(kt.cari)))
    .sort((a, b) => { const x = kol[2](a), y = kol[2](b); return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * kt.arah; });
}
function buatKatalog() {
  $$('#katTabs button').forEach(b => b.addEventListener('click', () => {
    $$('#katTabs button').forEach(x => x.classList.toggle('active', x === b));
    $$('[data-kbody]').forEach(x => { x.hidden = x.dataset.kbody !== b.dataset.kt; });
  }));
  $('ktCari').addEventListener('input', (e) => { kt.cari = e.target.value.trim().toLowerCase(); gambarKatalog(); });
  $$('#ktTipe button').forEach(b => b.addEventListener('click', () => { kt.tipe = b.dataset.tipe; $$('#ktTipe button').forEach(x => x.classList.toggle('active', x === b)); gambarKatalog(); }));
  $('ktDataset').innerHTML = tabelDataset();
  const skema = [
    ['id', 'teks', `Kode unik kos (K01…K${KOS.length}; urut harga, kos tanpa harga di akhir)`], ['data_lengkap, alamat, url_direktori', 'boolean/teks', 'false = kos dari direktori publik (harga & fasilitas belum ada)'], ['nama, tipe', 'teks', 'Nama kos dan tipe (Putri/Putra/Campur)'], ['harga_bulan, harga_tahun', 'angka (Rp)', 'Harga normal dari sumber'],
    ['akses_24_jam, jam_malam', 'boolean/teks', 'Dari aturan di sumber; "Tidak tercantum" bila tidak ada'], ['ke_fakultas.{kode}', 'objek', 'jalan_menit, motor_menit, jarak_m, naik_m, turun_m (hasil analisis jaringan)'],
    ['fasilitas_sekitar_400m', 'objek', 'Jumlah fasilitas OSM per kategori dalam radius 400 m'], ['harga_median_sekitar, harga_rasio, label_harga', 'angka/teks', 'Analisis harga wajar'],
    ['url_sumber, tanggal_ambil', 'teks', 'Tautan halaman asli dan tanggal pengambilan data'], ['geometry', 'Point', 'Koordinat lng, lat (EPSG:4326)'],
  ];
  $('ktSkema').innerHTML = '<thead><tr><th>Atribut</th><th>Tipe</th><th>Keterangan</th></tr></thead><tbody>' + skema.map(s => `<tr><td class="mono">${s[0]}</td><td>${s[1]}</td><td>${s[2]}</td></tr>`).join('') + '</tbody>';
  gambarKatalog();
}
function gambarKatalog() {
  const rows = hasilKatalog();
  $('ktInfo').textContent = `Menampilkan ${rows.length} dari ${KOS.length} kos · klik judul kolom untuk mengurutkan · klik baris untuk membuka di peta`;
  $('ktTabel').innerHTML = `<thead><tr>${KOLOM.map(k => `<th data-k="${k[0]}" class="${kt.kunci === k[0] ? (kt.arah > 0 ? 'asc' : 'desc') : ''}">${k[1]}</th>`).join('')}</tr></thead><tbody>` +
    rows.map(p => { const k = kat(p.harga_bulan); return `<tr data-id="${p.id}" style="cursor:pointer">
      <td class="mono">${p.id}</td><td><b>${esc(p.nama)}</b></td><td>${esc(p.tipe)}</td><td class="num ${adaHarga(p) ? '' : 'muted'}">${hargaTeks(p)}</td>
      <td><span style="color:${k.warna};font-weight:700">● ${k.nama}</span></td><td><span class="badge ${kelasHarga(p.label_harga)}">${esc(p.label_harga)}</span></td>
      <td>${esc(p.jam_malam)}</td><td class="num">${angka(p.ke_fakultas.FT.jalan_menit, 1)}′</td><td class="num">${angka(p.ke_fakultas.REKTORAT.jalan_menit, 1)}′</td>
      <td class="num">${totFas(p)}</td><td class="num">${ratingG(p) ? `★ ${p.gmaps.rating} <span class="muted">(${p.gmaps.ulasan})</span>` : '–'}</td><td>${esc(p.kecamatan)}</td></tr>`; }).join('') + '</tbody>';
  $$('#ktTabel th[data-k]').forEach(th => th.addEventListener('click', () => { if (kt.kunci === th.dataset.k) kt.arah *= -1; else { kt.kunci = th.dataset.k; kt.arah = 1; } gambarKatalog(); }));
  $$('#ktTabel tbody tr').forEach(tr => tr.addEventListener('click', () => bukaDiPeta(tr.dataset.id)));
}

/* =========================================================
   3d. STORY MAP — "Cerita Kos Tembalang"
   Bab-bab cerita di kiri; peta di kanan ikut bergerak saat digulir.
   Semua angka di narasi DIHITUNG dari data (tidak ada angka karangan).
   ========================================================= */
let stUlang = null, stKeBab = null, stMap = null, stLyr = null, stBase = {}, stBaseAktif = null, stBab = -1;
const KOSP = () => KOS.map(f => f.properties);
const ll = (p) => { const [lng, lat] = P(p.id).geometry.coordinates; return [lat, lng]; };
const fakLL = (kode) => { const f = FAKULTAS.find(x => x.properties.kode === kode); return [f.geometry.coordinates[1], f.geometry.coordinates[0]]; };
const fakTerdekat = (p) => Object.entries(p.ke_fakultas).sort((a, b) => a[1].jalan_menit - b[1].jalan_menit)[0];
const pct = (a, b) => Math.round((a / b - 1) * 100);

// ---- angka-angka cerita (dihitung sekali) ----
function faktaCerita() {
  const semua = KOSP(), harga = semua.filter(adaHarga);
  const elev = Object.values(RUTE).flatMap(r => Object.values(r).flatMap(pts => pts.map(t => t[2])));
  const keFT = semua.map(p => ({ p, ...p.ke_fakultas.FT }));
  const plg = keFT.filter(x => x.jarak_m > 700 && x.jarak_m < 1300);           // kos berjarak mirip (0,7–1,3 km) ke FT
  let datar = plg[0], tanjak = plg[0], beda = -1;                               // pasangan: jarak hampir sama (selisih ≤ 80 m), tanjakan paling berbeda
  plg.forEach(a => plg.forEach(b => { if (Math.abs(a.jarak_m - b.jarak_m) <= 80 && b.naik_m - a.naik_m > beda) { beda = b.naik_m - a.naik_m; datar = a; tanjak = b; } }));
  const perFak = FAKULTAS.map(f => ({ kode: f.properties.kode, n: semua.filter(p => p.ke_fakultas[f.properties.kode].jalan_menit <= 10).length })).sort((a, b) => b.n - a.n);
  const dekat = harga.filter(p => fakTerdekat(p)[1].jalan_menit <= 15).map(p => p.harga_bulan);
  const jauh = harga.filter(p => fakTerdekat(p)[1].jalan_menit > 15).map(p => p.harga_bulan);
  const murahFK = harga.filter(p => ['hemat', 'menengah'].includes(kat(p.harga_bulan).id)).sort((a, b) => a.ke_fakultas.FK.jalan_menit - b.ke_fakultas.FK.jalan_menit);
  const fk15 = semua.filter(p => p.ke_fakultas.FK.jalan_menit <= 15);
  const ber = semua.filter(p => ratingG(p));
  return {
    nKos: semua.length, nHarga: harga.length, nFak: FAKULTAS.length, nFoto: semua.filter(p => p.foto && p.foto.length).length,
    elMin: Math.round(Math.min(...elev)), elMax: Math.round(Math.max(...elev)), datar, tanjak,
    perFak, medDekat: median(dekat), medJauh: median(jauh), nDekat: dekat.length, nJauh: jauh.length,
    murahFK: murahFK[0], fk15, fk15Murah: fk15.filter(p => adaHarga(p) && ['hemat', 'menengah'].includes(kat(p.harga_bulan).id)).length,
    nRating: ber.length, nBagus: ber.filter(p => p.gmaps.rating >= 4.5 && p.gmaps.ulasan >= 5).length,
    nRendah: ber.filter(p => p.gmaps.rating < 4).length, topRating: [...ber].sort((a, b) => skorRating(b) - skorRating(a)).filter((p, i, arr) => arr.findIndex(q => q.gmaps.url === p.gmaps.url) === i).slice(0, 5),   // satu tempat Google = satu entri (tipe kamar berbeda tidak dobel)
    medRating: median(ber.map(p => p.gmaps.rating)),
  };
}

// ---- pembantu peta cerita ----
// peta dasar berganti dengan memudar silang: yang baru muncul di atas yang lama, baru setelah itu yang lama dilepas
function stBasemap(nama) {
  if (stBaseAktif === nama) return;
  const lama = stBaseAktif, baru = stBase[nama];
  stBaseAktif = nama;
  if (!lama || DIAM()) { if (lama) stMap.removeLayer(stBase[lama]); baru.setOpacity(1); if (!stMap.hasLayer(baru)) baru.addTo(stMap); return; }
  baru.setOpacity(0); if (!stMap.hasLayer(baru)) baru.addTo(stMap); baru.bringToFront();
  let jalan = false;
  const tampil = () => {
    if (jalan || stBaseAktif !== nama) return; jalan = true; baru.setOpacity(1);
    setTimeout(() => { if (stBaseAktif !== lama && stMap.hasLayer(stBase[lama])) stMap.removeLayer(stBase[lama]); }, 850);
  };
  baru.once('load', tampil); setTimeout(tampil, 650);
}
// setiap bab menggambar isinya di lapisan (pane) sendiri, supaya isi lama bisa memudar keluar dan isi baru tumbuh masuk
let stPane = 'stA', stToken = 0;
function stPaneBaru() {
  stPane = stPane === 'stA' ? 'stB' : 'stA';
  const el = stMap.getPane(stPane) || stMap.createPane(stPane);
  if (!stMap.getPane(stPane + 'L')) stMap.createPane(stPane + 'L', el).classList.add('st-label');
  el.classList.add('st-isi');
  el.classList.remove('st-keluar', 'st-masuk'); el.classList.add('st-tunggu');
  return el;
}
const stTitik = (p, gaya = {}) => L.circleMarker(ll(p), { radius: 6, color: '#fff', weight: 1.5, fillColor: kat(p.harga_bulan).warna, fillOpacity: .95, pane: stPane, className: 'st-titik', ...gaya })
  .bindPopup(() => kartuKosCerita(p), { className: 'ml-popup', maxWidth: 270 })
  .on('popupopen', (e) => { const el = e.popup.getElement(); el.querySelectorAll('[data-kos-peta]').forEach(b => b.onclick = () => bukaDiPeta(b.dataset.kosPeta)); el.querySelectorAll('[data-kos-foto]').forEach(b => b.onclick = () => bukaFotoCerita(fotoKos(p, p.nama))); });
function stLabelFak(kode, kuat) {
  L.marker(fakLL(kode), { pane: stPane + 'L', icon: L.divIcon({ className: '', html: `<span class="fak-label ${kuat ? 'aktif' : ''}">${kode}</span>`, iconSize: null }), interactive: false }).addTo(stLyr);
}
function stRute(p, fak, warna) {
  const pts = (RUTE[p.id] || {})[fak]; if (!pts) return;
  const g = pts.map(t => [t[1], t[0]]);
  L.polyline(g, { color: '#fff', weight: 9, opacity: .9, pane: stPane, className: 'st-rute' }).addTo(stLyr);
  L.polyline(g, { color: warna, weight: 5, lineCap: 'round', pane: stPane, className: 'st-rute' }).addTo(stLyr);
}
function stZona(fak) {
  const isi = { 15: .10, 10: .16, 5: .26 };
  ZONA.filter(z => z.properties.fakultas === fak).sort((a, b) => b.properties.menit - a.properties.menit)
    .forEach(z => L.geoJSON(z, { pane: stPane, interactive: false, style: { color: '#2563EB', weight: 1, opacity: .5, fillColor: '#2563EB', fillOpacity: isi[z.properties.menit], className: 'st-zona' } }).addTo(stLyr));
}
// isi bab baru tumbuh: titik muncul dari tengah peta ke luar, zona 15→10→5 menit menyusul, rute tergambar dari kos ke fakultas
function stAnimasiMasuk() {
  if (DIAM()) return;
  const c = stMap.getSize().divideBy(2), maks = Math.hypot(c.x, c.y) || 1;
  const jalan = (l) => {
    if (l.eachLayer && !l._path) return l.eachLayer(jalan);
    const el = l._path; if (!el) return;
    if (l instanceof L.CircleMarker) {
      el.style.animationDelay = Math.round(Math.min(1, stMap.latLngToContainerPoint(l.getLatLng()).distanceTo(c) / maks) * 850) + 'ms';
    } else if (l.feature && l.feature.properties.menit) {
      el.style.animationDelay = ((15 - l.feature.properties.menit) * 70) + 'ms';
    } else if (l instanceof L.Polyline && !(l instanceof L.Polygon)) {
      const len = el.getTotalLength(); if (!len) return;
      el.style.strokeDasharray = len; el.style.strokeDashoffset = len; el.getBoundingClientRect();
      el.style.transition = 'stroke-dashoffset 1.5s cubic-bezier(.45,0,.2,1) .35s'; el.style.strokeDashoffset = 0;
      setTimeout(() => { el.style.strokeDasharray = el.style.strokeDashoffset = el.style.transition = ''; }, 2000);
    }
  };
  stLyr.eachLayer(jalan);
}
function stGanti(gambar) {
  const tok = ++stToken, gLama = stLyr, pLama = stLyr ? stMap.getPane(stPane) : null, diam = DIAM();
  if (pLama) { pLama.classList.remove('st-masuk', 'st-tunggu'); pLama.classList.add('st-keluar'); }
  $('stMap').classList.remove('st-heat-on');
  if (gLama) setTimeout(() => stMap.removeLayer(gLama), diam ? 0 : 450);
  const pBaru = stPaneBaru();
  stLyr = L.layerGroup().addTo(stMap);
  stMap.invalidateSize();
  let sudah = false;
  const masuk = () => {
    if (sudah || tok !== stToken) return; sudah = true;
    stAnimasiMasuk();
    pBaru.classList.remove('st-tunggu'); pBaru.classList.add('st-masuk');
    $('stMap').classList.add('st-heat-on');
  };
  gambar();
  if (diam) return masuk();
  stMap.once('moveend', () => setTimeout(masuk, 60));
  setTimeout(masuk, 2300);
}
const stLegenda = (html) => { $('stLeg').innerHTML = html; $('stLeg').hidden = !html; };
const warnaRating = (p) => !ratingG(p) ? '#CBD5E1' : p.gmaps.rating >= 4.5 ? '#F59E0B' : p.gmaps.rating >= 4 ? '#FCD34D' : '#DC2626';

// ---- isi bab: teks + aksi peta ----
function babCerita(F) {
  const n = (x) => `<b class="st-num">${x}</b>`;
  const top = F.perFak.slice(0, 4), maxN = top[0].n;
  return [
    { label: 'Bab 1', judul: 'Satu kampus, tiga belas tujuan',
      teks: `<p>Kampus Undip Tembalang tidak kecil. Ada ${n(F.nFak)} fakultas dan gedung tujuan, dan jaraknya satu sama lain bisa lebih dari satu kilometer.</p>
        <p>Di sekitarnya kami memetakan ${n(F.nKos)} kos: ${F.nHarga} lengkap dengan harga dari Mamikos, sisanya titik dari direktori publik Google Maps.</p>
        <p class="st-tip">Karena itu, "dekat Undip" saja belum cukup. Yang penting: <b>dekat fakultasmu</b>.</p>`,
      peta: () => { stBasemap('jalan'); KOSP().forEach(p => stTitik(p, { radius: 4.5, fillColor: '#64748B', fillOpacity: .7 }).addTo(stLyr)); FAKULTAS.forEach(f => stLabelFak(f.properties.kode, true));
        stMap.flyToBounds(L.latLngBounds(KOSP().map(ll)).pad(.05), { duration: 1.7, easeLinearity: .18 }); stLegenda('<span class="dot" style="background:#64748B"></span>Kos &nbsp; <span class="fak-label mini">FT</span> Fakultas'); } },
    { label: 'Bab 2', judul: 'Tembalang itu berbukit',
      teks: `<p>Titik-titik jalan di sekitar kos ada di ketinggian ${n(F.elMin + '–' + F.elMax + ' m')} di atas permukaan laut. Bedanya sekitar ${n((F.elMax - F.elMin) + ' m')}, kira-kira setinggi gedung ${Math.round((F.elMax - F.elMin) / 3.5)} lantai.</p>
        <p>Lihat dua rute ke Fakultas Teknik di peta. Jaraknya mirip, tetapi:</p>
        <ul class="st-list"><li><span class="sw" style="background:#16A34A"></span><b>${esc(F.datar.p.nama)}</b>: ${jarakTeks(F.datar.jarak_m)}, naik ${F.datar.naik_m} m, ${angka(F.datar.jalan_menit, 1)} menit</li>
        <li><span class="sw" style="background:#DC2626"></span><b>${esc(F.tanjak.p.nama)}</b>: ${jarakTeks(F.tanjak.jarak_m)}, naik ${F.tanjak.naik_m} m, ${angka(F.tanjak.jalan_menit, 1)} menit</li></ul>
        <p class="st-tip">Waktu jalan kaki dihitung dengan <b>fungsi Tobler</b>, jadi rute menanjak otomatis lebih lama.</p>`,
      peta: () => { stBasemap('topo'); stLabelFak('FT', true); stRute(F.datar.p, 'FT', '#16A34A'); stRute(F.tanjak.p, 'FT', '#DC2626');
        stTitik(F.datar.p, { radius: 8, fillColor: '#16A34A' }).addTo(stLyr); stTitik(F.tanjak.p, { radius: 8, fillColor: '#DC2626' }).addTo(stLyr);
        stMap.flyToBounds(L.latLngBounds([ll(F.datar.p), ll(F.tanjak.p), fakLL('FT')]).pad(.25), { duration: 1.7, easeLinearity: .18 });
        stLegenda('<span class="sw" style="background:#16A34A"></span>Rute lebih datar &nbsp; <span class="sw" style="background:#DC2626"></span>Rute lebih menanjak'); } },
    { label: 'Bab 3', judul: 'Di mana kos paling banyak?',
      teks: `<p>Warna merah di peta adalah daerah dengan kos paling rapat. Jika dihitung per fakultas, inilah yang punya pilihan kos terbanyak dalam ≤10 menit jalan kaki:</p>
        <div class="st-bars">${top.map(t => `<div><span>${t.kode}</span><i style="width:${(t.n / maxN * 100).toFixed(0)}%"></i><b>${t.n}</b></div>`).join('')}</div>
        <p class="st-tip">Kuliah di ${fakNama(top[0].kode)}? Pilihanmu paling banyak.</p>`,
      peta: () => { stBasemap('abu'); if (L.heatLayer) L.heatLayer(KOSP().map(p => [...ll(p), 1]), { radius: 32, blur: 24, maxZoom: 16, minOpacity: .35, gradient: { .2: '#93C5FD', .45: '#2563EB', .7: '#D97706', 1: '#DC2626' } }).addTo(stLyr);
        top.forEach(t => stLabelFak(t.kode, true)); stMap.flyTo([-7.0535, 110.4395], 15, { duration: 1.7, easeLinearity: .18 });
        stLegenda('<span class="grad"></span> jarang → rapat'); } },
    { label: 'Bab 4', judul: 'Dekat kampus, pasti mahal?',
      teks: `<p>Ternyata belum tentu. Median harga kos yang ≤15 menit jalan kaki dari fakultas terdekat adalah ${n(rpPendek(F.medDekat))} (${F.nDekat} kos), sedangkan yang lebih jauh ${n(rpPendek(F.medJauh))} (${F.nJauh} kos).</p>
        <p>${Math.abs(pct(F.medDekat, F.medJauh)) < 8 ? 'Selisihnya kecil. Jarak bukan penentu utama harga.' : F.medDekat > F.medJauh ? `Kos dekat kampus rata-rata ${pct(F.medDekat, F.medJauh)}% lebih mahal, tetapi tetap ada yang murah.` : `Malah kos dekat kampus rata-rata ${-pct(F.medDekat, F.medJauh)}% lebih murah.`}</p>
        <p class="st-tip">Titik di peta diwarnai menurut kategori harga. Yang hijau tersebar di mana-mana.</p>`,
      peta: () => { stBasemap('abu'); KOSP().forEach(p => stTitik(p).addTo(stLyr)); FAKULTAS.forEach(f => stLabelFak(f.properties.kode));
        stMap.flyToBounds(L.latLngBounds(KOSP().map(ll)).pad(.03), { duration: 1.7, easeLinearity: .18 });
        stLegenda(KAT_SEMUA.map(k => `<span class="dot" style="background:${k.warna}"></span>${k.nama}`).join(' &nbsp; ')); } },
    { label: 'Bab 5', judul: 'Kisah maba Kedokteran',
      teks: `<p>Area biru adalah tempat yang bisa dicapai 5, 10, dan 15 menit jalan kaki dari Fakultas Kedokteran.</p>
        <p>Dalam 15 menit ada ${n(F.fk15.length + ' kos')}. Tetapi yang berkategori Hemat atau Menengah: ${n(F.fk15Murah)}.</p>
        ${F.murahFK ? `<p>Kos Hemat/Menengah terdekat ke FK adalah <b>${esc(F.murahFK.nama)}</b> (${rpPendek(F.murahFK.harga_bulan)}), ${angka(F.murahFK.ke_fakultas.FK.jalan_menit, 1)} menit jalan kaki.</p>` : ''}
        <p class="st-tip">Artinya, maba FK yang berbudget terbatas perlu siap jalan sedikit lebih jauh, atau naik motor.</p>`,
      peta: () => { stBasemap('jalan'); stZona('FK'); stLabelFak('FK', true);
        KOSP().forEach(p => { const murah = adaHarga(p) && ['hemat', 'menengah'].includes(kat(p.harga_bulan).id); stTitik(p, murah ? { radius: 6.5 } : { radius: 4, fillColor: '#94A3B8', fillOpacity: .5 }).addTo(stLyr); });
        if (F.murahFK) { stRute(F.murahFK, 'FK', '#0F172A'); }
        stMap.flyTo(fakLL('FK'), 15.4, { duration: 1.7, easeLinearity: .18 });
        stLegenda('<span class="sw" style="background:#2563EB;opacity:.5"></span>5/10/15 menit &nbsp; <span class="dot" style="background:#0E9F6E"></span>Hemat/Menengah &nbsp; <span class="dot" style="background:#94A3B8"></span>Lainnya'); } },
    { label: 'Bab 6', judul: 'Apa kata penghuni?',
      teks: `<p>${n(F.nRating)} kos punya rating di Google Maps. Nilai tengahnya ${n('★ ' + String(F.medRating).replace('.', ','))}.</p>
        <p>${F.nBagus} kos mendapat ★4,5 ke atas dari minimal 5 ulasan, sedangkan ${F.nRendah} kos di bawah ★4.</p>
        <p>Lima kos dengan rating terbaik (sudah disesuaikan dengan jumlah ulasan):</p>
        <ol class="st-rank">${F.topRating.map(p => `<li><b>${esc(p.nama)}</b> <span class="rate-chip">★ ${String(p.gmaps.rating).replace('.', ',')} <small>(${p.gmaps.ulasan})</small></span></li>`).join('')}</ol>
        <p class="st-tip">Rating ★5 dari 1 ulasan belum bisa dipercaya penuh. Karena itu urutannya memakai rata-rata yang disesuaikan.</p>`,
      peta: () => { stBasemap('abu'); KOSP().forEach(p => stTitik(p, { fillColor: warnaRating(p), radius: ratingG(p) ? 6 : 4 }).addTo(stLyr));
        F.topRating.forEach((p, i) => L.marker(ll(p), { pane: stPane + 'L', icon: L.divIcon({ className: '', html: `<span class="pin-rank ${i ? '' : 'satu'}">${i + 1}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] }) }).addTo(stLyr));
        stMap.flyToBounds(L.latLngBounds(F.topRating.map(ll)).pad(.35), { duration: 1.7, easeLinearity: .18 });
        stLegenda('<span class="dot" style="background:#F59E0B"></span>★4,5+ &nbsp; <span class="dot" style="background:#FCD34D"></span>★4–4,4 &nbsp; <span class="dot" style="background:#DC2626"></span>&lt;★4 &nbsp; <span class="dot" style="background:#CBD5E1"></span>belum ada'); } },
    { label: 'Penutup', judul: 'Sekarang giliranmu',
      teks: `<p>Jarak, tanjakan, harga, dan rating saling berkaitan. Tidak ada kos yang sempurna, tetapi kamu bisa memilih yang paling cocok dengan prioritasmu.</p>
        <div class="row gap wrap-row"><a class="btn btn-primary" href="#/ideal">Cari Kos Ideal →</a><a class="btn" href="#/peta">Buka Peta Interaktif</a></div>`,
      peta: () => { stBasemap('satelit'); KOSP().forEach(p => stTitik(p, { radius: 4.5 }).addTo(stLyr)); FAKULTAS.forEach(f => stLabelFak(f.properties.kode));
        stMap.flyTo([-7.0525, 110.4395], 15, { duration: 1.9, easeLinearity: .18 }); stLegenda(''); } },
  ];
}

// ---- profil kos pilihan (seperti kartu profil di story map) ----
function pilihProfil(F) {
  const semua = KOSP(), dipakai = new Set(), hasil = [];
  const tambah = (p, alasan) => { if (p && !dipakai.has(p.id)) { dipakai.add(p.id); hasil.push({ p, alasan }); } };
  KATEGORI.forEach(k => {
    const c = semua.filter(p => adaHarga(p) && kat(p.harga_bulan).id === k.id && ratingG(p) && p.gmaps.ulasan >= 10).sort((a, b) => skorRating(b) - skorRating(a));
    tambah(c[0], `Rating terbaik · ${k.nama}`);
  });
  tambah([...semua].filter(p => p.gmaps && p.gmaps.ulasan).sort((a, b) => b.gmaps.ulasan - a.gmaps.ulasan)[0], 'Paling banyak diulas');
  tambah([...semua].sort((a, b) => a.ke_fakultas.FK.jalan_menit - b.ke_fakultas.FK.jalan_menit)[0], 'Paling dekat ke FK');
  return hasil.slice(0, 6);
}
const tileSat = (lat, lng, z = 18) => { const n = 2 ** z, x = Math.floor((lng + 180) / 360 * n), r = lat * Math.PI / 180, y = Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n); return `${ESRI}World_Imagery/MapServer/tile/${z}/${y}/${x}`; };
function kartuProfil({ p, alasan }, i) {
  const [fk, j] = fakTerdekat(p), t = labelTanjakan(j.naik_m), k = kat(p.harga_bulan);
  const fas = Object.entries(p.fasilitas_sekitar_400m).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([kk, v]) => `${v} ${FAS[kk].nama.toLowerCase()}`);
  const [lat, lng] = ll(p), foto = p.foto && p.foto.length ? p.foto[0].besar : tileSat(lat, lng);
  const p1 = adaHarga(p) ? `<b>${esc(p.nama)}</b> adalah kos ${esc(p.tipe.toLowerCase())} dengan harga ${rupiah(p.harga_bulan)} per bulan. Harga ini masuk kategori ${k.nama} dan tergolong <b>${esc(p.label_harga.toLowerCase())}</b> dibanding kos sejenis di sekitarnya.`
    : `<b>${esc(p.nama)}</b> adalah kos ${p.tipe === 'Tidak tercantum' ? '' : esc(p.tipe.toLowerCase()) + ' '}yang tidak terdaftar di Mamikos, jadi harganya perlu ditanyakan langsung. Alamatnya: ${esc(p.alamat || '-')}.`;
  const p2 = `Fakultas terdekatnya adalah ${esc(fakNama(fk))}, ${angka(j.jalan_menit, 1)} menit jalan kaki (${jarakTeks(j.jarak_m)}) dengan rute ${t.teks.toLowerCase()} (naik ${j.naik_m} m).${fas.length ? ` Dalam radius 400 m ada ${fas.join(', ')}.` : ''}`;
  const p3 = ratingG(p) ? `Di Google Maps kos ini mendapat ★ ${String(p.gmaps.rating).replace('.', ',')} dari ${p.gmaps.ulasan} ulasan.` : 'Belum ada rating di Google Maps.';
  return `<article class="st-card">
    <div class="st-foto"><img src="${esc(foto)}" alt="Foto ${esc(p.nama)}" loading="lazy" referrerpolicy="no-referrer"><span class="st-no">#${i + 1}</span>
      <span class="st-kredit">${p.foto && p.foto.length ? 'Foto: ' + esc(p.sumber) : 'Citra satelit © Esri'}</span></div>
    <div class="st-info">
      <span class="st-why">${esc(alasan)}</span>
      <div class="st-head"><h3>${esc(p.nama)}</h3>${ratingChip(p)}</div>
      <div class="st-facts"><div><small>Harga / bulan</small><b>${hargaTeks(p)}</b></div><div><small>Ke ${esc(fk)}</small><b>${angka(j.jalan_menit, 1)} mnt jalan</b></div><div><small>Tipe</small><b>${esc(p.tipe)}</b></div></div>
      <p>${p1}</p><p>${p2}</p><p class="muted">${p3}</p>
      <div class="row gap wrap-row"><button type="button" class="btn btn-sm btn-primary" data-lihat="${p.id}">Lihat di peta</button>
        ${p.gmaps ? `<a class="btn btn-sm" href="${esc(p.gmaps.url)}" target="_blank" rel="noopener">Ulasan Google ↗</a>` : ''}
        <a class="btn btn-sm" href="${esc(p.url_sumber)}" target="_blank" rel="noopener">Sumber ↗</a></div>
    </div></article>`;
}

// =========================================================
// PETA CERITA 3D (MapLibre): kamera miring & berputar per bab, bukit timbul, menara harga,
// zona jalan kaki bertingkat, rute yang tergambar sendiri. Teks bab tidak berubah.
// Jika WebGL/MapLibre tidak tersedia, peta Leaflet lama tetap dipakai.
// =========================================================
const ML = { js: 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js', jsSri: 'sha256-vpYzxNhw4m+zfxz+XFp3GBZnEUAD6hYgeseFDY2ordE=',
  css: 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css', cssSri: 'sha256-V2sIX92Uh6ZaGSFTKMHghsB85b9toJtmazgG09AI2uk=' };
function muatMapLibre() {
  return new Promise((ok, gagal) => {
    if (window.maplibregl) return ok();
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ML.css; l.integrity = ML.cssSri; l.crossOrigin = 'anonymous'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = ML.js; s.integrity = ML.jsSri; s.crossOrigin = 'anonymous';
    s.onload = () => window.maplibregl ? ok() : gagal(); s.onerror = gagal; document.head.appendChild(s);
    setTimeout(() => window.maplibregl || gagal(), 15000);
  });
}
function bisaWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }

const XY = (p) => P(p.id).geometry.coordinates;                       // [lng, lat]
const fakXY = (kode) => FAKULTAS.find(x => x.properties.kode === kode).geometry.coordinates;
const KAMPUS = [110.4395, -7.0525];

// adegan tiap bab: peta dasar, kamera, dan isi — mengikuti isi bab Leaflet lama satu per satu
function adeganCerita(F) {
  const top = F.perFak.slice(0, 4), semua = KOSP(), semuaFak = FAKULTAS.map(f => f.properties.kode);
  const legKat = KAT_SEMUA.map(k => `<span class="dot" style="background:${k.warna}"></span>${k.nama}`).join(' &nbsp; ');
  return [
    { base: 'jalan', kamera: { batas: semua.map(XY), pitch: 42, bearing: -14, mundur: -.4 },
      titik: semua.map(p => ({ p, c: '#64748B', r: 4.5, o: .75 })), label: semuaFak.map(k => ({ k, kuat: true })),
      legenda: '<span class="dot" style="background:#64748B"></span>Kos &nbsp; <span class="fak-label mini">FT</span> Fakultas' },
    { base: 'topo', medan: 2.4, kamera: { batas: [XY(F.datar.p), XY(F.tanjak.p), fakXY('FT')], pitch: 60, bearing: 38, mundur: .05, turun: 1 },
      rute: [{ p: F.datar.p, fak: 'FT', c: '#16A34A' }, { p: F.tanjak.p, fak: 'FT', c: '#DC2626' }],
      titik: [{ p: F.datar.p, c: '#16A34A', r: 8, o: .95 }, { p: F.tanjak.p, c: '#DC2626', r: 8, o: .95 }], label: [{ k: 'FT', kuat: true }],
      legenda: '<span class="sw" style="background:#16A34A"></span>Rute lebih datar &nbsp; <span class="sw" style="background:#DC2626"></span>Rute lebih menanjak' },
    { base: 'abu', panas: true, kamera: { pusat: [110.4395, -7.0535], zoom: 14.7, pitch: 52, bearing: -24 },
      label: top.map(t => ({ k: t.kode, kuat: true })), legenda: '<span class="grad"></span> jarang → rapat' },
    { base: 'abu', menara: true, kamera: { pusat: [110.4392, -7.0538], zoom: 14.75, pitch: 60, bearing: 28 },
      titik: semua.map(p => ({ p, c: kat(p.harga_bulan).warna, r: 5.5, o: .95 })), label: semuaFak.map(k => ({ k })), legenda: legKat },
    { base: 'jalan', zona: 'FK', kamera: { batas: [fakXY('FK'), ...(F.murahFK ? [XY(F.murahFK)] : [])], pitch: 56, bearing: -32, mundur: .45 },
      titik: semua.map(p => { const murah = adaHarga(p) && ['hemat', 'menengah'].includes(kat(p.harga_bulan).id); return murah ? { p, c: kat(p.harga_bulan).warna, r: 6.5, o: .95 } : { p, c: '#94A3B8', r: 4, o: .55 }; }),
      rute: F.murahFK ? [{ p: F.murahFK, fak: 'FK', c: '#0F172A' }] : [], label: [{ k: 'FK', kuat: true }],
      legenda: '<span class="sw" style="background:#2563EB;opacity:.5"></span>5/10/15 menit &nbsp; <span class="dot" style="background:#0E9F6E"></span>Hemat/Menengah &nbsp; <span class="dot" style="background:#94A3B8"></span>Lainnya' },
    { base: 'abu', kamera: { batas: F.topRating.map(XY), pitch: 50, bearing: 18, mundur: .6 },
      titik: semua.map(p => ({ p, c: warnaRating(p), r: ratingG(p) ? 6 : 4, o: .95 })), pin: F.topRating,
      legenda: '<span class="dot" style="background:#F59E0B"></span>★4,5+ &nbsp; <span class="dot" style="background:#FCD34D"></span>★4–4,4 &nbsp; <span class="dot" style="background:#DC2626"></span>&lt;★4 &nbsp; <span class="dot" style="background:#CBD5E1"></span>belum ada' },
    { base: 'satelit', putar: true, kamera: { pusat: KAMPUS, zoom: 14.9, pitch: 60, bearing: -20 },
      titik: semua.map(p => ({ p, c: kat(p.harga_bulan).warna, r: 4.5, o: .95 })), label: semuaFak.map(k => ({ k })), legenda: '' },
  ];
}

function buatPeta3D(ADEGAN, onGagal) {
  const gl = maplibregl, KOSONG = { type: 'FeatureCollection', features: [] };
  const ras = (url, maks) => ({ type: 'raster', tiles: [ESRI + url + '/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: maks });
  const BASE = { jalan: ras('World_Street_Map', 18), abu: ras('Canvas/World_Light_Gray_Base', 16), topo: ras('World_Topo_Map', 18), satelit: ras('World_Imagery', 19) };
  const map = new gl.Map({
    container: 'stMap', center: KAMPUS, zoom: 14.2, pitch: 40, bearing: -14, maxPitch: 75, scrollZoom: false, attributionControl: false, trackResize: false,
    pixelRatio: Math.min(devicePixelRatio || 1, innerWidth < 900 ? 2 : 1),   // laptop: cukup 1x agar ringan di kartu grafis bawaan
    style: { version: 8, sources: { ...BASE,
      dem: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 14, encoding: 'terrarium' },
      omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      titik: { type: 'geojson', data: KOSONG, promoteId: 'id' }, panas: { type: 'geojson', data: KOSONG }, menara: { type: 'geojson', data: KOSONG, promoteId: 'id' }, zona: { type: 'geojson', data: KOSONG, promoteId: 'menit' },
      rute0: { type: 'geojson', data: KOSONG, lineMetrics: true }, rute1: { type: 'geojson', data: KOSONG, lineMetrics: true } },
      layers: [
        { id: 'latar', type: 'background', paint: { 'background-color': '#EFE9DF' } },
        ...Object.keys(BASE).map(k => ({ id: 'b-' + k, type: 'raster', source: k, layout: { visibility: 'none' }, paint: { 'raster-opacity': 0, 'raster-opacity-transition': { duration: 900 }, 'raster-fade-duration': 250 } })),
        { id: 'bayang-bukit', type: 'hillshade', source: 'dem', layout: { visibility: 'none' }, paint: { 'hillshade-exaggeration': .55, 'hillshade-shadow-color': '#3b2a1a', 'hillshade-highlight-color': '#fff8ea' } },
        { id: 'panas', type: 'heatmap', source: 'panas', paint: { 'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 13, 18, 16, 46], 'heatmap-intensity': 1.1, 'heatmap-opacity': 0,
          'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(147,197,253,0)', .2, '#93C5FD', .45, '#2563EB', .7, '#D97706', 1, '#DC2626'] } },
        { id: 'zona-3d', type: 'fill-extrusion', source: 'zona', paint: { 'fill-extrusion-color': ['get', 'warna'], 'fill-extrusion-height': ['*', ['get', 'h'], ['coalesce', ['feature-state', 's'], 0]], 'fill-extrusion-base': ['*', ['get', 'dasar'], ['coalesce', ['feature-state', 's'], 0]], 'fill-extrusion-opacity': .62 } },
        { id: 'bangunan', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 14.5,
          paint: { 'fill-extrusion-color': '#E7DCCB', 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 7], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': 0, 'fill-extrusion-opacity-transition': { duration: 900 } } },
        ...[0, 1].flatMap(n => [
          { id: `rute${n}-alas`, type: 'line', source: `rute${n}`, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': 9, 'line-gradient': 'rgba(255,255,255,0)' } },
          { id: `rute${n}`, type: 'line', source: `rute${n}`, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': 5, 'line-gradient': 'rgba(0,0,0,0)' } }]),
        { id: 'titik', type: 'circle', source: 'titik', paint: { 'circle-color': ['get', 'c'], 'circle-opacity': ['get', 'o'], 'circle-radius': ['*', ['get', 'r'], ['coalesce', ['feature-state', 's'], 0]], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5, 'circle-stroke-opacity': 0 } },
        { id: 'menara', type: 'fill-extrusion', source: 'menara', paint: { 'fill-extrusion-color': ['get', 'c'], 'fill-extrusion-height': ['*', ['get', 'h'], ['coalesce', ['feature-state', 's'], 0]], 'fill-extrusion-opacity': .9 } },
      ] },
  });
  map.addControl(new gl.NavigationControl({ visualizePitch: true }), 'top-left');
  map.addControl(new gl.AttributionControl({ compact: true, customAttribution: 'Peta dasar © Esri · Ketinggian: AWS Terrain Tiles · Bangunan © OpenStreetMap, OpenFreeMap' }), 'bottom-right');
  // petunjuk singkat: hilang setelah pengguna menyentuh peta
  const kotakPeta = map.getContainer().parentElement;
  let tunjuk = kotakPeta.querySelector('.st-petunjuk');
  if (!tunjuk) { tunjuk = document.createElement('div'); tunjuk.className = 'st-petunjuk'; kotakPeta.appendChild(tunjuk); }
  tunjuk.textContent = innerWidth < 900 ? 'Ketuk titik, pin, atau label untuk info' : 'Klik titik, pin, atau label untuk info · klik kanan + seret untuk memutar';
  const sembunyiTunjuk = () => tunjuk.classList.add('hilang');
  ['mousedown', 'touchstart'].forEach(ev => kotakPeta.addEventListener(ev, sembunyiTunjuk, { once: true, passive: true }));
  let gagal = false;
  map.on('error', (e) => { console.warn('peta 3D:', e.error && e.error.message); if (!map.loaded() && !gagal && /webgl|context/i.test(String(e.error && e.error.message))) { gagal = true; onGagal && onGagal(); } });

  let siap = false, mau = -1, aktif = -1, token = 0, baseAktif = null, penanda = [], putarJalan = false;
  map.on('load', () => { siap = true; if (innerWidth < 900) map.getContainer().querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'); setTimeout(() => { if (mau >= 0) { const i = mau; mau = -1; ke(i); } }, 0); });
  // ukuran peta diatur sendiri, hanya saat halaman Cerita tampil (mencegah gambar ulang saat halaman tersembunyi)
  const ukur = () => { const c = map.getContainer(), k = map.getCanvas(); if (c.clientWidth && c.clientHeight && (c.clientWidth !== k.clientWidth || c.clientHeight !== k.clientHeight)) map.resize(); };
  let ukurT = 0; addEventListener('resize', () => { clearTimeout(ukurT); ukurT = setTimeout(ukur, 150); });

  // animasi satu angka 0→1, berhenti sendiri jika bab berganti
  const tween = (ms, tiap, tok, akhir) => {
    const t0 = performance.now();
    let lalu = 0;
    const f = (now) => { if (tok !== token) return; const x = Math.min(1, (now - t0) / ms); if (x >= 1 || now - lalu >= 24) { lalu = now; tiap(x); } if (x < 1) requestAnimationFrame(f); else akhir && akhir(); };
    requestAnimationFrame(f);
  };
  const halusIO = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

  // ---- isi yang tumbuh: semua bergantung pada satu nilai t (0 → 1,6) ----
  // hanya lapisan yang sedang berisi yang diperbarui tiap bingkai (lebih ringan, peta tidak tersendat)
  let lapisIsi = new Set(['titik', 'menara', 'zona', 'panas']);
  const TV = { validate: false };
  const klem = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
  const pantul = (u) => u <= 0 ? 0 : u < .6 ? 1.25 * u / .6 : u < 1 ? 1.25 - .25 * (u - .6) / .4 : 1;   // sedikit memantul
  let fitur = { titik: [], menara: [], zona: [] }; const skalaLalu = new Map();
  const aturSkala = (src, id, v) => { const k = src + id; v = Math.round(v * 200) / 200; if (skalaLalu.get(k) === v) return; skalaLalu.set(k, v); map.setFeatureState({ source: src, id }, { s: v }); };
  const setIsi = (src, fc) => { fitur[src] = fc.features || []; map.getSource(src).setData(fc); };
  const tumbuh = (t) => {
    if (lapisIsi.has('titik')) {
      fitur.titik.forEach(f => aturSkala('titik', f.properties.id, pantul((t - f.properties.d * .6) / .4)));
      map.setPaintProperty('titik', 'circle-stroke-opacity', Math.max(0, Math.min(1, t * 2)), TV);
    }
    if (lapisIsi.has('menara')) fitur.menara.forEach(f => aturSkala('menara', f.properties.id, klem((t - f.properties.d * .5) / .9)));
    if (lapisIsi.has('zona')) fitur.zona.forEach(f => aturSkala('zona', f.properties.menit, klem((t - f.properties.tunda) / .8)));
    if (lapisIsi.has('panas')) map.setPaintProperty('panas', 'heatmap-opacity', Math.max(0, Math.min(.85, t * .7)), TV);
  };
  const gambarRute = (n, warna, x) => {
    const g = (c) => x <= 0 ? 'rgba(0,0,0,0)' : x >= 1 ? c : ['step', ['line-progress'], c, x, 'rgba(0,0,0,0)'];
    map.setPaintProperty(`rute${n}`, 'line-gradient', g(warna));
    map.setPaintProperty(`rute${n}-alas`, 'line-gradient', g('rgba(255,255,255,.95)'));
  };

  function petaDasar(nama, medan) {
    if (baseAktif !== nama) {
      const lama = baseAktif; baseAktif = nama;
      map.setLayoutProperty('b-' + nama, 'visibility', 'visible'); map.setPaintProperty('b-' + nama, 'raster-opacity', 1);
      if (lama) { map.setPaintProperty('b-' + lama, 'raster-opacity', 0); setTimeout(() => { if (baseAktif !== lama) map.setLayoutProperty('b-' + lama, 'visibility', 'none'); }, 1000); }
    }
    map.setLayoutProperty('bangunan', 'visibility', medan ? 'none' : 'visible');   // tidak digambar sama sekali saat bab bukit
    map.setPaintProperty('bangunan', 'fill-extrusion-opacity', medan ? 0 : nama === 'satelit' ? .55 : .85);   // bab bukit: gedung disembunyikan agar bentuk bukit terlihat
    map.setLayoutProperty('bayang-bukit', 'visibility', medan ? 'visible' : 'none');
  }
  // bukit timbul pelan-pelan (dan rata kembali saat bab lain)
  let medanNow = 0;
  function aturMedan(target, tok) {
    const awal = medanNow; if (awal === target) return;
    // diatur sekali sebelum kamera meluncur (mengubahnya tiap bingkai menghentikan luncuran kamera)
    medanNow = target; map.setTerrain(target ? { source: 'dem', exaggeration: target } : null);
  }

  function kamera(a) {
    const c = a.kamera; let pusat, zoom;
    if (c.batas) {
      const b = c.batas.reduce((bb, xy) => bb.extend(xy), new gl.LngLatBounds(c.batas[0], c.batas[0]));
      // jarak tepi menyesuaikan ukuran peta (jendela kecil tidak membuat kamera gagal)
      const kv = map.getCanvas(), H = kv.clientHeight || 300, W = kv.clientWidth || 300;
      const cam = map.cameraForBounds(b, { padding: { top: Math.min(70, H * .18), bottom: Math.min(80, H * .2), left: Math.min(50, W * .1), right: Math.min(50, W * .1) }, bearing: c.bearing, maxZoom: 16.5 });
      pusat = cam ? cam.center : b.getCenter(); zoom = (cam ? cam.zoom : 14.5) - (c.mundur || 0);
    } else { pusat = c.pusat; zoom = c.zoom; }
    const opsi = { center: pusat, zoom, pitch: c.pitch, bearing: c.bearing, offset: [0, c.turun ? Math.round(map.getCanvas().clientHeight * .2) : 0] };
    if (DIAM()) map.jumpTo(opsi); else map.flyTo({ ...opsi, duration: 2600, curve: 1.5, essential: true, easing: halusIO });
  }

  function bersihkan(tok) {
    penanda.forEach(m => { m.getElement().classList.add('ml-keluar'); setTimeout(() => m.remove(), 350); }); penanda = [];
    const awal = 1;
    if (DIAM()) return tumbuh(0);
    tween(320, (x) => tumbuh(Math.max(0, 1.6 * (awal - x))), tok);
    [0, 1].forEach(n => gambarRute(n, '#000', 0));
  }

  function isi(a, tok) {
    ['titik', 'menara', 'zona'].forEach(src => map.removeFeatureState({ source: src })); skalaLalu.clear();
    lapisIsi = new Set([(a.titik || []).length && 'titik', a.menara && 'menara', a.zona && 'zona', a.panas && 'panas'].filter(Boolean));
    // jarak ke tengah layar (0..1) menentukan urutan tumbuh: dari tengah ke tepi
    const tengah = map.project(map.getCenter()), maks = Math.hypot(map.getCanvas().clientWidth, map.getCanvas().clientHeight) / 2 || 1;
    const dist = (xy) => Math.min(1, map.project(xy).dist(tengah) / maks);
    setIsi('titik', { type: 'FeatureCollection', features: (a.titik || []).map(o => ({ type: 'Feature', geometry: { type: 'Point', coordinates: XY(o.p) }, properties: { id: o.p.id, c: o.c, r: o.r, o: o.o, d: dist(XY(o.p)) } })) });
    map.getSource('panas').setData(a.panas ? { type: 'FeatureCollection', features: KOSP().map(p => ({ type: 'Feature', geometry: { type: 'Point', coordinates: XY(p) }, properties: {} })) } : KOSONG);
    // menara harga: kotak ±11 m, tinggi 100 m per Rp1 juta
    const kotak = ([x, y], s) => { const dx = s / (111320 * Math.cos(y * Math.PI / 180)), dy = s / 110540; return [[[x - dx, y - dy], [x + dx, y - dy], [x + dx, y + dy], [x - dx, y + dy], [x - dx, y - dy]]]; };
    setIsi('menara', a.menara ? { type: 'FeatureCollection', features: KOSP().filter(adaHarga).map(p => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: kotak(XY(p), 11) }, properties: { id: p.id, c: kat(p.harga_bulan).warna, h: p.harga_bulan / 10000, d: dist(XY(p)) } })) } : KOSONG);
    // zona jalan kaki: 15 menit paling bawah & lebar, 5 menit paling tinggi — seperti kue bertingkat
    const lapis = { 15: { h: 14, warna: '#93B4F5', tunda: 0 }, 10: { h: 30, warna: '#5B8DEF', tunda: .25 }, 5: { h: 48, warna: '#2563EB', tunda: .5 } };
    setIsi('zona', a.zona ? { type: 'FeatureCollection', features: ZONA.filter(z => z.properties.fakultas === a.zona).map(z => ({ ...z, properties: { ...z.properties, h: lapis[z.properties.menit].h, dasar: 0, warna: lapis[z.properties.menit].warna, tunda: lapis[z.properties.menit].tunda } })) } : KOSONG);
    const rute = a.rute || [];
    [0, 1].forEach(n => {
      const r = rute[n], pts = r && (RUTE[r.p.id] || {})[r.fak];
      map.getSource(`rute${n}`).setData(pts ? { type: 'Feature', geometry: { type: 'LineString', coordinates: pts.map(t => [t[0], t[1]]) }, properties: {} } : KOSONG);
      gambarRute(n, r ? r.c : '#000', 0);
    });
    // label fakultas & pin peringkat (penanda HTML)
    (a.label || []).forEach((l, j) => {
      const el = document.createElement('div'); el.className = 'ml-lbl'; el.style.setProperty('--tunda', (300 + j * 40) + 'ms');
      el.innerHTML = `<button type="button" class="fak-label ${l.kuat ? 'aktif' : ''}" title="${esc(fakNama(l.k))}">${esc(l.k)}</button>`;
      el.firstChild.onclick = (e) => { e.stopPropagation(); popupFak(l.k); };
      penanda.push(new gl.Marker({ element: el }).setLngLat(fakXY(l.k)).addTo(map));
    });
    (a.pin || []).forEach((p, j) => {
      const el = document.createElement('div'); el.className = 'ml-lbl ml-pin'; el.style.setProperty('--tunda', (700 + j * 160) + 'ms');
      el.innerHTML = `<button type="button" class="pin-rank ${j ? '' : 'satu'}" aria-label="Peringkat ${j + 1}: ${esc(p.nama)}">${j + 1}</button>`;
      el.firstChild.onclick = (e) => { e.stopPropagation(); popupKos(p.id); };
      penanda.push(new gl.Marker({ element: el }).setLngLat(XY(p)).addTo(map));
    });
    // kartu foto kos berdiri di atas lokasinya
    (a.fotoPeta || []).forEach((f, j) => {
      const el = document.createElement('div'); el.className = 'ml-foto'; el.style.setProperty('--tunda', (900 + j * 220) + 'ms');
      el.innerHTML = `<button type="button" class="ml-foto-kartu" aria-label="Lihat foto ${esc(f.p.nama)}"><img src="${esc(f.src)}" alt="" referrerpolicy="no-referrer"><span>${esc(f.label)}</span></button><i></i>`;
      el.querySelector('button').onclick = () => bukaFotoCerita(f.item);
      penanda.push(new gl.Marker({ element: el, anchor: 'bottom' }).setLngLat(XY(f.p)).addTo(map));
    });
    if (DIAM()) { tumbuh(1.6); rute.forEach((r, n) => gambarRute(n, r.c, 1)); return; }
    tween(1700, (x) => tumbuh(x * 1.6), tok);
    rute.forEach((r, n) => setTimeout(() => tok === token && tween(1700, (x) => gambarRute(n, r.c, halusIO(x)), tok), 350 + n * 450));
    if (a.putar) mulaiPutar(tok);
  }

  // ---- klik peta: titik kos, menara harga, pin peringkat, label fakultas ----
  let popup = null;
  const tutupPopup = () => { if (popup) { popup.remove(); popup = null; } };
  const bukaPopup = (xy, html) => {
    tutupPopup(); putarJalan = false;
    popup = new gl.Popup({ offset: 14, maxWidth: '270px', className: 'ml-popup', focusAfterOpen: false }).setLngLat(xy).setHTML(html).addTo(map);
    const el = popup.getElement();
    // geser peta sedikit bila jendela info terpotong tepi peta (penting di layar HP)
    requestAnimationFrame(() => {
      const r = el.getBoundingClientRect(), k = map.getContainer().getBoundingClientRect(), j = 12;
      const dy = r.bottom > k.bottom - j ? r.bottom - k.bottom + j : r.top < k.top + j ? r.top - k.top - j : 0;
      const dx = r.right > k.right - j ? r.right - k.right + j : r.left < k.left + j ? r.left - k.left - j : 0;
      if (dx || dy) map.panBy([dx, dy], { duration: DIAM() ? 0 : 450 });
    });
    el.querySelectorAll('[data-kos-peta]').forEach(b => b.onclick = () => bukaDiPeta(b.dataset.kosPeta));
    el.querySelectorAll('[data-kos-foto]').forEach(b => b.onclick = () => { const q = P(b.dataset.kosFoto).properties; bukaFotoCerita(fotoKos(q, q.nama)); });
  };
  const popupKos = (id) => { const f = P(id); if (f) bukaPopup(f.geometry.coordinates, kartuKosCerita(f.properties)); };
  ['titik', 'menara'].forEach(l => {
    map.on('click', l, (e) => { const f = e.features && e.features[0]; if (f && f.properties.id) popupKos(f.properties.id); });
    map.on('mouseenter', l, () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', l, () => { map.getCanvas().style.cursor = ''; });
  });
  const popupFak = (kode) => {
    const n15 = KOSP().filter(p => p.ke_fakultas[kode] && p.ke_fakultas[kode].jalan_menit <= 15).length;
    bukaPopup(fakXY(kode), `<div class="mlp"><span class="mlp-eyebrow">${esc(kode)}</span><b>${esc(fakNama(kode))}</b><p>${n15} kos dalam 15 menit jalan kaki</p><div class="mlp-aksi"><button type="button" data-fak-peta="${esc(kode)}">Lihat kos terdekat</button></div></div>`);
    const b = popup.getElement().querySelector('[data-fak-peta]'); if (b) b.onclick = () => { state.fakultas = kode; state.waktuMaks = 15; perluSinkronUI = true; location.hash = '#/peta'; };
  };

  // penutup: kamera mengitari kampus pelan sampai pengguna menyentuh peta
  function mulaiPutar(tok) {
    if (DIAM()) return; putarJalan = true;
    const langkah = () => { if (!putarJalan || tok !== token) return; map.easeTo({ bearing: map.getBearing() + 40, duration: 12000, easing: (x) => x, essential: true }); map.once('moveend', () => putarJalan && tok === token && langkah()); };
    langkah();
  }
  ['mousedown', 'touchstart', 'wheel'].forEach(ev => map.getCanvasContainer().addEventListener(ev, () => { putarJalan = false; }, { passive: true }));

  function ke(i) {
    if (!siap) { mau = i; return; }
    ukur();
    const a = ADEGAN[i]; if (!a) return;
    aktif = i; const tok = ++token; putarJalan = false;
    stLegenda(a.legenda); tutupPopup();
    bersihkan(tok);
    petaDasar(a.base, a.medan);
    aturMedan(a.medan || 0, tok);
    setTimeout(() => {
      if (tok !== token) return;
      let sudah = false;
      const masuk = () => { if (sudah || tok !== token) return; sudah = true; isi(a, tok); };
      map.once('moveend', () => setTimeout(masuk, 80));
      kamera(a);
      setTimeout(masuk, DIAM() ? 0 : 3200);
    }, DIAM() ? 0 : 330);
  }
  return { ke, map };
}

// ---- foto per bab cerita ----
// Foto kos: dari halaman publik Mamikos (pemilik iklan). Foto kampus: Wikimedia Commons, berlisensi CC BY / CC BY-SA.
// Semua dimuat langsung dari sumbernya (tidak disalin), lengkap dengan nama pemotret & lisensi.
const WMC = 'https://commons.wikimedia.org/wiki/File:';
const FOTO_KAMPUS = {
  diponegoro: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4a/Patung_Pangeran_Diponegoro.jpg/960px-Patung_Pangeran_Diponegoro.jpg', ket: 'Patung Pangeran Diponegoro di depan Widya Puraya', kredit: 'Jihanputriazz · CC BY-SA 4.0 · Wikimedia Commons', link: WMC + 'Patung_Pangeran_Diponegoro.jpg' },
  masjid: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/Masjid_kampus_universitas_diponegoro.jpg/960px-Masjid_kampus_universitas_diponegoro.jpg', ket: 'Masjid Kampus Undip Tembalang', kredit: 'Nitecloud14 · CC BY-SA 4.0 · Wikimedia Commons', link: WMC + 'Masjid_kampus_universitas_diponegoro.jpg' },
  manajemen: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Gedung_Manajemen_UNDIP.jpg/960px-Gedung_Manajemen_UNDIP.jpg', ket: 'Gedung Manajemen Undip', kredit: 'Fainerezk · CC BY-SA 4.0 · Wikimedia Commons', link: WMC + 'Gedung_Manajemen_UNDIP.jpg' },
  canyon: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/Brown_Canyon_1.jpg/960px-Brown_Canyon_1.jpg', ket: 'Brown Canyon, perbukitan di Kecamatan Tembalang', kredit: 'Raynald Santika · CC BY-SA 4.0 · Wikimedia Commons', link: WMC + 'Brown_Canyon_1.jpg' },
  fk: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Fakultas_Kedokteran_Universitas_Diponegoro.jpg/960px-Fakultas_Kedokteran_Universitas_Diponegoro.jpg', ket: 'Fakultas Kedokteran Undip', kredit: 'Masard · CC BY-SA 4.0 · Wikimedia Commons', link: WMC + 'Fakultas_Kedokteran_Universitas_Diponegoro.jpg' },
  fib: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Halaman_FIB_UNDIP_-_panoramio.jpg/960px-Halaman_FIB_UNDIP_-_panoramio.jpg', ket: 'Halaman Fakultas Ilmu Budaya Undip', kredit: 'wowo_s · CC BY 3.0 · Wikimedia Commons', link: WMC + 'Halaman_FIB_UNDIP_-_panoramio.jpg' },
  sungai: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Aliran_Sungai_UNDIP.jpg/960px-Aliran_Sungai_UNDIP.jpg', ket: 'Aliran sungai di dalam kampus Undip', kredit: 'Usnyus · CC BY 4.0 · Wikimedia Commons', link: WMC + 'Aliran_Sungai_UNDIP.jpg' },
  halte: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/Halte_RSND_Semarang.jpg/960px-Halte_RSND_Semarang.jpg', ket: 'Halte RSND, ujung koridor 6 Trans Semarang', kredit: 'Yesaya David Liem · CC BY-SA 4.0 · Wikimedia Commons', link: WMC + 'Halte_RSND_Semarang.jpg' },
};
const adaFoto = (p) => p && p.foto && p.foto.length;
const fotoKos = (p, ket) => ({ src: p.foto[0].besar || p.foto[0].kecil, ket, kredit: 'Mamikos (pemilik iklan)', link: p.url_sumber, kos: p });

function kartuKosCerita(p) {
  const fk = fakTerdekat(p);
  return `<div class="mlp">${adaFoto(p) ? `<button type="button" class="mlp-foto" data-kos-foto="${esc(p.id)}" aria-label="Perbesar foto"><img src="${esc(p.foto[0].kecil)}" alt="" referrerpolicy="no-referrer"></button>` : ''}
    <span class="mlp-eyebrow">${esc(p.tipe || 'Kos')}${adaHarga(p) ? ` · <i style="background:${kat(p.harga_bulan).warna}"></i>${esc(kat(p.harga_bulan).nama)}` : ''}</span>
    <b>${esc(p.nama)}</b>
    <p>${adaHarga(p) ? `<strong>${rpPendek(p.harga_bulan)}</strong>/bulan` : 'Harga belum ada'}${ratingG(p) ? ` · ★ ${String(p.gmaps.rating).replace('.', ',')} (${p.gmaps.ulasan})` : ''}<br>${angka(fk[1].jalan_menit, 1)}′ jalan kaki ke ${esc(fk[0])}</p>
    <div class="mlp-aksi"><button type="button" data-kos-peta="${esc(p.id)}">Buka detail di peta</button></div></div>`;
}
function fotoCerita(F) {
  const semua = KOSP().filter(adaFoto);
  const t0 = F.perFak[0].kode;
  const rapat = semua.filter(p => p.ke_fakultas[t0].jalan_menit <= 10).sort((a, b) => a.ke_fakultas[t0].jalan_menit - b.ke_fakultas[t0].jalan_menit).slice(0, 3);
  const dekat = semua.filter(p => adaHarga(p) && fakTerdekat(p)[1].jalan_menit <= 15).sort((a, b) => a.harga_bulan - b.harga_bulan);
  const murah = dekat[0], mahal = dekat[dekat.length - 1];
  const ketHarga = (p) => `${kat(p.harga_bulan).nama} · ${rpPendek(p.harga_bulan)}/bulan · ${angka(fakTerdekat(p)[1].jalan_menit)}′ ke ${fakTerdekat(p)[0]}`;
  const topF = F.topRating.filter(adaFoto).slice(0, 3);
  const galeri = [
    [FOTO_KAMPUS.diponegoro, FOTO_KAMPUS.masjid, FOTO_KAMPUS.manajemen],
    [FOTO_KAMPUS.canyon, ...[[F.datar.p, 'Rute lebih datar'], [F.tanjak.p, 'Rute lebih menanjak']].filter(([p]) => adaFoto(p)).map(([p, t]) => fotoKos(p, `${t} · ${p.nama}`))],
    rapat.map(p => fotoKos(p, `${angka(p.ke_fakultas[t0].jalan_menit)}′ ke ${t0} · ${p.nama}`)),
    [murah, mahal].filter(Boolean).map(p => fotoKos(p, `${p.nama} · ${ketHarga(p)}`)),
    [FOTO_KAMPUS.fk, ...(adaFoto(F.murahFK) ? [fotoKos(F.murahFK, `${F.murahFK.nama} · ${rpPendek(F.murahFK.harga_bulan)}/bulan · ${angka(F.murahFK.ke_fakultas.FK.jalan_menit, 1)}′ ke FK`)] : [])],
    topF.map(p => fotoKos(p, `#${F.topRating.indexOf(p) + 1} ${p.nama} · ★ ${String(p.gmaps.rating).replace('.', ',')}`)),
    [FOTO_KAMPUS.fib, FOTO_KAMPUS.sungai, FOTO_KAMPUS.halte],
  ];
  // kartu foto yang berdiri di atas peta 3D, tepat di lokasi kosnya
  const kartu = (p, label) => adaFoto(p) ? [{ p, label, src: p.foto[0].kecil, item: fotoKos(p, `${label} · ${p.nama}`) }] : [];
  const peta = [[],
    [...kartu(F.datar.p, 'Lebih datar'), ...kartu(F.tanjak.p, 'Lebih menanjak')],
    [],
    [...(murah ? kartu(murah, rpPendek(murah.harga_bulan)) : []), ...(mahal ? kartu(mahal, rpPendek(mahal.harga_bulan)) : [])],
    kartu(F.murahFK, rpPendek(F.murahFK ? F.murahFK.harga_bulan : 0)),
    topF.length ? kartu(F.topRating[0], '★ ' + String(F.topRating[0].gmaps.rating).replace('.', ',')) : [],
    []];
  return { galeri, peta };
}
const galeriHTML = (daftar, bab) => !daftar || !daftar.length ? '' :
  `<div class="st-galeri n${daftar.length}">${daftar.map((f, j) => `<figure><button type="button" class="st-foto" data-bab="${bab}" data-j="${j}" aria-label="Perbesar foto: ${esc(f.ket)}"><img src="${esc(f.src)}" alt="${esc(f.ket)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.closest('figure').remove()"></button><figcaption>${esc(f.ket)}<small>Foto: ${esc(f.kredit)}</small></figcaption></figure>`).join('')}</div>`;

// lihat foto lebih besar, lengkap dengan sumbernya
function bukaFotoCerita(f) {
  let box = $('stLihat');
  if (!box) {
    box = document.createElement('div'); box.id = 'stLihat'; box.className = 'st-lihat'; box.hidden = true;
    box.innerHTML = '<figure><img alt="" referrerpolicy="no-referrer"><figcaption></figcaption></figure><button type="button" class="st-lihat-tutup" aria-label="Tutup">×</button>';
    document.body.appendChild(box);
    const tutup = () => { box.classList.remove('buka'); setTimeout(() => { box.hidden = true; }, 250); };
    box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.st-lihat-tutup')) tutup(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) tutup(); });
  }
  box.querySelector('img').src = f.src; box.querySelector('img').alt = f.ket;
  box.querySelector('figcaption').innerHTML = `<b>${esc(f.ket)}</b><span>Foto: ${esc(f.kredit)} · <a href="${esc(f.link)}" target="_blank" rel="noopener">Lihat sumber ↗</a>${f.kos ? ` · <a href="#/peta" data-buka-kos="${esc(f.kos.id)}">Buka di peta</a>` : ''}</span>`;
  const bk = box.querySelector('[data-buka-kos]'); if (bk) bk.onclick = (e) => { e.preventDefault(); box.hidden = true; box.classList.remove('buka'); bukaDiPeta(bk.dataset.bukaKos); };
  box.hidden = false; requestAnimationFrame(() => box.classList.add('buka'));
}

let st3D = null;
function buatCerita() {
  const F = faktaCerita(), BAB = babCerita(F), FOTO = fotoCerita(F);
  $('stMeta').innerHTML = [[F.nKos, 'kos dipetakan'], [F.nFak, 'tujuan kuliah'], [F.nRating, 'kos ber-rating'], [F.nFoto, 'kos berfoto']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  $('stBab').innerHTML = BAB.map((b, i) => `<section class="bab" data-i="${i}"><div class="bab-card"><span class="bab-no">${String(i + 1).padStart(2, '0')}</span><span class="eyebrow">${b.label}</span><h2>${b.judul}</h2>${b.teks}${galeriHTML(FOTO.galeri[i], i)}</div></section>`).join('');
  $$('#stBab .st-foto').forEach(b => b.onclick = () => bukaFotoCerita(FOTO.galeri[+b.dataset.bab][+b.dataset.j]));
  $('stProfil').innerHTML = pilihProfil(F).map(kartuProfil).join('');
  $$('#stProfil [data-lihat]').forEach(b => b.onclick = () => bukaDiPeta(b.dataset.lihat));
  $('stMulai').onclick = (e) => { e.preventDefault(); $('stBab').scrollIntoView({ behavior: 'smooth' }); };

  // latar hero: citra satelit Tembalang yang bergerak pelan
  const hero = L.map('stHeroMap', { zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false }).setView([-7.0515, 110.4395], 16);
  L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 }).addTo(hero);

  const leafletCerita = () => {
  if (stMap) return;
  st3D = null; $('stMap').innerHTML = ''; $('stMap').classList.remove('ml3d');
  stMap = L.map('stMap', { zoomControl: true, scrollWheelZoom: false, attributionControl: true }).setView([-7.0525, 110.4395], 15);
  stMap.attributionControl.setPrefix(false);
  stBase = {
    jalan: L.tileLayer(ESRI + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 18, attribution: 'Peta dasar © Esri' }),
    abu: L.tileLayer(ESRI + 'Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 16, attribution: 'Peta dasar © Esri' }),
    topo: L.tileLayer(ESRI + 'World_Topo_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 18, attribution: 'Peta dasar © Esri' }),
    satelit: L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Citra © Esri, Maxar' }),
  };
  Object.values(stBase).forEach(l => L.setOptions(l, { updateWhenZooming: false, keepBuffer: 4 }));
  stLyr = null;
  };
  const aktifkan = (i) => {
    if (i === stBab) return; stBab = i;
    $$('#stBab .bab').forEach(b => b.classList.toggle('aktif', +b.dataset.i === i));
    const cap = $('stCap');
    cap.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b> ${esc(BAB[i].judul)}`;
    cap.classList.remove('ganti'); void cap.offsetWidth; cap.classList.add('ganti');
    $('stProg').style.width = ((i + 1) / BAB.length * 100) + '%';
    if (st3D) st3D.ke(i); else if (stMap) stGanti(BAB[i].peta);
  };
  stUlang = () => { const i = Math.max(stBab, 0); stBab = -1; aktifkan(i); };
  stKeBab = (i) => { stBab = -1; aktifkan(i); };
  // bab aktif = bab yang sedang berada di tengah layar
  const babEl = $$('#stBab .bab');
  const cekBab = () => {
    if (!document.querySelector('.page[data-page="cerita"].active')) return;
    const tengah = innerHeight * .5;
    const b = babEl.find(el => { const r = el.getBoundingClientRect(); return r.top <= tengah && r.bottom >= tengah; });
    if (b) aktifkan(+b.dataset.i);
  };
  let jadwal = 0;
  addEventListener('scroll', () => { if (!jadwal) jadwal = requestAnimationFrame(() => { jadwal = 0; cekBab(); }); }, { passive: true });
  // peta 3D bila browser mendukung WebGL; jika gagal dimuat, kembali ke peta Leaflet
  const pakaiLeaflet = () => { leafletCerita(); stUlang(); };
  if (bisaWebGL()) {
    $('stMap').classList.add('ml3d');
    muatMapLibre().then(() => {
      try { st3D = buatPeta3D(adeganCerita(F).map((a, i) => ({ ...a, fotoPeta: FOTO.peta[i] || [] })), pakaiLeaflet); st3D.ke(Math.max(stBab, 0)); }
      catch (e) { console.warn('Peta 3D tidak bisa dibuat, memakai peta 2D.', e); pakaiLeaflet(); }
    }).catch(pakaiLeaflet);
  } else leafletCerita();
  aktifkan(0);
}

/* =========================================================
   6. HALAMAN PANDUAN & TENTANG
   ========================================================= */
const PANDUAN = [
  { kat: 'Pakai WebGIS', ico: 'map', durasi: 2, judul: 'Cara cepat cari kos (3 langkah)', ring: 'Pilih fakultas → saring → buka detail.',
    isi: '<ol><li>Buka menu <b>Peta Interaktif</b>. Di kotak <b>Fakultas tujuan</b>, pilih fakultasmu.</li><li>Di tab <b>Filter</b>, klik kategori harga yang sesuai uangmu (Hemat, Menengah, dst.), lalu pilih tipe kos dan berapa menit jalan kaki yang masih kamu sanggupi.</li><li>Klik titik kos di peta (atau buka tab <b>Daftar</b>). Panel di kanan akan menampilkan rute, tanjakan, harga, fasilitas, dan tombol ke sumber aslinya.</li></ol><p>Bingung mau mulai dari mana? Coba menu <b>Cari Kos Ideal</b>: cukup atur apa yang penting buatmu, 5 kos terbaik langsung muncul.</p>' },
  { kat: 'Pakai WebGIS', ico: 'target', durasi: 2, judul: 'Cari Kos Ideal: kos paling cocok untukmu', ring: 'Atur prioritas, website yang menghitung.',
    isi: '<ol><li>Klik salah satu tombol cepat: <b>Seimbang</b>, <b>Paling hemat</b>, <b>Anti-capek</b> (dekat & tidak menanjak), atau <b>Nyaman</b>.</li><li>Pilih fakultas, geser budget maksimal, dan centang fasilitas yang <b>wajib</b> ada.</li><li>Geser bobot: 0 = tidak penting, 5 = paling penting.</li></ol><p>Setiap kos lalu diberi <b>skor 0–100</b>. Batang warna-warni di bawah nama kos menunjukkan dari mana skor itu datang, misalnya biru = karena dekat, hijau = karena murah.</p>' },
  { kat: 'Pakai WebGIS', ico: 'walk', durasi: 1, judul: 'Arti area biru di peta', ring: 'Kenapa bentuknya tidak bulat?',
    isi: '<p>Area biru adalah tempat yang bisa kamu capai dengan <b>jalan kaki</b> dari fakultas dalam waktu tertentu:</p><ul><li>Biru paling gelap = sampai 5 menit</li><li>Biru sedang = sampai 10 menit</li><li>Biru paling muda = sampai 15 menit</li></ul><p>Bentuknya tidak bulat karena dihitung <b>mengikuti jalan yang benar-benar ada</b>, bukan ditarik lurus seperti penggaris. Kalau jalannya memutar atau menanjak, area itu jadi lebih "jauh".</p>' },
  { kat: 'Pakai WebGIS', ico: 'mountain', durasi: 2, judul: 'Membaca grafik tanjakan', ring: 'Tembalang berbukit: 1 km bisa terasa jauh.',
    isi: '<p>Grafik di panel detail kos menunjukkan naik-turunnya jalan dari kos (kiri) sampai fakultas (kanan). Garis naik = jalan menanjak.</p><p><b>Tips:</b> gerakkan kursor (atau geser jari di HP) di atas grafik. Titik merah di peta akan menunjukkan posisi itu di rute, jadi kamu tahu tanjakannya ada di jalan yang mana.</p><ul><li><b>Datar</b>: total naik kurang dari 10 m</li><li><b>Sedikit menanjak</b>: 10–25 m</li><li><b>Lumayan menanjak</b>: 25–45 m (kira-kira seperti naik tangga 8–15 lantai)</li><li><b>Menanjak berat</b>: lebih dari 45 m</li></ul><p>Waktu jalan kaki di website ini sudah lebih lama untuk rute yang menanjak.</p>' },
  { kat: 'Pakai WebGIS', ico: 'ruler', durasi: 2, judul: 'Alat ukur di atas peta', ring: 'Jarak, Buffer, dan Koordinat.',
    isi: '<ul><li><b>Jarak</b>: klik beberapa titik di peta untuk mengukur jarak lurus. Klik dua kali untuk selesai.</li><li><b>Buffer</b>: buat lingkaran dengan radius tertentu (200–1000 m), lalu klik tempat mana pun. Website menghitung berapa kos dan fasilitas yang ada di dalam lingkaran itu.</li><li><b>Koordinat</b>: klik peta untuk melihat titik koordinatnya, lalu salin.</li><li><b>Hapus</b>: membersihkan semua gambar ukur.</li></ul>' },
  { kat: 'Pakai WebGIS', ico: 'compare', durasi: 1, judul: 'Bandingkan 2–3 kos', ring: 'Lihat berdampingan, yang terbaik diberi warna hijau.',
    isi: '<p>Buka detail kos, lalu tekan <b>Bandingkan</b>. Ulangi untuk kos kedua (dan ketiga). Tekan tombol <b>Bandingkan</b> di kotak hitam di atas peta. Muncul tabel: kotak hijau = paling unggul di baris itu (paling murah, paling dekat, paling sedikit tanjakan, dst.).</p>' },
  { kat: 'Harga', ico: 'tag', durasi: 2, judul: 'Arti label "harga wajar"', ring: 'Murah atau mahal dibanding tetangganya?',
    isi: '<p>Harga satu kos dibandingkan dengan harga kos lain yang <b>mirip</b> (sama-sama pakai AC atau sama-sama tanpa AC) dalam jarak 1,5 km.</p><p>Dari kos-kos pembanding itu diambil <b>harga tengahnya</b>: kalau semua harga diurutkan dari termurah ke termahal, harga yang ada di urutan tengah. (Di statistik, harga tengah ini disebut <i>median</i>.)</p><ul><li><b>Di bawah rata-rata</b>: lebih murah dari 85% harga tengah</li><li><b>Wajar</b>: sekitar harga tengah (85–115%)</li><li><b>Di atas rata-rata</b>: lebih mahal dari 115% harga tengah</li></ul><p>"Di atas rata-rata" belum tentu jelek. Bisa jadi fasilitasnya memang lebih lengkap.</p>' },
  { kat: 'Harga', ico: 'wallet', durasi: 2, judul: 'Biaya yang sering terlupa', ring: 'Hitung total pengeluaran, bukan cuma sewa.',
    isi: '<ul><li>Cek apakah listrik, air, dan WiFi <b>sudah termasuk</b> harga (lihat baris "Termasuk harga" di detail kos).</li><li>Kos murah tapi jauh bisa butuh ongkos ojek setiap hari. Bandingkan dengan selisih harga sewanya.</li><li>Tanyakan uang jaminan (deposit) dan cara bayar: per bulan, per semester, atau per tahun.</li><li>Website ini memakai harga normal, bukan harga promo.</li></ul>' },
  { kat: 'Harga', ico: 'info', durasi: 1, judul: 'Kos abu-abu "Cek harga"', ring: 'Kenapa ada kos tanpa harga?',
    isi: '<p>Banyak kos di Tembalang tidak terdaftar di Mamikos (contoh: <b>Kost Putra Aston Duta</b> dekat FK). Kos seperti ini diambil dari direktori publik berisi titik Google Maps, jadi yang diketahui hanya <b>nama, alamat, dan lokasinya</b>.</p><p>Lokasinya tetap dianalisis (waktu jalan, tanjakan, fasilitas sekitar), tetapi harga dan fasilitas kamarnya harus ditanyakan langsung. Kos ini tidak ikut dinilai di menu Cari Kos Ideal karena harganya belum ada.</p>' },
  { kat: 'Survei', ico: 'check', durasi: 3, judul: 'Checklist saat survei kos', ring: 'Hal yang tidak bisa dilihat dari peta.',
    isi: '<ol><li>Datang pagi atau sore supaya tahu ramai-tidaknya jalan.</li><li>Cek air (deras atau tidak), sinyal HP, dan kecepatan WiFi.</li><li>Cek jendela, sirkulasi udara, dan apakah kamar lembap.</li><li>Tanyakan aturan tamu, jam malam, dan parkir kendaraan.</li><li>Lihat keamanan: pagar, kunci, CCTV, dan lampu jalan menuju kos.</li><li>Minta kesepakatan tertulis: harga, apa saja yang termasuk, dan uang jaminan.</li></ol>' },
  { kat: 'Survei', ico: 'moon', durasi: 1, judul: 'Jam malam & akses 24 jam', ring: 'Kenapa ada yang "tidak tercantum"?',
    isi: '<p>Kos bertanda <b>akses 24 jam</b> berarti sumbernya menulis begitu. Kalau sumber tidak menulis apa-apa, website ini menulis <b>"Tidak tercantum di sumber"</b>. Artinya <b>belum diketahui</b>, bukan berarti tidak ada jam malam. Tanyakan langsung saat survei.</p>' },
  { kat: 'Survei', ico: 'shield', durasi: 1, judul: 'Aman saat booking', ring: 'Hindari penipuan.',
    isi: '<ul><li>Jangan transfer uang muka sebelum melihat kamar atau yakin itu pemilik asli.</li><li>Pakai sistem pembayaran resmi aplikasi kalau ada.</li><li>Simpan bukti bayar dan perjanjian.</li><li>Harga yang jauh di bawah harga tengah di website ini patut dicurigai.</li></ul>' },
  { kat: 'Data', ico: 'book', durasi: 3, judul: 'Kamus istilah GIS di website ini', ring: 'Penjelasan singkat istilah yang mungkin asing.',
    isi: '<ul><li><b>WebGIS</b>: peta interaktif di website yang bisa dipakai untuk menganalisis lokasi.</li><li><b>Basemap / peta dasar</b>: gambar peta latar (jalan, satelit, topografi).</li><li><b>Layer</b>: lapisan data yang ditumpuk di atas peta, misalnya titik kos atau titik fasilitas.</li><li><b>Zona jangkauan (isochrone)</b>: area yang bisa dicapai dalam waktu tertentu.</li><li><b>Buffer</b>: lingkaran dengan jarak tertentu dari satu titik.</li><li><b>Klaster</b>: titik yang berdekatan digabung jadi satu bulatan berangka.</li><li><b>Heatmap</b>: warna yang menunjukkan di mana titik paling padat.</li><li><b>Median</b>: nilai tengah setelah data diurutkan. Tidak terpengaruh satu-dua harga yang ekstrem.</li><li><b>DEM</b>: data ketinggian permukaan bumi, dipakai untuk menghitung tanjakan.</li><li><b>Algoritma Dijkstra</b>: cara komputer mencari rute tercepat di jaringan jalan.</li><li><b>Fungsi Tobler</b>: rumus kecepatan jalan kaki. Makin curam jalannya, makin lambat jalannya.</li><li><b>SAW</b>: cara memberi skor dengan menjumlahkan nilai tiap kriteria yang sudah dikali bobot.</li><li><b>WGS 84 / EPSG:4326</b>: sistem koordinat lintang–bujur yang juga dipakai GPS di HP.</li></ul>' },
  { kat: 'Data', ico: 'layers', durasi: 2, judul: 'Dari mana datanya?', ring: 'Sumber dan tanggal pengambilan.',
    isi: '<ul><li><b>Kos lengkap</b> (harga & fasilitas): halaman publik Mamikos, diambil 15 Desember 2026.</li><li><b>Kos tambahan</b> (cek harga): direktori publik berisi titik Google Maps. Hanya nama, alamat, dan lokasi; nomor telepon tidak diambil.</li><li><b>Jalan, gedung fakultas, fasilitas</b>: OpenStreetMap.</li><li><b>Ketinggian</b>: Copernicus DEM 90 m.</li></ul><p>Detail lengkap ada di <a class="link" href="#/tentang">Metode &amp; Tentang</a> dan <a class="link" href="#/katalog">Katalog Data</a>.</p>' },
  { kat: 'Data', ico: 'info', durasi: 1, judul: 'Batasan data', ring: 'Supaya tidak salah membaca.',
    isi: '<ul><li>Harga dan kamar kosong bisa berubah. Selalu cek ulang di sumber.</li><li>Data fasilitas OpenStreetMap belum lengkap, jadi aslinya bisa lebih banyak.</li><li>Waktu motor adalah perkiraan, belum termasuk macet dan lampu merah.</li><li>Data ketinggian beresolusi 90 m, jadi tanjakan pendek yang curam bisa terlihat lebih landai.</li></ul>' },
];
function buatPanduan() {
  const kats = ['Semua', ...new Set(PANDUAN.map(p => p.kat))];
  let aktif = 'Semua', cari = '';
  $('pdKat').innerHTML = kats.map(k => `<button type="button" class="${k === aktif ? 'active' : ''}" data-k="${k}">${k}</button>`).join('');
  const gambar = () => {
    const isi = PANDUAN.filter(p => (aktif === 'Semua' || p.kat === aktif) && (!cari || (p.judul + p.ring + p.isi).toLowerCase().includes(cari)));
    $('pdGrid').innerHTML = isi.length ? isi.map(p => `<button type="button" class="guide-card" data-i="${PANDUAN.indexOf(p)}"><div class="guide-top"><span class="guide-ico">${ico(p.ico)}</span><span class="pill">${p.kat} · ${p.durasi} mnt</span></div><h4>${p.judul}</h4><p>${p.ring}</p><span class="link">Baca panduan →</span></button>`).join('') : '<div class="empty">Panduan tidak ditemukan.</div>';
    $$('#pdGrid .guide-card').forEach(c => c.addEventListener('click', () => { const p = PANDUAN[c.dataset.i]; bukaModal(`<span class="pill">${p.kat} · ${p.durasi} menit baca</span><h2 style="margin-top:10px">${p.judul}</h2><p class="muted">${p.ring}</p><div class="guide-body">${p.isi}</div>`); }));
  };
  $$('#pdKat button').forEach(b => b.addEventListener('click', () => { aktif = b.dataset.k; $$('#pdKat button').forEach(x => x.classList.toggle('active', x === b)); gambar(); }));
  $('pdCari').addEventListener('input', (e) => { cari = e.target.value.trim().toLowerCase(); gambar(); });
  gambar();
}

function buatTentang() {
  $('tgMetode').innerHTML = [
    ['Rute & waktu tempuh — algoritma Dijkstra', 'Jaringan jalan OSM diubah menjadi graf (43 ribu simpul). Dari tiap fakultas dicari jalur tercepat ke semua kos.'],
    ['Kecepatan jalan kaki — fungsi Tobler', 'v = 6 · e^(−3,5 · |kemiringan + 0,05|) km/jam. Di jalan datar ± 5 km/jam; makin curam makin lambat. Kemiringan dari DEM Copernicus 90 m.'],
    ['Waktu motor', 'Jarak lewat jalan ÷ kecepatan per kelas jalan (15–35 km/jam) + 1 menit parkir. Jalan setapak tidak dipakai.'],
    ['Zona jangkauan (isochrone)', 'Ruas jalan yang terjangkau dalam 5/10/15 menit diberi buffer ± 40 m lalu digabung menjadi poligon.'],
    ['Harga wajar', 'Rasio harga terhadap median kos sejenis (AC/non-AC) dalam radius 1,5 km; minimal 4 pembanding, jika kurang dipakai semua kos sejenis.'],
    ['Fasilitas sekitar', 'Jumlah titik fasilitas OSM per kategori dalam radius 400 m (± 5 menit jalan kaki) dari tiap kos.'],
    ['Cari Kos Ideal — SAW (Simple Additive Weighting)', 'Lima kriteria (waktu jalan, harga, tanjakan, fasilitas, rasio harga) dinormalisasi min–max ke 0–1, dikali bobot pengguna (0–5), lalu dijumlah menjadi skor 0–100.'],
    ['Profil tanjakan interaktif', 'Titik rute menyimpan jarak kumulatif dan ketinggian; posisi kursor di grafik diinterpolasi ke koordinat rute lalu ditandai di peta.'],
  ].map(([b, p]) => `<div><b>${b}</b><p>${p}</p></div>`).join('');
  $('tgSumber').innerHTML = tabelDataset();
  $('tgBatas').innerHTML = [
    'Harga, promo, dan ketersediaan kamar bisa berubah setelah tanggal pengambilan data.',
    'Jam malam yang tidak dicantumkan di sumber ditulis “Tidak tercantum di sumber”.',
    'Data fasilitas OpenStreetMap di Tembalang belum lengkap.',
    `${KOS.length - KOS_HARGA().length} kos dari direktori publik (titik Google Maps) belum punya data harga & fasilitas kamar; kos ini ditandai abu-abu "Cek harga" dan tidak ikut dinilai di Cari Kos Ideal.`,
    'Titik FSM memakai gedung "Dekanat FMIPA" di OSM (FMIPA = nama lama FSM); titik "Rektorat" memakai Gedung Widya Puraya.',
    'Foto kos milik pemilik iklan di Mamikos dan dimuat langsung dari server Mamikos (tidak disalin). Kos dari direktori belum punya foto, jadi ditampilkan Street View © Google. Layar Street View hitam berarti belum ada rekaman di titik itu.',
    'Waktu motor tidak memperhitungkan kemacetan; waktu jalan kaki memakai DEM 90 m yang menghaluskan tanjakan pendek.',
    'Foto kos tidak disalin; gunakan tautan “Lihat di Mamikos” untuk melihat foto dan memesan.',
  ].map(t => `<li>${t}</li>`).join('');
}

/* =========================================================
   7. EKSPOR DATA (GeoJSON / CSV) — langsung diunduh dari browser
   ========================================================= */
function ekspor(jenis, daftar) {
  const ids = new Set(daftar.map(p => p.id));
  const fitur = KOS.filter(f => ids.has(f.properties.id));
  let isi, nama, tipe;
  if (jenis === 'geojson') {
    isi = JSON.stringify({ type: 'FeatureCollection', features: fitur }, null, 1); nama = 'kos_undip.geojson'; tipe = 'application/geo+json';
  } else {
    const kol = ['id', 'nama', 'tipe', 'harga_bulan', 'harga_tahun', 'label_harga', 'jam_malam', 'akses_24_jam', 'ac', 'km_dalam', 'wifi', 'kecamatan', 'url_sumber', 'tanggal_ambil'];
    const fk = FAKULTAS.map(f => f.properties.kode);
    const kepala = [...kol, 'lat', 'lng', ...fk.map(k => `jalan_${k}_mnt`)];
    const sel = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    isi = '﻿' + kepala.join(',') + '\n' + fitur.map(f => [...kol.map(k => sel(f.properties[k])), f.geometry.coordinates[1], f.geometry.coordinates[0], ...fk.map(k => f.properties.ke_fakultas[k].jalan_menit)].join(',')).join('\n');
    nama = 'kos_undip.csv'; tipe = 'text/csv';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([isi], { type: tipe })); a.download = nama; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`${fitur.length} kos diekspor ke ${jenis.toUpperCase()}`);
}

/* ---------- Mulai ---------- */
pasangKerangka();
pasangTur();
router();
