/* ============================================================
   MERCADO CENTRAL — app.js v5
   SPA sin dependencias · roles: admin | empleado | cliente
   API REST sobre Express + MySQL
   ============================================================ */
"use strict";

/* ───────────────────────── Utilidades ───────────────────────── */
const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = v => (v === null || v === undefined ? "" : String(v).replace(/[&<>"']/g, c => ESC[c]));

const MXN = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const DATE = new Intl.DateTimeFormat("es-MX", { day: "2-digit", month: "short", year: "numeric" });
const parseDate = s => (s ? new Date(String(s).length === 10 ? `${s}T00:00:00` : String(s).replace(" ", "T")) : null);
const fmt = {
  money: v => MXN.format(Number(v) || 0),
  date:  s => { const d = parseDate(s); return d && !isNaN(d) ? DATE.format(d) : "—"; },
  num:   v => Number(v || 0).toLocaleString("es-MX"),
  stars: n => n ? `<span class="stars">${"★".repeat(Math.round(n))}${"☆".repeat(5 - Math.round(n))}</span>` : `<span class="subtle">Sin calificar</span>`,
  initials: s => String(s || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase()
};
const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

const CATEGORIAS = ["Lácteos", "Carnes", "Panadería", "Frutas y Verduras", "Snacks", "Refrigerados", "Bebidas", "Otros"];
const CAT_ICON = { "Lácteos": "🥛", "Carnes": "🥩", "Panadería": "🍞", "Frutas y Verduras": "🥦", "Snacks": "🍿", "Snacks y Bebidas": "🍿", "Refrigerados": "🧊", "Bebidas": "🥤" };
const catIcon = c => CAT_ICON[c] || "📦";

/* ───────────────────────── Iconos SVG ───────────────────────── */
const ICONS = {
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M9.9 4.2A10 10 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-2.2 3.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="m2 2 20 20"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  grid: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  idcard: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M15 8h2M15 12h2M7 16h10"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
  truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20"/>',
  alert: '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3z"/><path d="M12 9v4M12 17h.01"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  down: '<path d="m22 17-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
  dollar: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  store: '<path d="m2 7 4.4-4.4A2 2 0 0 1 7.8 2h8.4a2 2 0 0 1 1.4.6L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M2 7h20v3a3 3 0 0 1-5 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-2z"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z"/><path d="M8 7h8M8 11h8M8 15h5"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'
};
const icon = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;
function hydrateIcons(root = document) {
  $$("[data-icon]", root).forEach(el => {
    const svg = icon(el.dataset.icon);
    if (el.tagName === "SPAN" && !el.childElementCount && !el.textContent.trim()) el.outerHTML = svg;
    else { el.insertAdjacentHTML("afterbegin", svg); el.removeAttribute("data-icon"); }
  });
}

/* ───────────────────────── Estado ───────────────────────── */
const state = {
  token: sessionStorage.getItem("mc-token"),
  user: JSON.parse(sessionStorage.getItem("mc-user") || "null"),
  page: null,
  carrito: [],
  tiendaCat: "",
  envios: null
};
const cartKey = () => `mc-cart-${state.user?.id}`;
const saveCart = () => { localStorage.setItem(cartKey(), JSON.stringify(state.carrito)); updateCartBadge(); };

/* ───────────────────────── API ───────────────────────── */
async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  let res;
  try {
    res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new Error("No se pudo contactar al servidor");
  }
  const json = await res.json().catch(() => ({ success: false, error: `Error ${res.status}` }));
  if (res.status === 401 && state.token) { logout(true); throw new Error("Tu sesión expiró"); }
  if (!json.success) throw new Error(json.error || "Error del servidor");
  return json.data;
}

/* ───────────────────────── UI: toast, modal, vacíos ───────────────────────── */
function toast(msg, type = "ok") {
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.innerHTML = `${icon(type === "error" ? "alert" : "check")}<span>${esc(msg)}</span>`;
  $("#toasts").appendChild(el);
  setTimeout(() => { el.classList.add("out"); el.addEventListener("animationend", () => el.remove(), { once: true }); }, 3400);
}
const toastErr = e => toast(e.message || String(e), "error");

const modal = {
  open({ title, sub = "", body = "", foot = "", wide = false }) {
    const m = $("#modal");
    m.className = `modal${wide ? " wide" : ""}`;
    m.innerHTML = `
      <div class="modal-head"><div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ""}</div>
        <button class="btn btn-ghost btn-icon btn-sm" data-action="closeModal" aria-label="Cerrar">${icon("x")}</button></div>
      <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ""}`;
    $("#modalRoot").classList.add("open");
    setTimeout(() => $("input:not([type=hidden]), select", m)?.focus(), 60);
  },
  close() { $("#modalRoot").classList.remove("open"); }
};

function confirmDialog(title, message, okLabel = "Eliminar") {
  return new Promise(resolve => {
    modal.open({
      title, body: `<p class="muted">${message}</p>`,
      foot: `<button class="btn btn-secondary" id="cfNo">Cancelar</button><button class="btn btn-primary" id="cfYes" style="background:var(--danger)">${okLabel}</button>`
    });
    const done = v => { modal.close(); resolve(v); };
    $("#cfNo").onclick = () => done(false);
    $("#cfYes").onclick = () => done(true);
  });
}

const empty = (ico, title, text = "", action = "") =>
  `<div class="empty"><div class="empty-ico">${icon(ico)}</div><b>${title}</b>${text}${action}</div>`;
const skeleton = (cls, n) => Array.from({ length: n }, () => `<div class="skeleton ${cls}"></div>`).join("");

function setBusy(btn, busy, label) {
  if (!btn) return;
  if (busy) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spinner"></span>${label || "Guardando…"}`; }
  else { btn.disabled = false; btn.innerHTML = btn.dataset.label || btn.innerHTML; }
}

/* ───────────────────────── Componentes ───────────────────────── */
function estadoProducto(p) {
  if (p.producto_vencido) return `<span class="chip chip-danger">Vencido</span>`;
  if (p.alerta_caducidad) return `<span class="chip chip-warn">Caduca en ${p.dias_para_caducar}d</span>`;
  if (p.stock_actual <= p.stock_minimo) return `<span class="chip chip-warn">Stock bajo</span>`;
  return `<span class="chip chip-ok">Normal</span>`;
}
const rowClass = p => (p.producto_vencido ? "row-danger" : p.alerta_caducidad || p.stock_actual <= p.stock_minimo ? "row-warn" : "");

function kpiCards(items) {
  return items.map((k, i) => `
    <div class="kpi ${k.tone || ""}" style="animation-delay:${i * 40}ms">
      <div class="kpi-top"><span class="kpi-label">${k.label}</span><span class="kpi-ico">${icon(k.icon)}</span></div>
      <div class="kpi-value">${k.value}</div>${k.meta ? `<div class="kpi-meta">${k.meta}</div>` : ""}
    </div>`).join("");
}

const kv = (k, v) => `<div class="kv"><span>${k}</span><span>${v}</span></div>`;

function field(label, name, { type = "text", value = "", placeholder = "", span = false, required = false, attrs = "" } = {}) {
  return `<div class="field${span ? " span-2" : ""}"><label for="f-${name}">${label}${required ? " *" : ""}</label>
    <input class="input" id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${required ? "required" : ""} ${attrs}/></div>`;
}
function selectField(label, name, options, value = "", span = false) {
  return `<div class="field${span ? " span-2" : ""}"><label for="f-${name}">${label}</label>
    <select class="select" id="f-${name}" name="${name}">${options.map(o => `<option ${o === value ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
}
const formData = form => Object.fromEntries(new FormData(form).entries());

function entregaCard(e, canMark) {
  const camino = e.estatus === "En camino";
  return `
    <div class="card entity">
      <div class="entity-head">
        <div class="avatar" style="background:${camino ? "linear-gradient(135deg,#53b1fd,#1570ef)" : ""}">${icon(camino ? "truck" : "check")}</div>
        <div style="flex:1;min-width:0"><div class="entity-name mono">${esc(e.folio_entrega)}</div><div class="entity-sub">Pedido ${esc(e.pedido_id || "—")}</div></div>
        <span class="chip ${camino ? "chip-info" : e.estatus === "Cancelado" ? "chip-danger" : "chip-ok"}">${esc(e.estatus)}</span>
      </div>
      <div class="entity-meta">
        <div>${icon("user")} <b>${esc(e.repartidor?.nombre || "Por asignar")}</b> ${e.repartidor?.vehiculo ? `· ${esc(e.repartidor.vehiculo)}` : ""}</div>
        <div>${icon("pin")} ${esc([e.direccion_entrega?.calle, e.direccion_entrega?.numero_exterior, e.direccion_entrega?.colonia].filter(Boolean).join(" ") || "—")}</div>
        <div>${icon("box")} <b>${esc(e.tipo_envio)}</b> · ${fmt.money(e.costo_envio)}</div>
        <div>${icon("clock")} Estimada: ${fmt.date(e.fecha_estimada_entrega)}</div>
        ${e.fecha_entrega_real ? `<div style="color:var(--ok-fg)">${icon("check")} Entregada ${fmt.date(e.fecha_entrega_real)}${e.tiempo_entrega_minutos ? ` · ${e.tiempo_entrega_minutos} min` : ""}</div>` : ""}
      </div>
      ${camino && canMark ? `<button class="btn btn-primary btn-block" data-action="marcarEntregada" data-id="${e.id}" data-folio="${esc(e.folio_entrega)}">${icon("check")} Marcar como entregada</button>` : ""}
    </div>`;
}

/* ═════════════════════════ PÁGINAS ═════════════════════════ */
const pages = {};

/* ── ADMIN · Dashboard ── */
pages.dashboard = {
  title: "Dashboard", icon: "grid",
  async render(el) {
    el.innerHTML = `
      <div class="page-head"><div><h1>Hola, ${esc(state.user.nombre_display.split(" ")[0])} 👋</h1><p>Estado en tiempo real del inventario, ventas y logística</p></div>
        <div class="page-actions"><button class="btn btn-secondary" data-action="refresh">${icon("refresh")} Actualizar</button>
        ${isAdmin() ? `<button class="btn btn-primary" data-action="nuevoProducto">${icon("plus")} Nuevo producto</button>` : ""}</div></div>
      <div class="kpis" id="dashKpis">${skeleton("sk-kpi", 8)}</div>
      <div class="grid-2">
        <div class="card"><div class="card-head"><h3>${icon("alert")} Caducidad</h3><span class="chip chip-danger plain" id="cntCad">0</span></div><div class="card-body" id="dashCad">${skeleton("sk-row", 3)}</div></div>
        <div class="card"><div class="card-head"><h3>${icon("down")} Stock bajo</h3><span class="chip chip-warn plain" id="cntStock">0</span></div><div class="card-body" id="dashStock">${skeleton("sk-row", 3)}</div></div>
      </div>
      <div class="grid-3 mt">
        <div class="card"><div class="card-head"><h3>${icon("chart")} Balance financiero</h3></div><div class="card-body" id="dashBars"></div></div>
        <div class="card"><div class="card-head"><h3>${icon("truck")} Entregas en curso</h3></div><div class="card-body" id="dashEnt"></div></div>
      </div>`;
    const d = await api("/api/dashboard");
    const k = d.kpis;
    updateAlertBadge(k.productos_vencidos + k.alertas_caducidad);
    $("#dashKpis").innerHTML = kpiCards([
      { label: "Ingresos", value: fmt.money(k.ingresos_mes), meta: "ventas confirmadas", icon: "dollar", tone: "hero" },
      { label: "Gastos", value: fmt.money(k.gastos_mes), meta: "operación y web", icon: "wallet", tone: "info" },
      { label: "Balance", value: fmt.money(k.balance), meta: k.balance >= 0 ? "resultado positivo" : "resultado negativo", icon: "chart", tone: k.balance >= 0 ? "" : "danger" },
      { label: "Productos", value: fmt.num(k.total_productos), meta: "en catálogo", icon: "box", tone: "violet" },
      { label: "Vencidos", value: k.productos_vencidos, meta: "requieren acción", icon: "alert", tone: "danger" },
      { label: "Por caducar", value: k.alertas_caducidad, meta: "próximos 10 días", icon: "clock", tone: "warn" },
      { label: "Stock bajo", value: k.stock_bajo, meta: "bajo el mínimo", icon: "down", tone: "warn" },
      { label: "Clientes", value: fmt.num(k.total_clientes), meta: `${k.entregas_activas} entregas activas`, icon: "users" }
    ]);
    const cad = [...d.vencidos, ...d.alertas].sort((a, b) => a.dias_para_caducar - b.dias_para_caducar);
    $("#cntCad").textContent = cad.length;
    $("#dashCad").innerHTML = cad.length ? cad.map(p => `
      <div class="list-row"><div class="prod-cell"><div class="prod-thumb">${catIcon(p.categoria)}</div><div><div class="t">${esc(p.nombre)}</div><div class="s">${fmt.date(p.fecha_caducidad)} · ${p.stock_actual} uds.</div></div></div>
        ${p.producto_vencido ? `<span class="chip chip-danger">Vencido hace ${Math.abs(p.dias_para_caducar)}d</span>` : `<span class="chip chip-warn">${p.dias_para_caducar === 0 ? "Caduca hoy" : `${p.dias_para_caducar}d restantes`}</span>`}</div>`).join("")
      : empty("check", "Todo en orden", "<div>No hay productos vencidos ni por caducar.</div>");
    $("#cntStock").textContent = d.stockBajo.length;
    $("#dashStock").innerHTML = d.stockBajo.length ? d.stockBajo.map(p => `
      <div class="list-row"><div class="prod-cell"><div class="prod-thumb">${catIcon(p.categoria)}</div><div><div class="t">${esc(p.nombre)}</div><div class="s">${p.stock_actual} de ${p.stock_minimo} mínimo</div></div></div>
        <div class="progress"><i style="width:${Math.min(100, (p.stock_actual / Math.max(1, p.stock_minimo)) * 100)}%"></i></div></div>`).join("")
      : empty("check", "Stock suficiente", "<div>Todos los productos superan su mínimo.</div>");
    const max = Math.max(k.ingresos_mes, k.gastos_mes, 1);
    $("#dashBars").innerHTML = `<div class="bars">
      <div class="bar-row"><span>Ingresos</span><div class="bar-track"><i style="width:${(k.ingresos_mes / max) * 100}%"></i></div><b>${fmt.money(k.ingresos_mes)}</b></div>
      <div class="bar-row"><span>Gastos</span><div class="bar-track"><i class="neg" style="width:${(k.gastos_mes / max) * 100}%"></i></div><b>${fmt.money(k.gastos_mes)}</b></div>
      <div class="bar-row"><span>Balance</span><div class="bar-track"><i class="info" style="width:${(Math.max(0, k.balance) / max) * 100}%"></i></div><b>${fmt.money(k.balance)}</b></div></div>`;
    $("#dashEnt").innerHTML = d.entregasActivas.length ? d.entregasActivas.map(e => `
      <div class="list-row"><div><div class="t mono">${esc(e.folio_entrega)}</div><div class="s">${esc(e.repartidor?.nombre || "Por asignar")} · ${esc(e.tipo_envio)}</div></div><span class="chip chip-info">En camino</span></div>`).join("")
      : empty("truck", "Sin entregas en curso");
  }
};

/* ── ADMIN · Productos ── */
pages.productos = {
  title: "Productos", icon: "box",
  filtro: { categoria: "", estado: "", q: "" },
  async render(el) {
    const f = this.filtro;
    el.innerHTML = `
      <div class="page-head"><div><h1>Gestión de productos</h1><p>Catálogo, precios, inventario y caducidad</p></div>
        <div class="page-actions"><button class="btn btn-primary" data-action="nuevoProducto">${icon("plus")} Nuevo producto</button></div></div>
      <div class="toolbar">
        <div class="input-icon">${icon("search")}<input class="input" id="prodQ" placeholder="Buscar por nombre, marca o código…" value="${esc(f.q)}"/></div>
        <select class="select" id="prodCat"><option value="">Todas las categorías</option>${CATEGORIAS.map(c => `<option ${c === f.categoria ? "selected" : ""}>${c}</option>`).join("")}</select>
        <div class="segmented" id="prodEstado">${[["", "Todos"], ["vencido", "Vencidos"], ["alerta", "Por caducar"], ["bajo_stock", "Stock bajo"], ["ok", "En orden"]]
          .map(([v, l]) => `<button data-v="${v}" class="${f.estado === v ? "active" : ""}">${l}</button>`).join("")}</div>
      </div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Producto</th><th>Categoría</th><th>Stock</th><th>Precio</th><th>Caducidad</th><th>Estado</th><th></th></tr></thead>
        <tbody id="prodBody"><tr><td colspan="7">${skeleton("sk-row", 5)}</td></tr></tbody></table></div>`;
    const reload = () => this.load();
    $("#prodQ").addEventListener("input", debounce(e => { f.q = e.target.value.trim(); reload(); }));
    $("#prodCat").addEventListener("change", e => { f.categoria = e.target.value; reload(); });
    $("#prodEstado").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      f.estado = b.dataset.v; $$("#prodEstado button").forEach(x => x.classList.toggle("active", x === b)); reload();
    });
    await this.load();
  },
  async load() {
    const p = new URLSearchParams(Object.entries(this.filtro).filter(([, v]) => v));
    const prods = await api(`/api/productos?${p}`);
    const body = $("#prodBody"); if (!body) return;
    body.innerHTML = prods.length ? prods.map(p => `
      <tr class="clickable ${rowClass(p)}" data-action="verProducto" data-id="${p.id}">
        <td><div class="prod-cell"><div class="prod-thumb">${catIcon(p.categoria)}</div><div><div class="cell-main">${esc(p.nombre)}</div><div class="cell-sub mono">${esc(p.codigo_barras)} · ${esc(p.marca || "Sin marca")}${p.requiere_refrigeracion ? " · ❄" : ""}</div></div></div></td>
        <td><span class="chip chip-gray plain">${esc(p.categoria)}</span></td>
        <td><span class="num">${fmt.num(p.stock_actual)}</span> <span class="subtle">/ ${p.stock_minimo} mín</span></td>
        <td><div class="num">${fmt.money(p.precio_venta)}</div><div class="cell-sub">compra ${fmt.money(p.precio_compra)}</div></td>
        <td>${fmt.date(p.fecha_caducidad)}</td>
        <td>${estadoProducto(p)}</td>
        <td><div class="row-actions">
          <button class="btn btn-ghost btn-icon btn-sm" title="Editar" data-action="editarProducto" data-id="${p.id}">${icon("edit")}</button>
          <button class="btn btn-ghost btn-icon btn-sm" title="Eliminar" data-action="eliminarProducto" data-id="${p.id}" data-nombre="${esc(p.nombre)}">${icon("trash")}</button></div></td>
      </tr>`).join("") : `<tr><td colspan="7">${empty("search", "Sin resultados", "<div>Prueba con otros filtros.</div>")}</td></tr>`;
  }
};

/* ── ADMIN · Proveedores ── */
pages.proveedores = {
  title: "Proveedores", icon: "building",
  async render(el) {
    el.innerHTML = `
      <div class="page-head"><div><h1>Proveedores</h1><p>Empresas que abastecen al mercado</p></div>
        <div class="page-actions"><button class="btn btn-primary" data-action="nuevoProveedor">${icon("plus")} Nuevo proveedor</button></div></div>
      <div class="cards" id="provGrid">${skeleton("sk-card", 6)}</div>`;
    const provs = await api("/api/proveedores");
    $("#provGrid").innerHTML = provs.length ? provs.map((p, i) => `
      <div class="card entity clickable" style="animation-delay:${i * 40}ms" data-action="verProveedor" data-id="${p.id}">
        <div class="entity-head"><div class="avatar" style="background:var(--bg-soft)">${catIcon(p.categoria_principal)}</div>
          <div style="flex:1;min-width:0"><div class="entity-name">${esc(p.nombre_empresa)}</div><div class="entity-sub">${esc(p.categoria_principal || "—")} · ${esc(p.ciudad || "—")}</div></div></div>
        <div class="entity-meta">
          <div>${icon("user")} <b>${esc(p.nombre_contacto)}</b></div>
          <div>${icon("mail")} ${esc(p.email)}</div>
          <div>${icon("truck")} ${esc(p.frecuencia_entrega || "—")} · ${esc(p.condiciones_pago || "—")}</div>
        </div>
        <div class="chips">${(p.productos_suministrados || []).slice(0, 3).map(t => `<span class="tag">${esc(t)}</span>`).join("")}${(p.productos_suministrados || []).length > 3 ? `<span class="tag">+${p.productos_suministrados.length - 3}</span>` : ""}</div>
        <div class="entity-foot">${fmt.stars(p.calificacion)} <span class="chip ${p.activo ? "chip-ok" : "chip-danger"}">${p.activo ? "Activo" : "Inactivo"}</span></div>
      </div>`).join("") : empty("building", "Aún no hay proveedores");
  }
};

/* ── ADMIN · Clientes ── */
pages.clientes = {
  title: "Clientes", icon: "users",
  async render(el) {
    el.innerHTML = `
      <div class="page-head"><div><h1>Clientes</h1><p>Programa de lealtad e historial de compras</p></div>
        <div class="page-actions"><button class="btn btn-primary" data-action="nuevoCliente">${icon("plus")} Nuevo cliente</button></div></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Cliente</th><th>Contacto</th><th>Tipo</th><th>Puntos</th><th>Pedidos</th><th>Último pedido</th><th></th></tr></thead>
        <tbody id="cliBody"><tr><td colspan="7">${skeleton("sk-row", 3)}</td></tr></tbody></table></div>`;
    const list = await api("/api/usuarios");
    $("#cliBody").innerHTML = list.length ? list.map(u => {
      const h = u.historial_compras || [], ult = h[0];
      return `<tr class="clickable" data-action="verCliente" data-id="${u.id}">
        <td><div class="prod-cell"><div class="avatar">${fmt.initials(`${u.nombre} ${u.apellido}`)}</div><div><div class="cell-main">${esc(u.nombre)} ${esc(u.apellido)}</div><div class="cell-sub mono">${esc(u.numero_cliente)}</div></div></div></td>
        <td><div>${esc(u.email)}</div><div class="cell-sub">${esc(u.telefono || "")}</div></td>
        <td><span class="chip ${u.tipo_cliente === "VIP" ? "chip-warn" : u.tipo_cliente === "Frecuente" ? "chip-ok" : "chip-gray"}">${esc(u.tipo_cliente)}</span></td>
        <td><span class="num" style="color:var(--accent)">★ ${fmt.num(u.puntos_lealtad)}</span></td>
        <td class="num">${h.length}</td>
        <td><div>${fmt.date(ult?.fecha)}</div><div class="cell-sub">${esc(ult?.lugar_compra || "")}</div></td>
        <td><div class="row-actions"><button class="btn btn-ghost btn-icon btn-sm" title="Eliminar" data-action="eliminarCliente" data-id="${u.id}" data-nombre="${esc(u.nombre + " " + u.apellido)}">${icon("trash")}</button></div></td></tr>`;
    }).join("") : `<tr><td colspan="7">${empty("users", "Sin clientes registrados")}</td></tr>`;
  }
};

/* ── ADMIN · Personal ── */
pages.personal = {
  title: "Personal", icon: "idcard",
  async render(el) {
    el.innerHTML = `
      <div class="page-head"><div><h1>Personal administrativo</h1><p>Empleados, turnos y niveles de acceso</p></div>
        <div class="page-actions"><button class="btn btn-primary" data-action="nuevoEmpleado">${icon("plus")} Nuevo empleado</button></div></div>
      <div class="cards" id="empGrid">${skeleton("sk-card", 6)}</div>`;
    const list = await api("/api/personal");
    $("#empGrid").innerHTML = list.length ? list.map((e, i) => `
      <div class="card entity" style="animation-delay:${i * 40}ms">
        <div class="entity-head"><div class="avatar">${fmt.initials(`${e.nombre} ${e.apellido}`)}</div>
          <div style="flex:1;min-width:0"><div class="entity-name">${esc(e.nombre)} ${esc(e.apellido)}</div><div class="entity-sub">${esc(e.rol)}</div></div>
          <span class="chip chip-gray plain mono">${esc(e.numero_empleado)}</span></div>
        <div class="entity-meta">
          <div>${icon("mail")} ${esc(e.email)}</div>
          <div>${icon("clock")} Turno <b>${esc(e.turno || "—")}</b></div>
          <div>${icon("shield")} Nivel <b>${e.nivel_acceso}/5</b></div>
          <div>${icon("wallet")} <b>${fmt.money(e.salario)}</b> /mes</div>
        </div>
        <div class="chips">${(e.permisos || []).map(p => `<span class="tag">${esc(p)}</span>`).join("")}</div>
        <div class="entity-foot"><span class="subtle">Desde ${fmt.date(e.fecha_ingreso)}</span>
          <button class="btn btn-danger btn-sm" data-action="eliminarEmpleado" data-id="${e.id}" data-nombre="${esc(e.nombre + " " + e.apellido)}">${icon("trash")} Eliminar</button></div>
      </div>`).join("") : empty("idcard", "Sin empleados registrados");
  }
};

/* ── ADMIN · Ventas ── */
pages.ventas = {
  title: "Ventas", icon: "chart",
  async render(el) {
    el.innerHTML = `
      <div class="page-head"><div><h1>Ventas y gastos</h1><p>Movimientos financieros por canal</p></div>
        <div class="page-actions"><button class="btn btn-primary" data-action="nuevoMovimiento">${icon("plus")} Registrar movimiento</button></div></div>
      <div class="kpis" id="venKpi">${skeleton("sk-kpi", 5)}</div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Folio</th><th>Fecha</th><th>Tipo</th><th>Canal</th><th>Concepto</th><th>Pago</th><th>Estatus</th><th style="text-align:right">Total</th></tr></thead>
        <tbody id="venBody"></tbody></table></div>`;
    const v = await api("/api/ventas");
    const sum = fn => v.filter(fn).reduce((s, x) => s + Number(x.total), 0);
    const ing = sum(x => x.tipo === "Ingreso"), gas = sum(x => x.tipo === "Gasto");
    $("#venKpi").innerHTML = kpiCards([
      { label: "Ingresos totales", value: fmt.money(ing), icon: "dollar", tone: "hero" },
      { label: "Gastos totales", value: fmt.money(gas), icon: "wallet", tone: "danger" },
      { label: "Balance neto", value: fmt.money(ing - gas), icon: "chart", tone: ing - gas >= 0 ? "" : "danger" },
      { label: "Presencial", value: fmt.money(sum(x => x.canal === "Presencial" && x.tipo === "Ingreso")), icon: "store", tone: "info" },
      { label: "En línea", value: fmt.money(sum(x => x.canal === "En línea" && x.tipo === "Ingreso")), icon: "globe", tone: "violet" }
    ]);
    $("#venBody").innerHTML = v.length ? v.map(x => `
      <tr><td class="mono">${esc(x.folio)}</td><td>${fmt.date(x.fecha)}</td>
        <td><span class="chip ${x.tipo === "Ingreso" ? "chip-ok" : "chip-danger"}">${x.tipo}</span></td>
        <td>${esc(x.canal || "—")}</td><td class="muted">${esc(x.concepto || x.notas || "—")}</td><td>${esc(x.metodo_pago || "—")}</td>
        <td><span class="chip ${x.estatus === "Pagado" ? "chip-ok" : x.estatus === "En proceso" ? "chip-warn" : "chip-info"}">${esc(x.estatus || "—")}</span></td>
        <td class="num" style="text-align:right;color:${x.tipo === "Gasto" ? "var(--danger-fg)" : "inherit"}">${x.tipo === "Gasto" ? "−" : ""}${fmt.money(x.total)}</td></tr>`).join("")
      : `<tr><td colspan="8">${empty("receipt", "Sin movimientos")}</td></tr>`;
  }
};

/* ── ADMIN/EMPLEADO · Entregas ── */
pages.entregas = {
  title: "Entregas", icon: "truck",
  filtro: "",
  async render(el) {
    el.innerHTML = `
      <div class="page-head"><div><h1>Entregas a domicilio</h1><p>Seguimiento de pedidos en ruta</p></div>
        <div class="segmented" id="entFil">${[["", "Todas"], ["En camino", "En camino"], ["Entregado", "Entregadas"]].map(([v, l]) => `<button data-v="${v}" class="${this.filtro === v ? "active" : ""}">${l}</button>`).join("")}</div></div>
      <div class="cards" id="entGrid">${skeleton("sk-card", 3)}</div>`;
    const list = await api("/api/entregas");
    const draw = () => {
      const rows = list.filter(e => !this.filtro || e.estatus === this.filtro);
      $("#entGrid").innerHTML = rows.length ? rows.map(e => entregaCard(e, true)).join("") : empty("truck", "Sin entregas en esta vista");
    };
    $("#entFil").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      this.filtro = b.dataset.v; $$("#entFil button").forEach(x => x.classList.toggle("active", x === b)); draw();
    });
    draw();
  }
};

