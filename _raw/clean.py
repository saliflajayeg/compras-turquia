"""raw.json -> data/productos.js  (clasifica, deduplica, traduce títulos al español)."""
import json, os, re, html
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

def low(s):
    return s.replace("I", "ı").replace("İ", "i").lower()

# (categoría, subcategoría ES, regex sobre nombre en minúsculas). Orden = prioridad.
RULES = [
    ("perfumes", "Ambientador", r"oda kokusu|oda spreyi|ev ?& ?oda|çubuklu|difüzör|reed diffuser|room spray"),
    ("perfumes", "Vela aromática", r"\bmum\b.*\d+ ?gr|kokulu mum|scented candle"),
    ("perfumes", "Colonia turca", r"kolonya"),
    ("perfumes", "Bruma corporal", r"body mist|vücut spreyi"),
    ("perfumes", "Perfume", r"parfüm|parfum|\bedp\b|\bedt\b|eau de|extrait"),
    ("iluminacion", "Lámpara de techo", r"avize|sarkıt|tavan lamba"),
    ("iluminacion", "Lámpara de pie", r"lambader"),
    ("iluminacion", "Aplique de pared", r"aplik"),
    ("iluminacion", "Lámpara de mesa", r"abajur|masa lamba|gece lamba"),
    ("iluminacion", "Lámpara", r"lamba|aydınlatma|led ışık|fener"),
    ("alfombras", "Alfombra de pasillo", r"yolluk"),
    ("alfombras", "Kilim", r"kilim"),
    ("alfombras", "Felpudo", r"paspas|kapı önü"),
    ("alfombras", "Alfombra de baño", r"banyo halı"),
    ("alfombras", "Alfombra", r"halı|\bhali\b|\bpost\b"),
    ("cortinas", "Visillo", r"(^|\s)tül(\s|$)"),
    ("cortinas", "Estor", r"\bstor\b"),
    ("cortinas", "Cortina", r"perde"),
    ("textil", "Mantel", r"masa örtüsü|runner|amerikan servis"),
    ("textil", "Funda nórdica", r"nevresim"),
    ("textil", "Colcha", r"pike|yatak örtüsü|yatak örtü"),
    ("textil", "Albornoz", r"bornoz"),
    ("textil", "Manta", r"battaniye|şal|plaid"),
    ("textil", "Edredón", r"yorgan"),
    ("textil", "Albornoz", r"bornoz"),
    ("textil", "Toalla", r"havlu"),
    ("textil", "Sábana", r"çarşaf"),
    ("cocina", "Vaso de té turco", r"çay bardağ|çay bardak"),
    ("cocina", "Taza de café turco", r"kahve fincan|türk kahvesi fincan|fincan takımı"),
    ("cocina", "Tetera turca", r"demlik|çaydanlık|semaver"),
    ("cocina", "Vajilla", r"yemek takımı|kahvaltı takımı"),
    ("cocina", "Taza", r"fincan|kupa|mug"),
    ("cocina", "Vaso", r"bardak"),
    ("cocina", "Plato", r"tabak"),
    ("cocina", "Cuenco", r"\bkase"),
    ("cocina", "Olla", r"tencere|düdüklü"),
    ("cocina", "Jarra", r"sürahi"),
    ("muebles", "Sofá rinconera", r"köşe takımı|köşe koltuk"),
    ("muebles", "Juego de sofás", r"koltuk takımı"),
    ("muebles", "Butaca", r"berjer|tekli koltuk|bergere"),
    ("muebles", "Sofá", r"koltuk|kanepe|çekyat|sedir"),
    ("muebles", "Mesa de centro", r"orta sehpa"),
    ("muebles", "Mesas nido", r"zigon"),
    ("muebles", "Mesa auxiliar", r"sehpa"),
    ("muebles", "Mesa de comedor", r"yemek masa"),
    ("muebles", "Silla", r"sandalye"),
    ("muebles", "Consola", r"konsol"),
    ("muebles", "Mesita de noche", r"komodin"),
    ("muebles", "Mueble TV", r"tv ünite|tv sehpa"),
    ("muebles", "Librería", r"kitaplık"),
    ("muebles", "Puf", r"\bpuf|tabure|bench"),
    ("muebles", "Mesa", r"\bmasa\b"),
    ("muebles", "Cómoda", r"şifonyer|dresuar"),
    ("muebles", "Armario", r"gardırop|dolap"),
    ("muebles", "Cama", r"karyola|yatak başlığı|baza"),
    ("decoracion", "Espejo", r"ayna"),
    ("decoracion", "Jarrón", r"vazo"),
    ("decoracion", "Cuadro", r"tablo|kanvas"),
    ("decoracion", "Marco de fotos", r"çerçeve"),
    ("decoracion", "Portavelas", r"mumluk|şamdan|fenerlik"),
    ("decoracion", "Vela", r"\bmum\b"),
    ("decoracion", "Reloj de pared", r"saat"),
    ("decoracion", "Bandeja", r"tepsi"),
    ("decoracion", "Cesta", r"sepet"),
    ("decoracion", "Cojín", r"kırlent|yastık kılıf|dekoratif yastık"),
    ("decoracion", "Flores artificiales", r"yapay|çiçek"),
    ("decoracion", "Figura decorativa", r"biblo|obje|heykel|figür|dekoratif|aksesuar"),
]
RULES = [(c, s, re.compile(r)) for c, s, r in RULES]

