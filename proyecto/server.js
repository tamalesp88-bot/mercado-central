// ============================================================
//  MERCADO CENTRAL — server.js  v5.0
//  Express + MySQL (XAMPP / MariaDB local · MySQL remoto en Render)
// ============================================================
require("dotenv").config();
const express     = require("express");
const compression = require("compression");
const path        = require("path");
const { query, tx, toRow, withId, pool } = require("./src/db");
const { hashPassword, isHashed, verifyPassword, createToken, requireAuth, rateLimit, randomPassword } = require("./src/auth");
const { migrate } = require("./src/migrate");

const app  = express();
const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(compression());
app.use(express.json({ limit: "200kb" }));
// Los filtros de la URL deben ser texto: ?campo[a]=1 o ?campo[]=x llegarían como objeto o arreglo
// y mysql2 los expandiría dentro de la consulta (inyección por tipos).
app.use("/api", (req, res, next) => {
  for (const v of Object.values(req.query)) if (typeof v !== "string") return res.status(400).json({ success: false, error: "Parámetros inválidos" });
  next();
});
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  next();
});
// "no-cache" = el navegador guarda los archivos pero pregunta si cambiaron (ETag → 304).
// Así cada despliegue llega al instante sin perder la caché.
app.use(express.static(PUBLIC, {
  setHeaders: res => res.setHeader("Cache-Control", "no-cache")
}));

// ── Utilidades ─────────────────────────────────────────────
const ok = (res, data) => res.json({ success: true, data });
class HttpError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const route = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const intId = v => { const n = Number.parseInt(v, 10); if (!Number.isInteger(n) || n < 1) throw new HttpError(400, "ID inválido"); return n; };
const pad = (n, len) => String(n).padStart(len, "0");
/** Valor temporal único y corto (cabe en columnas VARCHAR(20) en modo estricto) para un folio que se reemplaza tras el INSERT. */
const tmpId = () => "T" + require("crypto").randomBytes(8).toString("hex");

const ADMIN = requireAuth("admin");
const STAFF = requireAuth("admin", "empleado");
const ANY   = requireAuth();

// ── Productos: estado calculado en SQL (sin recálculos manuales) ──
const PRODUCT_SELECT = `
  SELECT p.*,
         DATEDIFF(p.fecha_caducidad, CURDATE()) AS dias_para_caducar
    FROM productos p`;

function hydrateProducto(p, rol) {
  if (!p) return p;
  const dias = p.dias_para_caducar;
  const out = {
    ...withId(p),
    alerta_caducidad: dias >= 0 && dias <= 10,
    producto_vencido: dias < 0,
    disponible_web:    !!p.disponible_web && dias >= 0,
    disponible_tienda: !!p.disponible_tienda && dias >= 0
  };
  if (rol === "cliente") { delete out.precio_compra; delete out.historial_precios; delete out.proveedor_id; delete out.ubicacion_almacen; }
  return out;
}

const PRODUCT_COLS = ["codigo_barras", "nombre", "descripcion", "categoria", "subcategoria", "marca", "proveedor_id",
  "precio_compra", "precio_venta", "precio_web", "impuesto", "unidad_medida", "contenido_neto", "stock_actual",
  "stock_minimo", "stock_maximo", "ubicacion_almacen", "fecha_caducidad", "imagen_url", "disponible_web",
  "disponible_tienda", "requiere_refrigeracion", "tags", "accion_producto_vencido"];

// ── AUTH ───────────────────────────────────────────────────
const AUTH_LIMIT = rateLimit(20, 10 * 60 * 1000);
const sesionDe = u => ({ id: u.id, rol: u.rol, nombre_display: u.nombre_display, cargo: u.cargo, cliente_id: u.cliente_id });

app.post("/api/login", AUTH_LIMIT, route(async (req, res) => {
  const usuario  = String(req.body.usuario || "").trim();
  const password = String(req.body.password || "");
  if (!usuario || !password) throw new HttpError(400, "Usuario y contraseña son obligatorios");
  const [u] = await query("SELECT * FROM usuarios_sistema WHERE usuario = ? LIMIT 1", [usuario]);
  if (!u || !verifyPassword(password, u.password)) throw new HttpError(401, "Usuario o contraseña incorrectos");
  if (u.activo === false) throw new HttpError(403, "Tu cuenta está suspendida. Contacta a un administrador.");
  if (!isHashed(u.password)) await query("UPDATE usuarios_sistema SET password = ? WHERE id = ?", [hashPassword(password), u.id]);
  const sesion = sesionDe(u);
  ok(res, { token: createToken({ id: u.id }), usuario: sesion });
}));

