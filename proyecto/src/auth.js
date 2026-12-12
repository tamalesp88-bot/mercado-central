// ============================================================
//  Autenticación: contraseñas con scrypt + token firmado (HMAC)
//  Sin dependencias externas: solo el módulo crypto de Node.
// ============================================================
const crypto = require("crypto");

const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const TTL_MS = 1000 * 60 * 60 * 12; // 12 h

if (!process.env.SESSION_SECRET) {
  console.warn("⚠  SESSION_SECRET no definido: las sesiones se invalidan al reiniciar el servidor.");
}

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

const isHashed = stored => typeof stored === "string" && stored.startsWith("scrypt$");

function verifyPassword(plain, stored) {
  if (!isHashed(stored)) return plain === stored; // contraseña semilla aún sin migrar
  const [, salt, hash] = stored.split("$");
  const a = Buffer.from(hash, "hex");
  const b = crypto.scryptSync(plain, salt, a.length);
  return crypto.timingSafeEqual(a, b);
}

const b64 = s => Buffer.from(s).toString("base64url");
const sign = data => crypto.createHmac("sha256", SECRET).update(data).digest("base64url");

function createToken(payload) {
  const body = b64(JSON.stringify({ ...payload, exp: Date.now() + TTL_MS }));
  return `${body}.${sign(body)}`;
}

function readToken(token) {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  const expected = sign(body);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString());
    return data.exp > Date.now() ? data : null;
  } catch { return null; }
}

/**
 * Middleware: exige sesión y (opcionalmente) uno de los roles indicados.
 * El rol y el estado se leen de la BD en cada petición, así que un cambio de
 * rango, una suspensión o un borrado aplican al instante.
 * "superadmin" hereda todos los permisos de "admin".
 */
function requireAuth(...roles) {
  const { query } = require("./db");
  return async (req, res, next) => {
    try {
      const raw = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
      const tok = readToken(raw);
      if (!tok) return res.status(401).json({ success: false, error: "Sesión no válida o expirada" });
      const [u] = await query(
        "SELECT id, usuario, rol, nombre_display, cargo, cliente_id, activo FROM usuarios_sistema WHERE id = ?", [tok.id]);
      if (!u || u.activo === false) return res.status(401).json({ success: false, error: "Tu cuenta no está activa" });
      const allowed = !roles.length || roles.includes(u.rol) || (u.rol === "superadmin" && roles.includes("admin"));
      if (!allowed) return res.status(403).json({ success: false, error: "No tienes permiso para esta acción" });
      req.user = u;
      next();
    } catch (e) { next(e); }
  };
}

/** Limitador simple en memoria: máx. `max` peticiones por IP cada `windowMs`. */
function rateLimit(max, windowMs) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now(), key = req.ip;
    const h = hits.get(key);
    if (!h || h.reset < now) hits.set(key, { n: 1, reset: now + windowMs });
    else if (++h.n > max) {
      return res.status(429).json({ success: false, error: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo." });
    }
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    next();
  };
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const randomPassword = (len = 12) => Array.from(crypto.randomBytes(len), b => ALPHABET[b % ALPHABET.length]).join("");

module.exports = { hashPassword, isHashed, verifyPassword, createToken, requireAuth, rateLimit, randomPassword };