COLORS = {
    "beyaz": "Blanco", "siyah": "Negro", "gri": "Gris", "antrasit": "Antracita", "bej": "Beige",
    "krem": "Crema", "ekru": "Crudo", "lacivert": "Azul marino", "mavi": "Azul", "yeşil": "Verde",
    "yesil": "Verde", "kırmızı": "Rojo", "pembe": "Rosa", "mor": "Morado", "lila": "Lila", "sarı": "Amarillo",
    "turuncu": "Naranja", "kahverengi": "Marrón", "kahve": "Marrón", "altın": "Dorado", "gold": "Dorado",
    "gümüş": "Plateado", "silver": "Plateado", "natural": "Natural", "naturel": "Natural", "vizon": "Visón",
    "somon": "Salmón", "bordo": "Burdeos", "hardal": "Mostaza", "şeffaf": "Transparente",
    "çok renkli": "Multicolor", "renkli": "Multicolor", "multi": "Multicolor", "taş": "Piedra",
    "haki": "Caqui", "turkuaz": "Turquesa", "mint": "Verde menta", "indigo": "Índigo", "petrol": "Azul petróleo",
    "pudra": "Rosa empolvado", "rose": "Rosa", "bakır": "Cobre", "kum": "Arena", "camel": "Camel",
    "füme": "Gris humo", "yağ yeşili": "Verde oliva", "açık gri": "Gris claro", "koyu gri": "Gris oscuro",
    "açık mavi": "Azul claro", "lacivert-beyaz": "Azul marino/blanco", "beyaz-gri": "Blanco/gris",
    "ceviz": "Nogal", "meşe": "Roble", "kiremit": "Teja", "ahşap": "Madera", "mercan": "Coral",
}
MATERIALS = {"pamuk": "algodón", "keten": "lino", "kadife": "terciopelo", "porselen": "porcelana",
             "cam": "vidrio", "seramik": "cerámica", "ahşap": "madera", "metal": "metal", "mermer": "mármol",
             "bambu": "bambú", "jüt": "yute", "polyester": "poliéster", "yün": "lana", "ipek": "seda",
             "rattan": "ratán", "hasır": "mimbre", "kristal": "cristal", "deri": "piel", "pirinç": "latón"}

GENERIC = set(low(w) for w in """ve ile için set takım takımı adet li lı lu lü çift tek kişilik dekoratif yuvarlak kare
dikdörtgen oval hazır kolay özel koleksiyonu koleksiyon büyük küçük orta mini maxi xl l m s büyük yeni the and of de da büyük boy""".split())

CAT_LABEL = {
    "perfumes": "Perfumes y fragancias", "alfombras": "Alfombras", "decoracion": "Decoración",
    "iluminacion": "Iluminación", "muebles": "Muebles", "cortinas": "Cortinas",
    "textil": "Textil de hogar", "cocina": "Cocina y té turco",
}

EXCLUDE = re.compile(r"hoparlör|peçetelik|kulaklık|şarj|kılıf telefon|oyuncak|kalem|ajanda|defter|çorap|tişört|pijama|elbise|ayakkabı|çanta|terlik|bebek bezi|şampuan|deodorant")

BRAND_PREFIX = re.compile(r"^(evidea (soft|deco|kitchen|home|bath|garden)|evidea|porland|mudo( concept)?|chakra|madame coco|taç|tac|enza home|linens|atelier rebul|koton)\s+", re.I)

def classify(name, store):
    n = low(name)
    if EXCLUDE.search(n):
        return None, None
    for c, s, rx in RULES:
        if rx.search(n):
            return c, s
    if store == "Nishane":
        return "perfumes", "Perfume"
    return None, None

def find_color(p):
    cand = [p.get("color") or ""]
    n = low(p["name"])
    tail = n.split(" - ")[-1] if " - " in n else ""
    cand += [tail]
    for c in cand:
        c = low(c).strip()
        if c in COLORS:
            return COLORS[c]
    for k in sorted(COLORS, key=len, reverse=True):
        if re.search(r"(^|[\s\-/])" + re.escape(k) + r"($|[\s\-/])", n):
            return COLORS[k]
    return ""