/* ── ADMIN · Config web ── */
pages.web = {
  title: "Config. web", icon: "globe",
  async render(el) {
    el.innerHTML = `<div class="page-head"><div><h1>Configuración web y costos</h1><p>Datos del sitio, envíos y marca</p></div></div><div class="grid-2" id="cfgGrid">${skeleton("sk-card", 4)}</div>`;
    const c = await api("/api/config-web");
    const cw = c.costos_web || {}, ev = c.envios_config || {}, rs = c.redes_sociales || {};
    const block = (ico, t, html) => `<div class="card"><div class="card-head"><h3>${icon(ico)} ${t}</h3></div><div class="card-body">${html}</div></div>`;
    $("#cfgGrid").innerHTML = [
      block("globe", "Sitio", kv("Nombre", esc(c.nombre_sitio || "—")) + kv("Dominio", esc(c.dominio || "—")) + kv("Facebook", esc(rs.facebook || "—")) + kv("Instagram", esc(rs.instagram || "—")) + kv("WhatsApp", esc(rs.whatsapp || "—"))),
      block("wallet", "Costos web", kv("Hosting mensual", fmt.money(cw.hosting_mensual)) + kv("Dominio (anual)", fmt.money(cw.dominio_anual)) + kv("Mantenimiento", `${fmt.money(cw.mantenimiento_mensual)}/mes`) + kv("Comisión pasarela", `${cw.pasarela_pago_comision_porcentaje ?? "—"}%`) + kv("<b>Total estimado/mes</b>", `<span style="color:var(--ok-fg)">${fmt.money(cw.total_mensual_estimado)}</span>`)),
      block("truck", "Envíos", kv("Express", fmt.money(ev.costo_express)) + kv("Estándar", fmt.money(ev.costo_estandar)) + kv("Gratis desde", fmt.money(ev.costo_gratis_desde)) + kv("Tiempo express", `${ev.tiempo_express_minutos ?? "—"} min`) + kv("Cobertura", esc(Array.isArray(ev.zona_cobertura) ? ev.zona_cobertura.join(", ") : ev.zona_cobertura || "—"))),
      block("star", "Colores de marca", Object.entries(c.colores_marca || {}).map(([k, v]) => kv(esc(k[0].toUpperCase() + k.slice(1)), `<span class="swatch" style="background:${esc(v)}"></span><span class="mono">${esc(v)}</span>`)).join("") || "—")
    ].join("");
  }
};

