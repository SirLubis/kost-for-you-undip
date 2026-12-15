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

## C. Cara paling gampang: tombol **Mode Presentasi**

Di kanan atas ada tombol **▶ Mode Presentasi**. Klik tombol itu, lalu website akan berjalan sendiri langkah
demi langkah (11 langkah). Setiap langkah membuka halaman yang tepat, menyalakan fitur yang dibahas, dan
menampilkan kotak penjelasan di kiri bawah.

- Pindah langkah: tombol **Lanjut →**, atau tombol panah **→** dan **←** di keyboard.
- Keluar: tombol **×** atau tombol **Esc**.
- Kamu cukup **membaca atau menjelaskan ulang isi kotak** itu dengan bahasamu sendiri.

## D. Naskah presentasi (± 8 menit)

Kalimat di bawah boleh dibaca langsung atau diubah dengan gaya bicaramu sendiri.
Kolom kiri adalah yang ditampilkan di layar, kolom kanan adalah yang kamu ucapkan.

| # | Di layar | Yang diucapkan |
|---|---|---|
| 1 | **Overview**, bagian atas | "Selamat siang. Saya membuat **Kost For You (Undip Edition)**, WebGIS untuk membantu maba memilih kos. Masalahnya: maba sering memilih kos dari tulisan *dekat Undip*. Padahal kampus Tembalang luas dan berbukit. Jarak 1 km bisa terasa berat kalau jalannya menanjak." |
| 2 | Kartu kategori harga | "Datanya nyata. Ada 97 kos: 66 lengkap dari Mamikos, dan 31 dari direktori publik Google Maps, misalnya Kost Putra Aston Duta di dekat FK. Yang 31 ini belum ada harganya, jadi saya beri warna abu-abu, tidak saya karang. Kos dikelompokkan ke 4 kategori harga: Hemat, Menengah, Nyaman, Eksklusif." |
| 3 | **Peta**, pilih **Fakultas Kedokteran** | "Misalnya saya mahasiswa FK. Area biru ini adalah area yang bisa dicapai 5, 10, dan 15 menit jalan kaki. Bentuknya tidak bulat karena dihitung mengikuti jalan sungguhan dengan algoritma Dijkstra." |
| 4 | Klik **Hemat** + **Menengah**, waktu **≤20′** | "Ini fitur kurasi. Saya pilih kategori Hemat dan Menengah, maksimal 20 menit. Peta dan daftarnya langsung berubah. Temuan menariknya, dalam data ini belum ada kos Hemat atau Menengah yang 15 menit atau kurang dari FK." |
| 5 | Klik satu kos | "Kalau satu kos diklik, muncul foto kosnya, *Street View* di depan kos, dan citra satelit. Jadi maba bisa melihat lingkungan sekitar kos tanpa harus datang dulu. Lalu ada rutenya, grafik tanjakannya, dan pengukur harga wajar. *(gerakkan kursor di grafik)* Kalau kursor saya gerakkan di grafik, titik merah di peta menunjukkan di mana tanjakannya. Harga wajar artinya harga kos ini dibandingkan dengan harga tengah kos sejenis di sekitarnya." |
| 6 | Toolbar **Buffer**, klik dekat FK | "Ada juga alat analisis GIS. Buffer 400 meter dari FK: di dalam lingkaran ini ada sekian kos dan sekian fasilitas seperti warung makan, laundry, dan ATM." |
| 7 | Tab **Layer & Legenda**, mode **Heatmap** | "Heatmap menunjukkan di mana kos paling padat. Peta dasarnya juga bisa diganti ke satelit atau topografi." |
| 8 | **Cari Kos Ideal**, preset **Paling hemat** | "Ini fitur yang tidak ada di Mamikos. Pengguna cukup mengatur apa yang penting buatnya: dekat, murah, tidak menanjak, atau fasilitas. Setiap kos diberi skor 0 sampai 100 dengan metode **SAW**, salah satu metode sistem pendukung keputusan. Lima kos terbaik langsung tampil di peta beserta rutenya." |
| 9 | **Statistik**, grafik titik | "Di halaman statistik terlihat bahwa kos yang dekat tidak selalu mahal. Setiap titik bisa diklik untuk membuka kos itu di peta." |
| 10 | **Katalog Data** | "Semua data ada di tabel ini dan bisa diekspor ke CSV atau GeoJSON untuk dibuka di QGIS." |
| 11 | **Metode & Tentang** | "Sumber data, metode, dan keterbatasannya saya tulis terbuka. Bedanya dengan Mamikos: Mamikos itu tempat jual-beli kamar, sedangkan Kost For You adalah alat **analisis lokasi** sebelum memilih kos. Terima kasih." |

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