// ── CUENTAS: validaciones comunes ──────────────────────────
const USUARIO_RE = /^[\p{L}\p{N} ._-]{3,60}$/u;
const EMAIL_RE   = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function validarUsuario(usuario) {
  if (!USUARIO_RE.test(usuario)) throw new HttpError(400, "El usuario debe tener de 3 a 60 caracteres (letras, números, espacios, . _ -)");
}
function validarPassword(p) {
  if (typeof p !== "string" || p.length < 8 || p.length > 100) throw new HttpError(400, "La contraseña debe tener al menos 8 caracteres");
}
async function usuarioLibre(conn, usuario, exceptId = 0) {
  const [[r]] = await conn.query("SELECT id FROM usuarios_sistema WHERE usuario = ? AND id <> ?", [usuario, exceptId]);
  if (r) throw new HttpError(409, "Ese nombre de usuario ya está en uso");
}
/** Crea la ficha de cliente para una cuenta y devuelve su id. */
async function crearFichaCliente(conn, { nombre, apellido = "", email = "", telefono = null }) {
  const [r] = await conn.query("INSERT INTO clientes SET ?", [{
    nombre: nombre.slice(0, 100), apellido: (apellido || "—").slice(0, 100), email: email || "sin-correo@mercadocentral.mx",
    telefono, numero_cliente: tmpId(), historial_compras: "[]"
  }]);
  await conn.query("UPDATE clientes SET numero_cliente = ? WHERE id = ?", [`CLI-${pad(r.insertId, 5)}`, r.insertId]);
  return r.insertId;
}

// Registro público: crea una cuenta de cliente e inicia sesión
app.post("/api/registro", AUTH_LIMIT, route(async (req, res) => {
  const b = req.body;
  const nombre = String(b.nombre || "").trim(), apellido = String(b.apellido || "").trim();
  const email = String(b.email || "").trim(), usuario = String(b.usuario || "").trim();
  if (!nombre || !apellido) throw new HttpError(400, "Nombre y apellido son obligatorios");
  if (!EMAIL_RE.test(email)) throw new HttpError(400, "Escribe un correo válido");
  validarUsuario(usuario);
  validarPassword(b.password);
  const u = await tx(async conn => {
    await usuarioLibre(conn, usuario);
    const clienteId = await crearFichaCliente(conn, { nombre, apellido, email, telefono: String(b.telefono || "").trim() || null });
    const [r] = await conn.query("INSERT INTO usuarios_sistema SET ?", [{
      usuario, password: hashPassword(b.password), rol: "cliente", nombre_display: nombre.slice(0, 100),
      cargo: "Cliente", cliente_id: clienteId, email
    }]);
    return { id: r.insertId, rol: "cliente", nombre_display: nombre, cargo: "Cliente", cliente_id: clienteId };
  });
  ok(res, { token: createToken({ id: u.id }), usuario: u });
}));

// Cambiar la propia contraseña (cualquier rol)
app.put("/api/mi-password", requireAuth(), AUTH_LIMIT, route(async (req, res) => {
  const [u] = await query("SELECT password FROM usuarios_sistema WHERE id = ?", [req.user.id]);
  if (!verifyPassword(String(req.body.actual || ""), u.password)) throw new HttpError(400, "La contraseña actual no es correcta");
  validarPassword(req.body.nueva);
  await query("UPDATE usuarios_sistema SET password = ? WHERE id = ?", [hashPassword(req.body.nueva), req.user.id]);
  ok(res, { updated: true });
}));

app.get("/api/sesion", requireAuth(), route(async (req, res) => ok(res, sesionDe(req.user))));

// ── GESTIÓN DE CUENTAS (solo superadmin) ───────────────────
const SUPER = requireAuth("superadmin");
const ROLES_ASIGNABLES = ["admin", "empleado", "cliente"];

app.get("/api/cuentas", SUPER, route(async (req, res) => {
  ok(res, await query(`
    SELECT u.id, u.usuario, u.rol, u.nombre_display, u.cargo, u.email, u.activo, u.creado_en, u.cliente_id,
           c.numero_cliente
      FROM usuarios_sistema u LEFT JOIN clientes c ON c.id = u.cliente_id
     ORDER BY FIELD(u.rol, 'superadmin', 'admin', 'empleado', 'cliente'), u.nombre_display`));
}));

