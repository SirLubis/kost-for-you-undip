# Panduan Kost For You (Undip Edition): upload, presentasi, dan tanya-jawab

## A. Upload ke GitHub (lewat browser, tanpa install apa pun)

1. Login di https://github.com.
2. Klik tombol **+** di kanan atas, lalu pilih **New repository**.
   - Repository name: `kost-for-you-undip`
   - Pilih **Public**, lalu klik **Create repository**.
3. Di halaman repo yang masih kosong, klik tulisan **uploading an existing file**.
4. Buka folder proyek di File Explorer. Pilih **semua isinya** (Ctrl+A), lalu seret ke halaman GitHub.
   Pastikan folder `css`, `js`, `data`, dan `scripts` ikut terunggah.
5. Di bagian bawah, tulis pesan misalnya `Upload WebGIS Kost For You (Undip Edition)`, lalu klik **Commit changes**.

### Supaya punya link website (GitHub Pages)

6. Di repo, buka **Settings**, lalu **Pages** (menu kiri).
7. Pada **Source** pilih **Deploy from a branch**. Branch: **main**, folder **/ (root)**. Klik **Save**.
8. Tunggu 1–3 menit, lalu refresh. Link akan muncul, bentuknya:
   `https://NAMA-AKUN-KAMU.github.io/kost-for-you-undip/`
9. Buka link itu dan pastikan petanya muncul. Link inilah yang dibuka saat presentasi.

> **Cadangan:** kalau link bermasalah, klik dua kali `index.html` di laptop. Semua fitur tetap jalan,
> tetapi peta dasar dan font tetap butuh internet. Kalau tampilan terlihat versi lama, tekan **Ctrl+F5**.

## B. Persiapan 10 menit sebelum presentasi

- Buka website di laptop, layar penuh (**F11**). Zoom browser 100%.
- Pastikan internet laptop jalan (peta dasar butuh internet).
- Buka sekali halaman **Peta Interaktif** dan **Cari Kos Ideal** supaya petanya sudah termuat.
- Siapkan cadangan: file `index.html` di laptop dan screenshot beberapa halaman.

## C. Cara paling gampang: tombol **Mode Presentasi** (± 5 menit)

Tombol merah **Presentasi ▶** disembunyikan dulu supaya tampilan bersih. Cara memunculkannya:
- **Laptop:** tekan tombol **P** di keyboard (tekan P lagi untuk menyembunyikan).
- **HP:** ketuk logo **Kost For You** di kiri atas 5 kali dengan cepat.
- Atau buka alamat dengan tambahan `?presentasi`, misalnya `https://sirlubis.github.io/kost-for-you-undip/?presentasi`.

Setelah muncul, tombol tetap ada walau halaman dimuat ulang (sampai disembunyikan lagi). Klik tombol itu, lalu website berjalan langkah demi langkah
(**15 langkah, total ± 5 menit**). Setiap langkah membuka halaman yang tepat, menyalakan fitur yang dibahas, dan
menampilkan kotak penjelasan di kiri bawah.

- Pindah langkah: tombol **Lanjut →**, atau tombol panah **→** dan **←** di keyboard.
- Keluar: tombol **×** atau tombol **Esc**.
- Di kotak itu ada **jam ⏱** (misalnya `⏱ 1:20 / 5:00`). Warnanya **hijau** kalau kamu tepat waktu, dan berubah
  **kuning** kalau kamu sudah melewati jatah waktu langkah itu. Kalau kuning, langsung klik **Lanjut**.
- Kamu cukup **membaca atau menjelaskan ulang isi kotak** itu dengan bahasamu sendiri.

## D. Naskah presentasi (± 5 menit, sama dengan urutan Mode Presentasi)

Kalimat di bawah boleh dibaca langsung atau diubah dengan gaya bicaramu sendiri.
Kolom "Menit" adalah target kapan langkah itu sudah selesai.

