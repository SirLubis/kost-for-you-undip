"""Langkah 3: analisis spasial.

1. Membangun jaringan jalan (graf) dari OSM.
2. Memberi ketinggian tiap titik jalan dari DEM (interpolasi bilinear).
3. Waktu jalan kaki dihitung dengan Fungsi Tobler (Tobler's hiking function):
   kecepatan = 6 * exp(-3,5 * |kemiringan + 0,05|) km/jam
   -> jalan menanjak otomatis lebih lambat daripada jalan datar/menurun.
4. Algoritma Dijkstra dari tiap fakultas -> waktu tempuh, jarak, rute, dan total tanjakan
   dari setiap kos ke setiap fakultas. Waktu motor = jarak jalan / kecepatan per kelas jalan.
5. Zona jangkauan (isochrone) 5/10/15 menit jalan kaki = buffer 40 m di sepanjang jalan yang terjangkau.
6. Fasilitas dalam radius 400 m (~5 menit jalan kaki) dari tiap kos.
7. Harga wajar: harga kos dibanding median kos sejenis (AC/non-AC) dalam radius 1,5 km.
Output (dipakai website): data/kos.geojson, data/fakultas.geojson, data/fasilitas.geojson,
                          data/zona.geojson, data/rute.json
"""
import json, math, heapq, statistics, re
from pathlib import Path
from shapely.geometry import LineString, mapping
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / 'data'
osm = json.loads((D / 'osm_mentah.json').read_text(encoding='utf-8'))
dem = json.loads((D / 'dem_grid.json').read_text(encoding='utf-8'))
kos = json.loads((D / 'kos_mentah.json').read_text(encoding='utf-8'))
# kos tambahan dari direktori publik (langkah 1c): hanya nama, alamat, koordinat -> harga belum ada
for d in json.loads((D / 'kos_direktori.json').read_text(encoding='utf-8')):
    kos.append({
        'nama': d['nama'], 'tipe': d['tipe'], 'harga_bulan': None, 'harga_tahun': None, 'harga_promo': None,
        'kecamatan': None, 'alamat': d['alamat'], 'lat': d['lat'], 'lng': d['lng'],
        'ukuran_kamar': None, 'tahun_bangun': None, 'fasilitas_kamar': [], 'fasilitas_kamar_mandi': [],
        'fasilitas_bersama': [], 'parkir': [], 'termasuk_harga': [], 'aturan': [], 'akses_24_jam': False,
        'rating': None, 'jumlah_ulasan': 0, 'deskripsi': '',
        'sumber': 'Google Maps', 'url_sumber': f"https://www.google.com/maps/search/?api=1&query={d['lat']},{d['lng']}",
        'url_direktori': d['url_sumber'], 'tanggal_update_sumber': None, 'tanggal_ambil': d['tanggal_ambil'],
        'data_lengkap': False,
    })


def jarak_m(a, b):  # a, b = (lat, lng)
    R = 6371000
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(b[1] - a[1]) / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


def tinggi(lat, lng):  # interpolasi bilinear dari grid DEM
    fy = (lat - dem['S']) / (dem['N'] - dem['S']) * (dem['NY'] - 1)
    fx = (lng - dem['W']) / (dem['E'] - dem['W']) * (dem['NX'] - 1)
    i0, j0 = max(0, min(int(fy), dem['NY'] - 2)), max(0, min(int(fx), dem['NX'] - 2))
    ty, tx = fy - i0, fx - j0
    g = lambda i, j: dem['elev'][i * dem['NX'] + j]
    return (g(i0, j0) * (1 - tx) * (1 - ty) + g(i0, j0 + 1) * tx * (1 - ty) +
            g(i0 + 1, j0) * (1 - tx) * ty + g(i0 + 1, j0 + 1) * tx * ty)


# ---------- 1. graf jaringan jalan ----------
MOTOR_KMH = {'trunk': 35, 'primary': 30, 'secondary': 30, 'tertiary': 25, 'unclassified': 20,
             'residential': 20, 'living_street': 15, 'service': 15, 'trunk_link': 30, 'primary_link': 25,
             'secondary_link': 25, 'tertiary_link': 20, 'road': 20, 'track': 10}