/** Carga la cuenta objetivo y aplica las reglas de protección. */
async function cuentaEditable(conn, req, id) {
  const [[t]] = await conn.query("SELECT * FROM usuarios_sistema WHERE id = ? FOR UPDATE", [id]);
  if (!t) throw new HttpError(404, "Cuenta no encontrada");
  if (t.id === req.user.id) throw new HttpError(403, "No puedes modificar tu propia cuenta desde aquí");
  if (t.rol === "superadmin") throw new HttpError(403, "No puedes modificar a otro superadmin");
  return t;
}

app.post("/api/cuentas", SUPER, route(async (req, res) => {
  const b = req.body;
  const usuario = String(b.usuario || "").trim();
  const rol = ROLES_ASIGNABLES.includes(b.rol) ? b.rol : null;
  const nombre_display = String(b.nombre_display || "").trim();
  if (!rol) throw new HttpError(400, "Rol inválido");
  if (!nombre_display) throw new HttpError(400, "El nombre es obligatorio");
  validarUsuario(usuario);
  const email = String(b.email || "").trim() || null;
  if (email && !EMAIL_RE.test(email)) throw new HttpError(400, "Correo inválido");
  const generada = !b.password;
  const password = generada ? randomPassword() : String(b.password);
  validarPassword(password);
  const id = await tx(async conn => {
    await usuarioLibre(conn, usuario);
    const [first, ...rest] = nombre_display.split(" ");
    const cliente_id = rol === "cliente" ? await crearFichaCliente(conn, { nombre: first, apellido: rest.join(" "), email }) : null;
    const [r] = await conn.query("INSERT INTO usuarios_sistema SET ?", [{
      usuario, password: hashPassword(password), rol, nombre_display: nombre_display.slice(0, 100),
      cargo: String(b.cargo || "").trim().slice(0, 80) || { admin: "Administrador", empleado: "Empleado", cliente: "Cliente" }[rol],
      email, cliente_id
    }]);
    return r.insertId;
  });
  ok(res, { id, password: generada ? password : undefined });
}));

app.put("/api/cuentas/:id", SUPER, route(async (req, res) => {
  const id = intId(req.params.id), b = req.body;
  await tx(async conn => {
    const t = await cuentaEditable(conn, req, id);
    const upd = {};
    if (b.usuario !== undefined) {
      const usuario = String(b.usuario).trim();
      validarUsuario(usuario); await usuarioLibre(conn, usuario, id); upd.usuario = usuario;
    }
    if (b.nombre_display !== undefined) {
      const n = String(b.nombre_display).trim(); if (!n) throw new HttpError(400, "El nombre es obligatorio");
      upd.nombre_display = n.slice(0, 100);
    }
    if (b.cargo !== undefined) upd.cargo = String(b.cargo).trim().slice(0, 80) || null;
    if (b.email !== undefined) {
      const e = String(b.email).trim();
      if (e && !EMAIL_RE.test(e)) throw new HttpError(400, "Correo inválido");
      upd.email = e || null;
    }
    if (b.activo !== undefined) upd.activo = b.activo ? 1 : 0;
    if (b.rol !== undefined) {
      if (!ROLES_ASIGNABLES.includes(b.rol)) throw new HttpError(400, "Rol inválido");
      upd.rol = b.rol;
      if (b.rol === "cliente" && !t.cliente_id) {
        const nombre = upd.nombre_display || t.nombre_display;
        const [first, ...rest] = nombre.split(" ");
        upd.cliente_id = await crearFichaCliente(conn, { nombre: first, apellido: rest.join(" "), email: upd.email ?? t.email });
      }
    }
    if (!Object.keys(upd).length) throw new HttpError(400, "Nada que actualizar");
    await conn.query("UPDATE usuarios_sistema SET ? WHERE id = ?", [upd, id]);
  });
  ok(res, { updated: true });
}));

app.post("/api/cuentas/:id/reset-password", SUPER, route(async (req, res) => {
  const id = intId(req.params.id);
  const password = randomPassword();
  await tx(async conn => {
    await cuentaEditable(conn, req, id);
    await conn.query("UPDATE usuarios_sistema SET password = ? WHERE id = ?", [hashPassword(password), id]);
  });
  ok(res, { password });
}));