/* ── EMPLEADO · Inventario ── */
pages.inventario = {
  title: "Inventario", icon: "box",
  async render(el) {
    el.innerHTML = `
      <div class="page-head"><div><h1>Inventario</h1><p>Consulta y actualiza existencias</p></div></div>
      <div class="kpis" id="invKpi">${skeleton("sk-kpi", 4)}</div>
      <div class="toolbar"><div class="input-icon">${icon("search")}<input class="input" id="invQ" placeholder="Buscar producto o código…"/></div></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Producto</th><th>Categoría</th><th>Stock</th><th>Caducidad</th><th>Estado</th><th></th></tr></thead><tbody id="invBody"></tbody></table></div>`;
    const prods = await api("/api/productos");
    $("#invKpi").innerHTML = kpiCards([
      { label: "Productos", value: prods.length, icon: "box", tone: "hero" },
      { label: "Unidades", value: fmt.num(prods.reduce((s, p) => s + p.stock_actual, 0)), icon: "store", tone: "info" },
      { label: "Stock bajo", value: prods.filter(p => p.stock_actual <= p.stock_minimo).length, icon: "down", tone: "warn" },
      { label: "Vencidos", value: prods.filter(p => p.producto_vencido).length, icon: "alert", tone: "danger" }
    ]);
    const draw = list => {
      $("#invBody").innerHTML = list.length ? list.map(p => `
        <tr class="${rowClass(p)}"><td><div class="prod-cell"><div class="prod-thumb">${catIcon(p.categoria)}</div><div><div class="cell-main">${esc(p.nombre)}</div><div class="cell-sub mono">${esc(p.codigo_barras)}</div></div></div></td>
          <td><span class="chip chip-gray plain">${esc(p.categoria)}</span></td>
          <td><span class="num">${p.stock_actual}</span> <span class="subtle">/ ${p.stock_minimo} mín</span></td>
          <td>${fmt.date(p.fecha_caducidad)}</td><td>${estadoProducto(p)}</td>
          <td><div class="row-actions"><button class="btn btn-secondary btn-sm" data-action="actualizarStock" data-id="${p.id}" data-nombre="${esc(p.nombre)}" data-stock="${p.stock_actual}">${icon("edit")} Stock</button></div></td></tr>`).join("")
        : `<tr><td colspan="6">${empty("search", "Sin resultados")}</td></tr>`;
    };
    draw(prods);
    $("#invQ").addEventListener("input", debounce(e => {
      const q = e.target.value.toLowerCase().trim();
      draw(prods.filter(p => p.nombre.toLowerCase().includes(q) || String(p.codigo_barras).includes(q)));
    }, 120));
  }
};

