# Kost For You (Undip Edition)

**Buka website:** https://sirlubis.github.io/kost-for-you-undip/

Website untuk membantu mahasiswa baru Universitas Diponegoro mencari kos dekat kampus (kampus Tembalang, Semarang). WebGIS ini membantu
memilih kos berdasarkan **waktu tempuh nyata ke fakultas**, **tanjakan rute**, **kewajaran harga**, dan **fasilitas sekitar**.

Data: **97 kos** (66 lengkap dari Mamikos + 31 dari direktori publik/Google Maps yang belum ada harganya) dan **13 fakultas/gedung tujuan**.

## Halaman

| Halaman | Isi |
|---|---|
| **Overview** | Ringkasan angka (KPI), sebaran kos per kategori harga (klik → peta tersaring), fakultas dengan pilihan kos terbanyak, kos termurah per fakultas, alur analisis, asal data |
| **Peta Interaktif** | Ruang kerja WebGIS: panel Filter / Daftar / Layer & Legenda, alat ukur, panel distribusi harga, detail kos, bandingkan kos |
| **Cari Kos Ideal** | Sistem pendukung keputusan metode **SAW**: atur budget, fasilitas wajib, dan bobot 5 kriteria → skor 0–100, 5 kos terbaik tampil di peta mini beserta rutenya |
| **Statistik** | Grafik harga vs waktu jalan (klik titik → buka di peta), histogram harga, median per tipe, tingkat tanjakan, label harga wajar, waktu median ke tiap fakultas, rata-rata fasilitas |
| **Katalog Data** | Tabel atribut 97 kos (cari, filter tipe, urutkan kolom, klik baris → peta), daftar dataset, skema atribut, ekspor CSV/GeoJSON |
| **Panduan Maba** | 15 kartu panduan berbahasa sederhana, termasuk kamus istilah GIS |
| **Metode & Tentang** | Metode analisis, sumber data, keterbatasan |

Tombol **Mode Presentasi** (kanan atas, disembunyikan dulu: tekan **P**, ketuk logo 5x di HP, atau buka dengan `?presentasi`) menjalankan tur otomatis 15 langkah untuk demo.

## Fitur peta

| Fitur | Penjelasan |
|---|---|
| Foto, Street View, citra satelit | Galeri foto tiap kos Mamikos (dimuat langsung dari Mamikos, tidak disalin) + lightbox; Street View Google dari jalan terdekat yang diarahkan ke kos; citra satelit Esri dengan titik kos |
| Info lengkap tiap kos | Tipe, harga per bulan/tahun, jam malam/akses 24 jam, ukuran kamar, fasilitas kamar, kamar mandi, fasilitas bersama, parkir, rating, sumber dan tanggal data |
| Kurasi kategori harga | Hemat (< Rp800rb), Menengah (Rp800rb–1,2jt), Nyaman (Rp1,2–1,8jt), Eksklusif (> Rp1,8jt) + slider rentang harga dengan histogram |
| Filter dan urutan | Cari nama, tipe, waktu tempuh maks., AC, KM dalam, WiFi, akses 24 jam, tidak menanjak berat, harga wajar; 6 pilihan urutan |
| Waktu tempuh ke fakultas | Jalan kaki dan motor, ke 13 fakultas/gedung tujuan (klik label fakultas di peta untuk mengganti tujuan) |
| Zona jangkauan (isochrone) | Area 5, 10, 15 menit jalan kaki dari fakultas terpilih |
| Mode visualisasi | Titik per kategori harga, klaster, heatmap kepadatan |
| Alat ukur | **Jarak** (polyline), **Buffer** 200–1000 m (hitung kos per kategori, median harga, fasilitas), **Koordinat** (desimal + DMS) |
| Cek tanjakan | Total naik/turun (m) dan grafik profil ketinggian rute; kursor di grafik → titik merah bergerak di rute pada peta |
| Cek harga wajar | Pengukur posisi harga terhadap median kos sejenis dalam radius 1,5 km |
| Fasilitas dalam 400 m | Makan, minimarket, laundry, apotek/klinik, ibadah, ATM, fotokopi, halte (+ layer fasilitas OSM) |
| Bandingkan kos | Hingga 3 kos berdampingan, nilai terbaik disorot hijau |
| Elemen kartografi | Legenda, skala, arah utara, koordinat kursor (WGS 84), 4 peta dasar (Jalan, Abu-abu, Topografi, Satelit), layar penuh, lokasi saya |

## Cara membuka

