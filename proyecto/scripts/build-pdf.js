// ============================================================
//  npm run pdf — genera los PDF de ../documentacion a partir de docs/*.md
//  Las marcas {{…}} se rellenan con los resultados reales de las pruebas.
//  Usa Microsoft Edge o Chrome instalados (o la ruta en BROWSER_PATH).
// ============================================================
const fs   = require("fs");
const os   = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { pathToFileURL } = require("url");
const { marked } = require("marked");

const DOCS = path.join(__dirname, "..", "docs");
const OUT  = path.join(__dirname, "..", "..", "documentacion");
const ARCHIVOS = [
  ["MANUAL_INSTALACION.md",    "1_Manual_de_instalacion.pdf"],
  ["MANUAL_USUARIO.md",        "2_Manual_de_usuario.pdf"],
  ["DOCUMENTACION_TECNICA.md", "3_Documentacion_tecnica.pdf"],
  ["PRUEBAS_FUNCIONALES.md",   "4_Pruebas_funcionales.pdf"],
  ["PRUEBAS_ESTRES.md",        "5_Pruebas_de_estres.pdf"],
  ["PRUEBAS_SEGURIDAD.md",     "6_Pruebas_de_seguridad.pdf"]
];
const BROWSER = [
  process.env.BROWSER_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"
].find(p => p && fs.existsSync(p));
if (!BROWSER) { console.error("❌  No se encontró Edge ni Chrome. Indica la ruta en BROWSER_PATH."); process.exit(1); }