/* ── EMPLEADO · Alertas ── */
pages.alertas = {
  title: "Alertas", icon: "bell",
  async render(el) {
    el.innerHTML = `<div class="page-head"><div><h1>Alertas y caducidad</h1><p>Productos vencidos, por caducar o con stock bajo</p></div></div><div class="card"><div class="card-body" id="alBody">${skeleton("sk-row", 4)}</div></div>`;
    const d = await api("/api/dashboard");
    updateAlertBadge(d.kpis.productos_vencidos + d.kpis.alertas_caducidad);
    const seen = new Set();
    const all = [...d.vencidos, ...d.alertas, ...d.stockBajo].filter(p => !seen.has(p.id) && seen.add(p.id));
    $("#alBody").innerHTML = all.length ? all.map(p => `
      <div class="list-row"><div class="prod-cell"><div class="prod-thumb">${catIcon(p.categoria)}</div><div><div class="t">${esc(p.nombre)}</div><div class="s">${esc(p.ubicacion_almacen || p.categoria)}</div></div></div>
        <div class="chips">${p.producto_vencido ? `<span class="chip chip-danger">Vencido</span>` : ""}${p.alerta_caducidad ? `<span class="chip chip-warn">Caduca en ${p.dias_para_caducar}d</span>` : ""}${p.stock_actual <= p.stock_minimo ? `<span class="chip chip-warn">Stock ${p.stock_actual}/${p.stock_minimo}</span>` : ""}</div></div>`).join("")
      : empty("check", "Sin alertas activas", "<div>Todo el inventario está en orden.</div>");
  }
};

/* ── CLIENTE · Tienda ── */
pages.tienda = {
  title: "Tienda", icon: "store",
  q: "",
  async render(el) {
    el.innerHTML = `
      <div class="store-hero"><div><h1>Frescura que llega a tu puerta</h1><p>Envío gratis en compras desde ${fmt.money(state.envios?.costo_gratis_desde ?? 500)}. Productos seleccionados del día.</p></div><div class="big">🧺</div></div>
      <div class="toolbar"><div class="input-icon">${icon("search")}<input class="input" id="shopQ" placeholder="¿Qué se te antoja hoy?" value="${esc(this.q)}"/></div></div>
      <div class="cat-pills" id="catPills">${["", ...CATEGORIAS.slice(0, 6)].map(c => `<button class="cat-pill ${state.tiendaCat === c ? "active" : ""}" data-cat="${esc(c)}">${c ? `${catIcon(c)} ${esc(c)}` : "✨ Todo"}</button>`).join("")}</div>
      <div class="products" id="shopGrid">${skeleton("sk-card", 8)}</div>`;
    const prods = await api("/api/productos");
    const draw = () => {
      const q = this.q.toLowerCase();
      const list = prods.filter(p => (!state.tiendaCat || p.categoria === state.tiendaCat) && (!q || p.nombre.toLowerCase().includes(q) || (p.marca || "").toLowerCase().includes(q)));
      $("#shopGrid").innerHTML = list.length ? list.map((p, i) => `
        <div class="card product" style="animation-delay:${i * 30}ms">
          <div class="product-media" data-action="verProductoCliente" data-id="${p.id}">${catIcon(p.categoria)}
            <div class="chips">${p.alerta_caducidad ? `<span class="chip chip-warn">Últimas piezas</span>` : ""}${p.requiere_refrigeracion ? `<span class="chip chip-info plain">❄</span>` : ""}</div></div>
          <div class="product-body">
            <div class="product-brand">${esc(p.marca || p.categoria)}</div>
            <div class="product-name">${esc(p.nombre)}</div>
            <div class="subtle">${esc(p.contenido_neto || "")} · ${p.stock_actual} disponibles</div>
            <div class="product-foot"><div class="price">${fmt.money(p.precio_web)}</div>
              <button class="btn btn-primary btn-sm" data-action="agregarCarrito" data-id="${p.id}">${icon("plus")} Agregar</button></div>
          </div></div>`).join("") : `<div style="grid-column:1/-1">${empty("search", "No encontramos productos", "<div>Prueba otra búsqueda o categoría.</div>")}</div>`;
    };
    this.products = prods;
    draw();
    $("#shopQ").addEventListener("input", debounce(e => { this.q = e.target.value.trim(); draw(); }, 120));
    $("#catPills").addEventListener("click", e => {
      const b = e.target.closest(".cat-pill"); if (!b) return;
      state.tiendaCat = b.dataset.cat; $$(".cat-pill").forEach(x => x.classList.toggle("active", x === b)); draw();
    });
  }
};

/* ── CLIENTE · Carrito ── */
function calcEnvio(subtotal, tipo = "Estándar") {
  const e = state.envios || {};
  if (tipo === "Recolección en tienda") return 0;
  if (tipo === "Express") return e.costo_express ?? 35;
  return subtotal >= (e.costo_gratis_desde ?? 500) ? 0 : (e.costo_estandar ?? 45);
}
pages.carrito = {
  title: "Mi carrito", icon: "bag",
  render(el) {
    const c = state.carrito;
    if (!c.length) {
      el.innerHTML = `<div class="page-head"><div><h1>Mi carrito</h1></div></div><div class="card">${empty("bag", "Tu carrito está vacío", "<div>Agrega productos desde la tienda.</div>", `<button class="btn btn-primary" data-nav="tienda">${icon("store")} Ir a la tienda</button>`)}</div>`;
      return;
    }
    const subtotal = c.reduce((s, i) => s + i.precio * i.cantidad, 0);
    const envio = calcEnvio(subtotal);
    const gratis = state.envios?.costo_gratis_desde ?? 500;
    el.innerHTML = `
      <div class="page-head"><div><h1>Mi carrito</h1><p>${c.reduce((s, i) => s + i.cantidad, 0)} artículos</p></div>
        <button class="btn btn-ghost" data-action="vaciarCarrito">${icon("trash")} Vaciar carrito</button></div>
      <div class="cart-layout">
        <div class="card">${c.map(i => `
          <div class="cart-item"><div class="prod-thumb">${catIcon(i.categoria)}</div>
            <div style="flex:1;min-width:0"><div class="cell-main">${esc(i.nombre)}</div><div class="cell-sub">${fmt.money(i.precio)} c/u</div></div>
            <div class="qty"><button data-action="menosCarrito" data-id="${i.id}" aria-label="Quitar uno">${icon("minus")}</button><span>${i.cantidad}</span><button data-action="masCarrito" data-id="${i.id}" aria-label="Agregar uno">${icon("plus")}</button></div>
            <div class="num" style="min-width:90px;text-align:right">${fmt.money(i.precio * i.cantidad)}</div></div>`).join("")}</div>
        <div class="card card-pad summary">
          <h3 style="font-size:1rem;margin-bottom:10px">Resumen</h3>
          <div class="sum-row"><span>Subtotal</span><b>${fmt.money(subtotal)}</b></div>
          <div class="sum-row"><span>Envío estándar</span><b style="color:${envio === 0 ? "var(--ok-fg)" : ""}">${envio === 0 ? "GRATIS" : fmt.money(envio)}</b></div>
          ${subtotal < gratis ? `<div class="free-ship">Te faltan <b>${fmt.money(gratis - subtotal)}</b> para envío gratis<div class="progress"><i style="width:${(subtotal / gratis) * 100}%"></i></div></div>` : `<div class="free-ship" style="color:var(--ok-fg)">🎉 ¡Tienes envío gratis!</div>`}
          <div class="sum-total"><span>Total</span><span>${fmt.money(subtotal + envio)}</span></div>
          <button class="btn btn-primary btn-lg btn-block" style="margin-top:16px" data-action="checkout">${icon("check")} Continuar al pago</button>
        </div>
      </div>`;
  }
};

/* ── CLIENTE · Pedidos ── */
pages.pedidos = {
  title: "Mis pedidos", icon: "receipt",
  async render(el) {
    el.innerHTML = `<div class="page-head"><div><h1>Mis pedidos</h1><p>Historial de compras</p></div></div><div id="pedList">${skeleton("sk-card", 2)}</div>`;
    const cli = await api("/api/mi-cuenta");
    const h = cli?.historial_compras || [];
    $("#pedList").innerHTML = h.length ? h.map(c => `
      <div class="card order">
        <div class="card-head"><h3><span class="mono">${esc(c.pedido_id)}</span></h3>
          <span class="chip ${["Entregado", "Completado"].includes(c.estatus_pedido) ? "chip-ok" : "chip-info"}">${esc(c.estatus_pedido || "—")}</span></div>
        <div class="order-meta"><span>${icon("calendar")} ${fmt.date(c.fecha)}</span><span>${icon("card")} ${esc(c.metodo_pago || "—")}</span><span>${icon("truck")} ${esc(c.tipo_envio || "—")}</span><span>${icon("store")} ${esc(c.lugar_compra || "—")}</span></div>
        <div class="order-items">${(c.productos || []).map(p => `<div class="order-line"><span>${esc(p.nombre)} <span class="subtle">×${p.cantidad}</span></span><span class="num">${fmt.money(p.subtotal)}</span></div>`).join("")}
          <div class="order-line" style="font-weight:800"><span>Total ${c.calificacion_compra ? fmt.stars(c.calificacion_compra) : ""}</span><span>${fmt.money(c.total)}</span></div></div>
      </div>`).join("") : `<div class="card">${empty("receipt", "Aún no tienes pedidos", "", `<button class="btn btn-primary" data-nav="tienda">${icon("store")} Ir a la tienda</button>`)}</div>`;
  }
};

/* ── CLIENTE · Cuenta ── */
pages.cuenta = {
  title: "Mi cuenta", icon: "user",
  async render(el) {
    el.innerHTML = `<div class="page-head"><div><h1>Mi cuenta</h1></div></div><div class="grid-2" id="ctaGrid">${skeleton("sk-card", 2)}</div>`;
    const c = await api("/api/mi-cuenta");
    const u = state.user;
    $("#ctaGrid").innerHTML = `
      <div class="card"><div class="card-head"><h3>${icon("user")} Datos</h3></div><div class="card-body">
        ${kv("Nombre", esc(c ? `${c.nombre} ${c.apellido}` : u.nombre_display))}
        ${c ? kv("N° cliente", `<span class="mono">${esc(c.numero_cliente)}</span>`) + kv("Email", esc(c.email)) + kv("Teléfono", esc(c.telefono || "—")) + kv("Miembro desde", fmt.date(c.fecha_registro)) + kv("Pago preferido", esc(c.metodo_pago_preferido || "—")) : ""}
      </div></div>
      ${c ? `<div class="card"><div class="card-head"><h3>${icon("star")} Programa de lealtad</h3></div><div class="card-body">
        <div style="text-align:center;padding:18px 0 8px"><div style="font-size:3.2rem;font-weight:800;letter-spacing:-.04em;color:var(--accent);line-height:1">${fmt.num(c.puntos_lealtad)}</div><div class="subtle">puntos acumulados · 1 punto por cada $10</div></div>
        ${kv("Nivel", `<span class="chip chip-ok">${esc(c.tipo_cliente)}</span>`)}${kv("Pedidos", (c.historial_compras || []).length)}
      </div></div>` : ""}`;
  }
};

