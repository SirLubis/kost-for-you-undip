"""Langkah 1d: daftar ALAMAT (URL) foto kos dari halaman publik Mamikos.

File foto TIDAK diunduh/disalin ke proyek ini. Website hanya menampilkan foto langsung dari server
Mamikos, dengan keterangan "Foto: Mamikos" dan tautan ke halaman aslinya (hak cipta tetap milik sumber).
Foto pemilik (owner_photo_url) sengaja TIDAK diambil (privasi).
Output: data/foto_kos.json  ->  { url_sumber: [ {kecil, besar, ket}, ... ] }
"""
import json, re, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36'}
MAKS_FOTO = 8


def detail(url):
    for coba in range(4):
        try:
            t = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read().decode('utf-8', 'ignore')
            break
        except Exception:
            if coba == 3: raise
            time.sleep(5 * (coba + 1))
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


kos = json.loads((ROOT / 'data' / 'kos_mentah.json').read_text(encoding='utf-8'))
hasil = {}
for n, k in enumerate(kos, 1):
    try:
        d = detail(k['url_sumber'])
    except Exception as e:
        print('gagal', k['nama'], e); continue
    foto = []
    for c in d.get('cards') or []:
        u = c.get('photo_url') or c.get('url') or {}
        if not u.get('medium'): continue
        ket = re.sub(r'\s+', ' ', str(c.get('description') or c.get('title') or '')).strip()
        foto.append({'kecil': u.get('small') or u['medium'], 'besar': u.get('large') or u['medium'], 'ket': ket[:80]})
        if len(foto) >= MAKS_FOTO: break
    hasil[k['url_sumber']] = foto
    print(n, k['nama'], len(foto), 'foto')
    time.sleep(1.5)

(ROOT / 'data' / 'foto_kos.json').write_text(json.dumps(hasil, ensure_ascii=False, indent=1), encoding='utf-8')
print('tersimpan:', len(hasil), 'kos,', sum(len(v) for v in hasil.values()), 'alamat foto')