app.delete("/api/cuentas/:id", SUPER, route(async (req, res) => {
  const id = intId(req.params.id);
  await tx(async conn => {
    await cuentaEditable(conn, req, id);
    await conn.query("DELETE FROM usuarios_sistema WHERE id = ?", [id]);
  });
  ok(res, { deleted: true });
}));

app.get("/api/health", route(async (req, res) => {
  await query("SELECT 1");
  ok(res, { db: "ok" });
}));

// ── DASHBOARD ──────────────────────────────────────────────
app.get("/api/dashboard", STAFF, route(async (req, res) => {
  const [productos, [totales], [clientes], entregasActivas] = await Promise.all([
    query(`${PRODUCT_SELECT}
            WHERE p.fecha_caducidad <= CURDATE() + INTERVAL 10 DAY OR p.stock_actual <= p.stock_minimo
            ORDER BY p.fecha_caducidad`),
    query(`SELECT (SELECT COUNT(*) FROM productos) AS total_productos,
                  COALESCE(SUM(CASE WHEN tipo='Ingreso' THEN total END),0) AS ingresos,
                  COALESCE(SUM(CASE WHEN tipo='Gasto'   THEN total END),0) AS gastos
             FROM ventas`),
    query("SELECT COUNT(*) AS n FROM clientes"),
    query("SELECT * FROM entregas WHERE estatus = 'En camino' ORDER BY fecha_pedido DESC")
  ]);
  const prods     = productos.map(p => hydrateProducto(p, req.user.rol));
  const vencidos  = prods.filter(p => p.producto_vencido);
  const alertas   = prods.filter(p => p.alerta_caducidad);
  const stockBajo = prods.filter(p => p.stock_actual <= p.stock_minimo);
  ok(res, {
    kpis: {
      total_productos: totales.total_productos,
      ingresos_mes: totales.ingresos,
      gastos_mes: totales.gastos,
      balance: totales.ingresos - totales.gastos,
      productos_vencidos: vencidos.length,
      alertas_caducidad: alertas.length,
      stock_bajo: stockBajo.length,
      total_clientes: clientes.n,
      entregas_activas: entregasActivas.length
    },
    vencidos, alertas, stockBajo,
    entregasActivas: entregasActivas.map(withId)
  });
}));

// ── PRODUCTOS ──────────────────────────────────────────────
app.get("/api/productos", ANY, route(async (req, res) => {
  const { categoria, estado, q } = req.query;
  const where = [], params = [];
  if (categoria) { where.push("p.categoria = ?"); params.push(categoria); }
  if (estado === "vencido")    where.push("p.fecha_caducidad < CURDATE()");
  if (estado === "alerta")     where.push("p.fecha_caducidad BETWEEN CURDATE() AND CURDATE() + INTERVAL 10 DAY");
  if (estado === "bajo_stock") where.push("p.stock_actual <= p.stock_minimo");
  if (estado === "ok")         where.push("p.fecha_caducidad > CURDATE() + INTERVAL 10 DAY AND p.stock_actual > p.stock_minimo");
  if (q) { where.push("(p.nombre LIKE ? OR p.codigo_barras LIKE ? OR p.marca LIKE ?)"); const like = `%${q}%`; params.push(like, like, like); }
  if (req.user.rol === "cliente") where.push("p.disponible_web = 1 AND p.fecha_caducidad >= CURDATE() AND p.stock_actual > 0");
  const rows = await query(`${PRODUCT_SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY p.nombre`, params);
  ok(res, rows.map(p => hydrateProducto(p, req.user.rol)));
}));

app.get("/api/productos/:id", ANY, route(async (req, res) => {
  const [p] = await query(`${PRODUCT_SELECT} WHERE p.id = ?`, [intId(req.params.id)]);
  if (!p) throw new HttpError(404, "Producto no encontrado");
  ok(res, hydrateProducto(p, req.user.rol));
}));

app.post("/api/productos", ADMIN, route(async (req, res) => {
  const b = req.body;
  if (!b.nombre || !b.codigo_barras || !b.fecha_caducidad) throw new HttpError(400, "Nombre, código y fecha de caducidad son obligatorios");
  const row = toRow({ ...b, historial_precios: [{ precio: Number(b.precio_venta) || 0, fecha: new Date().toISOString().slice(0, 10) }] },
    [...PRODUCT_COLS, "historial_precios"]);
  const r = await query("INSERT INTO productos SET ?", [row]);
  ok(res, { insertedId: r.insertId });
}));

