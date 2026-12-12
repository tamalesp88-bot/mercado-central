// ============================================================
//  node scripts/run-sql.js db/extras/<archivo>.sql
//  Ejecuta un archivo SQL con la conexión de .env y muestra los
//  resultados en tablas. Útil si no tienes phpMyAdmin ni el cliente mysql.
// ============================================================
require("dotenv").config();
const fs    = require("fs");
const mysql = require("mysql2/promise");
const { poolConfig } = require("../src/db");

const archivo = process.argv[2];
if (!archivo) { console.error("Uso: node scripts/run-sql.js <archivo.sql>"); process.exit(1); }

(async () => {
  const c = poolConfig();
  const conn = await mysql.createConnection({
    host: c.host, port: c.port, user: c.user, password: c.password, database: c.database,
    ssl: c.ssl, charset: "utf8mb4", dateStrings: true, decimalNumbers: true, multipleStatements: true
  });
  const [res] = await conn.query(fs.readFileSync(archivo, "utf8").replace(/^\uFEFF/, ""));
  // Con una sola consulta, mysql2 devuelve las filas directamente; con varias, una lista de resultados.
  const conjuntos = Array.isArray(res) && !res.every(r => Array.isArray(r) || r?.constructor?.name === "ResultSetHeader") ? [res] : [].concat(res);
  for (const r of conjuntos) if (Array.isArray(r) && r.length) console.table(r);
  console.log(`✅  ${archivo} ejecutado`);
  await conn.end();
})().catch(e => { console.error("❌ ", e.message || e.code); process.exit(1); });