/* ── SUPERADMIN · Cuentas ── */
pages.cuentas = {
  title: "Cuentas", icon: "shield",
  filtro: { rol: "", q: "" },
  async render(el) {
    const f = this.filtro;
    el.innerHTML = `
      <div class="page-head"><div><h1>Cuentas de acceso</h1><p>Crea, edita, suspende o elimina cuentas y asigna su rango</p></div>
        <div class="page-actions"><button class="btn btn-primary" data-action="nuevaCuenta">${icon("plus")} Nueva cuenta</button></div></div>
      <div class="kpis" id="ctaKpi">${skeleton("sk-kpi", 5)}</div>
      <div class="toolbar">
        <div class="input-icon">${icon("search")}<input class="input" id="ctaQ" placeholder="Buscar por nombre, usuario o correo…" value="${esc(f.q)}"/></div>
        <div class="segmented" id="ctaRol">${[["", "Todas"], ["superadmin", "Superadmin"], ["admin", "Admins"], ["empleado", "Empleados"], ["cliente", "Clientes"], ["suspendida", "Suspendidas"]]
          .map(([v, l]) => `<button data-v="${v}" class="${f.rol === v ? "active" : ""}">${l}</button>`).join("")}</div>
      </div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Cuenta</th><th>Rango</th><th>Correo</th><th>Estado</th><th>Creada</th><th></th></tr></thead>
        <tbody id="ctaBody"><tr><td colspan="6">${skeleton("sk-row", 4)}</td></tr></tbody></table></div>`;
    const list = await api("/api/cuentas");
    const count = r => list.filter(u => u.rol === r).length;
    $("#ctaKpi").innerHTML = kpiCards([
      { label: "Cuentas", value: list.length, icon: "users", tone: "hero" },
      { label: "Admins", value: count("admin") + count("superadmin"), meta: `${count("superadmin")} superadmin`, icon: "shield", tone: "violet" },
      { label: "Empleados", value: count("empleado"), icon: "idcard", tone: "info" },
      { label: "Clientes", value: count("cliente"), icon: "bag" },
      { label: "Suspendidas", value: list.filter(u => !u.activo).length, icon: "lock", tone: "danger" }
    ]);
    const draw = () => {
      const q = f.q.toLowerCase();
      const rows = list.filter(u =>
        (!f.rol || (f.rol === "suspendida" ? !u.activo : u.rol === f.rol)) &&
        (!q || [u.nombre_display, u.usuario, u.email, u.cargo].some(v => String(v || "").toLowerCase().includes(q))));
      $("#ctaBody").innerHTML = rows.length ? rows.map(u => {
        const r = ROL_INFO[u.rol] || ROL_INFO.cliente;
        const yo = u.id === state.user.id, protegida = yo || u.rol === "superadmin";
        return `<tr style="${u.activo ? "" : "opacity:.6"}">
          <td><div class="prod-cell"><div class="avatar" style="${u.rol === "superadmin" ? "background:linear-gradient(135deg,#fec84b,#f79009)" : ""}">${fmt.initials(u.nombre_display)}</div>
            <div><div class="cell-main">${esc(u.nombre_display)} ${yo ? `<span class="chip chip-ok plain">Tú</span>` : ""}</div><div class="cell-sub">@${esc(u.usuario)}${u.cargo ? ` · ${esc(u.cargo)}` : ""}${u.numero_cliente ? ` · <span class="mono">${esc(u.numero_cliente)}</span>` : ""}</div></div></div></td>
          <td><span class="chip ${r.chip} plain">${r.icon} ${r.label}</span></td>
          <td>${esc(u.email || "—")}</td>
          <td><span class="chip ${u.activo ? "chip-ok" : "chip-danger"}">${u.activo ? "Activa" : "Suspendida"}</span></td>
          <td>${fmt.date(u.creado_en)}</td>
          <td><div class="row-actions">${protegida ? `<span class="subtle" title="${yo ? "Usa «Cambiar contraseña» para tu cuenta" : "Los superadmin no se pueden modificar"}">${icon("lock")}</span>` : `
            <button class="btn btn-ghost btn-icon btn-sm" title="Editar" data-action="editarCuenta" data-id="${u.id}">${icon("edit")}</button>
            <button class="btn btn-ghost btn-icon btn-sm" title="Restablecer contraseña" data-action="resetCuenta" data-id="${u.id}" data-nombre="${esc(u.nombre_display)}">${icon("refresh")}</button>
            <button class="btn btn-ghost btn-icon btn-sm" title="${u.activo ? "Suspender" : "Reactivar"}" data-action="toggleCuenta" data-id="${u.id}" data-activo="${u.activo ? 1 : 0}" data-nombre="${esc(u.nombre_display)}">${icon(u.activo ? "lock" : "check")}</button>
            <button class="btn btn-ghost btn-icon btn-sm" title="Eliminar" data-action="eliminarCuenta" data-id="${u.id}" data-nombre="${esc(u.nombre_display)}">${icon("trash")}</button>`}</div></td></tr>`;
      }).join("") : `<tr><td colspan="6">${empty("users", "Sin cuentas en esta vista")}</td></tr>`;
    };
    this.list = list;
    draw();
    $("#ctaQ").addEventListener("input", debounce(e => { f.q = e.target.value.trim(); draw(); }, 120));
    $("#ctaRol").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      f.rol = b.dataset.v; $$("#ctaRol button").forEach(x => x.classList.toggle("active", x === b)); draw();
    });
  }
};

function cuentaForm(u = {}) {
  const roles = [["admin", "🛡️ Admin — gestiona todo el mercado"], ["empleado", "🧑‍🍳 Empleado — inventario, alertas y entregas"], ["cliente", "🛍️ Cliente — tienda en línea"]];
  return `<form class="form" id="mForm" novalidate><div class="form-error" id="mErr"></div><div class="form-grid">
    ${field("Nombre visible", "nombre_display", { value: u.nombre_display, required: true, span: true })}
    ${field("Usuario (para iniciar sesión)", "usuario", { value: u.usuario, required: true })}
    ${field("Correo", "email", { type: "email", value: u.email })}
    <div class="field"><label for="f-rol">Rango</label><select class="select" id="f-rol" name="rol">${roles.map(([v, l]) => `<option value="${v}" ${u.rol === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    ${field("Cargo", "cargo", { value: u.cargo, placeholder: "Ej. Cajero, Gerente…" })}
    ${u.id ? `<label class="check span-2"><input type="checkbox" name="activo" ${u.activo ? "checked" : ""}/> Cuenta activa (desmarca para suspenderla)</label>`
      : field("Contraseña (vacío = generar una segura)", "password", { type: "text", span: true, placeholder: "Mínimo 8 caracteres" })}
  </div></form>`;
}

function mostrarPassword(titulo, nombre, password) {
  modal.open({
    title: titulo, sub: esc(nombre),
    body: `<p class="muted">Comparte esta contraseña con la persona. <b>No se volverá a mostrar.</b></p>
      <div class="card card-pad" style="margin-top:14px;display:flex;align-items:center;justify-content:space-between;gap:12px">
        <code style="font-size:1.25rem;font-weight:700;letter-spacing:.06em" id="pwShown">${esc(password)}</code>
        <button class="btn btn-secondary btn-sm" id="pwCopy">${icon("check")} Copiar</button></div>`,
    foot: `<button class="btn btn-primary" data-action="closeModal">Listo</button>`
  });
  $("#pwCopy").onclick = () => navigator.clipboard?.writeText(password).then(() => toast("Contraseña copiada"));
}

/* ═════════════════════════ ROLES ═════════════════════════ */
const ADMIN_PAGES = ["dashboard", "productos", "proveedores", "clientes", "personal", "ventas", "entregas", "web"];
const isAdmin = () => ["admin", "superadmin"].includes(state.user?.rol);
const ROL_INFO = {
  superadmin: { label: "Superadmin", chip: "chip-warn", icon: "👑" },
  admin:      { label: "Admin", chip: "chip-info", icon: "🛡️" },
  empleado:   { label: "Empleado", chip: "chip-ok", icon: "🧑‍🍳" },
  cliente:    { label: "Cliente", chip: "chip-gray", icon: "🛍️" }
};
const ROLES = {
  superadmin: { label: "Panel de superadmin", pages: [...ADMIN_PAGES, "cuentas"], search: true, alerts: true },
  admin:    { label: "Panel administrativo", pages: ["dashboard", "productos", "proveedores", "clientes", "personal", "ventas", "entregas", "web"], search: true, alerts: true },
  empleado: { label: "Panel de empleado", pages: ["inventario", "alertas", "entregas"], alerts: true },
  cliente:  { label: "Tienda en línea", pages: ["tienda", "carrito", "pedidos", "cuenta"], cart: true }
};

/* ═════════════════════════ NAVEGACIÓN ═════════════════════════ */
function buildShell() {
  const role = ROLES[state.user.rol];
  $("#roleLabel").textContent = role.label;
  $("#userName").textContent = state.user.nombre_display;
  $("#userRole").textContent = state.user.cargo || state.user.rol;
  $("#userAvatar").textContent = fmt.initials(state.user.nombre_display);
  $("#nav").innerHTML = `<div class="nav-label">Menú</div>` + role.pages.map(id =>
    `<button class="nav-item" data-nav="${id}">${icon(pages[id].icon)}<span>${pages[id].title}</span>${id === "alertas" || (id === "dashboard") ? `<span class="nav-count hidden" data-badge="alert"></span>` : id === "carrito" ? `<span class="nav-count hidden" data-badge="cart" style="background:var(--brand-500)"></span>` : ""}</button>`).join("");
  $("#content").innerHTML = role.pages.map(id => `<section class="page" id="page-${id}"></section>`).join("");
  $("#searchWrap").classList.toggle("hidden", !role.search);
  $("#alertBtn").classList.toggle("hidden", !role.alerts);
  $("#cartBtn").classList.toggle("hidden", !role.cart);
}

async function navigate(id, { push = true } = {}) {
  const role = ROLES[state.user.rol];
  if (!role.pages.includes(id)) id = role.pages[0];
  state.page = id;
  $$(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.nav === id));
  $$(".page").forEach(p => p.classList.toggle("active", p.id === `page-${id}`));
  $("#pageTitle").textContent = pages[id].title;
  $("#crumb").textContent = role.label;
  document.title = `${pages[id].title} · Mercado Central`;
  if (push && location.hash !== `#${id}`) history.pushState(null, "", `#${id}`);
  closeSidebar();
  window.scrollTo({ top: 0 });
  const el = $(`#page-${id}`);
  try { await pages[id].render(el); }
  catch (e) { el.innerHTML = `<div class="card">${empty("alert", "No se pudo cargar esta sección", `<div class="muted">${esc(e.message)}</div>`, `<button class="btn btn-secondary" data-action="refresh">${icon("refresh")} Reintentar</button>`)}</div>`; }
}
const refresh = () => state.page && navigate(state.page, { push: false });

const openSidebar = () => { $("#sidebar").classList.add("anim", "open"); $("#backdrop").classList.add("show"); };
const closeSidebar = () => { $("#sidebar").classList.remove("open"); $("#backdrop").classList.remove("show"); };

function updateAlertBadge(n) {
  const c = $("#alertCount");
  c.textContent = n; c.classList.toggle("hidden", !n);
  $$('[data-badge="alert"]').forEach(b => { b.textContent = n; b.classList.toggle("hidden", !n); });
}
function updateCartBadge() {
  const n = state.carrito.reduce((s, i) => s + i.cantidad, 0);
  const c = $("#cartCount");
  c.textContent = n; c.classList.toggle("hidden", !n);
  $$('[data-badge="cart"]').forEach(b => { b.textContent = n; b.classList.toggle("hidden", !n); });
}

async function checkDb() {
  const dot = $("#dbDot"), txt = $("#dbText");
  try { await api("/api/health"); dot.className = "dot ok"; txt.textContent = "MySQL conectado"; }
  catch { dot.className = "dot err"; txt.textContent = "Sin conexión a la BD"; }
}

/* ═════════════════════════ SESIÓN ═════════════════════════ */
async function startSession() {
  try {
    state.user = await api("/api/sesion");
    sessionStorage.setItem("mc-user", JSON.stringify(state.user));
  } catch { if (!state.user) return; }
  if (!state.user || !ROLES[state.user.rol]) return logout();
  $("#login").classList.add("hidden");
  $("#app").classList.remove("hidden");
  buildShell();
  checkDb();
  if (state.user.rol === "cliente") {
    state.carrito = JSON.parse(localStorage.getItem(cartKey()) || "[]");
    updateCartBadge();
    api("/api/config-web").then(c => { state.envios = c.envios_config || {}; }).catch(() => {});
  }
  if (state.user.rol !== "cliente") api("/api/dashboard").then(d => updateAlertBadge(d.kpis.productos_vencidos + d.kpis.alertas_caducidad)).catch(() => {});
  await navigate(location.hash.slice(1) || ROLES[state.user.rol].pages[0], { push: false });
}

function logout(expired = false) {
  state.token = null; state.user = null; state.carrito = [];
  sessionStorage.removeItem("mc-token"); sessionStorage.removeItem("mc-user");
  history.replaceState(null, "", location.pathname);
  $("#app").classList.add("hidden");
  $("#login").classList.remove("hidden");
  $("#loginPass").value = "";
  if (expired) toast("Tu sesión expiró, vuelve a iniciar sesión", "error");
}

function setupLogin() {
  const form = $("#loginForm"), err = $("#loginError"), pass = $("#loginPass"), btn = $("#loginBtn");
  $("#pwToggle").addEventListener("click", e => {
    const show = pass.type === "password";
    pass.type = show ? "text" : "password";
    e.currentTarget.innerHTML = icon(show ? "eyeOff" : "eye");
  });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    err.classList.remove("show");
    setBusy(btn, true, "Verificando…");
    try {
      const data = await api("/api/login", { method: "POST", body: { usuario: $("#loginUser").value.trim(), password: pass.value } });
      await enterWith(data, `Bienvenido/a, ${data.usuario.nombre_display}`);
    } catch (ex) {
      showError(err, ex.message);
      pass.value = ""; pass.focus();
    } finally { setBusy(btn, false); }
  });

  // Registro de clientes
  const reg = $("#registerForm"), regErr = $("#registerError"), regBtn = $("#registerBtn");
  const showView = which => {
    form.classList.toggle("hidden", which !== "login");
    reg.classList.toggle("hidden", which !== "register");
    (which === "login" ? $("#loginUser") : $("#rNombre")).focus();
  };
  $("#toRegister").addEventListener("click", () => showView("register"));
  $("#toLogin").addEventListener("click", () => showView("login"));
  reg.addEventListener("submit", async e => {
    e.preventDefault();
    regErr.classList.remove("show");
    const v = Object.fromEntries(new FormData(reg).entries());
    if (Object.entries(v).some(([k, x]) => k !== "telefono" && !String(x).trim())) return showError(regErr, "Completa todos los campos obligatorios.");
    if (v.password.length < 8) return showError(regErr, "La contraseña debe tener al menos 8 caracteres.");
    if (v.password !== v.password2) return showError(regErr, "Las contraseñas no coinciden.");
    setBusy(regBtn, true, "Creando cuenta…");
    try {
      const data = await api("/api/registro", { method: "POST", body: v });
      reg.reset(); showView("login");
      await enterWith(data, `¡Cuenta creada! Bienvenido/a, ${data.usuario.nombre_display} 🎉`);
    } catch (ex) { showError(regErr, ex.message); }
    finally { setBusy(regBtn, false); }
  });
}

