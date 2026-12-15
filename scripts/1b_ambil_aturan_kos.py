"""Langkah 1b: info 'Akses 24 Jam' dan harga normal (tanpa diskon promo) hanya tercantum
di kartu halaman daftar Mamikos. Script ini menambahkannya ke data/kos_mentah.json.
"""
import json, re, html, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {'User-Agent': 'Mozilla/5.0 Chrome/131'}  # versi halaman yang memuat data kartu
LIST_PAGES = [
    '/kost/kost-dekat-undip-semarang-murah', '/kost/kost-tembalang-semarang-murah',
    '/kost/kost-putra-dekat-undip-semarang-murah', '/kost/kost-putri-eksklusif-dekat-undip-semarang-murah',
    '/kost/kost-eksklusif-dekat-undip-semarang-murah',
]
kartu = {}
for p in LIST_PAGES:
    t = html.unescape(urllib.request.urlopen(urllib.request.Request('https://mamikos.com' + p, headers=UA), timeout=40).read().decode('utf-8', 'ignore'))
    posisi = list(re.finditer(r'"share_url":"https://mamikos.com/room/([a-z0-9\-]+)"', t))
    for i, m in enumerate(posisi):
        slug = m.group(1)
        # batasi pencarian hanya di dalam kartu kos ini (antara share_url sebelumnya dan berikutnya)
        awal = posisi[i - 1].end() if i else max(0, m.start() - 3000)
        akhir = posisi[i + 1].start() if i + 1 < len(posisi) else m.end() + 3000
        sebelum, sesudah = t[awal:m.start()], t[m.end():akhir]
        top = re.search(r'"top_facility":\[(.*?)\]', sesudah)
        harga = re.findall(r'"price_title_format":\{"currency_symbol":"Rp","price":"([\d\.]+)","discount_price"', sebelum)
        kartu.setdefault(slug, {
            'top': re.findall(r'"([^"]+)"', top.group(1)) if top else [],
            'harga_normal': int(harga[-1].replace('.', '')) if harga else None,  # hanya jika ada diskon promo
        })
    print(p, 'kartu:', len(kartu))
    time.sleep(2)

f =ROOT / 'data' / 'kos_mentah.json'
data = json.loads(f.read_text(encoding='utf-8'))
n = 0
for k in data:
    if 'harga_promo' in k:  # kembalikan ke harga dari halaman detail sebelum diproses ulang
        k['harga_bulan'] = k.pop('harga_promo')
    c = kartu.get(k['url_sumber'].rsplit('/', 1)[-1])
    if not c: continue
    n += 1
    k['akses_24_jam'] = 'Akses 24 Jam' in c['top']
    if c['harga_normal'] and c['harga_normal'] != k['harga_bulan']:
        k['harga_promo'] = k['harga_bulan']
        k['harga_bulan'] = c['harga_normal']
f.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
print('kartu cocok:', n, 'dari', len(data), '| akses 24 jam:', sum(k['akses_24_jam'] for k in data))