app.put("/api/productos/:id", ADMIN, route(async (req, res) => {
  const id = intId(req.params.id);
  const row = toRow(req.body, PRODUCT_COLS);
  if (!Object.keys(row).length) throw new HttpError(400, "Nada que actualizar");
  await tx(async conn => {
    if ("precio_venta" in row) {
      const [[cur]] = await conn.query("SELECT precio_venta, historial_precios FROM productos WHERE id = ? FOR UPDATE", [id]);
      if (cur && Number(cur.precio_venta) !== Number(row.precio_venta)) {
        const hist = Array.isArray(cur.historial_precios) ? cur.historial_precios : [];
        hist.push({ precio: Number(row.precio_venta), fecha: new Date().toISOString().slice(0, 10) });
        row.historial_precios = JSON.stringify(hist);
      }
    }
    await conn.query("UPDATE productos SET ? WHERE id = ?", [row, id]);
  });
  ok(res, { updated: true });
}));

app.patch("/api/productos/:id/stock", STAFF, route(async (req, res) => {
  const stock = Number.parseInt(req.body.stock_actual, 10);
  if (!Number.isInteger(stock) || stock < 0) throw new HttpError(400, "Stock inválido");
  await query("UPDATE productos SET stock_actual = ? WHERE id = ?", [stock, intId(req.params.id)]);
  ok(res, { updated: true });
}));

app.delete("/api/productos/:id", ADMIN, route(async (req, res) => {
  await query("DELETE FROM productos WHERE id = ?", [intId(req.params.id)]);
  ok(res, { deleted: true });
}));

// ── PROVEEDORES ────────────────────────────────────────────
const PROV_COLS = ["nombre_empresa", "nombre_contacto", "telefono", "email", "ciudad", "direccion", "categoria_principal",
  "productos_suministrados", "condiciones_pago", "frecuencia_entrega", "calificacion", "activo", "contrato_vigente_hasta"];

app.get("/api/proveedores", ADMIN, route(async (req, res) => {
  ok(res, (await query("SELECT * FROM proveedores ORDER BY nombre_empresa")).map(withId));
}));

app.get("/api/proveedores/:id", ADMIN, route(async (req, res) => {
  const [p] = await query("SELECT * FROM proveedores WHERE id = ?", [intId(req.params.id)]);
  if (!p) throw new HttpError(404, "Proveedor no encontrado");
  ok(res, withId(p));
}));

app.post("/api/proveedores", ADMIN, route(async (req, res) => {
  const b = req.body;
  if (!b.nombre_empresa || !b.nombre_contacto || !b.email) throw new HttpError(400, "Empresa, contacto y email son obligatorios");
  if (b.contrato_vigente_hasta) b.contrato_vigente_hasta = String(b.contrato_vigente_hasta).slice(0, 10);
  const r = await query("INSERT INTO proveedores SET ?", [toRow(b, PROV_COLS)]);
  ok(res, { insertedId: r.insertId });
}));

app.delete("/api/proveedores/:id", ADMIN, route(async (req, res) => {
  await query("DELETE FROM proveedores WHERE id = ?", [intId(req.params.id)]);
  ok(res, { deleted: true });
}));

// ── CLIENTES ───────────────────────────────────────────────
const CLI_COLS = ["nombre", "apellido", "email", "telefono", "tipo_cliente", "metodo_pago_preferido", "direccion_principal", "activo"];

app.get("/api/usuarios", ADMIN, route(async (req, res) => {
  ok(res, (await query("SELECT * FROM clientes ORDER BY id")).map(withId));
}));

app.get("/api/usuarios/:id", ADMIN, route(async (req, res) => {
  const [u] = await query("SELECT * FROM clientes WHERE id = ?", [intId(req.params.id)]);
  if (!u) throw new HttpError(404, "Cliente no encontrado");
  ok(res, withId(u));
}));

app.post("/api/usuarios", ADMIN, route(async (req, res) => {
  const b = req.body;
  if (!b.nombre || !b.apellido || !b.email) throw new HttpError(400, "Nombre, apellido y email son obligatorios");
  const numero_cliente = await tx(async conn => {
    const [r] = await conn.query("INSERT INTO clientes SET ?", [{ ...toRow(b, CLI_COLS), numero_cliente: tmpId(), historial_compras: "[]" }]);
    const num = `CLI-${pad(r.insertId, 5)}`;
    await conn.query("UPDATE clientes SET numero_cliente = ? WHERE id = ?", [num, r.insertId]);
    return num;
  });
  ok(res, { numero_cliente });
}));

