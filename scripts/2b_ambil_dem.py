"""Langkah 2b: grid ketinggian (DEM Copernicus 90 m via Open-Meteo) untuk analisis tanjakan.
Output: data/dem_grid.json (60 x 60 titik di wilayah studi)
"""
import json, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
S, W, N, E = -7.085, 110.405, -7.020, 110.470
NY, NX = 60, 60
pts = [(S + (N - S) * i / (NY - 1), W + (E - W) * j / (NX - 1)) for i in range(NY) for j in range(NX)]
elev = [None] * len(pts)
for k in range(0, len(pts), 100):
    chunk = pts[k:k + 100]
    q = 'latitude=' + ','.join(f'{p[0]:.5f}' for p in chunk) + '&longitude=' + ','.join(f'{p[1]:.5f}' for p in chunk)
    while True:
        try:
            r = json.loads(urllib.request.urlopen('https://api.open-meteo.com/v1/elevation?' + q, timeout=60).read())
            elev[k:k + len(chunk)] = r['elevation']
            break
        except Exception as e:
            print('tunggu (batas akses API):', e); time.sleep(65)
    print('chunk', k // 100 + 1, '/', len(pts) // 100)
    time.sleep(1.5)
(ROOT / 'data' / 'dem_grid.json').write_text(json.dumps({'S': S, 'W': W, 'N': N, 'E': E, 'NY': NY, 'NX': NX, 'elev': elev}), encoding='utf-8')
print('selesai, min', min(elev), 'max', max(elev))
