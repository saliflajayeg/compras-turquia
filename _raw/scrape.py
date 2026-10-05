"""Descarga productos de tiendas turcas con catálogo público (JSON).

- Tiendas Akinon: /list/?search_text=...&format=json
- Nishane (WooCommerce Store API, precios en EUR)

Salida: raw.json (lista de productos sin procesar). Reanudable: cachea cada
respuesta en cache/.
"""
import json, os, re, time, hashlib, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/128 Safari/537.36"
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "cache")
os.makedirs(CACHE, exist_ok=True)

HOGAR = ["halı", "kilim", "yolluk", "perde", "tül perde", "avize", "lamba", "abajur", "lambader",
         "aplik", "aydınlatma", "koltuk", "berjer", "sehpa", "yemek masası", "sandalye", "konsol",
         "komodin", "puf", "tv ünitesi", "kitaplık", "vazo", "ayna", "çerçeve", "tablo", "biblo",
         "dekoratif obje", "mumluk", "mum", "duvar saati", "tepsi", "sepet", "kırlent", "yapay çiçek",
         "nevresim takımı", "pike", "battaniye", "havlu", "bornoz", "masa örtüsü", "yatak örtüsü",
         "çay bardağı", "kahve fincanı", "yemek takımı", "tencere", "demlik", "çaydanlık", "kase",
         "oda kokusu", "parfüm", "tül", "fon perde", "stor perde", "karartma perde", "güneşlik"]

STORES = {
    # dominio: (nombre visible, términos, páginas máx por término)
    "www.madamecoco.com": ("Madame Coco", HOGAR, 2),
    "www.mudo.com.tr": ("Mudo", HOGAR, 2),
    "www.evidea.com": ("Evidea", HOGAR, 2),
    "www.enzahome.com.tr": ("Enza Home", HOGAR, 2),
    "www.chakra.com.tr": ("Chakra", HOGAR, 2),
    "www.porland.com": ("Porland", ["çay bardağı", "kahve fincanı", "yemek takımı", "vazo", "demlik", "kase", "tabak"], 2),
    "www.koton.com": ("Koton", ["parfüm"], 3),
    "www.atelierrebul.com.tr": ("Atelier Rebul", [""], 20),
}


def get(url, accept="application/json"):
    key = os.path.join(CACHE, hashlib.md5(url.encode()).hexdigest() + ".json")
    if os.path.exists(key):
        with open(key, encoding="utf-8") as f:
            return json.load(f)
    for intento in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
            with urllib.request.urlopen(req, timeout=30) as r:
                data = json.loads(r.read().decode("utf-8"))
            with open(key, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False)
            time.sleep(0.3)
            return data
        except Exception as e:
            print("  error", url, e)
            time.sleep(2 + intento * 3)
    return None


def akinon_term(domain, store, term, maxpages):
    out = []
    for page in range(1, maxpages + 1):
        q = urllib.parse.urlencode({"search_text": term, "format": "json", "page": page})
        d = get(f"https://{domain}/list/?{q}")
        if not d or not d.get("products"):
            break
        for p in d["products"]:
            imgs = [i["image"] for i in (p.get("productimage_set") or []) if i.get("image")]
            if not imgs or not p.get("price"):
                continue
            colors = []
            for v in (p.get("extra_data") or {}).get("variants", []) or []:
                for o in v.get("options", []) or []:
                    if o.get("label"):
                        colors.append(o["label"])
            attrs = p.get("attributes") or {}
            out.append({
                "store": store, "domain": domain, "term": term,
                "id": f"{domain}:{p.get('base_code') or p['pk']}",
                "name": p["name"], "price": float(p["price"]),
                "retail": float(p.get("retail_price") or p["price"]),
                "currency": (p.get("currency_type") or "try").upper(),
                "img": imgs[0], "imgs": imgs[:4],
                "url": f"https://{domain}{p.get('absolute_url', '')}",
                "in_stock": p.get("in_stock", True),
                "colors": colors[:8],
                "color": attrs.get("renk") or attrs.get("filtre_renk") or "",
                "size": attrs.get("EbatBoyut") or attrs.get("ebat") or attrs.get("boyut") or "",
                "material": attrs.get("materyal") or "",
                "origin": attrs.get("uretim_yeri") or "",
            })
        pag = d.get("pagination") or {}
        if page >= pag.get("num_pages", 1):
            break
    return out