app.delete("/api/usuarios/:id", ADMIN, route(async (req, res) => {
  await query("DELETE FROM clientes WHERE id = ?", [intId(req.params.id)]);
  ok(res, { deleted: true });
}));

// ── PERSONAL ───────────────────────────────────────────────
const EMP_COLS = ["nombre", "apellido", "rol", "nivel_acceso", "email", "telefono", "turno", "activo", "permisos", "sucursal_asignada", "salario"];

app.get("/api/personal", ADMIN, route(async (req, res) => {
  ok(res, (await query("SELECT * FROM personal ORDER BY id")).map(withId));
}));

app.post("/api/personal", ADMIN, route(async (req, res) => {
  const b = req.body;
  if (!b.nombre || !b.apellido || !b.email) throw new HttpError(400, "Nombre, apellido y email son obligatorios");
  const numero_empleado = await tx(async conn => {
    const [r] = await conn.query("INSERT INTO personal SET ?", [{ ...toRow(b, EMP_COLS), numero_empleado: tmpId() }]);
    const num = `EMP-${pad(r.insertId, 3)}`;
    await conn.query("UPDATE personal SET numero_empleado = ? WHERE id = ?", [num, r.insertId]);
    return num;
  });
  ok(res, { numero_empleado });
}));

app.put("/api/personal/:id", ADMIN, route(async (req, res) => {
  const row = toRow(req.body, EMP_COLS);
  if (!Object.keys(row).length) throw new HttpError(400, "Nada que actualizar");
  await query("UPDATE personal SET ? WHERE id = ?", [row, intId(req.params.id)]);
  ok(res, { updated: true });
}));

app.delete("/api/personal/:id", ADMIN, route(async (req, res) => {
  await query("DELETE FROM personal WHERE id = ?", [intId(req.params.id)]);
  ok(res, { deleted: true });
}));

// ── VENTAS ─────────────────────────────────────────────────
app.get("/api/ventas", ADMIN, route(async (req, res) => {
  const { tipo, canal, desde, hasta } = req.query;
  const where = [], params = [];
  if (tipo)  { where.push("tipo = ?");   params.push(tipo); }
  if (canal) { where.push("canal = ?");  params.push(canal); }
  if (desde) { where.push("fecha >= ?"); params.push(desde); }
  if (hasta) { where.push("fecha <= ?"); params.push(`${hasta} 23:59:59`); }
  ok(res, (await query(`SELECT * FROM ventas ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY fecha DESC`, params)).map(withId));
}));

app.get("/api/ventas/resumen", ADMIN, route(async (req, res) => {
  ok(res, await query("SELECT tipo AS _id, SUM(total) AS total, COUNT(*) AS cantidad FROM ventas GROUP BY tipo"));
}));

async function insertVenta(conn, data) {
  const tipo = data.tipo === "Gasto" ? "Gasto" : "Ingreso";
  const cols = ["canal", "cliente_id", "cajero_id", "subtotal", "descuentos", "impuestos", "costo_envio", "total", "metodo_pago", "estatus", "notas", "concepto"];
  const [r] = await conn.query("INSERT INTO ventas SET ?", [{ ...toRow(data, cols), tipo, folio: tmpId() }]);
  const folio = `${tipo === "Ingreso" ? "VTA" : "GTO"}-${new Date().getFullYear()}-${pad(r.insertId, 5)}`;
  await conn.query("UPDATE ventas SET folio = ? WHERE id = ?", [folio, r.insertId]);
  return { id: r.insertId, folio };
}

app.post("/api/ventas", ADMIN, route(async (req, res) => {
  const out = await tx(conn => insertVenta(conn, req.body));
  ok(res, { insertedId: out.id, folio: out.folio });
}));

// ── ENTREGAS ───────────────────────────────────────────────
app.get("/api/entregas", STAFF, route(async (req, res) => {
  ok(res, (await query("SELECT * FROM entregas ORDER BY fecha_pedido DESC")).map(withId));
}));

app.put("/api/entregas/:id/estatus", STAFF, route(async (req, res) => {
  const estatus = String(req.body.estatus || "");
  if (!["En camino", "Entregado", "Cancelado"].includes(estatus)) throw new HttpError(400, "Estatus inválido");
  await query(
    `UPDATE entregas
        SET estatus = ?,
            fecha_entrega_real = IF(? = 'Entregado', NOW(), fecha_entrega_real),
            tiempo_entrega_minutos = IF(? = 'Entregado', TIMESTAMPDIFF(MINUTE, fecha_pedido, NOW()), tiempo_entrega_minutos)
      WHERE id = ?`, [estatus, estatus, estatus, intId(req.params.id)]);
  ok(res, { updated: true });
}));