function showError(el, msg) {
  el.innerHTML = `${icon("alert")}<span>${esc(msg)}</span>`;
  el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");
}

async function enterWith(data, msg) {
  state.token = data.token; state.user = data.usuario;
  sessionStorage.setItem("mc-token", data.token);
  sessionStorage.setItem("mc-user", JSON.stringify(data.usuario));
  await startSession();
  toast(msg);
}

/* ═════════════════════════ ACCIONES ═════════════════════════ */
function productoForm(p = {}) {
  const fecha = p.fecha_caducidad ? String(p.fecha_caducidad).slice(0, 10) : "";
  return `<form class="form" id="mForm" novalidate><div class="form-error" id="mErr"></div><div class="form-grid">
    ${field("Nombre", "nombre", { value: p.nombre, required: true, span: true, placeholder: "Ej. Leche entera 1L" })}
    ${field("Código de barras", "codigo_barras", { value: p.codigo_barras, required: true })}
    ${selectField("Categoría", "categoria", CATEGORIAS, p.categoria)}
    ${field("Marca", "marca", { value: p.marca })}
    ${field("Contenido neto", "contenido_neto", { value: p.contenido_neto, placeholder: "1 L, 500 g…" })}
    ${field("Precio de compra", "precio_compra", { type: "number", value: p.precio_compra, attrs: 'step="0.01" min="0"' })}
    ${field("Precio de venta", "precio_venta", { type: "number", value: p.precio_venta, attrs: 'step="0.01" min="0"' })}
    ${field("Precio web", "precio_web", { type: "number", value: p.precio_web, attrs: 'step="0.01" min="0"', placeholder: "Igual al de venta" })}
    ${field("Fecha de caducidad", "fecha_caducidad", { type: "date", value: fecha, required: true })}
    ${field("Stock actual", "stock_actual", { type: "number", value: p.stock_actual ?? "", attrs: 'min="0"' })}
    ${field("Stock mínimo", "stock_minimo", { type: "number", value: p.stock_minimo ?? "", attrs: 'min="0"' })}
    ${field("Stock máximo", "stock_maximo", { type: "number", value: p.stock_maximo ?? "", attrs: 'min="0"' })}
    ${field("Ubicación en almacén", "ubicacion_almacen", { value: p.ubicacion_almacen, placeholder: "Pasillo A - Estante 2" })}
    <div class="field span-2"><label for="f-descripcion">Descripción</label><textarea class="textarea" id="f-descripcion" name="descripcion">${esc(p.descripcion || "")}</textarea></div>
    <label class="check span-2"><input type="checkbox" name="requiere_refrigeracion" ${p.requiere_refrigeracion ? "checked" : ""}/> Requiere refrigeración</label>
    <label class="check span-2"><input type="checkbox" name="disponible_web" ${p.disponible_web !== false ? "checked" : ""}/> Visible en la tienda en línea</label>
  </div></form>`;
}

async function submitForm(btn, fn) {
  const form = $("#mForm"), err = $("#mErr");
  err.classList.remove("show");
  const missing = $$("[required]", form).find(i => !i.value.trim());
  if (missing) { err.textContent = "Completa los campos obligatorios (*)."; err.classList.add("show"); missing.focus(); return; }
  setBusy(btn, true);
  try { await fn(formData(form), form); }
  catch (e) { err.textContent = e.message; err.classList.add("show"); setBusy(btn, false); }
}

const num = (v, d = 0) => (v === "" || v === undefined || isNaN(Number(v)) ? d : Number(v));

