"""clean.json -> data/productos.js  (las miniaturas las genera tools/thumbs.py)."""
import json, os, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def main():
    items = json.load(open(os.path.join(HERE, "clean.json"), encoding="utf-8"))
    rows = []
    for it in items:
        name = hashlib.md5(it["src"].encode()).hexdigest()[:12] + ".webp"
        rows.append([it["id"], it["t"], it["tr"], it["c"], it["s"], it["col"], it["sz"], it["mat"],
                     it["p"], it["o"], it["cur"], it["st"], it["u"], name, it["img0"], it["kg"], it["ncol"], it["d"]])
    fields = ["id", "t", "tr", "c", "s", "col", "sz", "mat", "p", "o", "cur", "st", "u", "img", "r", "kg", "ncol", "d"]
    js = ("// Generado por _raw/build.py — no editar a mano.\n"
          "window.PRODUCTOS_FECHA = \"05/10/2026\";\n"
          f"window.PRODUCTOS_CAMPOS = {json.dumps(fields)};\n"
          f"window.PRODUCTOS = {json.dumps(rows, ensure_ascii=False, separators=(',', ':'))};\n")
    open(os.path.join(ROOT, "data", "productos.js"), "w", encoding="utf-8").write(js)
    print("productos", len(rows), "KB", round(len(js.encode()) / 1e3))


if __name__ == "__main__":
    main()