// ── CONFIG WEB ─────────────────────────────────────────────
const CFG_COLS = ["nombre_sitio", "dominio", "logo_url", "colores_marca", "redes_sociales", "costos_web", "envios_config", "activo"];

async function getConfig() {
  const [cfg] = await query("SELECT * FROM configuracion_web ORDER BY id LIMIT 1");
  return cfg || {};
}

app.get("/api/config-web", ANY, route(async (req, res) => ok(res, withId(await getConfig()))));

app.put("/api/config-web", ADMIN, route(async (req, res) => {
  const row = { ...toRow(req.body, CFG_COLS), ultima_actualizacion: new Date() };
  const cfg = await getConfig();
  if (cfg.id) await query("UPDATE configuracion_web SET ? WHERE id = ?", [row, cfg.id]);
  else await query("INSERT INTO configuracion_web SET ?", [row]);
  ok(res, { updated: true });
}));

// ── PORTAL CLIENTE ─────────────────────────────────────────
const CLIENTE = requireAuth("cliente");

app.get("/api/mi-cuenta", CLIENTE, route(async (req, res) => {
  if (!req.user.cliente_id) return ok(res, null);
  const [c] = await query("SELECT * FROM clientes WHERE id = ?", [req.user.cliente_id]);
  ok(res, withId(c) || null);
}));

app.post("/api/pedidos", CLIENTE, route(async (req, res) => {
  const recibidos = Array.isArray(req.body.items) ? req.body.items : [];
  if (!recibidos.length) throw new HttpError(400, "El carrito está vacío");
  // Un producto repetido se suma en una sola línea: si no, cada línea pasaría la validación de stock por separado.
  const cantidades = new Map();
  for (const i of recibidos) {
    const id = intId(i?.id), n = Number.parseInt(i.cantidad, 10);
    if (!Number.isInteger(n) || n < 1) throw new HttpError(400, "Cantidad inválida");
    cantidades.set(id, (cantidades.get(id) || 0) + n);
  }
  const items = [...cantidades].map(([id, cantidad]) => ({ id, cantidad }));
  const tipo_envio  = ["Estándar", "Express", "Recolección en tienda"].includes(req.body.tipo_envio) ? req.body.tipo_envio : "Estándar";
  const metodo_pago = String(req.body.metodo_pago || "Efectivo").slice(0, 40);
  const clienteId   = req.user.cliente_id;
  if (!clienteId) throw new HttpError(400, "Tu cuenta no tiene un cliente asociado");

  const result = await tx(async conn => {
    const ids = items.map(i => i.id);
    const [prods] = await conn.query(
      "SELECT id, nombre, precio_web, stock_actual, disponible_web, fecha_caducidad >= CURDATE() AS vigente FROM productos WHERE id IN (?) FOR UPDATE", [ids]);
    const byId = new Map(prods.map(p => [p.id, p]));

    const lineas = items.map(({ id, cantidad }) => {
      const p = byId.get(id);
      if (!p || !p.disponible_web || !Number(p.vigente)) throw new HttpError(409, "Un producto del carrito ya no está disponible");
      if (cantidad > p.stock_actual) throw new HttpError(409, `Solo quedan ${p.stock_actual} unidades de ${p.nombre}`);
      return { producto_id: p.id, nombre: p.nombre, cantidad, precio_unitario: p.precio_web, subtotal: +(p.precio_web * cantidad).toFixed(2) };
    });

    const [[cfgRow]] = await conn.query("SELECT envios_config FROM configuracion_web ORDER BY id LIMIT 1");
    const envCfg   = (cfgRow && cfgRow.envios_config) || {};
    const subtotal = +lineas.reduce((s, l) => s + l.subtotal, 0).toFixed(2);
    const gratisDesde = envCfg.costo_gratis_desde ?? 500;
    const costo_envio =
      tipo_envio === "Recolección en tienda" ? 0 :
      tipo_envio === "Express" ? (envCfg.costo_express ?? 35) :
      subtotal >= gratisDesde ? 0 : (envCfg.costo_estandar ?? 45);
    const total = +(subtotal + costo_envio).toFixed(2);

    for (const l of lineas) {
      await conn.query("UPDATE productos SET stock_actual = stock_actual - ? WHERE id = ?", [l.cantidad, l.producto_id]);
    }

    const venta = await insertVenta(conn, {
      tipo: "Ingreso", canal: "En línea", cliente_id: clienteId, subtotal, costo_envio, total,
      metodo_pago, estatus: "Pagado", concepto: `Pedido en línea (${lineas.length} productos)`
    });
    const pedido_id = `PED-${new Date().getFullYear()}-${pad(venta.id, 5)}`;

    const [[cli]] = await conn.query("SELECT historial_compras, direccion_principal FROM clientes WHERE id = ? FOR UPDATE", [clienteId]);
    const historial = Array.isArray(cli?.historial_compras) ? cli.historial_compras : [];
    historial.unshift({
      pedido_id, fecha: new Date().toISOString().slice(0, 19).replace("T", " "), lugar_compra: "En línea",
      canal: "Página web oficial", total, subtotal, descuentos: 0, costo_envio, tipo_envio, metodo_pago,
      estatus_pedido: tipo_envio === "Recolección en tienda" ? "Listo para recoger" : "En camino",
      productos: lineas.map(({ nombre, cantidad, precio_unitario, subtotal }) => ({ nombre, cantidad, precio_unitario, subtotal }))
    });
    await conn.query("UPDATE clientes SET historial_compras = ?, puntos_lealtad = puntos_lealtad + ? WHERE id = ?",
      [JSON.stringify(historial), Math.floor(total / 10), clienteId]);

    if (tipo_envio !== "Recolección en tienda") {
      const horas = tipo_envio === "Express" ? 1 : 4;
      await conn.query(
        `INSERT INTO entregas SET folio_entrega = ?, pedido_id = ?, cliente_id = ?, tipo_envio = ?, costo_envio = ?,
           direccion_entrega = ?, repartidor = ?, estatus = 'En camino', fecha_estimada_entrega = NOW() + INTERVAL ? HOUR`,
        [`ENT-${new Date().getFullYear()}-${pad(venta.id, 5)}`, pedido_id, clienteId, tipo_envio, costo_envio,
         cli?.direccion_principal ? JSON.stringify(cli.direccion_principal) : null,
         JSON.stringify({ nombre: "Por asignar" }), horas]);
    }
    return { pedido_id, folio: venta.folio, total, costo_envio, tipo_envio, metodo_pago };
  });
  ok(res, result);
}));