coord, adj = {}, {}
for e in osm['elements']:
    if e['type'] != 'way' or 'highway' not in e.get('tags', {}) or 'geometry' not in e:
        continue
    hw = e['tags']['highway']
    if hw in ('bus_stop', 'platform', 'elevator'):
        continue
    motor = MOTOR_KMH.get(hw)
    for (n1, g1), (n2, g2) in zip(zip(e['nodes'], e['geometry']), zip(e['nodes'][1:], e['geometry'][1:])):
        coord[n1], coord[n2] = (g1['lat'], g1['lon']), (g2['lat'], g2['lon'])
        L = jarak_m(coord[n1], coord[n2])
        adj.setdefault(n1, []).append((n2, L, motor))
        adj.setdefault(n2, []).append((n1, L, motor))
elev = {n: tinggi(*c) for n, c in coord.items()}

# komponen terbesar (agar titik tidak menempel ke jalan yang terputus)
seen, best = set(), set()
for s in adj:
    if s in seen: continue
    comp, stack = set([s]), [s]
    while stack:
        u = stack.pop()
        for v, _, _ in adj[u]:
            if v not in comp: comp.add(v); stack.append(v)
    seen |= comp
    if len(comp) > len(best): best = comp
nodes_main = list(best)
print('node jalan:', len(coord), '| komponen utama:', len(best))


def snap(lat, lng):
    return min(nodes_main, key=lambda n: (coord[n][0] - lat) ** 2 + ((coord[n][1] - lng) * 0.99) ** 2)


def waktu_jalan_detik(a, b, L):  # Tobler, dari node a ke node b
    if L < 0.5: return 0.0
    slope = max(-0.5, min(0.5, (elev[b] - elev[a]) / L))
    v = 6 * math.exp(-3.5 * abs(slope + 0.05)) / 3.6  # m/detik
    return L / v


# ---------- 2. fakultas ----------
FAKULTAS = [  # (kode, nama, pola nama gedung di OSM)
    ('FT', 'Fakultas Teknik', 'Dekanat Fakultas Teknik'),
    ('FEB', 'Fakultas Ekonomika dan Bisnis', 'Gedung Fakultas Ekonomi Dan Bisnis Undip'),
    ('FH', 'Fakultas Hukum', 'Gedung Fakultas Hukum'),
    ('FIB', 'Fakultas Ilmu Budaya', 'Gedung Fakultas Ilmu Budaya'),
    ('FISIP', 'Fakultas Ilmu Sosial dan Ilmu Politik', 'Gedung Fakultas Ilmu Sosial dan Ilmu Politik'),
    ('FKM', 'Fakultas Kesehatan Masyarakat', 'Gedung Fakultas Kesehatan Masyarakat'),
    ('FPSI', 'Fakultas Psikologi', 'Gedung Fakultas Psikologi'),
    ('FK', 'Fakultas Kedokteran', 'Gedung A - Fakultas Kedokteran'),
    ('FPP', 'Fakultas Peternakan dan Pertanian', 'Gedung Fakultas Peternakan dan Pertanian'),
    ('SV', 'Sekolah Vokasi', 'Sekolah Vokasi Universitas Diponegoro'),
    # catatan: "Gedung Rektorat" di OSM ternyata gedung kampus lain (±4 km di utara), jadi dipakai Widya Puraya
    ('REKTORAT', 'Widya Puraya (pusat kampus)', 'Gedung Widya Puraya'),
]
TAMBAHAN = {'FPIK': ('Fakultas Perikanan dan Ilmu Kelautan', -7.0507480, 110.4432749, 'OSM (Gedung D - FPIK, via Nominatim)'),
            # FSM dulu bernama FMIPA; di OSM gedungnya masih tercatat "Gedung Dekanat FMIPA" (way 313719456)
            'FSM': ('Fakultas Sains dan Matematika', -7.0486643, 110.4410549, 'OSM (Gedung Dekanat FMIPA = FSM, way 313719456)')}


def pusat(e):
    if 'lat' in e: return e['lat'], e['lon']
    if 'center' in e: return e['center']['lat'], e['center']['lon']
    g = e.get('geometry') or []
    if g: return sum(p['lat'] for p in g) / len(g), sum(p['lon'] for p in g) / len(g)
    b = e.get('bounds')
    return (b['minlat'] + b['maxlat']) / 2, (b['minlon'] + b['maxlon']) / 2


