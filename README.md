# Compras Turquía

Catálogo de productos de tiendas turcas (perfumes, alfombras, decoración, lámparas, muebles, cortinas, textil, té y cocina) con precio en FCFA y pedido por WhatsApp.

- Web estática: `index.html`, `styles.css`, `app.js`.
- **Ajustes del negocio** (tipo de cambio, margen, envío por kg, WhatsApp): `config.js`.
- Datos: `data/productos.js` (generado).
- Local: `iniciar-compras-turquia.bat` → http://localhost:3077

## Actualizar el catálogo

```
cd _raw
python scrape.py   # descarga productos (usa caché en _raw/cache; bórrala para precios nuevos)
python clean.py    # clasifica y traduce títulos
python build.py    # escribe data/productos.js
```

Las miniaturas (`img/p/`) se generan en GitHub Actions al publicar (`tools/thumbs.py`).
Fuentes: Madame Coco, Mudo, Evidea, Enza Home, Chakra, Porland, Koton, Atelier Rebul (API pública Akinon), Taç (JSON-LD), Nishane (WooCommerce, EUR).
