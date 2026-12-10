/* ==========================================================================
   ASISTENTE IP7 — chatbot de productos (sin IA, todo en el navegador)
   Busca en: catálogo del sitio (PRODUCTS, KITS), trabajos realizados (WORKS)
   y los 4 portafolios (PORTFOLIO_ROWS, generado por actualizar-portafolios.ps1).
   ========================================================================== */
(() => {
  const PORTFOLIOS = {
    1: { name: "Portafolio 1", site: "ip7.cataprom.com" },
    2: { name: "Portafolio 2", site: "ip7-alternativa.muy.promo" },
    3: { name: "Portafolio 3", site: "ip7.marpicopromocionales.com" },
    4: { name: "Portafolio 4", site: "promocionalesenlinea.com" },
  };
  const PAGE = 10;
  const WA = "https://wa.me/573006015812?text=" + encodeURIComponent("Hola IP7, vengo del asistente del catálogo Grupo Vardí y quiero cotizar productos.");

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ñ/g, "n").replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();
  const refKey = (s) => norm(s).replace(/[\s-]+/g, "");

  // ---------- vocabulario ----------
  const STOP = new Set(("que tienen tienes tiene hay disponible disponibles quiero quisiera queria busco buscando necesito necesitamos " +
    "me nos muestra muestrame muestren mostrar ensename ver mira dame dar puedes podrias pueden de la el los las lo un una unos unas " +
    "para por con y o u en del al a es son sea sean opciones opcion productos producto articulo articulos algo algun alguna algunos " +
    "sobre favor porfa porfavor hola buenas buenos dias tardes noches gracias cual cuales como tipo tipos clase referencia ref codigo " +
    "tambien mas otro otros otra otras su sus tu tus mi mis este esta estos estas ese esa eso aqui alli tengan haya catalogo portafolio " +
    "personalizado personalizados personalizada personalizadas marca logo empresa regalo regalos promocional promocionales").split(" "));

  // grupos de sinónimos: cualquier palabra del grupo busca todas las del grupo
  const SYN = [
    ["termo", "termos", "termico", "termica", "vacuum", "hidratacion"],
    ["botella", "botellas", "cilindro", "cilindros", "termo", "caramanola", "hidratacion"],
    ["mug", "mugs", "taza", "tazas", "pocillo", "pocillos", "jarro"],
    ["vaso", "vasos", "tumbler", "mug", "copa"],
    ["gorra", "gorras", "cachucha", "cachuchas", "cap", "visera", "sombrero"],
    ["morral", "morrales", "mochila", "mochilas", "backpack", "maleta"],
    ["maletin", "maletines", "portafolio", "portadocumentos", "bolso", "bolsos"],
    ["bolsa", "bolsas", "tula", "tulas", "tote", "bolso", "canguro", "rinonera"],
    ["boligrafo", "boligrafos", "lapicero", "lapiceros", "esfero", "esferos", "pen", "lapiz", "marcador", "escritura"],
    ["libreta", "libretas", "cuaderno", "cuadernos", "agenda", "agendas", "planeador", "notas", "block"],
    ["paraguas", "sombrilla", "sombrillas", "impermeable"],
    ["camiseta", "camisetas", "polo", "camisa", "camisas"],
    ["chaqueta", "chaquetas", "buzo", "buzos", "chaleco", "chalecos", "rompevientos", "hoodie"],
    ["llavero", "llaveros"],
    ["usb", "memoria", "memorias"],
    ["power", "bank", "pila", "pilas", "cargador", "cargadores", "bateria", "powerbank"],
    ["audifono", "audifonos", "auricular", "auriculares", "headphones", "earbuds"],
    ["parlante", "parlantes", "speaker", "bocina", "altavoz"],
    ["reloj", "relojes"],
    ["lampara", "lamparas", "linterna", "linternas", "luz", "led"],
    ["herramienta", "herramientas", "navaja", "multiusos", "destornillador", "alicate"],
    ["set", "sets", "kit", "kits", "combo", "combos", "estuche", "estuches"],
    ["toalla", "toallas", "microfibra"],
    ["sombrilla", "paraguas"],
    ["termo", "mug", "vaso", "botella"].slice(0, 0), // (reservado)
    ["nevera", "neveras", "lonchera", "loncheras", "hielera", "cooler", "termica"],
    ["agua", "aguas", "botella"],
    ["chocolate", "chocolates", "bombon", "bombones"],
    ["dulce", "dulces", "caramelo", "caramelos", "gomita", "gomitas", "paleta", "paletas", "menta", "mentas", "comestible", "comestibles"],
    ["antiestres", "estres", "squeeze"],
    ["carro", "auto", "automovil", "vehiculo", "automotriz", "parasol"],
    ["celular", "movil", "telefono", "soporte"],
    ["mouse", "pad", "mousepad", "teclado"],
    ["lanyard", "cinta", "porta", "carnet", "escarapela"],
    ["pin", "pines", "boton", "botones"],
    ["mascota", "mascotas", "perro", "gato"],
    ["deporte", "deportes", "deportivo", "gimnasio", "yoga", "balon"],
    ["cocina", "hogar", "tabla", "vino", "bar", "destapador"],
    ["ecologico", "ecologicos", "bambu", "bamboo", "corcho", "trigo", "reciclado", "rpet", "eco"],
    ["negro", "negra", "negros", "negras"], ["blanco", "blanca", "blancos", "blancas"], ["rojo", "roja", "rojos", "rojas"],
    ["azul", "azules"], ["verde", "verdes"], ["gris", "grises", "silver", "plata", "plateado"], ["amarillo", "amarilla"], ["morado", "morada", "lila"], ["rosado", "rosada", "rosa", "fucsia"], ["naranja", "naranjas"], ["cafe", "marron"],
  ].filter((g) => g.length);
  const SYN_OF = {};
  SYN.forEach((g) => g.forEach((w) => { (SYN_OF[w] = SYN_OF[w] || new Set()); g.forEach((x) => SYN_OF[w].add(x)); }));
  const stem = (w) => (w.length > 4 && /es$/.test(w) && !/(ies|ses)$/.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/.test(w) ? w.slice(0, -1) : w);
  const variants = (w) => {
    const v = new Set([w, stem(w)]);
    [w, stem(w)].forEach((x) => SYN_OF[x] && SYN_OF[x].forEach((y) => { v.add(y); v.add(stem(y)); }));
    return [...v].filter((x) => x.length >= 2);
  };
  const looksLikeRef = (w) => /\d/.test(w) && /[a-z]/i.test(w) && w.replace(/[\s-]/g, "").length >= 3;

  // ---------- índice ----------
  let INDEX = null;
  const buildIndex = () => {
    const items = [];
    const P = typeof PRODUCTS !== "undefined" ? PRODUCTS : [];
    P.forEach((p) => items.push({ src: "site", srcName: "Catálogo Grupo Vardí", id: p.id, ref: p.ref, name: p.name,
      img: p.img || `assets/img/productos/${p.id}.jpg`, extra: `${p.why || ""} ${(p.colors || "").replace(/:[^|]*/g, " ")}`, boost: 3 }));
    (typeof KITS !== "undefined" ? KITS : []).forEach((k) => items.push({ src: "kit", srcName: "Kits del catálogo", id: k.id, ref: "KIT", name: k.name,
      img: k.photo || "", extra: `kit set regalo ${k.tagline || ""} ${(k.contents || []).map((c) => c.name).join(" ")}`, boost: 3 }));
    (typeof WORKS !== "undefined" ? WORKS : []).forEach((w) => items.push({ src: "work", srcName: `Trabajo realizado · ${w.brandName}`, id: w.id, ref: w.ref, name: w.name,
      img: w.img ? `assets/img/trabajos/${w.img}` : "", extra: `${w.technique || ""} ${w.brandName || ""}`, boost: 2 }));
    (typeof PORTFOLIO_ROWS !== "undefined" ? PORTFOLIO_ROWS : []).forEach((r) => items.push({ src: "p" + r[0], port: r[0], srcName: PORTFOLIOS[r[0]].name, ref: r[1], name: r[2], img: r[3], link: r[4], extra: "", boost: 0 }));
    items.forEach((it) => {
      it.n = " " + norm(it.name) + " "; it.x = " " + norm(it.extra) + " "; it.r = refKey(it.ref);
      // misma clave que usa fotos-index.js (búsqueda por foto)
      it.key = it.port ? `p:${it.port}:${it.ref}` : `${{ site: "s", kit: "k", work: "w" }[it.src]}:${it.id}`;
    });
    INDEX = items;
  };

  // un término "aparece" si alguna variante es inicio de palabra en el nombre (o en el texto extra)
  const hit = (hay, v) => hay.includes(" " + v);
  const search = (terms, refs, portFilter, strict) => {
    if (!INDEX) buildIndex();
    let pool = INDEX;
    if (portFilter) pool = pool.filter((it) => portFilter === "site" ? !it.port : it.port === portFilter);
    // 1) referencias exactas o parciales
    if (refs.length) {
      const out = [];
      refs.forEach((rf) => {
        const k = refKey(rf);
        pool.forEach((it) => { if (it.r && (it.r === k || (k.length >= 4 && it.r.startsWith(k)))) out.push({ it, s: it.r === k ? 100 : 50 }); });
      });
      if (out.length) return out.sort((a, b) => b.s - a.s).map((o) => o.it);
    }
    if (!terms.length) return [];
    const groups = terms.map(variants);
    const score = (it, needAll) => {
      let s = 0, matched = 0;
      groups.forEach((g, gi) => {
        let best = 0;
        g.forEach((v) => {
          if (hit(it.n, v)) best = Math.max(best, v === terms[gi] || v === stem(terms[gi]) ? 6 : 4);
          else if (hit(it.x, v)) best = Math.max(best, 1.5);
        });
        if (best) { matched++; s += best; }
      });
      if (needAll && matched < groups.length) return 0;
      if (!matched) return 0;
      // el nombre que empieza con el término pesa más (ej. "Termo ..." para "termos")
      if (groups[0].some((v) => it.n.startsWith(" " + v))) s += 3;
      return s + it.boost + matched * 2;
    };
    let res = pool.map((it) => ({ it, s: score(it, true) })).filter((o) => o.s > 0);
    if (!res.length && groups.length > 1 && !strict) res = pool.map((it) => ({ it, s: score(it, false) })).filter((o) => o.s > 0);
    return res.sort((a, b) => b.s - a.s || a.it.name.length - b.it.name.length).map((o) => o.it);
  };

  // ---------- interfaz ----------
  const css = `
  .ipbot-fab{position:fixed;left:20px;bottom:20px;z-index:60;width:60px;height:60px;border-radius:50%;border:0;cursor:pointer;background:var(--navy,#00205b);color:#fff;display:grid;place-items:center;box-shadow:0 12px 28px rgba(0,32,91,.35);transition:transform .2s}
  .ipbot-fab:hover{transform:scale(1.06)}
  .ipbot-fab svg{width:30px;height:30px}
  .ipbot-fab .dot{position:absolute;top:4px;right:4px;width:14px;height:14px;border-radius:50%;background:var(--yellow,#fce300);border:2px solid var(--navy,#00205b)}
  .ipbot-hint{position:fixed;left:90px;bottom:30px;z-index:60;background:#fff;color:var(--ink,#0d1530);font:600 14px/1.3 var(--font,system-ui);padding:10px 14px;border-radius:14px 14px 14px 4px;box-shadow:0 10px 30px rgba(0,32,91,.18);max-width:220px;cursor:pointer;animation:ipbotIn .35s ease}
  .ipbot-hint button{border:0;background:none;color:#8a93ad;font-size:16px;margin-left:6px;cursor:pointer;padding:0}
  .ipbot{position:fixed;left:20px;bottom:92px;z-index:70;width:390px;max-width:calc(100vw - 32px);height:min(620px,calc(100vh - 120px));background:#fff;border-radius:22px;box-shadow:0 24px 60px rgba(0,32,91,.28);display:flex;flex-direction:column;overflow:hidden;font-family:var(--font,system-ui);color:var(--ink,#0d1530);animation:ipbotIn .25s ease}
  .ipbot[hidden],.ipbot-hint[hidden]{display:none}
  @keyframes ipbotIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
  .ipbot__head{display:flex;align-items:center;gap:12px;padding:14px 16px;background:var(--navy,#00205b);color:#fff}
  .ipbot__av{width:40px;height:40px;border-radius:50%;background:var(--yellow,#fce300);color:var(--navy,#00205b);display:grid;place-items:center;flex:none}
  .ipbot__av svg{width:22px;height:22px}
  .ipbot__head b{display:block;font:700 16px/1.2 var(--display,var(--font,system-ui))}
  .ipbot__head small{display:block;font-size:12px;opacity:.8}
  .ipbot__head small i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#35d07f;margin-right:5px;vertical-align:0}
  .ipbot__x{margin-left:auto;border:0;background:rgba(255,255,255,.12);color:#fff;width:34px;height:34px;border-radius:50%;font-size:20px;line-height:1;cursor:pointer}
  .ipbot__body{flex:1;overflow-y:auto;padding:16px 14px;background:#f4f6fb;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth}
  .ipbot__msg{max-width:86%;padding:10px 13px;border-radius:16px;font-size:14.5px;line-height:1.45;white-space:pre-line;word-wrap:break-word}
  .ipbot__msg.bot{background:#fff;border:1px solid #e3e7f0;border-bottom-left-radius:5px;align-self:flex-start}
  .ipbot__msg.me{background:var(--navy,#00205b);color:#fff;border-bottom-right-radius:5px;align-self:flex-end}
  .ipbot__msg a{color:#1546b8;font-weight:600}
  .ipbot__time{font-size:11px;color:#8a93ad;margin-top:-6px}
  .ipbot__time.me{align-self:flex-end}
  .ipbot__cards{display:grid;grid-template-columns:1fr 1fr;gap:8px;align-self:stretch}
  .ipbot__card{background:#fff;border:1px solid #e3e7f0;border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
  .ipbot__card .ph{aspect-ratio:1;background:#fff;display:grid;place-items:center;overflow:hidden;border-bottom:1px solid #eef1f7}
  .ipbot__card .ph img{width:100%;height:100%;object-fit:contain}
  .ipbot__card .ph.noimg::after{content:"Sin foto";font-size:12px;color:#8a93ad}
  .ipbot__card .tx{padding:8px 9px 9px;display:flex;flex-direction:column;gap:3px;flex:1}
  .ipbot__card .src{font-size:10.5px;font-weight:700;letter-spacing:.02em;color:#1546b8;text-transform:uppercase}
  .ipbot__card .src.site{color:#0a7a3e}
  .ipbot__card .nm{font-size:13px;font-weight:600;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .ipbot__card .rf{font-size:11.5px;color:#5b6480}
  .ipbot__card .go{margin-top:auto;padding-top:5px;font-size:12.5px;font-weight:700;color:var(--navy,#00205b);background:none;border:0;text-align:left;cursor:pointer;padding-left:0;text-decoration:none}
  .ipbot__card .go:hover{text-decoration:underline}
  .ipbot__chips{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start}
  .ipbot__chips button{border:1px solid #c9d3ea;background:#fff;color:var(--navy,#00205b);border-radius:999px;padding:6px 12px;font:600 13px var(--font,system-ui);cursor:pointer}
  .ipbot__chips button:hover{background:var(--yellow,#fce300);border-color:var(--yellow,#fce300)}
  .ipbot__typing{align-self:flex-start;background:#fff;border:1px solid #e3e7f0;border-radius:16px;padding:12px 14px;display:flex;gap:4px}
  .ipbot__typing span{width:7px;height:7px;border-radius:50%;background:#9aa6c2;animation:ipbotDot 1s infinite}
  .ipbot__typing span:nth-child(2){animation-delay:.15s}.ipbot__typing span:nth-child(3){animation-delay:.3s}
  @keyframes ipbotDot{0%,60%,100%{opacity:.3;transform:none}30%{opacity:1;transform:translateY(-3px)}}
  .ipbot__form{display:flex;gap:8px;padding:12px;border-top:1px solid #e3e7f0;background:#fff}
  .ipbot__form input{flex:1;min-width:0;border:1px solid #d5dbe8;border-radius:14px;padding:12px 14px;font:15px var(--font,system-ui);color:inherit;background:#fff;outline:none}
  .ipbot__form input:focus{border-color:#1546b8;box-shadow:0 0 0 3px rgba(21,70,184,.12)}
  .ipbot__form button{width:46px;height:46px;flex:none;border-radius:50%;border:0;background:var(--yellow,#fce300);color:var(--navy,#00205b);display:grid;place-items:center;cursor:pointer}
  .ipbot__form button svg{width:20px;height:20px}
  .ipbot__form .ipbot__cam{background:#eef2fb;color:var(--navy,#00205b)}
  .ipbot__form .ipbot__cam svg{width:22px;height:22px}
  .ipbot__form .ipbot__cam:hover{background:var(--yellow,#fce300)}
  .ipbot__msg.me.photo{padding:5px;background:var(--navy,#00205b)}
  .ipbot__msg.me.photo img{display:block;max-width:180px;max-height:180px;border-radius:12px}
  [data-theme="dark"] .ipbot__form .ipbot__cam{background:#14213f;color:#e7ecf8}
  [data-theme="dark"] .ipbot{background:#0f1a36;color:#e7ecf8}
  [data-theme="dark"] .ipbot__body{background:#0a1229}
  [data-theme="dark"] .ipbot__msg.bot,[data-theme="dark"] .ipbot__card,[data-theme="dark"] .ipbot__typing{background:#14213f;border-color:#24345c;color:#e7ecf8}
  [data-theme="dark"] .ipbot__card .rf{color:#9aa6c2}
  [data-theme="dark"] .ipbot__card .go,[data-theme="dark"] .ipbot__msg a{color:#fce300}
  [data-theme="dark"] .ipbot__card .src{color:#8fb0ff}[data-theme="dark"] .ipbot__card .src.site{color:#5fe09b}
  [data-theme="dark"] .ipbot__chips button{background:#14213f;border-color:#2d3f6b;color:#e7ecf8}
  [data-theme="dark"] .ipbot__chips button:hover{background:#fce300;color:#00205b}
  [data-theme="dark"] .ipbot__form{background:#0f1a36;border-color:#24345c}
  [data-theme="dark"] .ipbot__form input{background:#14213f;border-color:#2d3f6b}
  [data-theme="dark"] .ipbot-hint{background:#14213f;color:#e7ecf8}
  @media (max-width:640px){
    .ipbot-fab{left:16px;bottom:16px;width:56px;height:56px}
    .ipbot-hint{left:82px;bottom:24px}
    .ipbot{left:0;right:0;bottom:0;width:100%;max-width:none;height:min(88vh,100dvh - 40px);border-radius:22px 22px 0 0}
  }`;

  const ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 18v-6a8 8 0 0 1 16 0v6"/><path d="M20 19a2 2 0 0 1-2 2h-2v-6h4zM4 19a2 2 0 0 0 2 2h2v-6H4z"/></svg>';
  const ICON_CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/></svg>';
  const ICON_SEND ='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6l.1 6.5L15 12l-11.5 1.9z"/></svg>';

  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const fab = document.createElement("button");
  fab.className = "ipbot-fab"; fab.setAttribute("aria-label", "Abrir el asistente de productos"); fab.innerHTML = ICON_CHAT + '<span class="dot"></span>';
  const hint = document.createElement("div");
  hint.className = "ipbot-hint"; hint.hidden = true; hint.innerHTML = '¿Buscas un producto? Pregúntame 👋<button aria-label="Cerrar">×</button>';
  const box = document.createElement("section");
  box.className = "ipbot"; box.hidden = true; box.setAttribute("aria-label", "Asistente de productos IP7");
  box.innerHTML = `
    <header class="ipbot__head"><span class="ipbot__av">${ICON_CHAT}</span>
      <div><b>Asistente IP7</b><small><i></i>En línea · te ayudo a encontrar productos</small></div>
      <button class="ipbot__x" aria-label="Cerrar el asistente">×</button></header>
    <div class="ipbot__body" role="log" aria-live="polite"></div>
    <form class="ipbot__form"><button type="button" class="ipbot__cam" aria-label="Enviar una foto del producto" title="Enviar una foto del producto">${ICON_CAM}</button>
      <input type="file" accept="image/*" hidden class="ipbot__file" /><input type="text" placeholder="Escribe tu pregunta…" aria-label="Escribe tu pregunta" autocomplete="off" maxlength="200" />
      <button type="submit" aria-label="Enviar">${ICON_SEND}</button></form>`;
  document.body.append(fab, hint, box);
  const body = box.querySelector(".ipbot__body");
  const input = box.querySelector('input[type="text"]');
  const fileIn = box.querySelector(".ipbot__file");

  const now = () => new Date().toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" });
  const scrollEnd = () => { body.scrollTop = body.scrollHeight; };
  const say = (html, who = "bot") => {
    const m = document.createElement("div"); m.className = `ipbot__msg ${who}`; m.innerHTML = html; body.appendChild(m);
    const t = document.createElement("div"); t.className = `ipbot__time ${who}`; t.textContent = now(); body.appendChild(t);
    scrollEnd(); return m;
  };
  const chips = (list) => {
    const c = document.createElement("div"); c.className = "ipbot__chips";
    c.innerHTML = list.map((x) => `<button type="button" data-q="${esc(x[1] || x[0])}">${esc(x[0])}</button>`).join("");
    body.appendChild(c); scrollEnd();
  };
  const cards = (items) => {
    const g = document.createElement("div"); g.className = "ipbot__cards";
    g.innerHTML = items.map((it) => {
      const action = it.link
        ? `<a class="go" href="${esc(it.link)}" target="_blank" rel="noopener">Ver en ${esc(PORTFOLIOS[it.port].name)} ↗</a>`
        : it.src === "work" ? `<button class="go" type="button" data-work="${esc(it.id)}">Ver trabajo →</button>`
        : it.src === "kit" ? `<button class="go" type="button" data-kit="1">Ver kits →</button>`
        : `<button class="go" type="button" data-prod="${esc(it.id)}">Ver ficha y cotizar →</button>`;
      return `<article class="ipbot__card"><div class="ph${it.img ? "" : " noimg"}">${it.img ? `<img src="${esc(it.img)}" alt="${esc(it.name)}" loading="lazy" referrerpolicy="no-referrer" />` : ""}</div>
        <div class="tx"><span class="src${it.port ? "" : " site"}">${esc(it.srcName)}</span><span class="nm" title="${esc(it.name)}">${esc(it.name)}</span>
        <span class="rf">REF ${esc(it.ref)}</span>${action}</div></article>`;
    }).join("");
    g.querySelectorAll("img").forEach((im) => im.addEventListener("error", () => { im.parentElement.classList.add("noimg"); im.remove(); }));
    body.appendChild(g); scrollEnd();
  };

  // ---------- carga diferida de los portafolios ----------
  let loading = null;
  const loadPortfolios = () => loading || (loading = new Promise((res) => {
    if (typeof PORTFOLIO_ROWS !== "undefined") return res();
    const s = document.createElement("script"); s.src = "assets/js/portafolios.js?v=" + (window.IP7_PORT_V || "1");
    s.onload = () => { INDEX = null; res(); }; s.onerror = () => res(); document.head.appendChild(s);
  }));

  // ---------- conversación ----------
  const ctx = { terms: [], refs: [], port: null, list: [], shown: 0, label: "" };
  const greet = () => {
    const n = typeof PORTFOLIO_ROWS !== "undefined" ? PORTFOLIO_ROWS.length : 0;
    say(`¡Hola! 👋 Soy el asistente de <b>IP7</b>. Te ayudo a encontrar productos promocionales del catálogo del Grupo Vardí y de nuestros 4 portafolios${n ? ` (más de ${(Math.floor(n / 500) * 500).toLocaleString("es-CO")} productos)` : ""}.\n\nEscríbeme qué buscas o una referencia, por ejemplo: <i>“¿Qué termos tienen?”</i> o <i>“MU-355”</i>.\n\n📷 También puedes <b>enviarme una foto</b> del producto que buscas y te digo si lo tenemos.`);
    chips([["Termos"], ["Gorras"], ["Morrales"], ["Bolígrafos"], ["Sets 🎁", "sets"], ["Aguas y dulces", "dulces"], ["Tecnología", "power bank"]]);
  };

  const showPage = () => {
    const slice = ctx.list.slice(ctx.shown, ctx.shown + PAGE);
    ctx.shown += slice.length;
    cards(slice);
    const left = ctx.list.length - ctx.shown;
    const opts = [];
    if (left > 0) opts.push([`Ver más opciones (${left})`, "más"]);
    const ports = [...new Set(ctx.list.map((it) => it.port).filter(Boolean))];
    if (!ctx.port && ports.length > 1 && ctx.list.some((it) => !it.port)) opts.push(["Solo catálogo Vardí", "solo catálogo vardí"]);
    if (!ctx.port && ports.length > 1) ports.sort().slice(0, 3).forEach((p) => opts.push([`Solo ${PORTFOLIOS[p].name}`, `solo portafolio ${p}`]));
    opts.push(["Hablar con una asesora", "asesor"]);
    chips(opts);
  };

  // sin repetidos: el mismo nombre o la misma referencia solo aparece una vez (gana el primero); los de portafolio deben tener foto
  const dedupe = (list) => {
    const seenN = new Set(), seenR = new Set();
    return list.filter((it) => {
      if (it.port && !it.img) return false;
      const n = norm(it.name).replace(/\b(\d+) ?(ml|oz|lts?|l)\b/g, "$1$2"), r = it.r && it.src !== "kit" && it.src !== "work" ? it.r : "";
      if (seenN.has(n) || (r && seenR.has(r))) return false;
      seenN.add(n); if (r) seenR.add(r); return true;
    });
  };

  const runSearch = (label) => {
    ctx.list = dedupe(search(ctx.terms, ctx.refs, ctx.port, ctx.strict));
    ctx.shown = 0; ctx.label = label;
    if (!ctx.list.length) {
      say(ctx.port
        ? `No encontré <b>${esc(label)}</b> en ${ctx.port === "site" ? "el catálogo Vardí" : PORTFOLIOS[ctx.port].name}. ¿Quieres que busque en todos los portafolios?`
        : `No encontré productos para <b>${esc(label)}</b>. 🤔 Prueba con otra palabra (por ejemplo “botella” en vez de “caramañola”) o con la referencia del producto.\n\nTambién puedo ponerte en contacto con una asesora.`);
      chips(ctx.port ? [["Buscar en todos", "en todos"], ["Hablar con una asesora", "asesor"]] : [["Termos"], ["Gorras"], ["Morrales"], ["Hablar con una asesora", "asesor"]]);
      return;
    }
    const nSite = ctx.list.filter((it) => !it.port).length;
    const where = ctx.port ? ` en ${ctx.port === "site" ? "el catálogo Vardí" : PORTFOLIOS[ctx.port].name}` : "";
    const exact = ctx.refs.length && ctx.list[0] && ctx.refs.some((r) => refKey(r) === ctx.list[0].r);
    say(exact
      ? `Esta es la referencia <b>${esc(ctx.list[0].ref)}</b>${ctx.list.length > 1 ? ` (y ${ctx.list.length - 1} parecida${ctx.list.length > 2 ? "s" : ""})` : ""}:`
      : `Encontré <b>${ctx.list.length.toLocaleString("es-CO")}</b> ${ctx.list.length === 1 ? "opción" : "opciones"} de <b>${esc(label)}</b>${where}${!ctx.port && nSite ? ` (${nSite} en el catálogo Vardí)` : ""}. Te muestro ${ctx.list.length > PAGE ? "las primeras" : ctx.list.length === 1 ? "la" : "todas"}:`);
    showPage();
  };

  const reply = (raw) => {
    const q = norm(raw);
    if (!q) return;
    // intenciones fijas
    if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|holi)\b/.test(q) && q.split(" ").length <= 3) {
      say("¡Hola! 😊 Cuéntame qué producto buscas: termos, gorras, morrales, bolígrafos, kits, tecnología… o escríbeme la referencia.");
      return;
    }
    if (/^(gracias|muchas gracias|mil gracias|ok|listo|perfecto|genial|vale)\b/.test(q) && q.split(" ").length <= 4) {
      say("¡Con gusto! Si quieres ver algo más, aquí estoy. 🙌");
      chips([["Hablar con una asesora", "asesor"], ["Ver mi cotización", "cotizacion"]]);
      return;
    }
    if (/\b(asesor|asesora|humano|persona|whatsapp|llamar|contacto|comunicar|hablar)\b/.test(q)) {
      say(`¡Claro! Elizabeth León, tu asesora comercial, te atiende por WhatsApp: <a href="${WA}" target="_blank" rel="noopener">escribir a la asesora ↗</a>\n\nTambién puedes agregar productos a la cotización desde su ficha y enviarla desde el carrito 🚙.`);
      return;
    }
    if (/\b(precio|precios|cuesta|cuestan|valor|costo|cotizar|cotizacion|cotizo)\b/.test(q) && !q.replace(/\b(precio|precios|cuesta|cuestan|valor|costo|cotizar|cotizacion|cotizo|de|del|el|la|los|las|cuanto|que|y)\b/g, "").trim()) {
      say(`Los precios dependen de la cantidad y la marcación, por eso los cotizamos a tu medida. Agrega los productos a tu cotización (botón amarillo 🚙) o escríbele a la asesora: <a href="${WA}" target="_blank" rel="noopener">WhatsApp ↗</a>`);
      chips([["Ver mi cotización", "cotizacion"]]);
      return;
    }
    if (/^(ver )?(mi )?cotizacion$/.test(q) || q === "carrito") {
      const b = document.getElementById("cartFab") || document.getElementById("cartBtn");
      if (b) { b.click(); say("Listo, abrí tu cotización. 📝"); } else say("Tu cotización está en el botón amarillo del carro 🚙.");
      return;
    }
    // seguir la conversación
    if (/^(mas|ver mas|otras?|otros?|mas opciones|siguientes?|muestrame mas|dame mas|otras opciones|ver mas opciones)( opciones)?$/.test(q) || /^ver mas opciones/.test(q)) {
      if (ctx.list.length && ctx.shown < ctx.list.length) { say(`Aquí van más opciones de <b>${esc(ctx.label)}</b>:`); showPage(); }
      else if (ctx.list.length) { say("Ya te mostré todas las opciones que encontré. ¿Busco otra cosa?"); chips([["Termos"], ["Gorras"], ["Morrales"]]); }
      else say("Cuéntame qué producto buscas y te muestro opciones.");
      return;
    }
    const portM = q.match(/\b(?:portafolio|porfafolio|catalogo)\s*([1-4])\b/) || q.match(/\bsolo (?:el )?([1-4])\b/);
    const onlySite = /\b(solo|nada mas|unicamente)\b.*\b(catalogo vardi|vardi|este catalogo|la pagina|el sitio)\b/.test(q);
    const allPorts = /\b(en todos|todos los portafolios|todo el portafolio|todos)\b/.test(q) && q.split(" ").length <= 4;
    if (kitsAsk(q)) return;

    let words = q.split(" ").filter(Boolean);
    const refs = words.filter((w) => looksLikeRef(w) && !/^\d+$/.test(w) && !/^\d+(ml|cm|gb|mah|oz|l|lts?)$/.test(w));
    // referencias con espacio: "mu 355", "anf 007"
    const sp = q.match(/\b([a-z]{1,4})\s?-?\s?(\d{2,5}(?:-\d)?)\b/g);
    if (sp) sp.forEach((x) => { if (!refs.includes(x)) refs.push(x); });
    let terms = words.filter((w) => !STOP.has(w) && !refs.includes(w) && !/^[1-4]$/.test(w) && w.length > 1 && !["solo", "portafolio", "vardi", "todos", "unicamente", "nada", "pagina", "sitio"].includes(w));
    if (sp) terms = terms.filter((t) => !sp.some((x) => x.split(/[\s-]/).includes(t)));

    const refine = /^(y |pero |que sea|que sean|solo |de color|en color|color |mejor )/.test(q);
    if ((portM || onlySite || allPorts) && !terms.length && !refs.length && ctx.terms.length + ctx.refs.length) {
      ctx.port = onlySite ? "site" : portM ? +portM[1] : null;
      runSearch(ctx.label);
      return;
    }
    if (!terms.length && !refs.length) {
      say("No estoy seguro de qué producto buscas. 🤔 Escríbeme el nombre (por ejemplo “termos”, “gorras”, “libretas”) o la referencia.");
      chips([["Termos"], ["Gorras"], ["Libretas"], ["Hablar con una asesora", "asesor"]]);
      return;
    }
    ctx.port = onlySite ? "site" : portM ? +portM[1] : (refine ? ctx.port : null);
    ctx.strict = !!(refine && ctx.terms.length);
    if (ctx.strict) { ctx.terms = [...ctx.terms, ...terms]; ctx.refs = refs; }
    else { ctx.terms = terms; ctx.refs = refs; }
    runSearch(refs.length && !terms.length ? refs.join(", ").toUpperCase() : ctx.terms.join(" "));
  };

  // "kits", "sets", "combos": impulsamos los sets (de los portafolios y del catálogo)
  const kitsAsk = (q) => {
    if (!/^(los |ver |que |quiero |tienen )?(kits?|sets?|combos?|estuches?)( listos| armados| del catalogo| de regalo| ejecutivos?)?$/.test(q)) return false;
    ctx.terms = ["set"]; ctx.refs = []; ctx.port = null; ctx.strict = false;
    say("¡Buena elección! 🎁 Los <b>sets</b> llegan listos para regalar y se marcan con el logo de la marca.");
    runSearch("sets");
    return true;
  };

  const send = async (text) => {
    const t = String(text || "").trim(); if (!t) return;
    say(esc(t), "me");
    const typing = document.createElement("div"); typing.className = "ipbot__typing"; typing.innerHTML = "<span></span><span></span><span></span>";
    body.appendChild(typing); scrollEnd();
    await Promise.all([loadPortfolios(), new Promise((r) => setTimeout(r, 450))]);
    typing.remove();
    try { reply(t); } catch (e) { console.error(e); say("Uy, algo falló al buscar. ¿Lo intentas de nuevo con otras palabras?"); }
  };

  // ---------- búsqueda por foto (todo en el navegador: la foto no sale del dispositivo) ----------
  // Modelo MobileCLIP-S0 (assets/models) + huellas de las fotos de los productos (fotos-index.js, generado por indexar-fotos.ps1)
  const SURE_MIN = 0.75, SURE_GAP = 0.05, CLOSE = 0.55;
  let vision = null;
  const loadVision = () => vision || (vision = (async () => {
    const [T] = await Promise.all([
      import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.1"),
      new Promise((res, rej) => {
        if (window.PHOTO_INDEX) return res();
        const s = document.createElement("script"); s.src = "assets/js/fotos-index.js?v=" + (window.IP7_PORT_V || "1");
        s.onload = res; s.onerror = () => rej(new Error("sin índice de fotos")); document.head.appendChild(s);
      }),
    ]);
    T.env.localModelPath = new URL("assets/models/", location.href).href;
    T.env.allowLocalModels = true; T.env.allowRemoteModels = false;
    const [proc, model] = await Promise.all([
      T.AutoProcessor.from_pretrained("mobileclip_s0"),
      T.CLIPVisionModelWithProjection.from_pretrained("mobileclip_s0", { dtype: "fp16" }),
    ]);
    // desempaquetar el índice (int8 + escala por vector)
    const P = window.PHOTO_INDEX, raw = Uint8Array.from(atob(P.data), (c) => c.charCodeAt(0));
    const i8 = new Int8Array(raw.buffer), vecs = new Float32Array(i8.length);
    P.keys.forEach((_, i) => { const sc = P.scales[i], o = i * P.dims; for (let d = 0; d < P.dims; d++) vecs[o + d] = i8[o + d] * sc; });
    const labels = P.labels.map((l) => { const b = Uint8Array.from(atob(l.e), (c) => c.charCodeAt(0)); return { k: l.k, n: l.n, v: Float32Array.from(new Int8Array(b.buffer), (x) => x * l.s) }; });
    return { T, proc, model, P, vecs, labels };
  })().catch((e) => { vision = null; throw e; }));

  const sendPhoto = async (file) => {
    if (!file || !/^image\//.test(file.type)) return;
    const url = URL.createObjectURL(file);
    const m = say(`<img src="${url}" alt="Foto enviada" />`, "me"); m.classList.add("photo");
    const typing = document.createElement("div"); typing.className = "ipbot__typing"; typing.innerHTML = "<span></span><span></span><span></span>";
    const slow = setTimeout(() => { body.insertBefore(Object.assign(document.createElement("div"), { className: "ipbot__msg bot", innerHTML: "Estoy revisando tu foto… 🔎 la primera vez tarda unos segundos." }), typing); scrollEnd(); }, 1200);
    body.appendChild(typing); scrollEnd();
    try {
      await loadPortfolios(); if (!INDEX) buildIndex();
      const V = await loadVision();
      const img = await V.T.RawImage.fromBlob(file);
      const { image_embeds } = await V.model(await V.proc(img));
      const q = image_embeds.data; let nq = 0; for (const x of q) nq += x * x; nq = Math.sqrt(nq) || 1;
      const dot = (arr, o) => { let s = 0; for (let d = 0; d < V.P.dims; d++) s += arr[o + d] * q[d]; return s / nq; };
      // ¿qué tipo de producto es?
      const lab = V.labels.map((l) => ({ l, s: dot(l.v, 0) })).sort((a, b) => b.s - a.s);
      const top = lab[0].l;
      // productos del mismo tipo (por texto) reciben un pequeño empujón
      const sameType = new Set(search(top.k.split(" "), [], null, false).map((it) => it.key));
      const byKey = new Map(INDEX.map((it) => [it.key, it]));
      const scored = [];
      V.P.keys.forEach((k, i) => { const it = byKey.get(k); if (it) scored.push({ it, s: dot(V.vecs, i * V.P.dims), t: sameType.has(k) }); });
      scored.sort((a, b) => (b.s + (b.t ? 0.02 : 0)) - (a.s + (a.t ? 0.02 : 0)));
      clearTimeout(slow); typing.remove();
      ctx.terms = top.k.split(" "); ctx.refs = []; ctx.port = null; ctx.strict = false; ctx.label = "productos parecidos a tu foto";
      const simOf = new Map(scored.map((o) => [o.it, o.s]));
      ctx.list = dedupe(scored.slice(0, 150).map((o) => o.it)); ctx.shown = 0;
      // solo se afirma "es este" cuando el primero se destaca claramente del segundo (calibrado con fotos de prueba)
      const best = simOf.get(ctx.list[0]) || 0, gap = best - (simOf.get(ctx.list[1]) || 0);
      window.__ipbotLast = { best, gap, label: top.k, top: ctx.list.slice(0, 5).map((it) => [it.ref, +simOf.get(it).toFixed(3)]) };
      if (best >= SURE_MIN && gap >= SURE_GAP) say(`¡Creo que lo tenemos! 🎉 El primero se ve igual al de tu foto (confirma la referencia con la asesora). Abajo te dejo otras opciones parecidas:`);
      else if (best >= CLOSE) say(`¡Sí tenemos productos como el de tu foto! 🙌 No puedo asegurar que sea exactamente el mismo modelo, pero estos son los más parecidos:`);
      else say(`No encontré un producto igual al de tu foto. 🤔 Te muestro lo más parecido que tenemos; si quieres, una asesora te ayuda a conseguirlo.`);
      showPage();
    } catch (e) {
      console.error(e); clearTimeout(slow); typing.remove();
      say("Uy, no pude revisar la foto en este momento. 😕 Escríbeme qué producto es (por ejemplo “termo”) y te muestro opciones.");
    }
  };

  // ---------- eventos ----------
  let started = false;
  const open = () => {
    box.hidden = false; hint.hidden = true; fab.querySelector(".dot")?.remove();
    fab.setAttribute("aria-expanded", "true");
    try { sessionStorage.setItem("ipbot_seen", "1"); } catch (e) {}
    if (!started) { started = true; loadPortfolios().then(greet); }
    setTimeout(() => input.focus(), 50);
  };
  const close = () => { box.hidden = true; fab.setAttribute("aria-expanded", "false"); fab.focus(); };
  fab.addEventListener("click", () => (box.hidden ? open() : close()));
  box.querySelector(".ipbot__x").addEventListener("click", close);
  hint.addEventListener("click", (e) => { if (e.target.tagName === "BUTTON") { hint.hidden = true; return; } open(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) close(); });
  box.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); const v = input.value; input.value = ""; send(v); });
  box.querySelector(".ipbot__cam").addEventListener("click", () => fileIn.click());
  fileIn.addEventListener("change", () => { const f = fileIn.files[0]; fileIn.value = ""; sendPhoto(f); });
  // también se puede arrastrar o pegar una foto en el chat
  box.addEventListener("dragover", (e) => e.preventDefault());
  box.addEventListener("drop", (e) => { e.preventDefault(); sendPhoto(e.dataTransfer.files[0]); });
  input.addEventListener("paste", (e) => { const f = [...(e.clipboardData?.files || [])].find((x) => /^image\//.test(x.type)); if (f) { e.preventDefault(); sendPhoto(f); } });
  body.addEventListener("click", (e) => {
    const c = e.target.closest("[data-q]"); if (c) { send(c.textContent.startsWith("Ver más") ? "más" : c.dataset.q); return; }
    const p = e.target.closest("[data-prod]"); if (p && window.IP7) { window.IP7.openProduct(p.dataset.prod); return; }
    const w = e.target.closest("[data-work]"); if (w && window.IP7) { window.IP7.openWork(w.dataset.work); return; }
    if (e.target.closest("[data-kit]")) { close(); document.getElementById("kits")?.scrollIntoView({ behavior: "smooth" }); }
  });
  // saludo flotante una vez por visita, a los 6 segundos
  try { if (!sessionStorage.getItem("ipbot_seen")) setTimeout(() => { if (box.hidden) hint.hidden = false; }, 6000); } catch (e) {}
})();