fak = []
for kode, nama, pola in FAKULTAS:
    el = next((e for e in osm['elements'] if e.get('tags', {}).get('name') == pola), None)
    if el is None:
        print('TIDAK ditemukan di OSM:', nama); continue
    lat, lng = pusat(el)
    fak.append({'kode': kode, 'nama': nama, 'lat': lat, 'lng': lng, 'sumber': f'OSM ({pola})'})
for kode, (nama, lat, lng, src) in TAMBAHAN.items():
    fak.append({'kode': kode, 'nama': nama, 'lat': lat, 'lng': lng, 'sumber': src})
fak.sort(key=lambda f: f['nama'])

for k in kos: k['_node'] = snap(k['lat'], k['lng'])
for f in fak: f['_node'] = snap(f['lat'], f['lng'])

# ---------- 3. Dijkstra per fakultas ----------
zona_features = []
for f in fak:
    t_walk, nxt, dist = {f['_node']: 0.0}, {}, {f['_node']: 0.0}
    pq = [(0.0, f['_node'])]
    while pq:
        t, u = heapq.heappop(pq)
        if t > t_walk.get(u, 1e18): continue
        for v, L, _ in adj[u]:
            nt = t + waktu_jalan_detik(v, u, L)  # waktu berjalan DARI v MENUJU u (arah ke fakultas)
            if nt < t_walk.get(v, 1e18):
                t_walk[v], nxt[v], dist[v] = nt, u, dist[u] + L
                heapq.heappush(pq, (nt, v))
    # waktu motor (berdasarkan jarak & kelas jalan, jalan setapak tidak bisa dilewati motor)
    t_motor = {f['_node']: 0.0}
    pq = [(0.0, f['_node'])]
    while pq:
        t, u = heapq.heappop(pq)
        if t > t_motor.get(u, 1e18): continue
        for v, L, kmh in adj[u]:
            if not kmh: continue
            nt = t + L / (kmh / 3.6)
            if nt < t_motor.get(v, 1e18):
                t_motor[v] = nt; heapq.heappush(pq, (nt, v))

    for k in kos:
        n = k['_node']
        path = [n]
        while path[-1] != f['_node'] and path[-1] in nxt:
            path.append(nxt[path[-1]])
        naik = sum(max(0, elev[b] - elev[a]) for a, b in zip(path, path[1:]))
        turun = sum(max(0, elev[a] - elev[b]) for a, b in zip(path, path[1:]))
        akses = jarak_m((k['lat'], k['lng']), coord[n])  # jalan kaki dari pintu kos ke jalan terdekat
        k.setdefault('ke_fakultas', {})[f['kode']] = {
            'jalan_menit': round((t_walk.get(n, 0) + akses / 1.3) / 60, 1),
            'jarak_m': round(dist.get(n, 0) + akses),
            'naik_m': round(naik), 'turun_m': round(turun),
            'motor_menit': round((t_motor[n] / 60 + 1) if n in t_motor else (t_walk.get(n, 0) / 60), 1),
        }
        # rute disederhanakan + profil ketinggian (untuk grafik tanjakan)
        cum, pts = 0.0, []
        for i, p in enumerate(path):
            if i: cum += jarak_m(coord[path[i - 1]], coord[p])
            pts.append([round(coord[p][1], 6), round(coord[p][0], 6), round(elev[p], 1), round(cum)])
        if len(pts) > 2:
            keep = set(LineString([(p[0], p[1]) for p in pts]).simplify(0.00004).coords)
            pts = [p for i, p in enumerate(pts) if i in (0, len(pts) - 1) or (p[0], p[1]) in keep or i % 6 == 0]
        k.setdefault('_rute', {})[f['kode']] = pts

    # zona jangkauan 5/10/15 menit (isochrone jaringan jalan)
    for menit in (15, 10, 5):
        batas = menit * 60
        lines = []
        for u, nb in adj.items():
            if t_walk.get(u, 1e18) > batas: continue
            for v, L, _ in nb:
                if v > u and t_walk.get(v, 1e18) <= batas:
                    lines.append(LineString([(coord[u][1], coord[u][0]), (coord[v][1], coord[v][0])]))
        if not lines: continue
        poly = unary_union([l.buffer(0.00036, resolution=3) for l in lines]).simplify(0.00008)
        zona_features.append({'type': 'Feature', 'properties': {'fakultas': f['kode'], 'menit': menit},
                              'geometry': json.loads(json.dumps(mapping(poly)))})
    print('selesai:', f['kode'])