- **Paling mudah:** klik dua kali `index.html` (butuh internet untuk peta dasar Esri; tidak perlu server).
- **Online:** lewat GitHub Pages (lihat `PANDUAN.md`).

## Struktur folder

```
index.html            halaman utama
css/style.css         tampilan
js/app.js             logika peta, filter, detail kos
data/data.js          semua data siap pakai untuk website (dibuat otomatis)
data/*.geojson        data spasial (kos, fakultas, fasilitas, zona)
data/rute.json        rute + profil ketinggian kos -> fakultas
data/Data_Kos_Undip_Tembalang.xlsx   data kos versi Excel (untuk laporan)
scripts/              skrip Python pengolah data (urut 1 -> 4)
```

## Alur pengolahan data

1. `scripts/1_ambil_data_kos.py` – data kos dari halaman publik Mamikos (radius 3 km dari kampus).
2. `scripts/1b_ambil_aturan_kos.py` – info akses 24 jam dan harga normal dari halaman daftar.
2. `scripts/1c_ambil_kos_direktori.py` – kos yang tidak ada di Mamikos, dari direktori publik smg.lokanesia.com
   (hanya nama, alamat, dan titik Google Maps; nomor telepon tidak diambil; duplikat Mamikos dibuang).
2. `scripts/1d_ambil_foto_kos.py` – daftar alamat (URL) foto kos dari halaman Mamikos. File foto tidak diunduh;
   foto pemilik tidak diambil.
3. `scripts/2_ambil_data_osm.py` – jalan, gedung fakultas, fasilitas dari OpenStreetMap (Overpass API).
4. `scripts/2b_ambil_dem.py` – grid ketinggian Copernicus DEM 90 m (Open-Meteo).
5. `scripts/3_analisis_spasial.py` – graf jalan, Dijkstra, fungsi Tobler, isochrone, buffer 400 m, harga wajar → `data/data.js`.
6. `scripts/4_export_excel.py` – ekspor Excel.

Butuh Python 3 dan paket `shapely`, `openpyxl` (`py -m pip install shapely openpyxl`).

## Metode singkat

- **Waktu jalan kaki:** Dijkstra di jaringan jalan OSM, kecepatan per ruas dari fungsi Tobler
  `v = 6 · e^(-3,5 · |kemiringan + 0,05|)` km/jam, jadi jalan menanjak lebih lambat.
- **Waktu motor:** jarak jalan ÷ kecepatan per kelas jalan (15–35 km/jam) + 1 menit.
- **Isochrone:** buffer 40 m pada ruas jalan yang terjangkau dalam 5/10/15 menit.
- **Harga wajar:** rasio harga terhadap median; < 85% di bawah rata-rata, > 115% di atas rata-rata.
- **Cari Kos Ideal (SAW):** 5 kriteria dinormalisasi min–max ke 0–1, dikali bobot pengguna (0–5), dijumlah → skor 0–100.

## Sumber data dan keterbatasan

- Kos lengkap: Mamikos (diambil 15 Desember 2026). Nama/kontak pemilik tidak diambil. Harga bisa berubah.
- Kos tambahan: direktori publik smg.lokanesia.com berisi titik Google Maps (diambil 15 Desember 2026). Harga dan
  fasilitas kamar belum ada, jadi ditandai "Cek harga" dan tidak ikut dinilai di Cari Kos Ideal.
- Foto kos: milik pemilik iklan di Mamikos, ditampilkan langsung dari server Mamikos dengan keterangan dan tautan
  sumber. Kos dari direktori belum punya foto; untuk kos itu ditampilkan Street View. Street View © Google; bila
  layarnya hitam, berarti Google belum punya rekaman di titik itu.
- Jam malam yang tidak tercantum di sumber ditulis "Tidak tercantum di sumber".
- Jalan, fakultas, fasilitas: © kontributor OpenStreetMap (ODbL). Data fasilitas OSM belum lengkap.
- Titik FSM memakai "Gedung Dekanat FMIPA" di OSM (FMIPA = nama lama FSM).
- Titik "Rektorat" memakai Gedung Widya Puraya (pusat kampus), karena objek "Gedung Rektorat" di OSM ternyata gedung kampus lain.
- Ketinggian: Copernicus DEM GLO-90 via Open-Meteo.
- Peta dasar: Esri (World Street Map, Light Gray Canvas, World Topo Map, World Imagery). Ubin OpenStreetMap
  tidak dipakai karena server OSM menolak permintaan dari halaman yang dibuka langsung sebagai file.
