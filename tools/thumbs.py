"""Genera miniaturas ligeras (img/p/*.webp, 360 px) a partir de data/productos.js.

Se ejecuta en GitHub Actions al publicar (conexión rápida). En local es opcional:
si falta una miniatura, la web carga la foto original de la tienda.
"""
import io, json, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "img", "p")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/128 Safari/537.36"
os.makedirs(OUT, exist_ok=True)

js = open(os.path.join(ROOT, "data", "productos.js"), encoding="utf-8").read()
fields = json.loads(re.search(r"PRODUCTOS_CAMPOS = (\[.*?\]);", js).group(1))
rows = json.loads(re.search(r"window.PRODUCTOS = (\[.*\]);", js, re.S).group(1))
I_IMG, I_R = fields.index("img"), fields.index("r")


def fetch(row):
    path = os.path.join(OUT, row[I_IMG])
    if os.path.exists(path):
        return True
    for _ in range(2):
        try:
            req = urllib.request.Request(row[I_R], headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                im = Image.open(io.BytesIO(r.read())).convert("RGB")
            im.thumbnail((360, 480))
            im.save(path, "WEBP", quality=68, method=4)
            return True
        except Exception as e:
            err = e
    print("  error", row[I_R], err, file=sys.stderr)
    return False


with ThreadPoolExecutor(max_workers=int(os.environ.get("WORKERS", "16"))) as ex:
    ok = sum(ex.map(fetch, rows))
print(f"miniaturas {ok}/{len(rows)}")