// ── Datos de las pruebas ───────────────────────────────────
const json  = f => JSON.parse(fs.readFileSync(path.join(DOCS, f), "utf8"));
const func  = json("resultados-funcionales.json"), seg = json("resultados-seguridad.json"), perf = json("resultados-rendimiento.json");
const html  = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fecha = s => new Date(s).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });
const num   = n => Math.round(n).toLocaleString("en-US").replace(/,/g, " ");
const tabla = (cab, filas) => `<table><thead><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const si    = ok => ok ? '<b class="ok">Aprobada</b>' : '<b class="mal">Fallida</b>';
function porGrupo(lista, campo) {
  const g = new Map();
  for (const r of lista) { if (!g.has(r[campo])) g.set(r[campo], []); g.get(r[campo]).push(r); }
  return [...g];
}
const resumen = (lista, campo, t) => tabla([t, "Pruebas", "Aprobadas", "Fallidas"], [
  ...porGrupo(lista, campo).map(([k, v]) => [k, v.length, v.filter(r => r.ok).length, v.filter(r => !r.ok).length]),
  ["<b>Total</b>", `<b>${lista.length}</b>`, `<b>${lista.filter(r => r.ok).length}</b>`, `<b>${lista.filter(r => !r.ok).length}</b>`]]);

const base  = perf.resultados.filter(r => r.conexiones === 1), carga = perf.resultados.filter(r => r.conexiones > 1);
const c50   = carga[0], max = carga.reduce((a, b) => b.rps > a.rps ? b : a), fin = carga[carga.length - 1];
const malas = carga.reduce((s, r) => s + r.errores + r.no2xx, 0), totalReq = carga.reduce((s, r) => s + r.total, 0);

function barras(titulo, campo, color) {
  const tope = Math.max(...carga.map(r => r[campo]));
  return `<svg viewBox="0 0 330 ${30 + carga.length * 24}" class="graf"><text x="0" y="14" class="gt">${titulo}</text>${carga.map((r, i) => {
    const y = 28 + i * 24, w = Math.max(2, 220 * r[campo] / tope);
    return `<text x="34" y="${y + 12}" text-anchor="end">${num(r.conexiones)}</text><rect x="42" y="${y}" width="${w}" height="16" rx="3" fill="${color}"/><text x="${48 + w}" y="${y + 12}" class="gv">${num(r[campo])}</text>`;
  }).join("")}</svg>`;
}

// ── Diagramas ──────────────────────────────────────────────
const DEFS = '<defs><marker id="f" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="#475467"/></marker></defs>';
const caja = (x, t, l) => `<rect x="${x}" y="14" width="170" height="90" rx="8" fill="#ecfdf3" stroke="#039855"/><text x="${x + 85}" y="36" text-anchor="middle" class="gt">${t}</text>${l.map((s, i) => `<text x="${x + 85}" y="${54 + i * 15}" text-anchor="middle">${s}</text>`).join("")}`;
const ARQUITECTURA = `<svg viewBox="0 0 660 118" class="dia">${DEFS}${caja(4, "Navegador", ["public/index.html", "public/app.js (SPA)", "public/styles.css"])}${caja(245, "Servidor Express", ["server.js: rutas y reglas", "src/auth.js: sesión y roles", "src/db.js: conexiones"])}${caja(486, "MySQL / MariaDB", ["base mercado_central", "Local: XAMPP", "Render: MySQL en la nube"])}<line x1="176" y1="59" x2="241" y2="59" class="fl"/><line x1="417" y1="59" x2="482" y2="59" class="fl"/><text x="209" y="50" text-anchor="middle">JSON</text><text x="450" y="50" text-anchor="middle">SQL</text></svg>`;

const ent = (x, y, t, l) => `<rect x="${x}" y="${y}" width="170" height="${30 + l.length * 14}" rx="6" fill="#fff" stroke="#039855"/><path d="M${x} ${y + 22}h170" stroke="#039855"/><text x="${x + 8}" y="${y + 15}" class="gt">${t}</text>${l.map((s, i) => `<text x="${x + 8}" y="${y + 37 + i * 14}">${s}</text>`).join("")}`;
const rel = (d, x, y) => `<path d="${d}" class="fl"/><text x="${x}" y="${y}" text-anchor="middle">N : 1</text>`;
const ER = `<svg viewBox="0 0 660 330" class="dia">${DEFS}${[
  ent(4, 10, "usuarios_sistema", ["id (PK)", "usuario (único)", "rol, activo", "cliente_id (FK)"]),
  ent(245, 10, "clientes", ["id (PK)", "numero_cliente (único)", "puntos_lealtad", "historial_compras (JSON)"]),
  ent(486, 10, "entregas", ["id (PK)", "folio_entrega (único)", "estatus", "cliente_id (FK)"]),
  ent(4, 140, "personal", ["id (PK)", "numero_empleado (único)", "rol, salario"]),
  ent(245, 140, "ventas", ["id (PK)", "folio (único)", "tipo, canal, total", "cliente_id (FK)", "cajero_id (FK)"]),
  ent(486, 140, "configuracion_web", ["id (PK)", "envios_config (JSON)"]),
  ent(4, 252, "productos", ["id (PK)", "codigo_barras (único)", "proveedor_id (FK)"]),
  ent(245, 259, "proveedores", ["id (PK)", "nombre_empresa"]),
  ent(486, 259, "schema_migrations", ["nombre (PK)", "aplicada_en"]),
  rel("M174 50H241", 208, 43), rel("M486 50H419", 452, 43), rel("M330 140V100", 350, 124), rel("M245 180H178", 211, 173), rel("M174 288H241", 208, 281)
].join("")}</svg>`;

const MARCAS = {
  ARQUITECTURA, ER, NODE: "Node.js " + perf.node.replace("v", ""),
  FECHA_FUNC: fecha(func.fecha), FECHA_SEG: fecha(seg.fecha), FECHA_PERF: fecha(perf.fecha),
  RESUMEN_FUNC: resumen(func.results, "modulo", "Módulo"),
  DETALLE_FUNC: porGrupo(func.results, "modulo").map(([k, v]) => `<h3>${k}</h3>` + tabla(["ID", "Caso", "Esperado", "Obtenido", "Resultado"], v.map(r => [`<span class="id">${r.id}</span>`, html(r.nombre), html(r.esperado), html(r.obtenido), si(r.ok)]))).join(""),
  CONCLUSION_FUNC: func.fail
    ? `**No aprobado:** fallan ${func.fail} de ${func.results.length} casos.`
    : `El sistema **aprueba las ${func.results.length} pruebas funcionales**: los módulos responden como se espera y los datos inválidos se rechazan con un mensaje claro.`,
  RESUMEN_SEG: resumen(seg.results, "cat", "Categoría"),
  DETALLE_SEG: tabla(["Categoría", "Prueba", "Respuesta", "Resultado"], seg.results.map(r => [r.cat, html(r.name), html(r.detail || "—"), si(r.ok)])),
  PERF_BASE: tabla(["Endpoint", "Req/s", "Promedio (ms)", "p99 (ms)", "Máx (ms)"], base.map(r => [`<code>${r.prueba.replace("Latencia base ", "")}</code>`, num(r.rps), r.lat_prom, r.lat_p99, r.lat_max])),
  PERF_TABLA: tabla(["Prueba", "Usuarios", "Peticiones", "Req/s", "Prom. (ms)", "p50 (ms)", "p99 (ms)", "Máx (ms)", "Errores"], carga.map((r, i) => [i ? "Estrés" : "Carga", num(r.conexiones), num(r.total), `<b>${num(r.rps)}</b>`, r.lat_prom, r.lat_p50, num(r.lat_p99), num(r.lat_max), r.errores + r.no2xx])),
  PERF_GRAFICA: `<div class="dos">${barras("Peticiones por segundo, por usuarios", "rps", "#039855")}${barras("Latencia p99 en ms, por usuarios", "lat_p99", "#f79009")}</div>`,
  PERF_ANALISIS: `- **Carga:** con ${c50.conexiones} usuarios simultáneos responde en ${Math.round(c50.lat_prom)} ms de promedio, y el 99 % de las peticiones en ${c50.lat_p99} ms o menos.
