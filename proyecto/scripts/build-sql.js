// ============================================================
//  npm run build:sql — genera db/instalacion_completa.sql uniendo
//  schema.sql + seed.sql + migrations/*.sql en un solo archivo que
//  se puede importar en phpMyAdmin. No lo edites a mano.
// ============================================================
const fs   = require("fs");
const path = require("path");

const DB   = path.join(__dirname, "..", "db");
const leer = f => fs.readFileSync(path.join(DB, f), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").trim();
const migraciones = fs.readdirSync(path.join(DB, "migrations")).filter(f => f.endsWith(".sql")).sort();

const sql = `-- ============================================================
--  MERCADO CENTRAL — INSTALACIÓN COMPLETA EN UN SOLO ARCHIVO
--  Crea la base, las tablas, los datos de ejemplo y las migraciones.
--  phpMyAdmin: pestaña Importar (sin elegir base) → este archivo.
--  ⚠ Si la base ya existe, BORRA sus tablas y las vuelve a crear.
--  Generado con: npm run build:sql
-- ============================================================
CREATE DATABASE IF NOT EXISTS mercado_central CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mercado_central;

${leer("schema.sql")}

${leer("seed.sql")}

-- Migraciones (se registran para que el servidor no las repita)
CREATE TABLE IF NOT EXISTS schema_migrations (
  nombre      VARCHAR(120) PRIMARY KEY,
  aplicada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

${migraciones.map(f => `${leer("migrations/" + f)}\nINSERT INTO schema_migrations (nombre) VALUES ('${f}');`).join("\n\n")}
`;
fs.writeFileSync(path.join(DB, "instalacion_completa.sql"), sql);
console.log("✅  db/instalacion_completa.sql generado");
