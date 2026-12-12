// ============================================================
//  Conexión MySQL / MariaDB (XAMPP en local, cualquier MySQL en Render)
// ============================================================
const mysql = require("mysql2/promise");

// Columnas guardadas como JSON (en MariaDB llegan como texto: se parsean aquí)
const JSON_COLS = new Set([
  "permisos", "direccion", "productos_suministrados", "tags", "historial_precios",
  "direccion_principal", "historial_compras", "repartidor", "direccion_entrega",
  "colores_marca", "redes_sociales", "costos_web", "envios_config"
]);

function typeCast(field, next) {
  if (field.type === "TINY" && field.length === 1) {
    const v = field.string();
    return v === null ? null : v === "1";
  }
  if (JSON_COLS.has(field.name)) {
    const v = field.type === "JSON" ? field.string("utf8") : field.string();
    if (v === null) return null;
    try { return JSON.parse(v); } catch { return v; }
  }
  return next();
}

/** mysql://user:pass@host:port/db?ssl-mode=REQUIRED → opciones de mysql2 (ignora parámetros desconocidos). */
function parseUrl(url) {
  const u = new URL(url);
  return {
    host: u.hostname,
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: decodeURIComponent(u.pathname.replace(/^\//, "")) || undefined
  };
}

function sslOptions() {
  const urlWantsSsl = /ssl-mode=(required|verify)/i.test(process.env.DATABASE_URL || "");
  if (process.env.DB_SSL !== "true" && !urlWantsSsl) return undefined;
  return { rejectUnauthorized: process.env.DB_SSL_STRICT === "true" };
}

function buildConfig() {
  const ssl = sslOptions();
  const base = {
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_POOL || 10),
    charset: "utf8mb4",
    dateStrings: true,
    decimalNumbers: true,
    timezone: "local",
    typeCast,
    ssl
  };
  if (process.env.DATABASE_URL) return { ...base, ...parseUrl(process.env.DATABASE_URL) };
  return {
    ...base,
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "mercado_central"
  };
}

const pool = mysql.createPool(buildConfig());

/** Ejecuta una consulta y devuelve las filas (o el ResultSetHeader). */
async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/** Ejecuta fn(conn) dentro de una transacción. */
async function tx(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const out = await fn(conn);
    await conn.commit();
    return out;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

/** Convierte un objeto a valores aptos para MySQL (JSON → string). */
function toRow(obj, allowed) {
  const row = {};
  for (const k of allowed) {
    if (!(k in obj)) continue;
    let v = obj[k];
    if (v !== null && typeof v === "object") v = JSON.stringify(v);
    if (typeof v === "boolean") v = v ? 1 : 0;
    if (v === "") v = null;
    row[k] = v;
  }
  return row;
}

/** Añade _id (compatibilidad con el frontend original). */
const withId = r => (r ? { _id: r.id, ...r } : r);

module.exports = { pool, query, tx, toRow, withId, parseUrl, sslOptions, poolConfig: buildConfig };
