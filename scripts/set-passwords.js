// ============================================================
//  node scripts/set-passwords.js
//  Genera contraseñas nuevas y aleatorias para todas las cuentas de
//  usuarios_sistema (útil en producción, donde las de prueba son públicas).
//  Las muestra UNA vez en pantalla: guárdalas.
// ============================================================
require("dotenv").config();
const crypto = require("crypto");
const { query, pool } = require("../src/db");
const { hashPassword } = require("../src/auth");

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const randomPassword = (len = 14) => Array.from(crypto.randomBytes(len), b => ALPHABET[b % ALPHABET.length]).join("");

(async () => {
  const users = await query("SELECT id, usuario, rol FROM usuarios_sistema ORDER BY id");
  console.log("\nNuevas contraseñas (guárdalas, no se volverán a mostrar):\n");
  for (const u of users) {
    const pass = randomPassword();
    await query("UPDATE usuarios_sistema SET password = ? WHERE id = ?", [hashPassword(pass), u.id]);
    console.log(`  ${u.rol.padEnd(9)} ${u.usuario.padEnd(32)} ${pass}`);
  }
  console.log("");
  await pool.end();
})().catch(e => { console.error("❌", e.message); process.exit(1); });
