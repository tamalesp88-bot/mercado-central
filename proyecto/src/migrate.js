// ============================================================
//  Migraciones: aplica en orden los archivos db/migrations/*.sql
//  que aún no se hayan ejecutado. Se llama al arrancar el servidor,
//  así que en Render la base se actualiza sola en cada despliegue.
// ============================================================
const fs   = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "db", "migrations");

/** conn: conexión o pool de mysql2/promise */
async function migrate(conn, log = console.log) {
  await conn.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    nombre VARCHAR(120) PRIMARY KEY,
    aplicada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  const [rows] = await conn.query("SELECT nombre FROM schema_migrations");
  const done = new Set(rows.map(r => r.nombre));
  const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(f => f.endsWith(".sql")).sort() : [];
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = fs.readFileSync(path.join(DIR, file), "utf8").replace(/^﻿/, "");
    const statements = sql.replace(/^\s*--.*$/gm, "").split(/;\s*(?:\r?\n|$)/).map(s => s.trim()).filter(Boolean);
    for (const st of statements) await conn.query(st);
    await conn.query("INSERT INTO schema_migrations (nombre) VALUES (?)", [file]);
    log(`🧩  Migración aplicada: ${file}`);
  }
}

module.exports = { migrate };
