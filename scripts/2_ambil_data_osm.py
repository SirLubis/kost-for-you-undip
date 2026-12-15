"""Langkah 2: ambil data OpenStreetMap (OSM) lewat Overpass API.

- jalan (untuk menghitung rute & waktu tempuh)
- gedung fakultas Undip
- fasilitas sekitar (laundry, warung, minimarket, apotek, masjid, ATM, fotokopi, halte)
Output: data/osm_mentah.json
"""
import json, time, urllib.request, urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
S, W, N, E = -7.085, 110.405, -7.020, 110.470  # batas wilayah studi (bbox)
BB = f'{S},{W},{N},{E}'

query = f"""
[out:json][timeout:120];
(
  way["highway"]["highway"!~"motorway|motorway_link|construction|proposed|raceway|bus_guideway"]({BB});
  nwr["name"~"Fakultas|Sekolah Vokasi|Rektorat|Widya Puraya",i]({BB});
  nwr["shop"~"laundry|dry_cleaning|convenience|supermarket|copyshop|stationery"]({BB});
  nwr["amenity"~"restaurant|fast_food|cafe|food_court|pharmacy|clinic|doctors|hospital|atm|bank|place_of_worship"]({BB});
  nwr["highway"="bus_stop"]({BB});
);
out body geom;
"""
SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
data = None
for url in SERVERS:
    try:
        req = urllib.request.Request(url, data=urllib.parse.urlencode({'data': query}).encode(),
                                     headers={'User-Agent': 'kosdekat-undip-tugas-webgis/1.0'})
        data = json.loads(urllib.request.urlopen(req, timeout=180).read())
        break
    except Exception as e:
        print('server gagal', url, e)
(ROOT / 'data' / 'osm_mentah.json').write_text(json.dumps(data), encoding='utf-8')
print('elemen OSM:', len(data['elements']))
# Data ketinggian diambil terpisah: scripts/2b_ambil_dem.py
