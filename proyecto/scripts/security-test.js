/**
 * Pruebas de seguridad de Mercado Central (inyección SQL, XSS, control de acceso, tokens…).
 * Uso:  npm run security            (contra http://localhost:3000, con la base de ejemplo)
 * Variables: SEC_URL, y credenciales SEC_ADMIN_USER/PASS, SEC_CLIENT_USER/PASS.
 * NO lo corras contra producción: crea y borra registros de prueba.
 */
const BASE = (process.env.SEC_URL || "http://localhost:3000").replace(/\/$/, "");
const ADMIN = [process.env.SEC_ADMIN_USER || "Rafael Kalid Matus Valladares", process.env.SEC_ADMIN_PASS || "KMV07"];
const CLIENT = [process.env.SEC_CLIENT_USER || "Alma Delia prof", process.env.SEC_CLIENT_PASS || "MongoDB"];

const results = [];
let pass = 0, fail = 0;
function check(cat, name, ok, detail = "") {
  results.push({ cat, name, ok, detail });
  ok ? pass++ : fail++;
  console.log(`${ok ? "✔" : "✘"} [${cat}] ${name}${detail ? " — " + detail : ""}`);
}
async function api(path, { method = "GET", token, body, raw, headers = {} } = {}) {
  const r = await fetch(BASE + path, {
    method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}), ...headers },
    body: raw ?? (body && method !== "GET" ? JSON.stringify(body) : undefined)
  });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  return { status: r.status, json, text };
}
const login = async ([u, p]) => (await api("/api/login", { method: "POST", body: { usuario: u, password: p } })).json?.data?.token;
const noLeak = r => !/sql|syntax|ER_|mysql|stack|at \w+ \(/i.test(r.text);

(async () => {
  console.log(`▶ Objetivo: ${BASE}\n`);
  const admin = await login(ADMIN), client = await login(CLIENT);
  if (!admin || !client) throw new Error("No se pudo iniciar sesión con las cuentas de prueba");
  const totalProductos = (await api("/api/productos", { token: admin })).json.data.length;

  // ── 1. Inyección SQL ─────────────────────────────────────
  const SQLI = ["' OR '1'='1", "' OR 1=1 -- ", "admin'--", "\" OR \"\"=\"", "1; DROP TABLE productos; --",
    "' UNION SELECT usuario, password, 1,1,1 FROM usuarios_sistema -- ", "%' AND SLEEP(3) AND '%'='", "\\' OR 1=1 #"];
  for (const p of SQLI) {
    const r = await api("/api/login", { method: "POST", body: { usuario: p, password: p } });
    check("Inyección SQL", `Login con ${JSON.stringify(p)}`, r.status === 401 && noLeak(r), `HTTP ${r.status}`);
  }
  for (const p of SQLI) {
    const t0 = Date.now();
    const r = await api("/api/productos?q=" + encodeURIComponent(p), { token: admin });
    const n = r.json?.data?.length ?? -1;
    check("Inyección SQL", `Búsqueda q=${JSON.stringify(p)}`, r.status === 200 && n < totalProductos && Date.now() - t0 < 2500 && noLeak(r), `${n} resultados, ${Date.now() - t0} ms`);
  }
  for (const p of ["1 OR 1=1", "1; DROP TABLE ventas", "' OR ''='"]) {
    const r = await api("/api/ventas?tipo=" + encodeURIComponent(p), { token: admin });
    check("Inyección SQL", `Filtro de reporte de ventas tipo=${JSON.stringify(p)}`, r.status === 200 && r.json.data.length === 0, `${r.json?.data?.length} filas`);
    const r2 = await api("/api/productos/" + encodeURIComponent(p), { token: admin });
    check("Inyección SQL", `ID en la URL ${JSON.stringify(p)}`, [400, 404].includes(r2.status) || (r2.status === 200 && r2.json.data._id == 1), `HTTP ${r2.status}`);
  }
  // Objetos/arrays en lugar de texto (inyección por tipos)
  for (const qs of ["categoria[a]=1", "categoria[]=x&categoria[]=y", "tipo[tipo]=Ingreso", "desde[a]=1"]) {
    const path = (qs.startsWith("tipo") || qs.startsWith("desde") ? "/api/ventas?" : "/api/productos?") + qs;
    const r = await api(path, { token: admin });
    const n = r.json?.data?.length ?? -1;
    check("Inyección SQL", `Objeto/arreglo en filtro ${qs}`, r.status === 400 || (r.status === 200 && n === 0), r.status === 200 ? `${n} filas` : `HTTP ${r.status}`);
  }
  for (const body of [{ usuario: { usuario: 1 }, password: "x" }, { usuario: ["a"], password: { a: 1 } }]) {
    const r = await api("/api/login", { method: "POST", body });
    check("Inyección SQL", `Login con objetos ${JSON.stringify(body)}`, r.status === 401 || r.status === 400, `HTTP ${r.status}`);
  }
  const tablas = (await api("/api/productos", { token: admin })).json.data.length;
  check("Inyección SQL", "Las tablas siguen intactas tras los ataques", tablas === totalProductos, `${tablas} productos`);

  // ── 2. XSS (scripts guardados en reportes/registros) ─────
  const XSS = `<img src=x onerror="alert('xss')"><script>alert(1)</script>`;
  const prov = await api("/api/proveedores", { method: "POST", token: admin, body: { nombre_empresa: XSS, nombre_contacto: XSS, telefono: "1", email: "x@x.co" } });
  const back = await api("/api/proveedores", { token: admin });
  const saved = back.json?.data?.find(p => p.nombre_empresa === XSS);
  check("XSS", "El servidor guarda el texto tal cual (no lo ejecuta)", !!saved, prov.status + "");
  const appjs = await (await fetch(BASE + "/app.js")).text();
  const escOk = /const esc\s*=|function esc/.test(appjs) && /&lt;/.test(appjs);
  check("XSS", "El frontend escapa HTML con esc() antes de mostrar datos", escOk);
  if (saved) await api("/api/proveedores/" + saved._id, { method: "DELETE", token: admin });
  const reg = await api("/api/registro", { method: "POST", body: { nombre: XSS, apellido: "x", email: "a@b.co", usuario: "<script>", password: "clave12345" } });
  check("XSS", "Registro rechaza un usuario con etiquetas HTML", reg.status === 400, `HTTP ${reg.status}`);

  // ── 3. Control de acceso ─────────────────────────────────
  for (const [m, p] of [["GET", "/api/cuentas"], ["GET", "/api/ventas"], ["GET", "/api/usuarios"], ["GET", "/api/dashboard"], ["DELETE", "/api/productos/1"], ["PUT", "/api/config-web"]]) {
    const r = await api(p, { method: m, token: client, body: {} });
    check("Control de acceso", `Cliente intenta ${m} ${p}`, r.status === 403, `HTTP ${r.status}`);
  }
  for (const p of ["/api/productos", "/api/cuentas", "/api/mi-cuenta"]) {
    const r = await api(p);
    check("Control de acceso", `Sin sesión ${p}`, r.status === 401, `HTTP ${r.status}`);
  }
  const esc = await api("/api/registro", { method: "POST", body: { nombre: "Hack", apellido: "Er", email: "h@x.co", usuario: "hacker.rol", password: "clave12345", rol: "superadmin" } });
  check("Control de acceso", "Registro con rol=superadmin queda como cliente", esc.json?.data?.usuario?.rol === "cliente", esc.json?.data?.usuario?.rol);
  const yo = (await api("/api/sesion", { token: admin })).json.data;
  const self = await api("/api/cuentas/" + yo.id, { method: "PUT", token: admin, body: { rol: "cliente" } });
  check("Control de acceso", "Superadmin no puede degradarse/editarse a sí mismo", self.status >= 400, `HTTP ${self.status}`);
  const precio = (await api("/api/productos", { token: client })).json.data[0];
  check("Control de acceso", "El cliente no ve precio de compra ni proveedor", precio.precio_compra === undefined && precio.proveedor_id === undefined);

  // Limpieza de la cuenta creada
  const lista = (await api("/api/cuentas", { token: admin })).json.data;
  for (const u of lista.filter(u => u.usuario === "hacker.rol")) { const d = await api("/api/cuentas/" + (u._id || u.id), { method: "DELETE", token: admin }); check("Limpieza", "Borrar cuenta de prueba", d.status === 200, `HTTP ${d.status}`); };

  // ── 4. Tokens y sesión ──────────────────────────────────
  const [body, sig] = admin.split(".");
  const forged = Buffer.from(JSON.stringify({ id: 1, rol: "superadmin", exp: Date.now() + 1e9 })).toString("base64url") + "." + sig;
  for (const [n, t] of [["token inventado", "abc.def"], ["token con firma de otro", forged], ["token sin firma", body + "."], ["alg none estilo JWT", "eyJhbGciOiJub25lIn0.eyJpZCI6MX0."]]) {
    const r = await api("/api/cuentas", { token: t });
    check("Sesión", `Acceso con ${n}`, r.status === 401, `HTTP ${r.status}`);
  }
  const pedidoNeg = await api("/api/pedidos", { method: "POST", token: client, body: { items: [{ id: 1, cantidad: -5 }] } });
  check("Lógica de negocio", "Pedido con cantidad negativa rechazado", pedidoNeg.status === 400 || pedidoNeg.status === 409, `HTTP ${pedidoNeg.status}`);
  const pedidoPrecio = await api("/api/pedidos", { method: "POST", token: client, body: { items: [{ id: 1, cantidad: 999999, precio_web: 0 }] } });
  check("Lógica de negocio", "Pedido con cantidad enorme rechazado (no hay stock)", pedidoPrecio.status === 409 || pedidoPrecio.status === 400, `HTTP ${pedidoPrecio.status}`);

  // ── 5. Archivos y entradas malformadas ───────────────────
  for (const p of ["/.env", "/server.js", "/../.env", "/%2e%2e/.env", "/src/db.js", "/package.json", "/db/seed.sql"]) {
    const r = await fetch(BASE + p); const t = await r.text();
    check("Archivos", `No expone ${p}`, !/DB_PASSWORD|SESSION_SECRET|require\(|INSERT INTO|"dependencies"/.test(t));
  }
  const bad = await api("/api/login", { method: "POST", raw: "{\"usuario\": " });
  check("Entradas", "JSON roto no tumba el servidor", bad.status === 400 && noLeak(bad), `HTTP ${bad.status}`);
  const big = await api("/api/login", { method: "POST", raw: JSON.stringify({ usuario: "a".repeat(2_000_000), password: "x" }) });
  check("Entradas", "Petición gigante (2 MB) rechazada", big.status === 413 || big.status === 400 || big.status === 401, `HTTP ${big.status}`);

  // ── 6. Fuerza bruta ─────────────────────────────────────
  let bloqueado = false;
  for (let i = 0; i < 25; i++) {
    const r = await api("/api/login", { method: "POST", body: { usuario: "nadie", password: "x" + i } });
    if (r.status === 429) { bloqueado = true; break; }
  }
  check("Fuerza bruta", "Bloquea tras muchos intentos de login", bloqueado);

  console.log(`\nResultado: ${pass} aprobadas, ${fail} fallidas de ${pass + fail}`);
  require("fs").writeFileSync(require("path").join(__dirname, "..", "docs", "resultados-seguridad.json"),
    JSON.stringify({ fecha: new Date().toISOString(), objetivo: BASE, pass, fail, results }, null, 2));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
