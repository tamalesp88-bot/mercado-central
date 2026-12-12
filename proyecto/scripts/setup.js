// ============================================================
//  npm run setup — prepara el proyecto en una computadora nueva:
//   1. crea .env (con un SESSION_SECRET aleatorio) si no existe
//   2. crea la base con datos de ejemplo SOLO si aún no está instalada
//  Se puede ejecutar las veces que sea: nunca borra datos existentes.
// ============================================================
const fs     = require("fs");
const path   = require("path");
const crypto = require("crypto");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const ENV  = path.join(ROOT, ".env");

if (!fs.existsSync(ENV)) {
  const base = fs.readFileSync(path.join(ROOT, ".env.example"), "utf8");
  fs.writeFileSync(ENV, base.replace(/^SESSION_SECRET=.*$/m, "SESSION_SECRET=" + crypto.randomBytes(32).toString("hex")));
  console.log("✅  Archivo .env creado");
}
require("dotenv").config({ path: ENV });

(async () => {
  const { query, pool } = require("../src/db");
  let instalada = false;
  try {
    await query("SELECT 1 FROM usuarios_sistema LIMIT 1");
    instalada = true;
  } catch (e) {
    // Solo "no existe la base/tabla" significa instalación nueva; lo demás es un error real.
    if (!["ER_BAD_DB_ERROR", "ER_NO_SUCH_TABLE"].includes(e.code)) {
      const ayuda = e.code === "ECONNREFUSED" ? "MySQL está apagado: enciéndelo en el panel de XAMPP."
        : e.code === "ER_ACCESS_DENIED_ERROR" ? "Usuario o contraseña incorrectos: revisa DB_USER y DB_PASSWORD en .env."
        : e.message;
      console.error("❌  No se pudo conectar a MySQL. " + ayuda);
      process.exit(1);
    }
  }
  await pool.end();
  if (instalada) return console.log("✅  La base de datos ya está instalada (no se modificó)");
  console.log("🧩  Base de datos nueva: creando tablas y datos de ejemplo…");
  process.exit(spawnSync(process.execPath, [path.join(__dirname, "seed.js")], { stdio: "inherit", cwd: ROOT }).status ?? 1);
})();
