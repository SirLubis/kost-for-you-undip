"""Langkah 1c: kos tambahan dari direktori publik "Tempat Kost dekat UNDIP" (smg.lokanesia.com).

Banyak kos di Tembalang tidak terdaftar di Mamikos (contoh: Kost Putra Aston Duta dekat FK).
Direktori ini mencantumkan tautan Google Maps tiap kos, yang berisi nama, alamat, dan koordinat.
Yang diambil HANYA: nama, alamat, koordinat, tipe (dari nama). Nomor telepon pemilik TIDAK diambil.
Harga tidak tersedia di direktori, jadi kos ini ditandai "belum ada info harga".
Output: data/kos_direktori.json
"""
import json, math, re, time, urllib.parse, urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = 'https://smg.lokanesia.com/tempat-kost-dekat-undip-semarang/'
UNDIP = (-7.0503, 110.4385)
UA = {'User-Agent': 'Mozilla/5.0 (tugas kuliah WebGIS)'}


def jarak_m(a, b):
    R = 6371000
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    dp, dl = p2 - p1, math.radians(b[1] - a[1])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


hasil, halaman = {}, 1
while True:
    url = BASE if halaman == 1 else f'{BASE}{halaman}/'
    try:
        html = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read().decode('utf-8', 'ignore')
    except Exception as e:
        print('berhenti di halaman', halaman, '-', e); break
    n0 = len(hasil)
    for m in re.finditer(r'https://www\.google\.com/maps/place/[^"\'\s<>]+', html):
        u = m.group(0).replace('&amp;', '&')
        # tempat tujuan kos = blok "!1s<id>!2s<nama, alamat>!2m2!1d<lng>!2d<lat>" yang BUKAN gedung kampus/halte/tugu
        for blok in re.finditer(r'!2s([^!]+)!2m2!1d(-?[\d.]+)!2d(-?[\d.]+)', u):
            teks = urllib.parse.unquote_plus(blok.group(1))
            if re.search(r'Fakultas|Gedung|Halte|Tugu|Rektorat|Universitas', teks.split(',')[0], re.I):
                continue
            lng, lat = float(blok.group(2)), float(blok.group(3))
            nama = teks.split(',')[0].strip()
            alamat = ', '.join(x.strip() for x in teks.split(',')[1:3])
            kunci = nama.lower()
            if kunci in hasil: continue
            tl = nama.lower()
            tipe = 'Putra' if re.search(r'putra|pria|cowok', tl) else 'Putri' if re.search(r'putri|wanita|cewek', tl) else 'Tidak tercantum'
            hasil[kunci] = {'nama': nama, 'alamat': alamat, 'tipe': tipe, 'lat': lat, 'lng': lng,
                            'sumber': 'Direktori smg.lokanesia.com (titik Google Maps)', 'url_sumber': url,
                            'tanggal_ambil': date.today().isoformat()}
    print(f'halaman {halaman}: +{len(hasil) - n0} kos')
    if len(hasil) == n0 and halaman > 1: break
    halaman += 1
    time.sleep(2)

# hanya dalam radius 3 km dari kampus
data = [k for k in hasil.values() if jarak_m(UNDIP, (k['lat'], k['lng'])) <= 3000]

# buang yang kemungkinan sama dengan kos Mamikos (jarak < 60 m dan nama mirip)
mamikos = json.loads((ROOT / 'data' / 'kos_mentah.json').read_text(encoding='utf-8'))
def kata(s): return {w for w in re.findall(r'[a-z]{4,}', s.lower()) if w not in ('kost', 'kos', 'putra', 'putri', 'undip', 'tembalang', 'semarang', 'tipe')}
bersih = []
for k in data:
    dobel = any(jarak_m((k['lat'], k['lng']), (m['lat'], m['lng'])) < 60 and kata(k['nama']) & kata(m['nama']) for m in mamikos)
    if not dobel: bersih.append(k)

(ROOT / 'data' / 'kos_direktori.json').write_text(json.dumps(bersih, ensure_ascii=False, indent=1), encoding='utf-8')
print(f'total unik: {len(hasil)} | dalam 3 km: {len(data)} | setelah buang duplikat Mamikos: {len(bersih)}')
print('Aston Duta ada:', any('aston' in k['nama'].lower() for k in bersih))
