// ============================================================
//  MERCADO CENTRAL — MongoDB Setup & Connection Script
//  Archivo: mongodb_setup.js
//  Ejecutar con: node mongodb_setup.js
//  Requiere: npm install mongodb
// ============================================================

const { MongoClient, ObjectId } = require("mongodb");
const fs = require("fs");

// ─────────────────────────────────────────
//  CONFIGURACIÓN DE CONEXIÓN
// ─────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017";
const DB_NAME   = "MercadoCentral";

const client = new MongoClient(MONGO_URI, {
  connectTimeoutMS: 10000,
  serverSelectionTimeoutMS: 10000,
});

// ─────────────────────────────────────────
//  DATOS SEED — Estructura completa
// ─────────────────────────────────────────
const seedData = JSON.parse(fs.readFileSync("./mercado_central_db.json", "utf8"));

// ─────────────────────────────────────────
//  FUNCIÓN: Convertir fechas y ObjectIds
// ─────────────────────────────────────────
function parseMongoDates(obj) {
  if (Array.isArray(obj)) return obj.map(parseMongoDates);
  if (obj && typeof obj === "object") {
    if (obj["$date"])  return new Date(obj["$date"]);
    if (obj["$oid"])   return new ObjectId(obj["$oid"]);
    const result = {};
    for (const [k, v] of Object.entries(obj)) result[k] = parseMongoDates(v);
    return result;
  }
  return obj;
}

// ─────────────────────────────────────────
//  ÍNDICES por colección
// ─────────────────────────────────────────
const INDEXES = {
  Gestion_Productos: [
    { key: { codigo_barras: 1 },        options: { unique: true, name: "idx_codigo_barras" } },
    { key: { fecha_caducidad: 1 },      options: { name: "idx_caducidad" } },
    { key: { producto_vencido: 1 },     options: { name: "idx_vencidos" } },
    { key: { alerta_caducidad: 1 },     options: { name: "idx_alerta" } },
    { key: { categoria: 1 },            options: { name: "idx_categoria" } },
    { key: { "proveedor_id": 1 },       options: { name: "idx_proveedor" } },
    { key: { disponible_web: 1 },       options: { name: "idx_disponible_web" } },
    { key: { nombre: "text", tags: "text" }, options: { name: "idx_busqueda_texto" } },
  ],
  Usuarios: [
    { key: { email: 1 },               options: { unique: true, name: "idx_email" } },
    { key: { numero_cliente: 1 },      options: { unique: true, name: "idx_num_cliente" } },
    { key: { tipo_cliente: 1 },        options: { name: "idx_tipo_cliente" } },
  ],
  Ventas: [
    { key: { folio: 1 },               options: { unique: true, name: "idx_folio" } },
    { key: { fecha: -1 },              options: { name: "idx_fecha" } },
    { key: { tipo: 1 },                options: { name: "idx_tipo_venta" } },
    { key: { canal: 1 },               options: { name: "idx_canal" } },
  ],
  Entregas: [
    { key: { folio_entrega: 1 },       options: { unique: true, name: "idx_folio_entrega" } },
    { key: { estatus: 1 },             options: { name: "idx_estatus_entrega" } },
    { key: { "cliente_id": 1 },        options: { name: "idx_cliente_entrega" } },
  ],
  Personal_Administrativo: [
    { key: { numero_empleado: 1 },     options: { unique: true, name: "idx_num_empleado" } },
    { key: { rol: 1 },                 options: { name: "idx_rol" } },
  ],
  Proveedores: [
    { key: { nombre_empresa: 1 },      options: { unique: true, name: "idx_nombre_proveedor" } },
    { key: { categoria_principal: 1 }, options: { name: "idx_categoria_proveedor" } },
  ],
};

