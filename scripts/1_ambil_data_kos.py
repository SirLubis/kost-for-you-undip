"""Langkah 1: ambil data kos dari halaman publik Mamikos.

Hanya data yang tercantum di halaman yang diambil (tidak ada data karangan).
Nama/kontak pemilik TIDAK diambil (privasi).
Output: data/kos_mentah.json
"""
import json, re, time, math, urllib.request, html
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36'}
LIST_PAGES = [
    '/kost/kost-dekat-undip-semarang-murah', '/kost/kost-tembalang-semarang-murah',
    '/kost/kost-putra-dekat-undip-semarang-murah', '/kost/kost-putri-eksklusif-dekat-undip-semarang-murah',
    '/kost/kost-eksklusif-dekat-undip-semarang-murah',
]
UNDIP = (-7.0503, 110.4385)  # titik tengah kampus Tembalang (perkiraan)
GENDER = {0: 'Campur', 1: 'Putra', 2: 'Putri'}


def get(path):
    for coba in range(4):  # server kadang menolak (502) jika terlalu cepat: coba ulang
        try:
            req = urllib.request.Request('https://mamikos.com' + path, headers=UA)
            return urllib.request.urlopen(req, timeout=40).read().decode('utf-8', 'ignore')
        except Exception:
            if coba == 3: raise
            time.sleep(5 * (coba + 1))


def jarak_m(a, b):
    R = 6371000
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    dp, dl = p2 - p1, math.radians(b[1] - a[1])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


def parse_detail(t):
    s = t.index('var detail = ') + len('var detail = ')
    depth, i, in_str, esc = 0, s, False, False
    while True:
        c = t[i]
        if in_str:
            if esc: esc = False
            elif c == '\\': esc = True
            elif c == '"': in_str = False
        else:
            if c == '"': in_str = True
            elif c == '{': depth += 1
            elif c == '}':
                depth -= 1
                if depth == 0: break
        i += 1
    return json.loads(t[s:i + 1])


slugs = []
for p in LIST_PAGES:
    for m in re.findall(r'/room/([a-z0-9\-]+)', get(p)):
        if m not in slugs: slugs.append(m)
print('slug ditemukan:', len(slugs))

hasil = []
for n, slug in enumerate(slugs, 1):
    try:
        d = parse_detail(get('/room/' + slug))
    except Exception as e:
        print('gagal', slug, e); continue
    lat, lng = d.get('latitude'), d.get('longitude')
    if not lat or not lng or not d.get('price_monthly'):
        continue
    dist = jarak_m(UNDIP, (lat, lng))
    if dist > 3000:  # batas wilayah studi: 3 km dari kampus
        print('di luar wilayah:', d.get('room_title'), round(dist)); continue
    for k in ('fac_room', 'fac_bath', 'fac_share', 'fac_park', 'fac_price', 'kos_rule'):
        v = d.get(k) or []
        d[k] = [str(x) for x in (v.values() if isinstance(v, dict) else v) if x]
    semua_fas = d['fac_room'] + d['fac_bath'] + d['fac_share'] + d['fac_park']
    aturan = d['kos_rule']
    d['room_title'] = re.sub(r'\s+(Kecamatan\s+)?(Tembalang|Banyumanik|Gunungpati|Pedurungan)?\s*Semarang$', '', html.unescape(d['room_title'])).strip()
    akses24 = any('24 Jam' in x for x in semua_fas + aturan)
    hasil.append({
        'nama': d['room_title'],
        'tipe': GENDER.get(d.get('gender'), 'Tidak tercantum'),
        'harga_bulan': d['price_monthly'],
        'harga_tahun': d.get('price_yearly') or None,
        'kecamatan': d.get('area_subdistrict'),
        'lat': lat, 'lng': lng,
        'ukuran_kamar': d.get('size'),
        'tahun_bangun': d.get('building_year'),
        'fasilitas_kamar': d['fac_room'],
        'fasilitas_kamar_mandi': d['fac_bath'],
        'fasilitas_bersama': d['fac_share'],
        'parkir': d['fac_park'],
        'termasuk_harga': d['fac_price'],
        'aturan': aturan,
        'akses_24_jam': akses24,
        'rating': d.get('rating') or None,
        'jumlah_ulasan': d.get('review_count') or 0,
        'deskripsi': re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', ' ', d.get('description') or ''))).strip()[:300],
        'sumber': 'Mamikos',
        'url_sumber': 'https://mamikos.com/room/' + slug,
        'tanggal_update_sumber': d.get('updated_at'),
        'tanggal_ambil': time.strftime('%Y-%m-%d'),
    })
    print(n, hasil[-1]['nama'], hasil[-1]['harga_bulan'], round(dist))
    time.sleep(2)

(ROOT / 'data').mkdir(exist_ok=True)
(ROOT / 'data' / 'kos_mentah.json').write_text(json.dumps(hasil, ensure_ascii=False, indent=1), encoding='utf-8')
print('tersimpan:', len(hasil), 'kos')