const actions = {
  closeModal: () => modal.close(),
  refresh,

  /* Cuentas (superadmin) */
  nuevaCuenta() {
    modal.open({
      title: "Nueva cuenta", sub: "La persona podrá iniciar sesión de inmediato", wide: true, body: cuentaForm({ rol: "empleado" }),
      foot: `<button class="btn btn-secondary" data-action="closeModal">Cancelar</button><button class="btn btn-primary" id="mSave">${icon("check")} Crear cuenta</button>`
    });
    $("#mSave").onclick = e => submitForm(e.currentTarget, async v => {
      const r = await api("/api/cuentas", { method: "POST", body: v });
      toast("Cuenta creada");
      if (r.password) mostrarPassword("Cuenta creada", v.nombre_display, r.password); else modal.close();
      refresh();
    });
  },
  editarCuenta(d) {
    const u = pages.cuentas.list?.find(x => x.id === Number(d.id)); if (!u) return;
    modal.open({
      title: "Editar cuenta", sub: `@${esc(u.usuario)}`, wide: true, body: cuentaForm(u),
      foot: `<button class="btn btn-secondary" data-action="closeModal">Cancelar</button><button class="btn btn-primary" id="mSave">${icon("check")} Guardar cambios</button>`
    });
    $("#mSave").onclick = e => submitForm(e.currentTarget, async (v, form) => {
      await api(`/api/cuentas/${u.id}`, { method: "PUT", body: { ...v, activo: form.querySelector("[name=activo]").checked } });
      modal.close(); toast("Cuenta actualizada"); refresh();
    });
  },
  async resetCuenta(d) {
    if (!await confirmDialog("Restablecer contraseña", `Se generará una contraseña nueva para <b>${esc(d.nombre)}</b> y la actual dejará de funcionar.`, "Restablecer")) return;
    try { const r = await api(`/api/cuentas/${d.id}/reset-password`, { method: "POST" }); mostrarPassword("Contraseña restablecida", d.nombre, r.password); }
    catch (e) { toastErr(e); }
  },
  async toggleCuenta(d) {
    const activar = d.activo !== "1";
    if (!activar && !await confirmDialog("Suspender cuenta", `<b>${esc(d.nombre)}</b> no podrá iniciar sesión y su sesión actual se cerrará.`, "Suspender")) return;
    try { await api(`/api/cuentas/${d.id}`, { method: "PUT", body: { activo: activar } }); toast(activar ? "Cuenta reactivada" : "Cuenta suspendida"); refresh(); }
    catch (e) { toastErr(e); }
  },
  async eliminarCuenta(d) {
    if (!await confirmDialog("Eliminar cuenta", `¿Eliminar la cuenta de <b>${esc(d.nombre)}</b>? Ya no podrá iniciar sesión. Su historial de compras y ventas se conserva.`)) return;
    try { await api(`/api/cuentas/${d.id}`, { method: "DELETE" }); toast("Cuenta eliminada"); refresh(); }
    catch (e) { toastErr(e); }
  },

  /* Mi contraseña (todos) */
  cambiarPassword() {
    modal.open({
      title: "Cambiar contraseña", sub: esc(state.user.nombre_display),
      body: `<form class="form" id="mForm" novalidate><div class="form-error" id="mErr"></div>
        ${field("Contraseña actual", "actual", { type: "password", required: true, attrs: 'autocomplete="current-password"' })}
        ${field("Nueva contraseña", "nueva", { type: "password", required: true, placeholder: "Mínimo 8 caracteres", attrs: 'autocomplete="new-password"' })}
        ${field("Repite la nueva contraseña", "nueva2", { type: "password", required: true, attrs: 'autocomplete="new-password"' })}</form>`,
      foot: `<button class="btn btn-secondary" data-action="closeModal">Cancelar</button><button class="btn btn-primary" id="mSave">${icon("check")} Guardar</button>`
    });
    $("#mSave").onclick = e => submitForm(e.currentTarget, async v => {
      if (v.nueva.length < 8) throw new Error("La nueva contraseña debe tener al menos 8 caracteres");
      if (v.nueva !== v.nueva2) throw new Error("Las contraseñas nuevas no coinciden");
      await api("/api/mi-password", { method: "PUT", body: { actual: v.actual, nueva: v.nueva } });
      modal.close(); toast("Contraseña actualizada");
    });
  },

  /* Productos */
  nuevoProducto: () => actions.formProducto(),
  async editarProducto(d) { try { actions.formProducto(await api(`/api/productos/${d.id}`)); } catch (e) { toastErr(e); } },
  formProducto(p = null) {
    modal.open({
      title: p ? "Editar producto" : "Nuevo producto", sub: p ? esc(p.nombre) : "Se guardará en MySQL", wide: true,
      body: productoForm(p || {}),
      foot: `<button class="btn btn-secondary" data-action="closeModal">Cancelar</button><button class="btn btn-primary" id="mSave">${icon("check")} ${p ? "Guardar cambios" : "Crear producto"}</button>`
    });
    $("#mSave").onclick = e => submitForm(e.currentTarget, async (v, form) => {
      const body = {
        nombre: v.nombre.trim(), codigo_barras: v.codigo_barras.trim(), categoria: v.categoria, marca: v.marca,
        contenido_neto: v.contenido_neto, descripcion: v.descripcion, ubicacion_almacen: v.ubicacion_almacen,
        precio_compra: num(v.precio_compra), precio_venta: num(v.precio_venta), precio_web: num(v.precio_web, num(v.precio_venta)),
        stock_actual: num(v.stock_actual), stock_minimo: num(v.stock_minimo), stock_maximo: num(v.stock_maximo, num(v.stock_minimo) * 5),
        fecha_caducidad: v.fecha_caducidad,
        requiere_refrigeracion: form.querySelector("[name=requiere_refrigeracion]").checked, disponible_web: form.querySelector("[name=disponible_web]").checked
      };
      if (p) await api(`/api/productos/${p.id}`, { method: "PUT", body });
      else await api("/api/productos", { method: "POST", body });
      modal.close(); toast(p ? "Producto actualizado" : "Producto creado"); refresh();
    });
  },
  async verProducto(d) {
    try {
      const p = await api(`/api/productos/${d.id}`);
      const margen = p.precio_compra ? (((p.precio_venta - p.precio_compra) / p.precio_compra) * 100).toFixed(1) : "—";
      modal.open({
        title: `${catIcon(p.categoria)} ${esc(p.nombre)}`, sub: `${esc(p.marca || "Sin marca")} · <span class="mono">${esc(p.codigo_barras)}</span>`, wide: true,
        body: `<div class="chips" style="margin-bottom:6px"><span class="chip chip-gray plain">${esc(p.categoria)}</span>${estadoProducto(p)}${p.requiere_refrigeracion ? `<span class="chip chip-info">Refrigerado</span>` : ""}<span class="chip ${p.disponible_web ? "chip-ok" : "chip-danger"}">Web ${p.disponible_web ? "activa" : "inactiva"}</span></div>
          ${p.descripcion ? `<p class="muted" style="margin-top:10px">${esc(p.descripcion)}</p>` : ""}
          <div class="grid-2" style="gap:24px"><div>
            <div class="section-title">Precios</div>${kv("Compra", fmt.money(p.precio_compra))}${kv("Venta", fmt.money(p.precio_venta))}${kv("Web", fmt.money(p.precio_web))}${kv("Margen", `<span style="color:var(--ok-fg)">${margen}%</span>`)}
          </div><div>
            <div class="section-title">Inventario</div>${kv("Stock", `${p.stock_actual} uds.`)}${kv("Mín / Máx", `${p.stock_minimo} / ${p.stock_maximo}`)}${kv("Caducidad", fmt.date(p.fecha_caducidad))}${kv("Días restantes", `<span style="color:${p.producto_vencido ? "var(--danger-fg)" : p.alerta_caducidad ? "var(--warn-fg)" : "var(--ok-fg)"}">${p.dias_para_caducar}</span>`)}${kv("Ubicación", esc(p.ubicacion_almacen || "—"))}
          </div></div>
          ${(p.historial_precios || []).length ? `<div class="section-title">Historial de precios</div><div class="chips">${p.historial_precios.map(h => `<span class="tag">${fmt.date(h.fecha)} · ${fmt.money(h.precio)}</span>`).join("")}</div>` : ""}
          ${p.accion_producto_vencido ? `<div class="callout">${icon("alert")}<div><b>Acción requerida:</b> ${esc(p.accion_producto_vencido)}</div></div>` : ""}`,
        foot: `<button class="btn btn-secondary" data-action="closeModal">Cerrar</button><button class="btn btn-primary" data-action="editarProducto" data-id="${p.id}">${icon("edit")} Editar</button>`
      });
    } catch (e) { toastErr(e); }
  },
  async eliminarProducto(d) {
    if (!await confirmDialog("Eliminar producto", `¿Eliminar <b>${esc(d.nombre)}</b>? Esta acción no se puede deshacer.`)) return;
    try { await api(`/api/productos/${d.id}`, { method: "DELETE" }); toast("Producto eliminado"); refresh(); } catch (e) { toastErr(e); }
  },

  /* Proveedores */
  nuevoProveedor() {
    modal.open({
      title: "Nuevo proveedor", wide: true,
      body: `<form class="form" id="mForm" novalidate><div class="form-error" id="mErr"></div><div class="form-grid">
        ${field("Empresa", "nombre_empresa", { required: true, span: true, placeholder: "Ej. Grupo Lala S.A." })}
        ${field("Contacto", "nombre_contacto", { required: true })}${field("Email", "email", { type: "email", required: true })}
        ${field("Teléfono", "telefono", { type: "tel" })}${field("Ciudad", "ciudad")}
        ${selectField("Categoría principal", "categoria_principal", ["Lácteos", "Carnes", "Panadería", "Frutas y Verduras", "Snacks y Bebidas", "Refrigerados", "Otros"])}
        ${field("Condiciones de pago", "condiciones_pago", { placeholder: "30 días crédito" })}
        ${field("Frecuencia de entrega", "frecuencia_entrega", { placeholder: "Semanal" })}
        ${field("Contrato vigente hasta", "contrato_vigente_hasta", { type: "date" })}
        ${field("Productos (separados por comas)", "productos", { span: true, placeholder: "Leche, Yogur, Crema" })}
      </div></form>`,
      foot: `<button class="btn btn-secondary" data-action="closeModal">Cancelar</button><button class="btn btn-primary" id="mSave">${icon("check")} Guardar</button>`
    });
    $("#mSave").onclick = e => submitForm(e.currentTarget, async v => {
      const { productos, ...rest } = v;
      await api("/api/proveedores", { method: "POST", body: { ...rest, productos_suministrados: productos.split(",").map(s => s.trim()).filter(Boolean), calificacion: 5, activo: true } });
      modal.close(); toast("Proveedor guardado"); refresh();
    });
  },
  async verProveedor(d) {
    try {
      const p = await api(`/api/proveedores/${d.id}`);
      const dir = p.direccion ? [p.direccion.calle, p.direccion.numero, p.direccion.colonia, p.direccion.ciudad, p.direccion.estado, p.direccion.cp].filter(Boolean).join(", ") : p.ciudad;
      modal.open({
        title: esc(p.nombre_empresa), sub: `${esc(p.categoria_principal || "")} · ${p.activo ? "Activo" : "Inactivo"}`,
        body: `<div class="section-title">Contacto</div>${kv("Responsable", esc(p.nombre_contacto))}${kv("Teléfono", esc(p.telefono || "—"))}${kv("Email", esc(p.email))}${kv("Dirección", esc(dir || "—"))}
          <div class="section-title">Condiciones</div>${kv("Pago", esc(p.condiciones_pago || "—"))}${kv("Frecuencia", esc(p.frecuencia_entrega || "—"))}${kv("Calificación", fmt.stars(p.calificacion) + ` ${p.calificacion}`)}${kv("Contrato hasta", fmt.date(p.contrato_vigente_hasta))}
          <div class="section-title">Productos suministrados</div><div class="chips">${(p.productos_suministrados || []).map(t => `<span class="tag">${esc(t)}</span>`).join("") || "—"}</div>`,
        foot: `<button class="btn btn-danger" data-action="eliminarProveedor" data-id="${p.id}" data-nombre="${esc(p.nombre_empresa)}">${icon("trash")} Eliminar</button><button class="btn btn-secondary" data-action="closeModal">Cerrar</button>`
      });
    } catch (e) { toastErr(e); }
  },
  async eliminarProveedor(d) {
    if (!await confirmDialog("Eliminar proveedor", `¿Eliminar <b>${esc(d.nombre)}</b>? Sus productos quedarán sin proveedor asignado.`)) return;
    try { await api(`/api/proveedores/${d.id}`, { method: "DELETE" }); toast("Proveedor eliminado"); refresh(); } catch (e) { toastErr(e); }
  },

  /* Clientes */
  nuevoCliente() {
    modal.open({
      title: "Nuevo cliente",
      body: `<form class="form" id="mForm" novalidate><div class="form-error" id="mErr"></div><div class="form-grid">
        ${field("Nombre", "nombre", { required: true })}${field("Apellido", "apellido", { required: true })}
        ${field("Email", "email", { type: "email", required: true, span: true })}${field("Teléfono", "telefono", { type: "tel", span: true })}
        ${selectField("Tipo de cliente", "tipo_cliente", ["Regular", "Frecuente", "VIP", "Mayorista"])}
        ${selectField("Pago preferido", "metodo_pago_preferido", ["Efectivo", "Tarjeta de débito", "Tarjeta de crédito", "Transferencia", "OXXO Pay"])}
      </div></form>`,
      foot: `<button class="btn btn-secondary" data-action="closeModal">Cancelar</button><button class="btn btn-primary" id="mSave">${icon("check")} Registrar</button>`
    });
    $("#mSave").onclick = e => submitForm(e.currentTarget, async v => {
      const r = await api("/api/usuarios", { method: "POST", body: v });
      modal.close(); toast(`Cliente registrado · ${r.numero_cliente}`); refresh();
    });
  },
  async verCliente(d) {
    try {
      const c = await api(`/api/usuarios/${d.id}`);
      const h = c.historial_compras || [];
      modal.open({
        title: `${esc(c.nombre)} ${esc(c.apellido)}`, sub: `<span class="mono">${esc(c.numero_cliente)}</span> · ${esc(c.tipo_cliente)} · ★ ${fmt.num(c.puntos_lealtad)} pts`, wide: true,
        body: `${kv("Email", esc(c.email))}${kv("Teléfono", esc(c.telefono || "—"))}${kv("Registrado", fmt.date(c.fecha_registro))}${kv("Pago preferido", esc(c.metodo_pago_preferido || "—"))}
          <div class="section-title">Historial (${h.length})</div>
          ${h.length ? h.map(o => `<div class="card" style="margin-top:10px"><div class="card-head" style="padding:12px 16px"><b class="mono">${esc(o.pedido_id)}</b><span class="subtle">${fmt.date(o.fecha)} · ${esc(o.lugar_compra || "")}</span></div>
            <div style="padding:6px 16px 12px">${(o.productos || []).map(p => `<div class="order-line"><span>${esc(p.nombre)} ×${p.cantidad}</span><span class="num">${fmt.money(p.subtotal)}</span></div>`).join("")}
            <div class="order-line" style="font-weight:800"><span>Total</span><span>${fmt.money(o.total)}</span></div></div></div>`).join("") : `<p class="muted">Sin compras registradas.</p>`}`
      });
    } catch (e) { toastErr(e); }
  },
  async eliminarCliente(d) {
    if (!await confirmDialog("Eliminar cliente", `¿Eliminar a <b>${esc(d.nombre)}</b>? También se eliminará su historial.`)) return;
    try { await api(`/api/usuarios/${d.id}`, { method: "DELETE" }); toast("Cliente eliminado"); refresh(); } catch (e) { toastErr(e); }
  },

  /* Personal */
  nuevoEmpleado() {
    const roles = ["Gerente General", "Encargada de Inventario", "Cajero", "Jefe de Piso", "Encargado de Logística"];
    modal.open({
      title: "Nuevo empleado",
      body: `<form class="form" id="mForm" novalidate><div class="form-error" id="mErr"></div><div class="form-grid">
        ${field("Nombre", "nombre", { required: true })}${field("Apellido", "apellido", { required: true })}
        ${field("Email", "email", { type: "email", required: true, span: true })}${field("Teléfono", "telefono", { type: "tel" })}
        ${field("Salario mensual (MXN)", "salario", { type: "number", attrs: 'min="0" step="100"' })}
        ${selectField("Rol", "rol", roles)}${selectField("Turno", "turno", ["Matutino", "Vespertino", "Nocturno", "Completo"])}
      </div></form>`,
      foot: `<button class="btn btn-secondary" data-action="closeModal">Cancelar</button><button class="btn btn-primary" id="mSave">${icon("check")} Registrar</button>`
    });
    const PERMISOS = {
      "Gerente General": [5, ["inventario", "caja", "reportes", "usuarios", "proveedores", "configuracion"]],
      "Encargada de Inventario": [3, ["inventario", "proveedores", "reportes_inventario"]],
      "Cajero": [1, ["caja", "ventas"]],
      "Jefe de Piso": [2, ["inventario", "ventas", "reportes_piso"]],
      "Encargado de Logística": [3, ["entregas", "inventario", "reportes_logistica"]]
    };
    $("#mSave").onclick = e => submitForm(e.currentTarget, async v => {
      const [nivel, permisos] = PERMISOS[v.rol] || [1, []];
      const r = await api("/api/personal", { method: "POST", body: { ...v, salario: num(v.salario), nivel_acceso: nivel, permisos, sucursal_asignada: "Principal" } });
      modal.close(); toast(`Empleado registrado · ${r.numero_empleado}`); refresh();
    });
  },
  async eliminarEmpleado(d) {
    if (!await confirmDialog("Eliminar empleado", `¿Eliminar a <b>${esc(d.nombre)}</b>? Esta acción no se puede deshacer.`)) return;
    try { await api(`/api/personal/${d.id}`, { method: "DELETE" }); toast("Empleado eliminado"); refresh(); } catch (e) { toastErr(e); }
  },

  /* Ventas */
  nuevoMovimiento() {
    modal.open({
      title: "Registrar movimiento",
      body: `<form class="form" id="mForm" novalidate><div class="form-error" id="mErr"></div><div class="form-grid">
        ${selectField("Tipo", "tipo", ["Ingreso", "Gasto"])}${selectField("Canal", "canal", ["Presencial", "En línea", "Operación"])}
        ${field("Concepto", "concepto", { required: true, span: true, placeholder: "Venta mostrador, pago de luz…" })}
        ${field("Total (MXN)", "total", { type: "number", required: true, attrs: 'min="0" step="0.01"' })}
        ${selectField("Método de pago", "metodo_pago", ["Efectivo", "Tarjeta de débito", "Tarjeta de crédito", "Transferencia"])}
        ${selectField("Estatus", "estatus", ["Pagado", "En proceso", "Pendiente"], "Pagado", true)}
      </div></form>`,
      foot: `<button class="btn btn-secondary" data-action="closeModal">Cancelar</button><button class="btn btn-primary" id="mSave">${icon("check")} Registrar</button>`
    });
    $("#mSave").onclick = e => submitForm(e.currentTarget, async v => {
      const total = num(v.total);
      const r = await api("/api/ventas", { method: "POST", body: { ...v, total, subtotal: total } });
      modal.close(); toast(`Movimiento ${r.folio} registrado`); refresh();
    });
  },

  /* Entregas */
  async marcarEntregada(d, btn) {
    setBusy(btn, true, "Actualizando…");
    try { await api(`/api/entregas/${d.id}/estatus`, { method: "PUT", body: { estatus: "Entregado" } }); toast(`${d.folio} marcada como entregada`); refresh(); }
    catch (e) { toastErr(e); setBusy(btn, false); }
  },

  /* Empleado */
  actualizarStock(d) {
    modal.open({
      title: "Actualizar stock", sub: esc(d.nombre),
      body: `<form class="form" id="mForm" novalidate><div class="form-error" id="mErr"></div>
        ${field(`Nuevo stock (actual: ${d.stock} uds.)`, "stock_actual", { type: "number", value: d.stock, required: true, attrs: 'min="0"' })}</form>`,
      foot: `<button class="btn btn-secondary" data-action="closeModal">Cancelar</button><button class="btn btn-primary" id="mSave">${icon("check")} Guardar</button>`
    });
    const save = e => submitForm(e.currentTarget || $("#mSave"), async v => {
      const n = parseInt(v.stock_actual, 10);
      if (isNaN(n) || n < 0) throw new Error("Ingresa un número válido");
      await api(`/api/productos/${d.id}/stock`, { method: "PATCH", body: { stock_actual: n } });
      modal.close(); toast("Stock actualizado"); refresh();
    });
    $("#mSave").onclick = save;
    $("#mForm").onsubmit = e => { e.preventDefault(); save({ currentTarget: $("#mSave") }); };
  },

  /* Cliente: tienda y carrito */
  async verProductoCliente(d) {
    const p = pages.tienda.products?.find(x => x.id === Number(d.id)) || await api(`/api/productos/${d.id}`).catch(toastErr);
    if (!p) return;
    modal.open({
      title: esc(p.nombre), sub: esc(p.marca || p.categoria),
      body: `<div class="product-media" style="border-radius:var(--radius-lg);cursor:default">${catIcon(p.categoria)}</div>
        ${p.descripcion ? `<p class="muted" style="margin-top:14px">${esc(p.descripcion)}</p>` : ""}
        <div style="margin-top:10px">${kv("Precio", `<span class="price">${fmt.money(p.precio_web)}</span>`)}${kv("Contenido", esc(p.contenido_neto || "—"))}${kv("Disponibles", `${p.stock_actual} uds.`)}${kv("Consumir antes de", fmt.date(p.fecha_caducidad))}</div>`,
      foot: `<button class="btn btn-secondary" data-action="closeModal">Cerrar</button><button class="btn btn-primary" data-action="agregarCarrito" data-id="${p.id}" data-close="1">${icon("plus")} Agregar al carrito</button>`
    });
  },
  agregarCarrito(d) {
    const p = pages.tienda.products?.find(x => x.id === Number(d.id));
    if (!p) return;
    const item = state.carrito.find(i => i.id === p.id);
    if (item) {
      if (item.cantidad >= p.stock_actual) return toast(`Solo hay ${p.stock_actual} unidades disponibles`, "error");
      item.cantidad++;
    } else state.carrito.push({ id: p.id, nombre: p.nombre, precio: p.precio_web, categoria: p.categoria, cantidad: 1, stockMax: p.stock_actual });
    saveCart();
    if (d.close) modal.close();
    toast(`${p.nombre} agregado al carrito`);
  },
  masCarrito(d) {
    const i = state.carrito.find(x => x.id === Number(d.id)); if (!i) return;
    if (i.cantidad >= i.stockMax) return toast(`Solo hay ${i.stockMax} unidades disponibles`, "error");
    i.cantidad++; saveCart(); pages.carrito.render($("#page-carrito"));
  },
  menosCarrito(d) {
    const idx = state.carrito.findIndex(x => x.id === Number(d.id)); if (idx < 0) return;
    if (state.carrito[idx].cantidad > 1) state.carrito[idx].cantidad--; else state.carrito.splice(idx, 1);
    saveCart(); pages.carrito.render($("#page-carrito"));
  },
  vaciarCarrito() { state.carrito = []; saveCart(); pages.carrito.render($("#page-carrito")); },
  checkout() {
    const subtotal = state.carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);
    const opts = ["Estándar", "Express", "Recolección en tienda"];
    modal.open({
      title: "Confirmar pedido", sub: "Elige cómo quieres recibirlo y pagarlo",
      body: `<form class="form" id="mForm" novalidate><div class="form-error" id="mErr"></div>
        <div class="field"><label for="f-envio">Tipo de envío</label><select class="select" id="f-envio" name="tipo_envio">${opts.map(o => `<option value="${o}">${o} — ${calcEnvio(subtotal, o) === 0 ? "Gratis" : fmt.money(calcEnvio(subtotal, o))}</option>`).join("")}</select></div>
        ${selectField("Método de pago", "metodo_pago", ["Tarjeta de crédito", "Tarjeta de débito", "Efectivo", "Transferencia", "OXXO Pay"])}
        <div class="card card-pad" style="background:var(--bg-soft)">
          ${state.carrito.map(i => `<div class="sum-row"><span>${esc(i.nombre)} ×${i.cantidad}</span><b>${fmt.money(i.precio * i.cantidad)}</b></div>`).join("")}
          <div class="sum-row"><span>Envío</span><b id="ckEnvio"></b></div>
          <div class="sum-total"><span>Total</span><span id="ckTotal"></span></div></div></form>`,
      foot: `<button class="btn btn-secondary" data-action="closeModal">Seguir comprando</button><button class="btn btn-primary" id="mSave">${icon("check")} Realizar pedido</button>`
    });
    const upd = () => { const e = calcEnvio(subtotal, $("#f-envio").value); $("#ckEnvio").textContent = e ? fmt.money(e) : "Gratis"; $("#ckTotal").textContent = fmt.money(subtotal + e); };
    $("#f-envio").addEventListener("change", upd); upd();
    $("#mSave").onclick = e => submitForm(e.currentTarget, async v => {
      const r = await api("/api/pedidos", { method: "POST", body: { ...v, items: state.carrito.map(i => ({ id: i.id, cantidad: i.cantidad })) } });
      state.carrito = []; saveCart();
      modal.open({
        title: "¡Pedido confirmado!",
        body: `<div class="success-ico">${icon("check")}</div><p class="muted" style="text-align:center;margin-bottom:12px">Gracias por tu compra. Recibirás tu pedido pronto.</p>
          ${kv("Pedido", `<span class="mono">${esc(r.pedido_id)}</span>`)}${kv("Envío", esc(r.tipo_envio))}${kv("Pago", esc(r.metodo_pago))}${kv("Total", `<b style="color:var(--ok-fg)">${fmt.money(r.total)}</b>`)}`,
        foot: `<button class="btn btn-secondary" data-action="closeModal">Cerrar</button><button class="btn btn-primary" data-nav="pedidos">${icon("receipt")} Ver mis pedidos</button>`
      });
      if (state.page === "carrito") pages.carrito.render($("#page-carrito"));
    });
  }
};