# ---------- 4. fasilitas sekitar ----------
def kategori(t):
    a, s = t.get('amenity', ''), t.get('shop', '')
    if s in ('laundry', 'dry_cleaning'): return 'laundry'
    if a in ('restaurant', 'fast_food', 'cafe', 'food_court'): return 'makan'
    if s in ('convenience', 'supermarket'): return 'minimarket'
    if a in ('pharmacy', 'clinic', 'doctors', 'hospital'): return 'kesehatan'
    if a == 'place_of_worship': return 'ibadah'
    if a in ('atm', 'bank'): return 'atm'
    if s in ('copyshop', 'stationery'): return 'fotokopi'
    if t.get('highway') == 'bus_stop': return 'halte'
    return None


fas = []
for e in osm['elements']:
    t = e.get('tags', {})
    c = kategori(t)
    if not c or (e['type'] == 'way' and 'highway' in t and c != 'halte'): continue
    lat, lng = pusat(e)
    fas.append({'kategori': c, 'nama': t.get('name') or '(tanpa nama di OSM)', 'lat': lat, 'lng': lng})
print('fasilitas OSM:', len(fas))

KAT = ['makan', 'minimarket', 'laundry', 'kesehatan', 'ibadah', 'atm', 'fotokopi', 'halte']
for k in kos:
    k['fasilitas_sekitar_400m'] = {c: 0 for c in KAT}
    k['fasilitas_terdekat_m'] = {}
    for x in fas:
        d = jarak_m((k['lat'], k['lng']), (x['lat'], x['lng']))
        if d <= 400: k['fasilitas_sekitar_400m'][x['kategori']] += 1
        if d < k['fasilitas_terdekat_m'].get(x['kategori'], 1e9): k['fasilitas_terdekat_m'][x['kategori']] = round(d)

# ---------- 5. harga wajar ----------
def punya(k, kata):
    return any(kata.lower() == x.lower() for x in k['fasilitas_kamar'] + k['fasilitas_kamar_mandi'] + k['fasilitas_bersama'])


for k in kos:
    k['ac'] = punya(k, 'AC')
    k['km_dalam'] = punya(k, 'K. Mandi Dalam')
    k['wifi'] = punya(k, 'WiFi')
berharga = [o for o in kos if o['harga_bulan']]
for k in kos:
    k.setdefault('data_lengkap', True)
    if not k['harga_bulan']:  # kos dari direktori: belum ada harga -> tidak dinilai
        k.update(harga_median_sekitar=None, harga_rasio=None, label_harga='Belum ada data harga', pembanding_harga=0)
        continue
    sejenis = [o['harga_bulan'] for o in berharga if o is not k and o['ac'] == k['ac']
               and jarak_m((k['lat'], k['lng']), (o['lat'], o['lng'])) <= 1500]
    if len(sejenis) < 4:
        sejenis = [o['harga_bulan'] for o in berharga if o is not k and o['ac'] == k['ac']]
    med = statistics.median(sejenis)
    r = k['harga_bulan'] / med
    k['harga_median_sekitar'] = round(med)
    k['harga_rasio'] = round(r, 2)
    k['label_harga'] = 'Di bawah rata-rata' if r < 0.85 else ('Di atas rata-rata' if r > 1.15 else 'Wajar')
    k['pembanding_harga'] = len(sejenis)

# ---------- 6. simpan GeoJSON ----------
fp = D / 'foto_kos.json'
FOTO = json.loads(fp.read_text(encoding='utf-8')) if fp.exists() else {}
rp = D / 'rating_gmaps.json'
RATING_GM = json.loads(rp.read_text(encoding='utf-8'))['data'] if rp.exists() else {}


def kunci_nama(n):
    """Nama kos tanpa 'Tipe A', 'AC', dll. (sama dengan kunci di rating_gmaps.json)."""
    n = re.sub(r'\s+(Tipe|Type)\b.*$', '', n, flags=re.I)
    n = re.sub(r'\b(Non AC|AC|KM Dalam|Km Luar|Eksklusif|Ekslusif|Exclusive|VIP|Standar)\b', '', n, flags=re.I)
    return re.sub(r'\s+', ' ', n).strip()
