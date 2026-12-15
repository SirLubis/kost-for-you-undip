"""Langkah 4: ekspor data kos ke Excel (untuk lampiran laporan / dilengkapi manual).
Output: data/Data_Kos_Undip_Tembalang.xlsx
"""
import json
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent
kos = json.loads((ROOT / 'data' / 'kos.geojson').read_text(encoding='utf-8'))['features']
fak = json.loads((ROOT / 'data' / 'fakultas.geojson').read_text(encoding='utf-8'))['features']
kode_fak = [f['properties']['kode'] for f in fak]

wb = Workbook()
ws = wb.active
ws.title = 'Data Kos'
kolom = ['ID', 'Nama kos', 'Tipe', 'Harga/bulan (Rp)', 'Harga/tahun (Rp)', 'Kategori harga', 'Label harga wajar',
         'Median sekitar (Rp)', 'Jam malam', 'Akses 24 jam', 'AC', 'KM dalam', 'WiFi', 'Ukuran kamar',
         'Fasilitas kamar', 'Kamar mandi', 'Fasilitas bersama', 'Parkir', 'Rating', 'Ulasan', 'Kecamatan',
         'Latitude', 'Longitude'] + [f'Jalan ke {k} (mnt)' for k in kode_fak] + [f'Naik ke {k} (m)' for k in kode_fak] + \
        ['Makan 400m', 'Minimarket 400m', 'Laundry 400m', 'Kesehatan 400m', 'Ibadah 400m', 'ATM 400m', 'Fotokopi 400m', 'Halte 400m',
         'Sumber', 'URL sumber', 'Update sumber', 'Tanggal ambil']
ws.append(kolom)


def kategori(h):
    if h is None: return 'Belum ada harga'
    return 'Hemat' if h < 800000 else 'Menengah' if h <= 1200000 else 'Nyaman' if h <= 1800000 else 'Eksklusif'


for f in kos:
    p, (lng, lat) = f['properties'], f['geometry']['coordinates']
    fs = p['fasilitas_sekitar_400m']
    ws.append([p['id'], p['nama'], p['tipe'], p['harga_bulan'], p['harga_tahun'], kategori(p['harga_bulan']), p['label_harga'],
               p['harga_median_sekitar'], p['jam_malam'], 'Ya' if p['akses_24_jam'] else 'Tidak tercantum',
               'Ya' if p['ac'] else 'Tidak', 'Ya' if p['km_dalam'] else 'Tidak', 'Ya' if p['wifi'] else 'Tidak', p['ukuran_kamar'],
               ', '.join(p['fasilitas_kamar']), ', '.join(p['fasilitas_kamar_mandi']), ', '.join(p['fasilitas_bersama']),
               ', '.join(p['parkir']), p['rating'], p['jumlah_ulasan'], p['kecamatan'], lat, lng] +
              [p['ke_fakultas'][k]['jalan_menit'] for k in kode_fak] + [p['ke_fakultas'][k]['naik_m'] for k in kode_fak] +
              [fs['makan'], fs['minimarket'], fs['laundry'], fs['kesehatan'], fs['ibadah'], fs['atm'], fs['fotokopi'], fs['halte'],
               p['sumber'], p['url_sumber'], p['tanggal_update_sumber'], p['tanggal_ambil']])

for c in ws[1]:
    c.font = Font(bold=True, color='FFFFFF')
    c.fill = PatternFill('solid', fgColor='4F46E5')
    c.alignment = Alignment(wrap_text=True, vertical='center')
for i, _ in enumerate(kolom, 1):
    ws.column_dimensions[get_column_letter(i)].width = 14
ws.column_dimensions['B'].width = 34
ws.freeze_panes = 'C2'

wf = wb.create_sheet('Fakultas')
wf.append(['Kode', 'Nama', 'Latitude', 'Longitude', 'Sumber'])
for f in fak:
    p, (lng, lat) = f['properties'], f['geometry']['coordinates']
    wf.append([p['kode'], p['nama'], lat, lng, p['sumber']])

wm = wb.create_sheet('Metode')
for baris in [
    ['Wilayah studi', 'Radius 3 km dari kampus Undip Tembalang'],
    ['Sumber kos', 'Halaman publik Mamikos (tanpa nama/kontak pemilik) + direktori publik smg.lokanesia.com (nama & titik Google Maps saja, harga belum ada)'],
    ['Jalan, fakultas, fasilitas', 'OpenStreetMap via Overpass API'],
    ['Ketinggian', 'Copernicus DEM 90 m via Open-Meteo Elevation API'],
    ['Waktu jalan kaki', 'Dijkstra + Fungsi Tobler: v = 6·exp(-3,5·|kemiringan+0,05|) km/jam'],
    ['Waktu motor', 'Jarak jalan / kecepatan per kelas jalan + 1 menit'],
    ['Zona jangkauan', 'Buffer 40 m pada jalan yang terjangkau dalam 5/10/15 menit'],
    ['Harga wajar', 'Harga / median kos sejenis (AC/non-AC) radius 1,5 km; <85% di bawah, >115% di atas'],
    ['Fasilitas sekitar', 'Jumlah fasilitas OSM dalam radius 400 m'],
    ['Kolom kosong', '"Tidak tercantum" = tidak ada di sumber; bisa dilengkapi dengan survei/chat pemilik'],
]:
    wm.append(baris)
wm.column_dimensions['A'].width = 26
wm.column_dimensions['B'].width = 90

out = ROOT / 'data' / 'Data_Kos_Undip_Tembalang.xlsx'
wb.save(out)
print('tersimpan:', out.name, len(kos), 'baris')