- **Punto de saturación:** el máximo es de unas ${num(max.rps)} req/s, con ${num(max.conexiones)} usuarios. El throughput casi no cambia entre etapas: el servidor ya está cerca de su tope desde la primera.
- **Estrés:** con ${num(fin.conexiones)} usuarios el p99 sube a ${num(fin.lat_p99)} ms. En total se enviaron ${num(totalReq)} peticiones, con ${malas} errores.`,
  PERF_CONCLUSION: malas
    ? `Hubo ${malas} respuestas con error bajo carga; deben investigarse.`
    : `El sistema **aprueba** en el entorno local: 0 errores en ${num(totalReq)} peticiones, ${Math.round(c50.lat_prom)} ms de promedio con la carga esperada y degradación gradual, sin caídas, hasta ${num(fin.conexiones)} usuarios simultáneos.`
};

const CSS = `
@page { size: A4; margin: 17mm 16mm 18mm; @bottom-center { content: "Mercado Central · página " counter(page) " de " counter(pages); font: 8pt "Segoe UI", sans-serif; color: #667085; } }
* { box-sizing: border-box; } html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font: 10pt/1.5 "Segoe UI", system-ui, sans-serif; color: #101828; margin: 0; }
h1 { font-size: 21pt; line-height: 1.2; margin: 0 0 14px; padding-bottom: 10px; border-bottom: 3px solid #039855; color: #05603a; }
h2 { font-size: 14pt; margin: 22px 0 8px; color: #05603a; } h3 { font-size: 11.5pt; margin: 16px 0 6px; }
h1, h2, h3 { break-after: avoid; } p { margin: 6px 0 9px; } ul, ol { margin: 6px 0 10px; padding-left: 22px; } li { margin: 3px 0; }
table { width: 100%; border-collapse: collapse; margin: 8px 0 14px; font-size: 8.8pt; line-height: 1.4; } thead { display: table-header-group; } tr { break-inside: avoid; }
th { background: #05603a; color: #fff; text-align: left; padding: 6px 8px; } td { border-bottom: 1px solid #e4e7e1; padding: 5px 8px; vertical-align: top; overflow-wrap: break-word; }
th code { background: none; padding: 0; color: inherit; }
tbody tr:nth-child(even) td { background: #f6f7f4; } .id { white-space: nowrap; }
code { font: 0.9em Consolas, monospace; background: #eef1ec; padding: 1px 4px; border-radius: 4px; }
pre { background: #f0f2ee; border-left: 3px solid #039855; padding: 10px 12px; border-radius: 4px; break-inside: avoid; white-space: pre-wrap; font-size: 9pt; line-height: 1.4; } pre code { background: none; padding: 0; }
blockquote { margin: 10px 0; padding: 6px 12px; background: #fffaeb; border-left: 3px solid #f79009; } a { color: #027a48; }
img { display: block; max-width: 100%; max-height: 92mm; margin: 8px auto 12px; border: 1px solid #d0d5cc; border-radius: 6px; break-inside: avoid; }
svg text { font: 10px "Segoe UI", sans-serif; fill: #344054; } svg .gt { font-weight: 700; font-size: 11px; fill: #101828; } svg .gv { font-weight: 600; }
.dia { width: 100%; margin: 8px 0 12px; break-inside: avoid; } .fl { stroke: #475467; stroke-width: 1.3; fill: none; marker-end: url(#f); }
.dos { display: flex; gap: 14px; break-inside: avoid; } .graf { width: 50%; } .ok { color: #027a48; } .mal { color: #b42318; }`;

// ── Generación ─────────────────────────────────────────────
fs.mkdirSync(OUT, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mercado-pdf-"));
try {
  for (const [md, pdf] of ARCHIVOS) {
    const fuente = fs.readFileSync(path.join(DOCS, md), "utf8").replace(/\{\{(\w+)\}\}/g, (_, k) => {
      if (!(k in MARCAS)) throw new Error(`Marca desconocida {{${k}}} en ${md}`);
      return MARCAS[k];
    });
    const titulo = fuente.match(/^# (.+)$/m)[1];
    const pagina = path.join(tmp, md.replace(".md", ".html")), destino = path.join(OUT, pdf);
    fs.writeFileSync(pagina, `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><base href="${pathToFileURL(DOCS).href}/"><title>${titulo}</title><style>${CSS}</style></head><body>${marked.parse(fuente)}</body></html>`);
    fs.rmSync(destino, { force: true });
    execFileSync(BROWSER, ["--headless=new", "--disable-gpu", "--no-first-run", "--disable-extensions", "--edge-skip-compat-layer-relaunch",
      `--user-data-dir=${path.join(tmp, "perfil")}`, "--no-pdf-header-footer", `--print-to-pdf=${destino}`, pathToFileURL(pagina).href],
      { stdio: "ignore", timeout: 90000 });
    if (!fs.existsSync(destino)) throw new Error("El navegador no generó " + pdf);
    console.log(`📄  ${pdf} (${Math.round(fs.statSync(destino).size / 1024)} KB)`);
  }
} finally {
  try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }); } catch { /* el navegador aún usa el perfil */ }
}