# urut harga (ID K01... tetap sama untuk kos Mamikos); kos tanpa harga di belakang, urut nama
kos.sort(key=lambda k: (k['harga_bulan'] is None, k['harga_bulan'] or 0, k['nama'].lower()))
rute = {}
fitur_kos = []
for i, k in enumerate(kos, 1):
    kid = f'K{i:02d}'
    rute[kid] = k.pop('_rute')
    node = k.pop('_node')
    # alamat foto dari sumber (file tidak disalin; ditampilkan langsung dari server sumber)
    k['foto'] = FOTO.get(k['url_sumber'], [])
    # rating Google Maps (null = tidak ditemukan / belum ada rating)
    g = RATING_GM.get(kunci_nama(k['nama']))
    k['gmaps'] = ({'rating': g['rating'], 'ulasan': g['ulasan'], 'nama': g['nama_gmaps'],
                   'url': 'https://www.google.com/maps/place/?q=place_id:' + g['place_id']} if g else None)
    # titik Street View: di jalan terdekat, menghadap ke arah kos (bearing jalan -> kos)
    jl = coord[node]
    dy, dx = k['lat'] - jl[0], (k['lng'] - jl[1]) * math.cos(math.radians(jl[0]))
    k['street_view'] = {'lat': round(jl[0], 6), 'lng': round(jl[1], 6),
                        'arah': round(math.degrees(math.atan2(dx, dy)) % 360) if jarak_m(jl, (k['lat'], k['lng'])) > 3 else 0}
    # jam malam: hanya dari data sumber; yang tidak tercantum bisa dilengkapi manual (survei/chat pemilik)
    k['jam_malam'] = 'Tidak ada (akses 24 jam)' if k['akses_24_jam'] else 'Tidak tercantum di sumber'
    if not k.get('kecamatan'): k['kecamatan'] = 'Tembalang (sekitar)'
    props = {'id': kid, **{x: y for x, y in k.items() if x not in ('lat', 'lng')}}
    fitur_kos.append({'type': 'Feature', 'properties': props,
                      'geometry': {'type': 'Point', 'coordinates': [round(k['lng'], 6), round(k['lat'], 6)]}})


def fc(features): return {'type': 'FeatureCollection', 'features': features}


(D / 'kos.geojson').write_text(json.dumps(fc(fitur_kos), ensure_ascii=False), encoding='utf-8')
(D / 'fakultas.geojson').write_text(json.dumps(fc([{'type': 'Feature', 'properties': {x: y for x, y in f.items() if not x.startswith('_') and x not in ('lat', 'lng')},
    'geometry': {'type': 'Point', 'coordinates': [round(f['lng'], 6), round(f['lat'], 6)]}} for f in fak]), ensure_ascii=False), encoding='utf-8')
(D / 'fasilitas.geojson').write_text(json.dumps(fc([{'type': 'Feature', 'properties': {'kategori': x['kategori'], 'nama': x['nama']},
    'geometry': {'type': 'Point', 'coordinates': [round(x['lng'], 6), round(x['lat'], 6)]}} for x in fas]), ensure_ascii=False), encoding='utf-8')
(D / 'zona.geojson').write_text(json.dumps(fc(zona_features)), encoding='utf-8')
(D / 'rute.json').write_text(json.dumps(rute, separators=(',', ':')), encoding='utf-8')
# data.js: semua data dalam satu file JavaScript, supaya index.html bisa dibuka langsung
# (klik dua kali) tanpa server, dan juga jalan di GitHub Pages / Netlify.
bundle = {name: json.loads((D / f).read_text(encoding='utf-8')) for name, f in
          [('kos', 'kos.geojson'), ('fakultas', 'fakultas.geojson'), ('fasilitas', 'fasilitas.geojson'),
           ('zona', 'zona.geojson'), ('rute', 'rute.json')]}
bundle['dibuat'] = __import__('time').strftime('%Y-%m-%d')
(D / 'data.js').write_text('// Dibuat otomatis oleh scripts/3_analisis_spasial.py\nwindow.KOSDEKAT = '
                           + json.dumps(bundle, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
print('kos:', len(fitur_kos), '| fakultas:', len(fak), '| zona:', len(zona_features),
      '| ukuran data.js: %.0f KB' % ((D / 'data.js').stat().st_size / 1024))