// ─────────────────────────────────────────
//  FUNCIÓN PRINCIPAL
// ─────────────────────────────────────────
async function setupDatabase() {
  console.log("\n🛒  MERCADO CENTRAL — Inicialización de Base de Datos");
  console.log("=".repeat(55));

  try {
    await client.connect();
    console.log("✅  Conectado a MongoDB:", MONGO_URI);

    const db = client.db(DB_NAME);
    console.log(`📦  Base de datos: ${DB_NAME}\n`);

    const collections = seedData.collections;

    for (const [colName, docs] of Object.entries(collections)) {
      console.log(`─────────────────────────────────────`);
      console.log(`📂  Colección: ${colName}`);

      // Eliminar colección previa (útil para re-seed)
      try { await db.collection(colName).drop(); } catch {}

      const col = db.collection(colName);

      // Insertar documentos con conversión de tipos
      const parsed = docs.map(parseMongoDates);
      const res = await col.insertMany(parsed);
      console.log(`   ✔  ${res.insertedCount} documento(s) insertado(s)`);

      // Crear índices
      if (INDEXES[colName]) {
        for (const idx of INDEXES[colName]) {
          await col.createIndex(idx.key, idx.options);
        }
        console.log(`   ✔  ${INDEXES[colName].length} índice(s) creado(s)`);
      }
    }

    // ─────────────────────────────────────────
    //  VALIDACIONES DE EJEMPLO
    // ─────────────────────────────────────────
    console.log("\n" + "=".repeat(55));
    console.log("🔍  VERIFICACIONES");
    console.log("=".repeat(55));

    // 1. Productos vencidos
    const vencidos = await db.collection("Gestion_Productos")
      .find({ producto_vencido: true })
      .project({ nombre: 1, fecha_caducidad: 1, accion_producto_vencido: 1 })
      .toArray();
    console.log(`\n⚠️  Productos VENCIDOS (${vencidos.length}):`);
    vencidos.forEach(p => console.log(`   - ${p.nombre} | Caducó: ${p.fecha_caducidad?.toISOString().split("T")[0]}`));

    // 2. Productos con alerta de caducidad próxima
    const alertas = await db.collection("Gestion_Productos")
      .find({ alerta_caducidad: true, producto_vencido: false })
      .project({ nombre: 1, dias_para_caducar: 1 })
      .toArray();
    console.log(`\n🔔  Alertas de caducidad próxima (${alertas.length}):`);
    alertas.forEach(p => console.log(`   - ${p.nombre} | Días restantes: ${p.dias_para_caducar}`));

    // 3. Stock bajo
    const stockBajo = await db.collection("Gestion_Productos").aggregate([
      { $match: { $expr: { $lte: ["$stock_actual", "$stock_minimo"] } } },
      { $project: { nombre: 1, stock_actual: 1, stock_minimo: 1 } }
    ]).toArray();
    console.log(`\n📉  Productos con stock BAJO (${stockBajo.length}):`);
    stockBajo.forEach(p => console.log(`   - ${p.nombre} | Stock: ${p.stock_actual} / Mínimo: ${p.stock_minimo}`));

    // 4. Entregas en curso
    const enCamino = await db.collection("Entregas")
      .find({ estatus: "En camino" })
      .project({ folio_entrega: 1, tipo_envio: 1, fecha_estimada_entrega: 1 })
      .toArray();
    console.log(`\n🚚  Entregas EN CAMINO (${enCamino.length}):`);
    enCamino.forEach(e => console.log(`   - ${e.folio_entrega} | ${e.tipo_envio}`));

    console.log("\n" + "=".repeat(55));
    console.log("🎉  Base de datos inicializada correctamente.\n");

  } catch (err) {
    console.error("❌  Error:", err.message);
    process.exit(1);
  } finally {
    await client.close();
    console.log("🔌  Conexión cerrada.\n");
  }
}

// ─────────────────────────────────────────
//  EXPORTAR para uso en servidor Express
// ─────────────────────────────────────────
module.exports = { MongoClient, MONGO_URI, DB_NAME };

// Ejecutar si es llamado directamente
if (require.main === module) setupDatabase();