// Compatibilidad: el estado de caducidad ya se calcula en cada consulta.
app.post("/api/recalcular-alertas", ADMIN, route(async (req, res) => {
  const [r] = await query("SELECT COUNT(*) AS n FROM productos");
  ok(res, { actualizados: r.n });
}));

// ── 404 API y SPA ──────────────────────────────────────────
app.use("/api", (req, res) => res.status(404).json({ success: false, error: "Ruta no encontrada" }));
app.get("*", (req, res) => res.sendFile(path.join(PUBLIC, "index.html")));

// ── Errores ────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((e, req, res, next) => {
  if (e instanceof HttpError) return res.status(e.code).json({ success: false, error: e.message });
  if (e.code === "ER_DUP_ENTRY") return res.status(409).json({ success: false, error: "Ya existe un registro con ese valor único (código, folio o número)" });
  if (e.type === "entity.parse.failed") return res.status(400).json({ success: false, error: "JSON inválido" });
  if (e.type === "entity.too.large") return res.status(413).json({ success: false, error: "La petición es demasiado grande" });
  console.error("❌", e);
  const dbDown = ["ECONNREFUSED", "ER_ACCESS_DENIED_ERROR", "ER_BAD_DB_ERROR", "ETIMEDOUT", "PROTOCOL_CONNECTION_LOST"].includes(e.code);
  res.status(dbDown ? 503 : 500).json({ success: false, error: dbDown ? "Base de datos no disponible" : "Error interno del servidor" });
});

// ── Inicio ─────────────────────────────────────────────────
let server;
(async () => {
  try {
    await query("SELECT 1");
    console.log("✅  MySQL conectado");
    await migrate(pool);
  } catch (e) {
    console.error(`⚠  Problema con MySQL (${e.code || e.message}). ¿Está encendido MySQL en XAMPP?`);
  }
  server = app.listen(PORT, () => console.log(`🛒  Mercado Central activo en http://localhost:${PORT}\n`));
})();

const shutdown = () => (server ? server.close(() => pool.end().finally(() => process.exit(0))) : process.exit(0));
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
