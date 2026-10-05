(() => {
  "use strict";
  const C = window.CONFIG;
  const F = window.PRODUCTOS_CAMPOS;
  const P = window.PRODUCTOS.map((r) => {
    const o = {};
    F.forEach((k, i) => (o[k] = r[i]));
    return o;
  });
  const BY_ID = new Map(P.map((p) => [p.id, p]));

  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i");
  const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  /* ---------- Categorías ---------- */
  const ICON = {
    perfumes: '<path d="M9 3h6v3H9zM8 6h8l1 3H7zM6.5 9h11a1.5 1.5 0 0 1 1.5 1.5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-8.5A1.5 1.5 0 0 1 6.5 9Z"/><circle cx="12" cy="15" r="2.5"/>',
    alfombras: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><rect x="7.5" y="6.5" width="9" height="11"/><path d="M12 9l2.5 3-2.5 3-2.5-3z"/><path d="M4 1.5v1.5M8 1.5v1.5M12 1.5v1.5M16 1.5v1.5M20 1.5v1.5M4 21v1.5M8 21v1.5M12 21v1.5M16 21v1.5M20 21v1.5"/>',
    decoracion: '<path d="M9 3h6M10 3v3c-3 1.5-4 4-4 7a6 6 0 0 0 12 0c0-3-1-5.5-4-7V3"/><path d="M7 14h10"/>',
    iluminacion: '<path d="M12 2v4M8 6h8l3 8H5z"/><path d="M10 14a2 2 0 0 0 4 0M12 18v3M8 21h8"/>',
    muebles: '<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 11a2 2 0 0 1 2 2v2h14v-2a2 2 0 1 1 4 0v4H1v-4a2 2 0 0 1 2-2Z" transform="translate(0 0) scale(1)"/><path d="M4 17v3M20 17v3"/>',
    cortinas: '<path d="M3 3h18"/><path d="M5 3c0 6 1 11 4 18H5zM19 3c0 6-1 11-4 18h4z"/><path d="M9 3c0 5 .5 9 2 13M15 3c0 5-.5 9-2 13"/>',
    textil: '<path d="M3 8l9-4 9 4v10l-9 4-9-4z"/><path d="M3 8l9 4 9-4M12 12v10"/>',
    cocina: '<path d="M6 10h11v4a5.5 5.5 0 0 1-11 0z"/><path d="M17 11h1.5a2 2 0 0 1 0 4H17"/><path d="M8.5 3c-1 1.3 1 2.2 0 3.5M11.5 3c-1 1.3 1 2.2 0 3.5M14.5 3c-1 1.3 1 2.2 0 3.5"/><path d="M5 21h13"/>',
    todo: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  };
  const CATS = [
    ["todo", "Todo"], ["perfumes", "Perfumes"], ["alfombras", "Alfombras"], ["decoracion", "Decoración"],
    ["iluminacion", "Lámparas"], ["muebles", "Muebles"], ["cortinas", "Cortinas"], ["textil", "Textil hogar"],
    ["cocina", "Té y cocina"],
  ];
  const CAT_LABEL = Object.fromEntries(CATS);
  const CAT_TITLE = { todo: "Todos los productos", perfumes: "Perfumes y fragancias", alfombras: "Alfombras y kilims", decoracion: "Decoración", iluminacion: "Lámparas e iluminación", muebles: "Muebles", cortinas: "Cortinas y visillos", textil: "Textil de hogar", cocina: "Té turco, café y cocina" };
  const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

  /* ---------- Precios ---------- */
  const rate = (cur) => (cur === "EUR" ? C.TASA_EUR : C.TASA_TRY);
  const up = (n) => Math.ceil(n / C.REDONDEO) * C.REDONDEO;
  for (const p of P) {
    p.fc = up(p.p * rate(p.cur) * (1 + C.MARGEN));
    p.fo = p.o ? up(p.o * rate(p.cur) * (1 + C.MARGEN)) : null;
    p.off = p.fo ? Math.round((1 - p.fc / p.fo) * 100) : 0;
    p.ship = C.ENVIO_FCFA_KG && p.kg ? up(p.kg * C.ENVIO_FCFA_KG) : null;
    p.hay = norm([p.t, p.s, p.tr, p.col, p.mat, p.sz, p.st, CAT_TITLE[p.c]].join(" "));
    // orden "recomendados": mezcla tiendas y precios para que la primera vista sea variada
    p.rk = ((p.id * 2654435761) % 1000) / 1000;
  }
  const curSym = (c) => (c === "EUR" ? "€" : "TL");

  /* ---------- Estado ---------- */
  const st = { q: "", cat: "todo", sub: "", sort: "rel", min: null, max: null, stores: new Set(), onlyOff: false, shown: 48 };
  let cart = store.get("ct_cart", []); // [{id, n}]
  cart = cart.filter((x) => BY_ID.has(x.id));

  /* ---------- Hero ---------- */
  const storesAll = [...new Set(P.map((p) => p.st))].sort();
  $("#heroStats").innerHTML =
    `<span><b>${fmt(P.length)}</b> productos</span><span><b>${storesAll.length}</b> tiendas turcas</span><span>Precios en <b>FCFA</b></span><span>Pedido por <b>WhatsApp</b></span>`;
  $("#fecha").textContent = window.PRODUCTOS_FECHA || "";
  $("#waNum").textContent = C.WHATSAPP_VISIBLE;
  $("#footWa").href = wa("Hola, quiero información sobre compras en Turquía.");
  $("#emptyWa").addEventListener("click", (e) => {
    e.currentTarget.href = wa(`Hola, busco este producto de Turquía: ${st.q || "(te mando foto)"}. ¿Me lo podéis conseguir?`);
  });
  $("#howPay").textContent = `Pagas un anticipo del ${C.ANTICIPO} para que hagamos la compra en la tienda turca; el resto al recoger.`;
  $("#howTime").textContent = `Lo enviamos desde Estambul y te avisamos para recogerlo en Malabo. Plazo habitual: ${C.PLAZO}.`;
  $("#faqShip").textContent = C.ENVIO_FCFA_KG
    ? `El precio del producto no incluye el envío. En cada ficha verás el envío estimado por avión (${fmt(C.ENVIO_FCFA_KG)} FCFA/kg según peso aproximado). Los muebles se cotizan aparte.`
    : "El precio del producto no incluye el envío Turquía → Malabo. Te lo calculamos por WhatsApp según el peso y tamaño de tu pedido.";

  /* ---------- Categorías UI ---------- */
  const countBy = (k) => P.reduce((m, p) => ((m[p[k]] = (m[p[k]] || 0) + 1), m), {});
  const catCount = countBy("c");
  $("#cats").innerHTML = CATS.map(([k, l]) =>
    `<button class="cat" type="button" data-cat="${k}" aria-pressed="${k === st.cat}">${svg(k)}<span>${l}</span><small>${fmt(k === "todo" ? P.length : catCount[k] || 0)}</small></button>`).join("");
  $("#cats").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    st.cat = b.dataset.cat;
    st.sub = "";
    st.shown = 48;
    render(true);
  });
  $("#subs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sub]");
    if (!b) return;
    st.sub = st.sub === b.dataset.sub ? "" : b.dataset.sub;
    st.shown = 48;
    render();
  });

  /* ---------- Búsqueda ---------- */
  // sinónimos para que funcione escribiendo como habla la gente
  const SYN = { lampara: "lampara", luz: "lampara", luces: "lampara", alfombra: "alfombra", tapete: "alfombra", te: "te turco", cafe: "cafe", sofa: "sofa", sillon: "sofa butaca", cortina: "cortina visillo estor", perfume: "perfume colonia", olor: "ambientador perfume", cama: "funda nordica colcha cama", vaso: "vaso", taza: "taza", espejo: "espejo", jarron: "jarron", velas: "vela", cuadro: "cuadro", reloj: "reloj" };
  function matches(p, words) {
    return words.every((w) => {
      if (p.hay.includes(w)) return true;
      const s = SYN[w];
      return s ? s.split(" ").some((x) => p.hay.includes(x)) : w.length > 3 && w.endsWith("s") && p.hay.includes(w.slice(0, -1));
    });
  }
  let qTimer;
  $("#q").addEventListener("input", (e) => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => { st.q = e.target.value.trim(); st.shown = 48; render(); }, 160);
  });
  $("#searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    st.q = $("#q").value.trim();
    st.shown = 48;
    render(true);
    $("#q").blur();
  });
  $("#sort").addEventListener("change", (e) => { st.sort = e.target.value; render(); });

  /* ---------- Filtros ---------- */
  const fd = $("#fd");
  const sc = countBy("st");
  $("#stores").innerHTML = storesAll.map((s) => `<label><input type="checkbox" value="${esc(s)}"> ${esc(s)} <small>${fmt(sc[s])}</small></label>`).join("");
  const QP = [["Menos de 10.000", null, 10000], ["10.000 – 50.000", 10000, 50000], ["50.000 – 200.000", 50000, 200000], ["Más de 200.000", 200000, null]];
  $("#quickPrice").innerHTML = QP.map((q, i) => `<button class="sub" type="button" data-qp="${i}">${q[0]}</button>`).join("");
  $("#quickPrice").addEventListener("click", (e) => {
    const b = e.target.closest("[data-qp]");
    if (!b) return;
    const q = QP[+b.dataset.qp];
    $("#pMin").value = q[1] ?? "";
    $("#pMax").value = q[2] ?? "";
    readFilters();
  });
  function readFilters() {
    st.min = +$("#pMin").value || null;
    st.max = +$("#pMax").value || null;
    st.stores = new Set([...$("#stores").querySelectorAll("input:checked")].map((i) => i.value));
    st.onlyOff = $("#onlyOff").checked;
    st.shown = 48;
    render();
  }
  fd.addEventListener("input", readFilters);
  $("#fReset").addEventListener("click", () => {
    $("#pMin").value = $("#pMax").value = "";
    fd.querySelectorAll("input[type=checkbox]").forEach((i) => (i.checked = false));
    readFilters();
  });
  $("#filtBtn").addEventListener("click", () => fd.showModal());

  /* ---------- Render ---------- */
  function filtered() {
    const words = norm(st.q).split(/\s+/).filter(Boolean);
    let r = P.filter((p) =>
      (st.cat === "todo" || p.c === st.cat) &&
      (!st.min || p.fc >= st.min) && (!st.max || p.fc <= st.max) &&
      (!st.stores.size || st.stores.has(p.st)) && (!st.onlyOff || p.off > 0) &&
      (!words.length || matches(p, words)));
    return r;
  }
  function sorted(r) {
    const s = st.sort;
    if (s === "asc") return r.sort((a, b) => a.fc - b.fc);
    if (s === "desc") return r.sort((a, b) => b.fc - a.fc);
    if (s === "off") return r.sort((a, b) => b.off - a.off || a.rk - b.rk);
    return r.sort((a, b) => (b.off > 0) - (a.off > 0) || a.rk - b.rk);
  }
  const grid = $("#grid");
  function imgTag(p, cls = "") {
    return `<img class="${cls}" src="img/p/${p.img}" data-r="${esc(p.r)}" alt="${esc(p.t)}" loading="lazy" decoding="async" onerror="if(this.dataset.r&&this.src!==this.dataset.r){this.src=this.dataset.r}">`;
  }
  const inCart = (id) => cart.some((x) => x.id === id);
  const plus = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function card(p) {
    const meta = [p.col, p.sz].filter(Boolean).join(" · ") || p.st;
    const on = inCart(p.id);
    return `<article class="card" data-id="${p.id}" tabindex="0" aria-label="${esc(p.t)}">
      <div class="card__img">${imgTag(p)}</div>
      ${p.off >= 5 ? `<span class="tag">−${p.off}%</span>` : ""}
      <button class="add${on ? " on" : ""}" type="button" data-add="${p.id}" aria-label="${on ? "Quitar de" : "Añadir a"} mi pedido">${on ? check : plus}</button>
      <div class="card__body">
        <span class="card__sub">${esc(p.s)}</span>
        <h3 class="card__t">${esc(p.t)}</h3>
        <span class="card__meta">${esc(meta)}</span>
        <div class="card__p"><span class="price">${fmt(p.fc)}<small>FCFA</small></span>${p.fo ? `<span class="old">${fmt(p.fo)}</span>` : ""}</div>
      </div>
    </article>`;
  }
  let last = [];
  function render(scroll) {
    document.querySelectorAll(".cat").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cat === st.cat));
    const base = filtered();
    // subcategorías dentro de la categoría elegida
    if (st.cat !== "todo") {
      const sc = base.reduce((m, p) => ((m[p.s] = (m[p.s] || 0) + 1), m), {});
      const subs = Object.entries(sc).sort((a, b) => b[1] - a[1]);
      $("#subs").innerHTML = subs.map(([s, n]) => `<button class="sub" type="button" data-sub="${esc(s)}" aria-pressed="${s === st.sub}">${esc(s)}<small>${n}</small></button>`).join("");
    } else $("#subs").innerHTML = "";
    last = sorted(st.sub ? base.filter((p) => p.s === st.sub) : base);
    $("#resTitle").textContent = st.q ? `Resultados para “${st.q}”` : st.sub || CAT_TITLE[st.cat];
    $("#resCount").textContent = `${fmt(last.length)} producto${last.length === 1 ? "" : "s"}${st.q && st.cat !== "todo" ? ` en ${CAT_LABEL[st.cat]}` : ""}`;
    grid.innerHTML = last.slice(0, st.shown).map(card).join("");
    $("#empty").hidden = last.length > 0;
    $("#moreBtn").hidden = last.length <= st.shown;
    $("#moreBtn").textContent = `Ver más productos (${fmt(last.length - st.shown)})`;
    const nf = (st.min ? 1 : 0) + (st.max ? 1 : 0) + st.stores.size + (st.onlyOff ? 1 : 0);
    $("#filtN").hidden = !nf;
    $("#filtN").textContent = nf;
    if (scroll) $("#catalogo").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $("#moreBtn").addEventListener("click", () => {
    const from = st.shown;
    st.shown += 48;
    grid.insertAdjacentHTML("beforeend", last.slice(from, st.shown).map(card).join(""));
    $("#moreBtn").hidden = last.length <= st.shown;
    $("#moreBtn").textContent = `Ver más productos (${fmt(last.length - st.shown)})`;
  });
  grid.addEventListener("click", (e) => {
    const a = e.target.closest("[data-add]");
    if (a) { toggleCart(+a.dataset.add, a); return; }
    const c = e.target.closest(".card");
    if (c) openProduct(+c.dataset.id);
  });
  grid.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.classList.contains("card")) openProduct(+e.target.dataset.id);
  });

  /* ---------- Ficha ---------- */
  const pd = $("#pd");
  let pdQty = 1;
  function openProduct(id) {
    const p = BY_ID.get(id);
    if (!p) return;
    pdQty = 1;
    const specs = [["Color", p.col], ["Medida", p.sz], ["Material", p.mat], ["Tienda", p.st], ["Colores disponibles", p.ncol > 1 ? `${p.ncol} colores (pregúntanos)` : ""]].filter((x) => x[1]);
    const ship = p.c === "muebles"
      ? `<div><span>Envío</span><span>por barco · a consultar</span></div>`
      : p.ship ? `<div><span>Envío estimado (≈${String(p.kg).replace(".", ",")} kg)</span><span>${fmt(p.ship)} FCFA</span></div>`
      : `<div><span>Envío a Malabo</span><span>a consultar</span></div>`;
    $("#pdBody").innerHTML = `<div class="pd">
      <div class="pd__img">${imgTag(p)}<button class="x" data-close type="button" aria-label="Cerrar">×</button></div>
      <div class="pd__info">
        <button class="x" data-close type="button" aria-label="Cerrar">×</button>
        <span class="pd__sub">${esc(p.s)} · ${esc(CAT_LABEL[p.c])}</span>
        <h2 id="pdTitle">${esc(p.t)}</h2>
        <p class="pd__tr" title="Nombre original en la tienda">${esc(p.tr)}</p>
        ${p.d ? `<p class="pd__desc">${esc(p.d)}</p>` : ""}
        <dl class="specs">${specs.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
        <div class="cost">
          <div><span>Precio en Turquía</span><span>${fmt(p.p)} ${curSym(p.cur)}${p.o ? ` <s class="muted">${fmt(p.o)}</s>` : ""}</span></div>
          <div class="tot"><span>Nuestro precio</span><span>${fmt(p.fc)} FCFA</span></div>
          ${ship}
          <span class="note">Precio calculado el ${esc(window.PRODUCTOS_FECHA)}. Te confirmamos disponibilidad y precio final por WhatsApp antes de pagar.</span>
        </div>
        <div class="pd__actions">
          <div class="qty" aria-label="Cantidad"><button type="button" data-q="-1" aria-label="Menos">−</button><span id="pdQ">1</span><button type="button" data-q="1" aria-label="Más">+</button></div>
          <button class="btn btn--red" type="button" id="pdAdd">Añadir a mi pedido</button>
        </div>
        <a class="btn btn--wa" id="pdWa" target="_blank" rel="noopener">${waIcon}Pedir solo este por WhatsApp</a>
        <p class="pd__src">Ver en la tienda original: <a href="${esc(p.u)}" target="_blank" rel="noopener nofollow">${esc(p.st)}</a></p>
      </div></div>`;
    const setWa = () => ($("#pdWa").href = wa(`Hola, quiero pedir este producto de Turquía:\n\n${line(p, pdQty)}\n\n¿Está disponible? ¿Cuánto sería con el envío a Malabo?`));
    setWa();
    $("#pdBody").querySelectorAll("[data-q]").forEach((b) => b.addEventListener("click", () => {
      pdQty = Math.max(1, Math.min(20, pdQty + +b.dataset.q));
      $("#pdQ").textContent = pdQty;
      setWa();
    }));
    $("#pdAdd").addEventListener("click", () => {
      const it = cart.find((x) => x.id === p.id);
      if (it) it.n += pdQty; else cart.push({ id: p.id, n: pdQty });
      saveCart();
      toast("Añadido a tu pedido");
      pd.close();
    });
    pd.showModal();
    pd.querySelector(".pd").scrollTop = 0;
  }

  /* ---------- Pedido ---------- */
  const cd = $("#cd");
  const waIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1c-.2.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2s.2-1.1.1-1.2l-.4-.2Z"/></svg>';
  function line(p, n) {
    const det = [p.col, p.sz].filter(Boolean).join(", ");
    return `• ${n} × ${p.t}${det ? ` (${det})` : ""} — ${fmt(p.fc)} FCFA c/u\n  Ref: ${p.st} · ${p.tr}\n  ${p.u}`;
  }
  function wa(text) { return `https://wa.me/${C.WHATSAPP}?text=${encodeURIComponent(text)}`; }
  function saveCart() {
    store.set("ct_cart", cart);
    const n = cart.reduce((s, x) => s + x.n, 0);
    $("#cartCount").hidden = !n;
    $("#cartCount").textContent = n;
    const b = $("#cartBtn");
    b.classList.remove("bump");
    void b.offsetWidth;
    b.classList.add("bump");
    grid.querySelectorAll("[data-add]").forEach((a) => {
      const on = inCart(+a.dataset.add);
      a.classList.toggle("on", on);
      a.innerHTML = on ? check : plus;
      a.setAttribute("aria-label", `${on ? "Quitar de" : "Añadir a"} mi pedido`);
    });
    if (cd.open) renderCart();
  }
  function toggleCart(id) {
    const i = cart.findIndex((x) => x.id === id);
    if (i >= 0) { cart.splice(i, 1); toast("Quitado de tu pedido"); }
    else { cart.push({ id, n: 1 }); toast("Añadido a tu pedido"); }
    saveCart();
  }
  function renderCart() {
    const items = cart.map((x) => ({ ...x, p: BY_ID.get(x.id) }));
    if (!items.length) {
      $("#cartList").innerHTML = `<div class="cempty"><p><b>Tu pedido está vacío</b></p><p>Pulsa “+” en cualquier producto para añadirlo.</p></div>`;
      $("#cartFoot").innerHTML = `<button class="btn btn--ghost" data-close type="button">Seguir mirando</button>`;
      return;
    }
    $("#cartList").innerHTML = items.map(({ p, n }) => `<div class="ci">
      ${imgTag(p)}
      <div><h4>${esc(p.t)}</h4><p>${esc([p.col, p.sz].filter(Boolean).join(" · ") || p.st)}</p><p>${fmt(p.fc)} FCFA c/u</p></div>
      <div class="ci__r"><b>${fmt(p.fc * n)}</b><div class="qty"><button type="button" data-cq="-1" data-id="${p.id}" aria-label="Menos">−</button><span>${n}</span><button type="button" data-cq="1" data-id="${p.id}" aria-label="Más">+</button></div></div>
    </div>`).join("");
    const tot = items.reduce((s, { p, n }) => s + p.fc * n, 0);
    const shipKnown = items.every(({ p }) => p.ship);
    const ship = shipKnown ? items.reduce((s, { p, n }) => s + p.ship * n, 0) : 0;
    const name = store.get("ct_name", "");
    $("#cartFoot").innerHTML = `
      <div class="ctot"><span>Total productos</span><span>${fmt(tot)} FCFA</span></div>
      ${shipKnown ? `<div class="ctot" style="font-size:15px;font-weight:600"><span>Envío estimado</span><span style="color:inherit">${fmt(ship)} FCFA</span></div>` : ""}
      <p class="cnote">${shipKnown ? "" : "El envío a Malabo te lo calculamos por WhatsApp. "}Anticipo al confirmar: ${esc(C.ANTICIPO)}.</p>
      <input class="name-in" id="cName" placeholder="Tu nombre (opcional)" value="${esc(name)}" autocomplete="name">
      <a class="btn btn--wa" id="cSend" target="_blank" rel="noopener">${waIcon}Enviar pedido por WhatsApp</a>
      <button class="btn btn--ghost" type="button" id="cClear">Vaciar pedido</button>`;
    const setHref = () => {
      const nm = $("#cName").value.trim();
      store.set("ct_name", nm);
      const msg = `Hola${nm ? `, soy ${nm}` : ""}. Quiero hacer este pedido de Turquía:\n\n${items.map(({ p, n }) => line(p, n)).join("\n\n")}\n\nTotal productos: ${fmt(tot)} FCFA${shipKnown ? `\nEnvío estimado: ${fmt(ship)} FCFA` : ""}\n\n¿Me confirmáis disponibilidad y el precio con envío a Malabo?`;
      $("#cSend").href = wa(msg);
    };
    setHref();
    $("#cName").addEventListener("input", setHref);
    $("#cClear").addEventListener("click", () => { if (confirm("¿Vaciar el pedido?")) { cart = []; saveCart(); } });
  }
  $("#cartList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cq]");
    if (!b) return;
    const it = cart.find((x) => x.id === +b.dataset.id);
    if (!it) return;
    it.n += +b.dataset.cq;
    if (it.n <= 0) cart = cart.filter((x) => x !== it);
    saveCart();
  });
  $("#cartBtn").addEventListener("click", () => { renderCart(); cd.showModal(); });

  /* ---------- Diálogos ---------- */
  document.querySelectorAll("dialog").forEach((d) => {
    d.addEventListener("click", (e) => {
      if (e.target === d || e.target.closest("[data-close]")) d.close();
    });
  });

  let tt;
  function toast(m) {
    const t = $("#toast");
    t.textContent = m;
    t.classList.add("show");
    clearTimeout(tt);
    tt = setTimeout(() => t.classList.remove("show"), 1800);
  }

  // enlace directo: ?q=alfombra o ?c=perfumes
  const sp = new URLSearchParams(location.search);
  if (sp.get("c") && CAT_TITLE[sp.get("c")]) st.cat = sp.get("c");
  if (sp.get("q")) { st.q = sp.get("q"); $("#q").value = st.q; }
  saveCart();
  $("#cartBtn").classList.remove("bump");
  render();
})();