def find_size(p):
    n = p["name"]
    m = re.search(r"(\d+(?:[.,]\d+)?)\s*[xX×*]\s*(\d+(?:[.,]\d+)?)(?:\s*[xX×*]\s*(\d+))?\s*(cm)?", n)
    if m:
        dims = "x".join(g for g in m.groups()[:3] if g)
        return dims + " cm"
    m = re.search(r"(\d+(?:[.,]\d+)?)\s*(ml|gr|g|cl|lt|l|cm)\b", n, re.I)
    if m:
        return f"{m.group(1)} {m.group(2).lower()}"
    s = (p.get("size") or "").strip()
    if s and re.search(r"\d", s) and len(s) < 30:
        return s.replace(" X ", "x").replace(" x ", "x")
    return ""

def find_material(p):
    n = low(p["name"] + " " + (p.get("material") or ""))
    for k, v in MATERIALS.items():
        if re.search(r"\b" + k, n):
            return v
    return ""

def model_name(p, sub):
    """Nombre de la colección/modelo: primeras palabras propias antes del tipo."""
    name = p["name"]
    if p["store"] == "Nishane":
        return name.title()
    base = BRAND_PREFIX.sub("", name.split(" - ")[0])
    words = re.findall(r"[^\s\-/,()%]+", base)
    out = []
    for w in words:
        lw = low(w)
        if re.match(r"^\d", w) or lw in GENERIC:
            break
        hit = any(rx.search(lw) for _, _, rx in RULES)
        if hit:
            if not out:
                continue
            break
        if lw in COLORS or lw in MATERIALS:
            break
        out.append(w.capitalize() if w.isupper() and len(w) > 3 else w)
        if len(out) == 2:
            break
    m = " ".join(out)
    if p["store"] == "Atelier Rebul" and low(m).startswith("atelier"):
        m = ""
    return m

def title(p, sub, color, size):
    m = model_name(p, sub)
    if p["store"] == "Atelier Rebul" and sub in ("Perfume", "Colonia turca", "Ambientador", "Bruma corporal", "Vela aromática"):
        mm = re.match(r"^(.*?)(?:\s+(?:kolonya|eau|edp|edt|parfüm|çubuklu|oda|ev|mum|body|medium|refill|sıvı|el)\b)", p["name"], re.I)
        m = (mm.group(1) if mm else p["name"].split()[0]).strip()
        m = m.replace("İstanbul", "Estambul")
    t = sub + (f" {m}" if m else "")
    return t

def weight_kg(cat, sub, size):
    if cat == "alfombras":
        m = re.match(r"(\d+(?:[.,]\d+)?)x(\d+(?:[.,]\d+)?)", size or "")
        if m:
            a = float(m.group(1).replace(",", ".")) * float(m.group(2).replace(",", ".")) / 10000
            if 0.05 < a < 20:
                return round(max(0.5, a * 2.2), 1)
        return 4
    return {"perfumes": 0.5, "iluminacion": 3, "cortinas": 1.5, "textil": 2, "cocina": 1.5,
            "decoracion": 1.5, "muebles": None}[cat]

def main():
    raw = json.load(open(os.path.join(HERE, "raw.json"), encoding="utf-8"))
    seen, items = set(), []
    skipped = Counter()
    for p in raw:
        if p["id"] in seen:
            continue
        if p["store"] == "Koton" and not re.search(r"parfüm|parfum|edp|edt|body mist", low(p["name"])):
            continue
        p["name"] = html.unescape(p["name"]).strip()
        cat, sub = classify(p["name"], p["store"])
        if not cat:
            skipped[p["store"]] += 1
            continue
        if p["store"] == "Nishane" and not any(c in ("Perfumes", "Extrait de Parfum", "Hair Perfume", "Rumi Collection") or "Collection" in c for c in p.get("cats", [])) and cat != "perfumes":
            continue
        seen.add(p["id"])
        color, size = find_color(p), find_size(p)
        price = p["price"]
        old = p["retail"] if p["retail"] > price * 1.02 else None
        items.append({
            "id": len(items) + 1, "src": p["id"],
            "t": title(p, sub, color, size), "tr": p["name"], "c": cat, "s": sub,
            "col": color, "sz": size, "mat": find_material(p),
            "p": round(price, 2), "o": round(old, 2) if old else None, "cur": p["currency"],
            "st": p["store"], "u": p["url"], "img0": p["img"],
            "kg": weight_kg(cat, sub, size), "ncol": len(set(p.get("colors") or [])),
            "d": p.get("desc", ""),
        })
    # limitar para que el catálogo cargue rápido en móvil: máx por (tienda, subcategoría)
    by = defaultdict(list)
    for it in items:
        by[(it["st"], it["s"])].append(it)
    final = []
    for k, lst in by.items():
        lst.sort(key=lambda x: (x["o"] is None, -x["p"]))
        final.extend(lst[:40])
    final.sort(key=lambda x: (x["c"], x["s"], x["p"]))
    for i, it in enumerate(final):
        it["id"] = i + 1
    print("items", len(items), "final", len(final), "skipped", dict(skipped))
    print(Counter(x["c"] for x in final))
    print(Counter(x["s"] for x in final).most_common(80))
    json.dump(final, open(os.path.join(HERE, "clean.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)

if __name__ == "__main__":
    main()