JSONLD_PAGES = [("Taç", "www.tac.com.tr", p) for p in ["perde", "tul-perde", "fon-perde", "stor-perde", "hazir-perde", "nevresim-takimi", "pike", "battaniye", "havlu"]] +     [("Linens", "www.linens.com.tr", p) for p in ["perde", "hali", "nevresim-takimi", "havlu"]]


def get_html(url):
    key = os.path.join(CACHE, hashlib.md5(url.encode()).hexdigest() + ".html")
    if os.path.exists(key):
        return open(key, encoding="utf-8").read()
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=30) as r:
            h = r.read().decode("utf-8", "ignore")
        open(key, "w", encoding="utf-8").write(h)
        time.sleep(0.3)
        return h
    except Exception as e:
        print("  error", url, e)
        return ""


def jsonld_list(store, domain, path):
    out = []
    h = get_html(f"https://{domain}/{path}")
    for m in re.findall(r'<script[^>]*ld\+json[^>]*>(.*?)</script>', h, re.S):
        try:
            d = json.loads(m)
        except Exception:
            continue
        if d.get("@type") != "ItemList":
            continue
        for e in d.get("itemListElement", []):
            it = e.get("item") or {}
            of = it.get("offers") or {}
            if not it.get("image") or not of.get("price"):
                continue
            img = it["image"][0] if isinstance(it["image"], list) else it["image"]
            out.append({"store": store, "domain": domain, "term": path,
                        "id": f"{domain}:{it.get('sku') or it.get('url')}", "name": it["name"],
                        "price": float(of["price"]), "retail": float(of["price"]),
                        "currency": of.get("priceCurrency", "TRY"), "img": img, "imgs": [img],
                        "url": it.get("url", ""), "in_stock": "InStock" in of.get("availability", "InStock"),
                        "colors": [], "color": "", "size": "", "material": "", "origin": ""})
    return out


def nishane():
    out = []
    for page in range(1, 10):
        d = get(f"https://nishane.com/wp-json/wc/store/v1/products?per_page=50&page={page}")
        if not d:
            break
        for p in d:
            cats = [c["name"] for c in p.get("categories", [])]
            pr = p.get("prices") or {}
            if not p.get("images") or not pr.get("price"):
                continue
            minor = int(pr.get("currency_minor_unit", 2))
            sizes = []
            for a in p.get("attributes", []):
                if a.get("taxonomy") == "pa_size":
                    sizes = [t["name"] for t in a.get("terms", [])]
            out.append({
                "store": "Nishane", "domain": "nishane.com", "term": "nishane",
                "id": f"nishane:{p['id']}", "name": p["name"],
                "price": int(pr["price"]) / 10 ** minor, "retail": int(pr.get("regular_price") or pr["price"]) / 10 ** minor,
                "currency": pr.get("currency_code", "EUR"),
                "img": p["images"][0]["src"], "imgs": [i["src"] for i in p["images"][:4]],
                "url": p.get("permalink", ""), "in_stock": p.get("is_in_stock", True),
                "colors": [], "color": "", "size": ", ".join(sizes), "material": "", "origin": "Türkiye",
                "cats": cats,
                "desc": re.sub(r"<[^>]+>", " ", p.get("short_description") or "").strip()[:300],
            })
        if len(d) < 50:
            break
    return out


def main():
    jobs = []
    for dom, (name, terms, mp) in STORES.items():
        for t in terms:
            jobs.append((dom, name, t, mp))
    allp = []
    with ThreadPoolExecutor(max_workers=6) as ex:
        for res in ex.map(lambda j: akinon_term(*j), jobs):
            allp.extend(res)
    print("akinon", len(allp))
    for j in JSONLD_PAGES:
        allp.extend(jsonld_list(*j))
    print("jsonld", len(allp))
    n = nishane()
    print("nishane", len(n))
    allp.extend(n)
    with open(os.path.join(HERE, "raw.json"), "w", encoding="utf-8") as f:
        json.dump(allp, f, ensure_ascii=False)
    print("total", len(allp))


if __name__ == "__main__":
    main()