| # | Menit | Di layar | Yang diucapkan |
|---|---|---|---|
| 1 | 0:20 | **Beranda**, bagian atas | "Selamat siang. Saya membuat **Kost For You, Undip Edition**, WebGIS untuk membantu maba mencari kos. Masalahnya: maba sering memilih kos dari tulisan *dekat Undip*, padahal kampus Tembalang luas dan berbukit." |
| 2 | 0:40 | Kartu kategori harga | "Datanya nyata: 97 kos, 66 lengkap dari Mamikos dan 31 dari direktori publik yang belum ada harganya, jadi saya beri warna abu-abu. Semuanya dibagi ke 4 kategori harga." |
| 3 | 1:05 | **Peta**, Fakultas Kedokteran | "Misalnya saya mahasiswa FK. Area biru adalah yang bisa dicapai 5, 10, dan 15 menit jalan kaki. Bentuknya tidak bulat karena mengikuti jalan sungguhan, dihitung dengan algoritma Dijkstra." |
| 4 | 1:30 | Filter Hemat + Menengah, ≤20′ | "Ini fitur kurasi. Saya pilih Hemat dan Menengah, maksimal 20 menit, dan peta langsung berubah. Ada juga filter rating 4,5 ke atas. Temuannya: belum ada kos murah yang 15 menit atau kurang dari FK." |
| 5 | 1:55 | Detail kos: foto & rating | "Kalau satu kos diklik, muncul foto, *Street View* di depan kos, dan citra satelit. Di bawahnya ada rating Google Maps dan jumlah ulasannya." |
| 6 | 2:15 | Grafik tanjakan | "Ini rutenya. Grafik ini menunjukkan naik-turunnya jalan. Kalau kursor saya gerakkan, titik merah di peta ikut bergerak." |
| 7 | 2:35 | Buffer 400 m dari FK | "Ada juga alat analisis GIS. Buffer 400 meter dari FK menunjukkan berapa kos dan fasilitas di dalamnya." |
| 8 | 2:50 | Heatmap | "Heatmap menunjukkan di mana kos paling padat." |
| 9 | 3:10 | **Cerita** | "Untuk orang awam ada halaman cerita atau *story map*. Halaman ini digulir bab demi bab, dan petanya ikut bergerak." |
| 10 | 3:30 | Bab maba Kedokteran | "Contohnya bab ini: dalam 15 menit dari FK ada 13 kos, tetapi tidak ada yang berkategori murah." |
| 11 | 3:45 | Profil kos pilihan | "Di bawahnya ada profil kos pilihan yang dipilih otomatis dari data." |
| 12 | 4:10 | **Kos Ideal** | "Ini sistem pendukung keputusan metode **SAW**. Pengguna mengatur bobot 6 kriteria, termasuk rating. Hasilnya skor 0 sampai 100 dan 5 kos terbaik beserta rutenya." |
| 13 | 4:25 | **Statistik** | "Grafik ini menunjukkan kos yang dekat tidak selalu mahal." |
| 14 | 4:40 | **Data** | "Semua data bisa diekspor ke CSV atau GeoJSON untuk QGIS, lengkap dengan sumber dan tanggalnya." |
| 15 | 5:00 | **Tentang** | "Metode dan keterbatasannya ditulis terbuka. Web ini sudah online di **sirlubis.github.io/kost-for-you-undip** dengan HTTPS. Terima kasih." |
**Tips:** bicara pelan, beri jeda 2 detik setelah peta berubah supaya penonton sempat melihat, dan tunjuk
layar dengan kursor saat menyebut sesuatu.

## E. Pertanyaan yang mungkin ditanyakan dosen, dan jawabannya

- **"Waktu tempuhnya dihitung bagaimana?"**
  Dari jaringan jalan OpenStreetMap memakai algoritma Dijkstra, yaitu cara komputer mencari rute tercepat.
  Kecepatan jalan kaki memakai fungsi Tobler: sekitar 5 km/jam di jalan datar, dan makin lambat kalau menanjak.
- **"Tanjakannya dari mana?"**
  Dari data ketinggian Copernicus DEM (resolusi 90 m, data satelit Uni Eropa). Setiap titik jalan diberi nilai
  ketinggian, lalu kenaikannya dijumlahkan sepanjang rute.
- **"Harga wajar maksudnya apa?"**
  Harga kos dibandingkan dengan harga tengah (median) kos yang mirip (sama-sama AC atau non-AC) dalam radius 1,5 km.
  Di bawah 85% = di bawah rata-rata, di atas 115% = di atas rata-rata.
- **"SAW itu apa?"**
  Simple Additive Weighting. Setiap kriteria (waktu, harga, tanjakan, fasilitas, kewajaran harga) diubah ke skala
  0–1, dikali bobot pilihan pengguna, lalu dijumlah menjadi skor 0–100.
- **"Kenapa ada kos tanpa harga?"**
  Kos itu tidak terdaftar di Mamikos. Lokasinya diambil dari direktori publik berisi titik Google Maps. Saya tidak
  mau mengarang harga, jadi ditandai abu-abu "Cek harga". Lokasinya tetap dianalisis.
- **"Fotonya dari mana? Boleh dipakai?"**
  Dari iklan Mamikos. Fotonya tidak saya salin ke website: website hanya memanggil foto itu langsung dari server
  Mamikos, lengkap dengan keterangan dan tautan ke halaman aslinya. Kos yang tidak ada di Mamikos ditampilkan
  dengan Street View Google sebagai gantinya.
- **"Street View-nya kok hitam di beberapa kos?"**
  Artinya mobil Google belum pernah merekam jalan itu, biasanya gang kecil. Tombol "Buka di Google Maps" tetap bisa dipakai.
- **"Kenapa jam malam ada yang tidak tercantum?"**
  Sumber tidak menuliskannya. Datanya tidak dikarang. Kolom itu bisa dilengkapi dengan survei.
- **"FSM lokasinya dari mana?"**
  Di OpenStreetMap gedungnya masih bernama "Gedung Dekanat FMIPA". FMIPA adalah nama lama FSM.
- **"Kenapa titik Rektorat bukan gedung rektorat?"**
  Objek "Gedung Rektorat" di OpenStreetMap ternyata gedung kampus lain, kira-kira 4 km di utara. Jadi dipakai
  Gedung Widya Puraya sebagai pusat kampus.
- **"Pakai AI?"**
  Ya, AI dipakai untuk membantu menulis kode dan mengolah data, sesuai izin dosen. Ide fitur, pemilihan data,
  dan pengecekan hasil tetap saya lakukan sendiri.

## F. Kalau mau memperbarui data

```
py -m pip install shapely openpyxl
py scripts/1_ambil_data_kos.py
py scripts/1b_ambil_aturan_kos.py
py scripts/1c_ambil_kos_direktori.py
py scripts/1d_ambil_foto_kos.py
py scripts/2_ambil_data_osm.py
py scripts/2b_ambil_dem.py
py scripts/3_analisis_spasial.py
py scripts/4_export_excel.py
```
