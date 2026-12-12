/**
 * Pruebas funcionales de Mercado Central: recorre cada módulo como lo haría cada rol
 * y compara el resultado con el esperado.
 * Uso:  npm test        (con el servidor encendido y la base de ejemplo recién instalada)
 * Variables: TEST_URL (por defecto http://localhost:3000)
 * NO lo corras contra producción: crea pedidos y registros de prueba.
 * Guarda el detalle en docs/resultados-funcionales.json
 */
const fs   = require("fs");
const path = require("path");
const BASE = (process.env.TEST_URL || "http://localhost:3000").replace(/\/$/, "");
const CUENTAS = {
  superadmin: ["Rafael Kalid Matus Valladares", "KMV07"],
  empleado:   ["empleado", "emp123"],
  cliente:    ["Alma Delia prof", "MongoDB"]
};

const results = [];
const contador = {};
/** Registra un caso. `fn` devuelve [aprobado, obtenido]. */
async function caso(modulo, pre, nombre, esperado, fn) {
  contador[pre] = (contador[pre] || 0) + 1;
  const id = `${pre}-${String(contador[pre]).padStart(2, "0")}`;
  let ok = false, obtenido;
  try { [ok, obtenido] = await fn(); } catch (e) { obtenido = "Excepción: " + e.message; }
  results.push({ id, modulo, nombre, esperado, obtenido: String(obtenido), ok: !!ok });
  console.log(`${ok ? "✔" : "✘"} ${id} ${nombre} — ${obtenido}`);
}
async function api(method, ruta, token, body) {
  const r = await fetch(BASE + "/api" + ruta, {
    method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, data: j.data, error: j.error };
}
const login = (usuario, password) => api("POST", "/login", null, { usuario, password });
const http = r => `HTTP ${r.status}${r.error ? ` «${r.error}»` : ""}`;
const enDias = n => { const d = new Date(Date.now() + n * 864e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

(async () => {
  console.log(`▶ Objetivo: ${BASE}\n`);
  const marca = Date.now().toString(36);
  const T = {};

  // ── Acceso ───────────────────────────────────────────────
  const A = "Acceso y sesión";
  await caso(A, "ACC", "El servidor responde y tiene base de datos", "HTTP 200, db ok", async () => { const r = await api("GET", "/health"); return [r.status === 200 && r.data.db === "ok", http(r)]; });
  for (const [rol, [u, p]] of Object.entries(CUENTAS)) {
    await caso(A, "ACC", `Iniciar sesión como ${rol}`, `Sesión con rol ${rol}`, async () => { const r = await login(u, p); T[rol] = r.data?.token; return [r.data?.usuario?.rol === rol && T[rol], `rol ${r.data?.usuario?.rol ?? http(r)}`]; });
  }
  if (!T.superadmin || !T.empleado || !T.cliente) throw new Error("No se pudo iniciar sesión con las cuentas de ejemplo. Ejecuta npm run seed y reinicia el servidor.");
  await caso(A, "ACC", "Contraseña incorrecta", "HTTP 401", async () => { const r = await login("empleado", "mala"); return [r.status === 401, http(r)]; });
  await caso(A, "ACC", "Campos vacíos", "HTTP 400", async () => { const r = await login("", ""); return [r.status === 400, http(r)]; });
  await caso(A, "ACC", "Recuperar la sesión guardada", "Devuelve el usuario actual", async () => { const r = await api("GET", "/sesion", T.empleado); return [r.data?.rol === "empleado", `rol ${r.data?.rol}`]; });

  // ── Registro y contraseña ────────────────────────────────
  const R = "Registro y contraseña", nuevo = "func." + marca;
  const ficha = { nombre: "Prueba", apellido: "Funcional", email: "func@example.com", usuario: nuevo, password: "clave12345" };
  let tkNuevo, idNuevo;
  await caso(R, "REG", "Registrarse como cliente", "Cuenta creada con sesión iniciada", async () => { const r = await api("POST", "/registro", null, ficha); tkNuevo = r.data?.token; idNuevo = r.data?.usuario?.id; return [r.data?.usuario?.rol === "cliente" && tkNuevo, r.data ? "cuenta cliente creada" : http(r)]; });
  await caso(R, "REG", "Registrar un usuario repetido", "HTTP 409", async () => { const r = await api("POST", "/registro", null, ficha); return [r.status === 409, http(r)]; });
  await caso(R, "REG", "Registro con correo inválido", "HTTP 400", async () => { const r = await api("POST", "/registro", null, { ...ficha, usuario: nuevo + "x", email: "no-es-correo" }); return [r.status === 400, http(r)]; });
  await caso(R, "REG", "Registro con contraseña corta", "HTTP 400", async () => { const r = await api("POST", "/registro", null, { ...ficha, usuario: nuevo + "x", password: "123" }); return [r.status === 400, http(r)]; });
  await caso(R, "REG", "Cambiar contraseña con la actual incorrecta", "HTTP 400", async () => { const r = await api("PUT", "/mi-password", tkNuevo, { actual: "otra", nueva: "nuevaclave99" }); return [r.status === 400, http(r)]; });
  await caso(R, "REG", "Cambiar contraseña y entrar con la nueva", "Cambio aceptado e inicio correcto", async () => { const r = await api("PUT", "/mi-password", tkNuevo, { actual: "clave12345", nueva: "nuevaclave99" }); const l = await login(nuevo, "nuevaclave99"); return [r.status === 200 && l.status === 200, `cambio ${r.status}, inicio ${l.status}`]; });

  // ── Dashboard ────────────────────────────────────────────
  const D = "Dashboard";
  await caso(D, "DAS", "Indicadores completos", "9 indicadores numéricos", async () => { const k = (await api("GET", "/dashboard", T.superadmin)).data.kpis; return [Object.keys(k).length === 9 && Object.values(k).every(Number.isFinite), `${Object.keys(k).length} indicadores`]; });
  await caso(D, "DAS", "Balance = ingresos − gastos", "La resta coincide con la lista de ventas", async () => {
    const k = (await api("GET", "/dashboard", T.superadmin)).data.kpis, v = (await api("GET", "/ventas", T.superadmin)).data;
    const suma = t => v.filter(x => x.tipo === t).reduce((s, x) => s + x.total, 0), b = suma("Ingreso") - suma("Gasto");
    return [Math.abs(k.balance - b) < 0.01, `balance $${k.balance.toFixed(2)}`];
  });

  // ── Productos ────────────────────────────────────────────
  const P = "Productos e inventario";
  const prod = { codigo_barras: "FUNC-" + marca, nombre: "Producto de prueba", categoria: "Otros", precio_compra: 10, precio_venta: 20, precio_web: 18.5, stock_actual: 10, stock_minimo: 3, stock_maximo: 50, fecha_caducidad: enDias(60), disponible_web: true, disponible_tienda: true };
  let pid;
  const leer = async (tk = T.superadmin) => (await api("GET", "/productos/" + pid, tk)).data;
  await caso(P, "PRO", "Crear producto", "Producto guardado con sus datos", async () => { const r = await api("POST", "/productos", T.superadmin, prod); pid = r.data?.insertedId; const p = await leer(); return [p?.nombre === prod.nombre && p.precio_web === 18.5 && p.stock_actual === 10, p ? "creado y leído igual" : http(r)]; });
  await caso(P, "PRO", "Código de barras repetido", "HTTP 409", async () => { const r = await api("POST", "/productos", T.superadmin, prod); return [r.status === 409, http(r)]; });
  await caso(P, "PRO", "Crear sin datos obligatorios", "HTTP 400", async () => { const r = await api("POST", "/productos", T.superadmin, { nombre: "x" }); return [r.status === 400, http(r)]; });
  await caso(P, "PRO", "Editar precio", "Precio nuevo y cambio en el historial", async () => { await api("PUT", "/productos/" + pid, T.superadmin, { precio_venta: 25 }); const p = await leer(); return [p.precio_venta === 25 && p.historial_precios.length === 2, `precio ${p.precio_venta}, historial de ${p.historial_precios.length}`]; });
  await caso(P, "PRO", "Buscar por nombre", "Encuentra el producto", async () => { const r = await api("GET", "/productos?q=" + encodeURIComponent("producto de prueba"), T.superadmin); return [r.data.some(p => p.id === pid), `${r.data.length} resultado(s)`]; });
  await caso(P, "PRO", "Filtrar por categoría", "Solo productos de la categoría", async () => { const r = await api("GET", "/productos?categoria=" + encodeURIComponent("Lácteos"), T.superadmin); return [r.data.length > 0 && r.data.every(p => p.categoria === "Lácteos"), `${r.data.length} lácteos`]; });
  await caso(P, "PRO", "El empleado actualiza el stock", "Stock guardado", async () => { await api("PATCH", `/productos/${pid}/stock`, T.empleado, { stock_actual: 2 }); const p = await leer(); return [p.stock_actual === 2, `stock ${p.stock_actual}`]; });
  await caso(P, "PRO", "Stock negativo", "HTTP 400", async () => { const r = await api("PATCH", `/productos/${pid}/stock`, T.empleado, { stock_actual: -1 }); return [r.status === 400, http(r)]; });
  await caso(P, "PRO", "Alerta de stock bajo (2 de 3)", "Aparece en stock bajo", async () => { const d = (await api("GET", "/dashboard", T.empleado)).data; return [d.stockBajo.some(p => p.id === pid), "aparece en la lista"]; });
  await caso(P, "PRO", "Alerta por caducar en 5 días", "Marcado como alerta, no vencido", async () => { await api("PUT", "/productos/" + pid, T.superadmin, { fecha_caducidad: enDias(5) }); const p = await leer(); return [p.alerta_caducidad && !p.producto_vencido, `${p.dias_para_caducar} días restantes`]; });
  await caso(P, "PRO", "Producto vencido se oculta en la tienda", "El cliente no lo ve", async () => { await api("PUT", "/productos/" + pid, T.superadmin, { fecha_caducidad: enDias(-2) }); const p = await leer(), t = (await api("GET", "/productos", T.cliente)).data; return [p.producto_vencido && !t.some(x => x.id === pid), "vencido y oculto"]; });
  await caso(P, "PRO", "Un producto inexistente", "HTTP 404", async () => { const r = await api("GET", "/productos/99999999", T.superadmin); return [r.status === 404, http(r)]; });

  // ── Proveedores, clientes, personal ──────────────────────
  const C = "Proveedores, clientes y personal";
  for (const [ruta, cual, datos] of [
    ["proveedores", "proveedor", { nombre_empresa: "Func " + marca, nombre_contacto: "Contacto", email: "p@example.com" }],
    ["usuarios", "cliente", { nombre: "Func " + marca, apellido: "Cliente", email: "c@example.com" }],
    ["personal", "empleado", { nombre: "Func " + marca, apellido: "Empleado", rol: "Cajero", email: "e@example.com", salario: 9000 }]
  ]) {
    const buscar = async () => (await api("GET", "/" + ruta, T.superadmin)).data.find(x => (x.nombre_empresa || x.nombre) === "Func " + marca);
    let reg;
    await caso(C, "CAT", `Alta de ${cual}`, "Aparece en el listado", async () => { const r = await api("POST", "/" + ruta, T.superadmin, datos); reg = await buscar(); return [!!reg, reg ? `id ${reg.id}` : http(r)]; });
    await caso(C, "CAT", `Alta de ${cual} sin datos`, "HTTP 400", async () => { const r = await api("POST", "/" + ruta, T.superadmin, {}); return [r.status === 400, http(r)]; });
    if (ruta === "personal") await caso(C, "CAT", "Editar salario del empleado", "Salario actualizado", async () => { await api("PUT", "/personal/" + reg.id, T.superadmin, { salario: 9500 }); const x = await buscar(); return [x.salario === 9500, `salario ${x.salario}`]; });
    await caso(C, "CAT", `Baja de ${cual}`, "Desaparece del listado", async () => { const r = await api("DELETE", `/${ruta}/${reg.id}`, T.superadmin); return [r.status === 200 && !(await buscar()), "eliminado"]; });
  }

  // ── Ventas ───────────────────────────────────────────────
  const V = "Ventas";
  await caso(V, "VEN", "Registrar un ingreso", "Folio VTA-…", async () => { const r = await api("POST", "/ventas", T.superadmin, { tipo: "Ingreso", canal: "Presencial", total: 100, subtotal: 100, metodo_pago: "Efectivo", estatus: "Pagado", concepto: "Prueba funcional" }); return [/^VTA-\d{4}-\d{5}$/.test(r.data?.folio), r.data?.folio]; });
  await caso(V, "VEN", "Registrar un gasto", "Folio GTO-…", async () => { const r = await api("POST", "/ventas", T.superadmin, { tipo: "Gasto", canal: "Operación", total: 100, subtotal: 100, metodo_pago: "Efectivo", estatus: "Pagado", concepto: "Prueba funcional" }); return [/^GTO-\d{4}-\d{5}$/.test(r.data?.folio), r.data?.folio]; });
  await caso(V, "VEN", "Filtrar por tipo", "Solo gastos", async () => { const r = await api("GET", "/ventas?tipo=Gasto", T.superadmin); return [r.data.length > 0 && r.data.every(x => x.tipo === "Gasto"), `${r.data.length} gastos`]; });
  await caso(V, "VEN", "Filtrar por fecha", "Solo movimientos de junio de 2025", async () => { const r = await api("GET", "/ventas?desde=2025-06-01&hasta=2025-06-30", T.superadmin); return [r.data.length > 0 && r.data.every(x => x.fecha.startsWith("2025-06")), `${r.data.length} movimientos`]; });

  // ── Tienda y pedidos ─────────────────────────────────────
  const S = "Tienda y pedidos";
  await api("PUT", "/productos/" + pid, T.superadmin, { fecha_caducidad: enDias(60), stock_actual: 60, precio_web: 18.5 });
  const pedir = (items, extra = {}) => api("POST", "/pedidos", T.cliente, { items, metodo_pago: "Efectivo", ...extra });
  const puntos = async () => (await api("GET", "/mi-cuenta", T.cliente)).data.puntos_lealtad;
  let pedido;
  await caso(S, "PED", "La tienda muestra solo productos disponibles", "Vigentes y con stock", async () => { const r = await api("GET", "/productos", T.cliente); return [r.data.length > 0 && r.data.every(p => p.disponible_web && p.stock_actual > 0), `${r.data.length} productos`]; });
  const p0 = await puntos();
  await caso(S, "PED", "Pedido estándar de 4 piezas", "Total 4 × 18.50 + 45 = 119.00", async () => { const r = await pedir([{ id: pid, cantidad: 4 }]); pedido = r.data; return [r.data?.total === 119, r.data ? `${r.data.pedido_id}, total $${r.data.total}` : http(r)]; });
  await caso(S, "PED", "El pedido descuenta el stock", "60 − 4 = 56", async () => { const p = await leer(); return [p.stock_actual === 56, `stock ${p.stock_actual}`]; });
  await caso(S, "PED", "El pedido suma puntos de lealtad", "+11 puntos (1 por cada $10)", async () => { const n = (await puntos()) - p0; return [n === 11, `+${n} puntos`]; });
  await caso(S, "PED", "El pedido aparece en Mis pedidos", "Primero en el historial", async () => { const c = (await api("GET", "/mi-cuenta", T.cliente)).data; return [c.historial_compras[0].pedido_id === pedido.pedido_id, c.historial_compras[0].pedido_id]; });
  await caso(S, "PED", "El pedido registra la venta", "Ingreso «En línea» con el mismo total", async () => { const v = (await api("GET", "/ventas?canal=" + encodeURIComponent("En línea"), T.superadmin)).data.find(x => x.folio === pedido.folio); return [v?.total === 119, `folio ${v?.folio}`]; });
  await caso(S, "PED", "Envío express", "Costo de envío 35", async () => { const r = await pedir([{ id: pid, cantidad: 1 }], { tipo_envio: "Express" }); return [r.data?.costo_envio === 35, `envío $${r.data?.costo_envio}`]; });
  await caso(S, "PED", "Envío gratis desde $500", "Costo de envío 0", async () => { const r = await pedir([{ id: pid, cantidad: 28 }]); return [r.data?.costo_envio === 0, `total $${r.data?.total}, envío $${r.data?.costo_envio}`]; });
  await caso(S, "PED", "Recolección en tienda", "Sin costo y sin entrega a domicilio", async () => { const r = await pedir([{ id: pid, cantidad: 1 }], { tipo_envio: "Recolección en tienda" }); const e = (await api("GET", "/entregas", T.empleado)).data; return [r.data?.costo_envio === 0 && !e.some(x => x.pedido_id === r.data.pedido_id), "sin envío ni entrega"]; });
  await caso(S, "PED", "Pedir más piezas de las que hay", "HTTP 409 y stock intacto", async () => { const a = (await leer()).stock_actual, r = await pedir([{ id: pid, cantidad: a + 1 }]); return [r.status === 409 && (await leer()).stock_actual === a, http(r)]; });
  await caso(S, "PED", "Mismo producto repetido que en total excede el stock", "HTTP 409 y stock intacto", async () => { const a = (await leer()).stock_actual, r = await pedir([{ id: pid, cantidad: a }, { id: pid, cantidad: a }]); const b = (await leer()).stock_actual; return [r.status === 409 && b === a, `${http(r)}, stock ${a} → ${b}`]; });
  await caso(S, "PED", "Carrito vacío", "HTTP 400", async () => { const r = await pedir([]); return [r.status === 400, http(r)]; });

  // ── Entregas ─────────────────────────────────────────────
  const E = "Entregas";
  let ent;
  await caso(E, "ENT", "El pedido genera una entrega", "Estatus «En camino»", async () => { ent = (await api("GET", "/entregas", T.empleado)).data.find(x => x.pedido_id === pedido.pedido_id); return [ent?.estatus === "En camino", `${ent?.folio_entrega}: ${ent?.estatus}`]; });
  await caso(E, "ENT", "El empleado la marca como entregada", "«Entregado» con fecha real", async () => { await api("PUT", `/entregas/${ent.id}/estatus`, T.empleado, { estatus: "Entregado" }); const x = (await api("GET", "/entregas", T.empleado)).data.find(y => y.id === ent.id); return [x.estatus === "Entregado" && x.fecha_entrega_real, x.estatus]; });
  await caso(E, "ENT", "Estatus no permitido", "HTTP 400", async () => { const r = await api("PUT", `/entregas/${ent.id}/estatus`, T.empleado, { estatus: "Perdido" }); return [r.status === 400, http(r)]; });

  // ── Configuración web ────────────────────────────────────
  const W = "Configuración web";
  await caso(W, "WEB", "Consultar la configuración", "Nombre y costos de envío", async () => { const c = (await api("GET", "/config-web", T.superadmin)).data; return [c.nombre_sitio && c.envios_config.costo_express === 35, c.nombre_sitio]; });

  // ── Cuentas ──────────────────────────────────────────────
  const U = "Cuentas (superadmin)", uc = "cta." + marca;
  let cid, cpass;
  await caso(U, "CTA", "Crear cuenta sin contraseña", "Se genera una y permite entrar", async () => { const r = await api("POST", "/cuentas", T.superadmin, { usuario: uc, rol: "empleado", nombre_display: "Cuenta Prueba" }); cid = r.data?.id; cpass = r.data?.password; const l = await login(uc, cpass); T.temp = l.data?.token; return [l.data?.usuario?.rol === "empleado", "contraseña generada, inicio correcto"]; });
  await caso(U, "CTA", "Cambiar el rango a admin", "El permiso aplica al instante", async () => { const a = await api("GET", "/ventas", T.temp); await api("PUT", "/cuentas/" + cid, T.superadmin, { rol: "admin" }); const b = await api("GET", "/ventas", T.temp); return [a.status === 403 && b.status === 200, `antes ${a.status}, después ${b.status}`]; });
  await caso(U, "CTA", "El admin no entra a Cuentas", "HTTP 403", async () => { const r = await api("GET", "/cuentas", T.temp); return [r.status === 403, http(r)]; });
  await caso(U, "CTA", "Restablecer contraseña", "La anterior deja de servir", async () => { const r = await api("POST", `/cuentas/${cid}/reset-password`, T.superadmin); const a = await login(uc, cpass), b = await login(uc, r.data.password); return [a.status === 401 && b.status === 200, `anterior ${a.status}, nueva ${b.status}`]; });
  await caso(U, "CTA", "Suspender la cuenta", "La sesión abierta se corta", async () => { await api("PUT", "/cuentas/" + cid, T.superadmin, { activo: false }); const r = await api("GET", "/sesion", T.temp); return [r.status === 401, http(r)]; });
  await caso(U, "CTA", "Eliminar la cuenta", "Ya no aparece", async () => { await api("DELETE", "/cuentas/" + cid, T.superadmin); const l = (await api("GET", "/cuentas", T.superadmin)).data; return [!l.some(x => x.id === cid), "eliminada"]; });

  // ── Interfaz ─────────────────────────────────────────────
  const I = "Interfaz";
  for (const [f, tipo] of [["/", "text/html"], ["/app.js", "javascript"], ["/styles.css", "text/css"]])
    await caso(I, "INT", `Carga de ${f}`, `HTTP 200, ${tipo}`, async () => { const r = await fetch(BASE + f); return [r.status === 200 && r.headers.get("content-type").includes(tipo), `HTTP ${r.status}`]; });

  // ── Limpieza ─────────────────────────────────────────────
  await caso(P, "PRO", "Eliminar producto", "HTTP 404 al consultarlo", async () => { await api("DELETE", "/productos/" + pid, T.superadmin); const r = await api("GET", "/productos/" + pid, T.superadmin); return [r.status === 404, http(r)]; });
  const cli = (await api("GET", "/cuentas", T.superadmin)).data.find(x => x.id === idNuevo);
  if (cli) { await api("DELETE", "/cuentas/" + idNuevo, T.superadmin); await api("DELETE", "/usuarios/" + cli.cliente_id, T.superadmin); }

  const pass = results.filter(r => r.ok).length, fail = results.length - pass;
  console.log(`\nResultado: ${pass} aprobadas, ${fail} fallidas de ${results.length}`);
  fs.writeFileSync(path.join(__dirname, "..", "docs", "resultados-funcionales.json"),
    JSON.stringify({ fecha: new Date().toISOString(), objetivo: BASE, node: process.version, pass, fail, results }, null, 2));
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error("❌ ", e.message); process.exitCode = 2; });
