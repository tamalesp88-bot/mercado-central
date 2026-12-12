// ============================================================
//  npm run seed — crea la base (si no existe), las tablas y los datos.
//  Usa las mismas variables de entorno que el servidor (.env).
//  ⚠ Borra y recrea todas las tablas.
// ============================================================
require("dotenv").config();
const fs    = require("fs");
const path  = require("path");
const mysql = require("mysql2/promise");

async function main() {
  const { parseUrl, sslOptions, pool } = require("../src/db");
  pool.end().catch(() => {});
  const ssl = sslOptions();
  let conn;
  if (process.env.DATABASE_URL) {
    conn = await mysql.createConnection({ ...parseUrl(process.env.DATABASE_URL), multipleStatements: true, charset: "utf8mb4", ssl });
  } else {
    const dbName = process.env.DB_NAME || "mercado_central";
    conn = await mysql.createConnection({
      host: process.env.DB_HOST || "127.0.0.1",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      multipleStatements: true, charset: "utf8mb4", ssl
    });
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await conn.query(`USE \`${dbName}\``);
  }
  for (const file of ["schema.sql", "seed.sql"]) {
    const sql = fs.readFileSync(path.join(__dirname, "..", "db", file), "utf8").replace(/^﻿/, "");
    await conn.query(sql);
    console.log(`✅  ${file} ejecutado`);
  }
  await require("../src/migrate").migrate(conn);
  const [[r]] = await conn.query("SELECT COUNT(*) AS n FROM productos");
  console.log(`🛒  Listo: ${r.n} productos cargados.`);
  await conn.end();
}

main().catch(e => { console.error("❌  Error al sembrar la base:", e.message); process.exit(1); });