/* ═════════════════════════ INICIO ═════════════════════════ */
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem("mc-theme", t);
  $("#themeBtn").innerHTML = icon(t === "dark" ? "sun" : "moon");
}

document.addEventListener("DOMContentLoaded", () => {
  hydrateIcons();
  $("#year").textContent = new Date().getFullYear();
  setTheme(document.documentElement.dataset.theme);
  setupLogin();

  // Delegación global de eventos
  document.addEventListener("click", e => {
    const nav = e.target.closest("[data-nav]");
    if (nav) { e.preventDefault(); modal.close(); navigate(nav.dataset.nav); return; }
    const act = e.target.closest("[data-action]");
    if (act && actions[act.dataset.action]) actions[act.dataset.action](act.dataset, act);
  });
  $("#modalRoot").addEventListener("mousedown", e => { if (e.target.id === "modalRoot") modal.close(); });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { modal.close(); closeSidebar(); }
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !$("#searchWrap").classList.contains("hidden")) { e.preventDefault(); $("#globalSearch").focus(); }
  });
  $("#menuBtn").addEventListener("click", openSidebar);
  $("#backdrop").addEventListener("click", closeSidebar);
  $("#logoutBtn").addEventListener("click", () => logout());
  $("#passwordBtn").addEventListener("click", () => actions.cambiarPassword());
  $("#themeBtn").addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
  $("#alertBtn").addEventListener("click", () => navigate(isAdmin() ? "dashboard" : "alertas"));
  $("#cartBtn").addEventListener("click", () => navigate("carrito"));
  $("#globalSearch").addEventListener("input", debounce(e => {
    const q = e.target.value.trim(); if (!q) return;
    pages.productos.filtro.q = q;
    if (state.page === "productos") { const i = $("#prodQ"); if (i) i.value = q; pages.productos.load(); }
    else navigate("productos");
  }, 300));
  window.addEventListener("popstate", () => state.user && navigate(location.hash.slice(1), { push: false }));

  if (state.token && state.user) startSession();
});
