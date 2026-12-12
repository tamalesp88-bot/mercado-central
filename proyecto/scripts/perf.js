/**
 * Pruebas de rendimiento de Mercado Central (carga, estrés, concurrencia).
 * Uso:  npm run perf                         (contra http://localhost:3000)
 *       $env:PERF_URL="https://..."; npm run perf
 * Variables: PERF_URL, PERF_USER, PERF_PASS, PERF_QUICK=1 (versión corta)
 * Genera docs/resultados-rendimiento.json (el informe está en docs/PRUEBAS_ESTRES.md)
 */
const autocannon = require("autocannon");
const fs = require("fs");
const path = require("path");

const BASE  = (process.env.PERF_URL || "http://localhost:3000").replace(/\/$/, "");
const USER  = process.env.PERF_USER || "Rafael Kalid Matus Valladares";
const PASS  = process.env.PERF_PASS || "KMV07";
const QUICK = process.env.PERF_QUICK === "1";
const DUR   = QUICK ? 5 : 20;

const run = opts => new Promise((ok, fail) => autocannon(opts, (e, r) => e ? fail(e) : ok(r)));

function resumen(nombre, conexiones, r) {
  return {
    prueba: nombre, conexiones, duracion_s: r.duration,
    total: r.requests.total, rps: +r.requests.average.toFixed(1),
    lat_prom: +r.latency.average.toFixed(1), lat_p50: r.latency.p50, lat_p97_5: r.latency.p97_5,
    lat_p99: r.latency.p99, lat_max: r.latency.max,
    errores: r.errors + r.timeouts, no2xx: r.non2xx,
    mb_s: +(r.throughput.average / 1048576).toFixed(2)
  };
}

(async () => {
  console.log(`▶ Objetivo: ${BASE}`);
  const login = await fetch(BASE + "/api/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usuario: USER, password: PASS })
  }).then(r => r.json());
  if (!login.success) throw new Error("No se pudo iniciar sesión: " + login.error);
  const headers = { Authorization: "Bearer " + login.data.token };
  const res = [];

  // 1) Latencia base: 1 usuario, por endpoint
  for (const ep of ["/api/health", "/api/productos", "/api/dashboard", "/api/ventas/resumen", "/"]) {
    const r = await run({ url: BASE + ep, connections: 1, duration: QUICK ? 3 : 8, headers });
    res.push(resumen(`Latencia base ${ep}`, 1, r));
    console.log(`  ${ep}: ${r.latency.average.toFixed(1)} ms`);
  }

  // 2) Carga: tráfico esperado (50 usuarios) con mezcla realista
  const mezcla = [
    { method: "GET", path: "/api/productos" },
    { method: "GET", path: "/api/dashboard" },
    { method: "GET", path: "/api/productos?q=leche" },
    { method: "GET", path: "/api/entregas" },
    { method: "GET", path: "/api/config-web" }
  ];
  let r = await run({ url: BASE, connections: 50, duration: DUR, headers, requests: mezcla });
  res.push(resumen("Carga (50 usuarios, mezcla)", 50, r));
  console.log(`  Carga: ${r.requests.average} req/s, p99 ${r.latency.p99} ms`);

  // 3) Estrés: subir usuarios hasta degradar
  for (const c of QUICK ? [100, 300] : [100, 200, 400, 800, 1200]) {
    r = await run({ url: BASE, connections: c, duration: QUICK ? 5 : 10, headers, requests: mezcla, timeout: 10 });
    res.push(resumen(`Estrés ${c} usuarios`, c, r));
    console.log(`  Estrés ${c}: ${r.requests.average} req/s, p99 ${r.latency.p99} ms, errores ${r.errors + r.timeouts}, no2xx ${r.non2xx}`);
  }

  const out = { fecha: new Date().toISOString(), objetivo: BASE, node: process.version, resultados: res };
  const dir = path.join(__dirname, "..", "docs");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "resultados-rendimiento.json"), JSON.stringify(out, null, 2));
  const fila = x => `| ${x.prueba} | ${x.conexiones} | ${x.total} | ${x.rps} | ${x.lat_prom} | ${x.lat_p50} | ${x.lat_p99} | ${x.lat_max} | ${x.errores} | ${x.no2xx} |`;
  console.log("\n| Prueba | Usuarios | Peticiones | Req/s | Lat. prom (ms) | p50 | p99 | Máx | Errores | No-2xx |\n|---|---|---|---|---|---|---|---|---|---|\n" + res.map(fila).join("\n"));
  console.log("\n✔ Guardado en docs/resultados-rendimiento.json");
})().catch(e => { console.error(e.message); process.exit(1); });
