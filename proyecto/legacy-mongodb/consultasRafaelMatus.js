// ============================================================
//  MERCADO CENTRAL — Consultas Básicas y Avanzadas
//  Archivo: consultasRafaelMatus.js
//  Ejecutar con: node consultasRafaelMatus.js
//  Requiere: npm install mongodb
// ============================================================

const { MongoClient, ObjectId } = require("mongodb");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017";
const DB_NAME   = "MercadoCentral";

// ─────────────────────────────────────────
//  UTILIDADES DE SALIDA
// ─────────────────────────────────────────
function titulo(texto) {
  console.log("\n" + "═".repeat(60));
  console.log(`  ${texto}`);
  console.log("═".repeat(60));
}
function subtitulo(texto) {
  console.log(`\n  ── ${texto}`);
}
function resultado(datos) {
  console.log(JSON.stringify(datos, null, 2));
}

// ─────────────────────────────────────────
//  FUNCIÓN PRINCIPAL
// ─────────────────────────────────────────
async function ejecutarConsultas() {
  const client = new MongoClient(MONGO_URI);

  try {
    await client.connect();
    const db = client.db(DB_NAME);

    // ══════════════════════════════════════
    //  CONSULTAS BÁSICAS
    // ══════════════════════════════════════
    titulo("CONSULTAS BÁSICAS");

    // ── CB-1: Todos los productos ─────────
    subtitulo("CB-1 | Todos los productos (nombre, categoría, precio, stock)");
    const todosProductos = await db
      .collection("Gestion_Productos")
      .find({})
      .project({ nombre: 1, categoria: 1, precio_venta: 1, stock_actual: 1, _id: 0 })
      .toArray();
    resultado(todosProductos);

    // ── CB-2: Productos vencidos ──────────
    subtitulo("CB-2 | Productos VENCIDOS");
    const productosVencidos = await db
      .collection("Gestion_Productos")
      .find({ producto_vencido: true })
      .project({ nombre: 1, fecha_caducidad: 1, categoria: 1, _id: 0 })
      .toArray();
    resultado(productosVencidos);

    // ── CB-3: Productos con alerta de caducidad próxima ──
    subtitulo("CB-3 | Productos con ALERTA de caducidad (no vencidos)");
    const productosAlerta = await db
      .collection("Gestion_Productos")
      .find({ alerta_caducidad: true, producto_vencido: false })
      .project({ nombre: 1, dias_para_caducar: 1, fecha_caducidad: 1, _id: 0 })
      .sort({ dias_para_caducar: 1 })
      .toArray();
    resultado(productosAlerta);

    // ── CB-4: Productos disponibles en web ──
    subtitulo("CB-4 | Productos disponibles en la TIENDA WEB");
    const productosWeb = await db
      .collection("Gestion_Productos")
      .find({ disponible_web: true })
      .project({ nombre: 1, precio_web: 1, stock_actual: 1, _id: 0 })
      .toArray();
    resultado(productosWeb);

    // ── CB-5: Todos los clientes ──────────
    subtitulo("CB-5 | Todos los CLIENTES registrados");
    const clientes = await db
      .collection("Usuarios")
      .find({})
      .project({ numero_cliente: 1, nombre: 1, apellido: 1, tipo_cliente: 1, puntos_lealtad: 1, _id: 0 })
      .toArray();
    resultado(clientes);

    // ── CB-6: Empleados activos ───────────
    subtitulo("CB-6 | EMPLEADOS activos ordenados por nivel de acceso DESC");
    const empleados = await db
      .collection("Personal_Administrativo")
      .find({ activo: true })
      .project({ nombre: 1, apellido: 1, rol: 1, nivel_acceso: 1, _id: 0 })
      .sort({ nivel_acceso: -1 })
      .toArray();
    resultado(empleados);

    // ── CB-7: Proveedores activos ─────────
    subtitulo("CB-7 | PROVEEDORES activos con calificación ≥ 4.5");
    const proveedores = await db
      .collection("Proveedores")
      .find({ activo: true, calificacion: { $gte: 4.5 } })
      .project({ nombre_empresa: 1, categoria_principal: 1, calificacion: 1, frecuencia_entrega: 1, _id: 0 })
      .sort({ calificacion: -1 })
      .toArray();
    resultado(proveedores);

    // ── CB-8: Ventas tipo Ingreso ─────────
    subtitulo("CB-8 | Todas las VENTAS de tipo 'Ingreso'");
    const ventasIngreso = await db
      .collection("Ventas")
      .find({ tipo: "Ingreso" })
      .project({ folio: 1, fecha: 1, canal: 1, total: 1, metodo_pago: 1, _id: 0 })
      .sort({ fecha: -1 })
      .toArray();
    resultado(ventasIngreso);

    // ── CB-9: Entregas en camino ──────────
    subtitulo("CB-9 | Entregas con estatus 'En camino'");
    const entregasActivas = await db
      .collection("Entregas")
      .find({ estatus: "En camino" })
      .project({ folio_entrega: 1, tipo_envio: 1, fecha_estimada_entrega: 1, _id: 0 })
      .toArray();
    resultado(entregasActivas);

    // ── CB-10: Buscar producto por categoría ──
    subtitulo("CB-10 | Productos de categoría 'Lácteos'");
    const lacteos = await db
      .collection("Gestion_Productos")
      .find({ categoria: "Lácteos" })
      .project({ nombre: 1, marca: 1, precio_venta: 1, stock_actual: 1, _id: 0 })
      .toArray();
    resultado(lacteos);

    // ══════════════════════════════════════
    //  CONSULTAS AVANZADAS
    // ══════════════════════════════════════
    titulo("CONSULTAS AVANZADAS");

    // ── CA-1: Productos con stock bajo (stock_actual ≤ stock_minimo) ──
    subtitulo("CA-1 | Productos con STOCK BAJO ($expr comparando campos)");
    const stockBajo = await db
      .collection("Gestion_Productos")
      .aggregate([
        {
          $match: {
            $expr: { $lte: ["$stock_actual", "$stock_minimo"] },
          },
        },
        {
          $project: {
            nombre: 1,
            categoria: 1,
            stock_actual: 1,
            stock_minimo: 1,
            unidades_faltantes: { $subtract: ["$stock_minimo", "$stock_actual"] },
            _id: 0,
          },
        },
        { $sort: { unidades_faltantes: -1 } },
      ])
      .toArray();
    resultado(stockBajo);

    // ── CA-2: Resumen financiero por tipo de movimiento ──
    subtitulo("CA-2 | Resumen financiero AGRUPADO por tipo (Ingreso/Gasto)");
    const resumenFinanciero = await db
      .collection("Ventas")
      .aggregate([
        {
          $group: {
            _id: "$tipo",
            total_acumulado: { $sum: "$total" },
            promedio_ticket: { $avg: "$total" },
            num_transacciones: { $sum: 1 },
            max_venta: { $max: "$total" },
            min_venta: { $min: "$total" },
          },
        },
        {
          $project: {
            tipo: "$_id",
            total_acumulado: { $round: ["$total_acumulado", 2] },
            promedio_ticket:  { $round: ["$promedio_ticket",  2] },
            num_transacciones: 1,
            max_venta: 1,
            min_venta: 1,
            _id: 0,
          },
        },
      ])
      .toArray();
    resultado(resumenFinanciero);

    // ── CA-3: Ventas agrupadas por canal ──
    subtitulo("CA-3 | Ventas agrupadas por CANAL de venta");
    const ventasPorCanal = await db
      .collection("Ventas")
      .aggregate([
        { $match: { tipo: "Ingreso" } },
        {
          $group: {
            _id: "$canal",
            total_vendido: { $sum: "$total" },
            cantidad_pedidos: { $sum: 1 },
          },
        },
        {
          $project: {
            canal: "$_id",
            total_vendido: { $round: ["$total_vendido", 2] },
            cantidad_pedidos: 1,
            _id: 0,
          },
        },
        { $sort: { total_vendido: -1 } },
      ])
      .toArray();
    resultado(ventasPorCanal);

    // ── CA-4: Valor total del inventario por categoría ──
    subtitulo("CA-4 | Valor total del INVENTARIO por categoría ($multiply)");
    const valorInventario = await db
      .collection("Gestion_Productos")
      .aggregate([
        {
          $group: {
            _id: "$categoria",
            valor_compra_total: {
              $sum: { $multiply: ["$precio_compra", "$stock_actual"] },
            },
            valor_venta_total: {
              $sum: { $multiply: ["$precio_venta", "$stock_actual"] },
            },
            total_unidades: { $sum: "$stock_actual" },
            num_productos:  { $sum: 1 },
          },
        },
        {
          $project: {
            categoria: "$_id",
            valor_compra_total: { $round: ["$valor_compra_total", 2] },
            valor_venta_total:  { $round: ["$valor_venta_total",  2] },
            margen_bruto: {
              $round: [
                { $subtract: ["$valor_venta_total", "$valor_compra_total"] },
                2,
              ],
            },
            total_unidades: 1,
            num_productos:  1,
            _id: 0,
          },
        },
        { $sort: { valor_venta_total: -1 } },
      ])
      .toArray();
    resultado(valorInventario);

    // ── CA-5: Clientes frecuentes con más de 1 compra ($size en array) ──
    subtitulo("CA-5 | Clientes con MÁS DE 1 COMPRA ($size sobre array anidado)");
    const clientesFrecuentes = await db
      .collection("Usuarios")
      .aggregate([
        {
          $project: {
            numero_cliente: 1,
            nombre: 1,
            apellido: 1,
            tipo_cliente: 1,
            puntos_lealtad: 1,
            total_compras: { $size: "$historial_compras" },
            _id: 0,
          },
        },
        { $match: { total_compras: { $gt: 1 } } },
        { $sort:  { total_compras: -1 } },
      ])
      .toArray();
    resultado(clientesFrecuentes);

    // ── CA-6: Productos con precio de venta > 2x precio de compra ──
    subtitulo("CA-6 | Productos con MARGEN > 100% ($expr con $multiply)");
    const altoMargen = await db
      .collection("Gestion_Productos")
      .aggregate([
        {
          $match: {
            $expr: {
              $gt: ["$precio_venta", { $multiply: ["$precio_compra", 2] }],
            },
          },
        },
        {
          $project: {
            nombre: 1,
            precio_compra: 1,
            precio_venta: 1,
            margen_porcentaje: {
              $round: [
                {
                  $multiply: [
                    {
                      $divide: [
                        { $subtract: ["$precio_venta", "$precio_compra"] },
                        "$precio_compra",
                      ],
                    },
                    100,
                  ],
                },
                1,
              ],
            },
            _id: 0,
          },
        },
        { $sort: { margen_porcentaje: -1 } },
      ])
      .toArray();
    resultado(altoMargen);

    // ── CA-7: Lookup — Productos con datos de proveedor (JOIN) ──
    subtitulo("CA-7 | Productos con datos del PROVEEDOR ($lookup / JOIN)");
    const productosConProveedor = await db
      .collection("Gestion_Productos")
      .aggregate([
        {
          $lookup: {
            from:         "Proveedores",
            localField:   "proveedor_id",
            foreignField: "_id",
            as:           "proveedor_info",
          },
        },
        { $unwind: { path: "$proveedor_info", preserveNullAndEmpty: true } },
        {
          $project: {
            nombre: 1,
            categoria: 1,
            precio_venta: 1,
            "proveedor_info.nombre_empresa":   1,
            "proveedor_info.categoria_principal": 1,
            "proveedor_info.calificacion":     1,
            _id: 0,
          },
        },
      ])
      .toArray();
    resultado(productosConProveedor);

    // ── CA-8: Reporte de caducidad con $cond ──
    subtitulo("CA-8 | Clasificación de productos por estado de caducidad ($cond)");
    const reporteCaducidad = await db
      .collection("Gestion_Productos")
      .aggregate([
        {
          $project: {
            nombre: 1,
            dias_para_caducar: 1,
            fecha_caducidad: 1,
            estado_caducidad: {
              $cond: {
                if:   { $lt: ["$dias_para_caducar", 0] },
                then: "🔴 VENCIDO",
                else: {
                  $cond: {
                    if:   { $lte: ["$dias_para_caducar", 3] },
                    then: "🟠 CRÍTICO (≤3 días)",
                    else: {
                      $cond: {
                        if:   { $lte: ["$dias_para_caducar", 10] },
                        then: "🟡 ALERTA (≤10 días)",
                        else: "🟢 OK",
                      },
                    },
                  },
                },
              },
            },
            _id: 0,
          },
        },
        { $sort: { dias_para_caducar: 1 } },
      ])
      .toArray();
    resultado(reporteCaducidad);

    // ── CA-9: Promedio de calificación de entregas entregadas ──
    subtitulo("CA-9 | Promedio de calificación de ENTREGAS completadas");
    const promedioEntregas = await db
      .collection("Entregas")
      .aggregate([
        { $match: { estatus: "Entregado", calificacion_entrega: { $ne: null } } },
        {
          $group: {
            _id: "$tipo_envio",
            promedio_calificacion: { $avg: "$calificacion_entrega" },
            promedio_tiempo_min:   { $avg: "$tiempo_entrega_minutos" },
            total_entregas:        { $sum: 1 },
          },
        },
        {
          $project: {
            tipo_envio: "$_id",
            promedio_calificacion: { $round: ["$promedio_calificacion", 2] },
            promedio_tiempo_min:   { $round: ["$promedio_tiempo_min", 1] },
            total_entregas: 1,
            _id: 0,
          },
        },
      ])
      .toArray();
    resultado(promedioEntregas);

    // ── CA-10: Facet — Resumen ejecutivo múltiple en una sola query ──
    subtitulo("CA-10 | Resumen ejecutivo del DASHBOARD ($facet — múltiples grupos)");
    const dashboard = await db
      .collection("Gestion_Productos")
      .aggregate([
        {
          $facet: {
            // Conteo por estado
            por_estado: [
              {
                $group: {
                  _id: {
                    $cond: [
                      "$producto_vencido", "Vencido",
                      { $cond: ["$alerta_caducidad", "Alerta", "OK"] },
                    ],
                  },
                  cantidad: { $sum: 1 },
                },
              },
            ],
            // Conteo por categoría
            por_categoria: [
              { $group: { _id: "$categoria", cantidad: { $sum: 1 }, stock_total: { $sum: "$stock_actual" } } },
              { $sort: { stock_total: -1 } },
            ],
            // Productos con stock bajo
            stock_critico: [
              { $match: { $expr: { $lte: ["$stock_actual", "$stock_minimo"] } } },
              { $project: { nombre: 1, stock_actual: 1, stock_minimo: 1, _id: 0 } },
            ],
            // Total de piezas en inventario
            total_inventario: [
              { $group: { _id: null, total_piezas: { $sum: "$stock_actual" }, valor_total: { $sum: { $multiply: ["$precio_venta", "$stock_actual"] } } } },
              { $project: { _id: 0, total_piezas: 1, valor_total: { $round: ["$valor_total", 2] } } },
            ],
          },
        },
      ])
      .toArray();
    resultado(dashboard[0]);

    console.log("\n" + "═".repeat(60));
    console.log("  ✅  Todas las consultas ejecutadas correctamente.");
    console.log("═".repeat(60) + "\n");

  } catch (error) {
    console.error("\n❌  Error al ejecutar consultas:", error.message);
    process.exit(1);
  } finally {
    await client.close();
    console.log("🔌  Conexión cerrada.\n");
  }
}

ejecutarConsultas();
