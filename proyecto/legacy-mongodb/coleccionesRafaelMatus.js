// ============================================================
//  MERCADO CENTRAL — Creación de Colecciones
//  Archivo: coleccionesRafaelMatus.js
//  Ejecutar con: node coleccionesRafaelMatus.js
//  Requiere: npm install mongodb
// ============================================================

const { MongoClient } = require("mongodb");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017";
const DB_NAME   = "MercadoCentral";

async function crearColecciones() {
  const client = new MongoClient(MONGO_URI);

  try {
    await client.connect();
    console.log("\n🛒  MERCADO CENTRAL — Creación de Colecciones");
    console.log("=".repeat(55));

    const db = client.db(DB_NAME);

    // ─────────────────────────────────────────
    //  LISTA DE COLECCIONES A CREAR
    // ─────────────────────────────────────────
    const colecciones = [
      "Personal_Administrativo",
      "Proveedores",
      "Gestion_Productos",
      "Usuarios",
      "Ventas",
      "Entregas",
      "Configuracion_Web",
    ];

    // Obtener colecciones existentes
    const existentes = await db
      .listCollections()
      .toArray()
      .then((cols) => cols.map((c) => c.name));

    for (const nombre of colecciones) {
      if (existentes.includes(nombre)) {
        console.log(`⚠️   Colección ya existe (se omite): ${nombre}`);
        continue;
      }
      await db.createCollection(nombre);
      console.log(`✅  Colección creada: ${nombre}`);
    }

    // ─────────────────────────────────────────
    //  ÍNDICES POR COLECCIÓN
    // ─────────────────────────────────────────
    console.log("\n📌  Creando índices...\n");

    // Personal_Administrativo
    await db.collection("Personal_Administrativo").createIndexes([
      { key: { numero_empleado: 1 }, options: { unique: true, name: "idx_num_empleado" } },
      { key: { email: 1 },           options: { unique: true, name: "idx_email_empleado" } },
      { key: { rol: 1 },             options: { name: "idx_rol" } },
    ]);
    console.log("   ✔  Personal_Administrativo — 3 índice(s)");

    // Proveedores
    await db.collection("Proveedores").createIndexes([
      { key: { nombre_empresa: 1 },      options: { unique: true, name: "idx_nombre_proveedor" } },
      { key: { categoria_principal: 1 }, options: { name: "idx_categoria_proveedor" } },
      { key: { activo: 1 },              options: { name: "idx_activo_proveedor" } },
    ]);
    console.log("   ✔  Proveedores — 3 índice(s)");

    // Gestion_Productos
    await db.collection("Gestion_Productos").createIndexes([
      { key: { codigo_barras: 1 },                    options: { unique: true, name: "idx_codigo_barras" } },
      { key: { fecha_caducidad: 1 },                  options: { name: "idx_caducidad" } },
      { key: { producto_vencido: 1 },                 options: { name: "idx_vencidos" } },
      { key: { alerta_caducidad: 1 },                 options: { name: "idx_alerta" } },
      { key: { categoria: 1 },                        options: { name: "idx_categoria" } },
      { key: { proveedor_id: 1 },                     options: { name: "idx_proveedor" } },
      { key: { disponible_web: 1 },                   options: { name: "idx_disponible_web" } },
      { key: { nombre: "text", tags: "text" },        options: { name: "idx_busqueda_texto" } },
    ]);
    console.log("   ✔  Gestion_Productos — 8 índice(s)");

    // Usuarios
    await db.collection("Usuarios").createIndexes([
      { key: { email: 1 },           options: { unique: true, name: "idx_email_cliente" } },
      { key: { numero_cliente: 1 },  options: { unique: true, name: "idx_num_cliente" } },
      { key: { tipo_cliente: 1 },    options: { name: "idx_tipo_cliente" } },
    ]);
    console.log("   ✔  Usuarios — 3 índice(s)");

    // Ventas
    await db.collection("Ventas").createIndexes([
      { key: { folio: 1 },   options: { unique: true, name: "idx_folio_venta" } },
      { key: { fecha: -1 },  options: { name: "idx_fecha_venta" } },
      { key: { tipo: 1 },    options: { name: "idx_tipo_venta" } },
      { key: { canal: 1 },   options: { name: "idx_canal_venta" } },
    ]);
    console.log("   ✔  Ventas — 4 índice(s)");

    // Entregas
    await db.collection("Entregas").createIndexes([
      { key: { folio_entrega: 1 }, options: { unique: true, name: "idx_folio_entrega" } },
      { key: { estatus: 1 },       options: { name: "idx_estatus_entrega" } },
      { key: { cliente_id: 1 },    options: { name: "idx_cliente_entrega" } },
    ]);
    console.log("   ✔  Entregas — 3 índice(s)");

    // Configuracion_Web (sin índices adicionales, solo _id)
    console.log("   ✔  Configuracion_Web — índice por defecto (_id)");

    console.log("\n" + "=".repeat(55));
    console.log("🎉  Todas las colecciones e índices creados correctamente.\n");

  } catch (error) {
    console.error("❌  Error:", error.message);
    process.exit(1);
  } finally {
    await client.close();
    console.log("🔌  Conexión cerrada.\n");
  }
}

crearColecciones();
