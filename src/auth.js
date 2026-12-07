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

/** Middleware: exige sesión y (opcionalmente) uno de los roles indicados. */
function requireAuth(...roles) {
  return (req, res, next) => {
    const raw = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const user = readToken(raw);
    if (!user) return res.status(401).json({ success: false, error: "Sesión no válida o expirada" });
    if (roles.length && !roles.includes(user.rol)) {
      return res.status(403).json({ success: false, error: "No tienes permiso para esta acción" });
    }
    req.user = user;
    next();
  };
}

module.exports = { hashPassword, isHashed, verifyPassword, createToken, requireAuth };
