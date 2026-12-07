// ============================================================
//  MERCADO CENTRAL — Esquemas de Validación ($jsonSchema)
//  Archivo: esquemasRafaelMatus.js
//  Ejecutar con: node esquemasRafaelMatus.js
//  Requiere: npm install mongodb
//
//  NOTA: Este archivo define y aplica validadores $jsonSchema
//  a las colecciones existentes en la BD MercadoCentral.
//  NO modifica los datos, SOLO agrega las reglas de validación.
//  Si una colección no existe, la crea con el esquema incluido.
// ============================================================

const { MongoClient } = require("mongodb");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017";
const DB_NAME   = "MercadoCentral";

// ─────────────────────────────────────────
//  ESQUEMAS POR COLECCIÓN
// ─────────────────────────────────────────

const esquemas = {

  // ── 1. Personal Administrativo ─────────
  Personal_Administrativo: {
    $jsonSchema: {
      bsonType: "object",
      required: ["nombre", "apellido", "rol", "nivel_acceso", "numero_empleado", "email", "activo"],
      additionalProperties: true,
      properties: {
        _id: { bsonType: "objectId" },
        nombre: {
          bsonType: "string",
          minLength: 2,
          description: "Nombre del empleado — requerido, mínimo 2 caracteres",
        },
        apellido: {
          bsonType: "string",
          minLength: 2,
          description: "Apellido del empleado — requerido",
        },
        rol: {
          bsonType: "string",
          enum: [
            "Gerente General",
            "Encargada de Inventario",
            "Cajero",
            "Jefe de Piso",
            "Encargado de Logística",
          ],
          description: "Rol dentro del mercado — debe ser uno de los valores permitidos",
        },
        nivel_acceso: {
          bsonType: "int",
          minimum: 1,
          maximum: 5,
          description: "Nivel de acceso al sistema: 1 (básico) a 5 (total)",
        },
        numero_empleado: {
          bsonType: "string",
          pattern: "^EMP-\\d{3}$",
          description: "Formato: EMP-001",
        },
        email: {
          bsonType: "string",
          pattern: "^[a-zA-Z0-9._%+\\-]+@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,}$",
          description: "Correo electrónico válido",
        },
        telefono: { bsonType: "string" },
        turno: {
          bsonType: "string",
          enum: ["Matutino", "Vespertino", "Nocturno", "Completo"],
        },
        fecha_ingreso: { bsonType: ["date", "string"] },
        activo: { bsonType: "bool" },
        permisos: {
          bsonType: "array",
          items: { bsonType: "string" },
          description: "Lista de permisos asignados al empleado",
        },
        sucursal_asignada: { bsonType: "string" },
        salario: {
          bsonType: ["double", "int"],
          minimum: 0,
          description: "Salario mensual en pesos MXN",
        },
      },
    },
  },

  // ── 2. Proveedores ────────────────────
  Proveedores: {
    $jsonSchema: {
      bsonType: "object",
      required: ["nombre_empresa", "nombre_contacto", "email", "categoria_principal", "activo"],
      additionalProperties: true,
      properties: {
        _id: { bsonType: "objectId" },
        nombre_empresa: {
          bsonType: "string",
          minLength: 2,
          description: "Razón social del proveedor — requerido, único",
        },
        nombre_contacto: { bsonType: "string" },
        telefono: { bsonType: "string" },
        email: {
          bsonType: "string",
          pattern: "^[a-zA-Z0-9._%+\\-]+@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,}$",
        },
        direccion: {
          bsonType: "object",
          properties: {
            calle:   { bsonType: "string" },
            numero:  { bsonType: "string" },
            colonia: { bsonType: "string" },
            ciudad:  { bsonType: "string" },
            estado:  { bsonType: "string" },
            cp:      { bsonType: "string", pattern: "^\\d{5}$" },
          },
        },
        categoria_principal: {
          bsonType: "string",
          enum: ["Lácteos", "Carnes", "Panadería", "Frutas y Verduras", "Snacks y Bebidas", "Refrigerados", "Otros"],
        },
        productos_suministrados: {
          bsonType: "array",
          items: { bsonType: "string" },
        },
        condiciones_pago: { bsonType: "string" },
        frecuencia_entrega: { bsonType: "string" },
        calificacion: {
          bsonType: ["double", "int"],
          minimum: 0,
          maximum: 5,
          description: "Calificación del proveedor de 0 a 5",
        },
        activo: { bsonType: "bool" },
        contrato_vigente_hasta: { bsonType: ["date", "string"] },
      },
    },
  },

  // ── 3. Gestión de Productos ───────────
  Gestion_Productos: {
    $jsonSchema: {
      bsonType: "object",
      required: [
        "codigo_barras", "nombre", "categoria", "precio_compra",
        "precio_venta", "stock_actual", "stock_minimo",
        "fecha_caducidad", "producto_vencido",
      ],
      additionalProperties: true,
      properties: {
        _id: { bsonType: "objectId" },
        codigo_barras: {
          bsonType: "string",
          minLength: 8,
          maxLength: 20,
          description: "Código de barras único del producto",
        },
        nombre: {
          bsonType: "string",
          minLength: 2,
          maxLength: 120,
        },
        descripcion: { bsonType: "string" },
        categoria: {
          bsonType: "string",
          enum: ["Lácteos", "Carnes", "Panadería", "Frutas y Verduras", "Snacks", "Refrigerados", "Bebidas", "Otros"],
        },
        subcategoria: { bsonType: "string" },
        marca: { bsonType: "string" },
        proveedor_id: { bsonType: ["objectId", "string"] },
        precio_compra: {
          bsonType: ["double", "int"],
          minimum: 0,
          description: "Precio de compra en MXN — debe ser ≥ 0",
        },
        precio_venta: {
          bsonType: ["double", "int"],
          minimum: 0,
          description: "Precio de venta en tienda en MXN",
        },
        precio_web: {
          bsonType: ["double", "int"],
          minimum: 0,
        },
        impuesto: {
          bsonType: ["double", "int"],
          minimum: 0,
          maximum: 100,
        },
        unidad_medida: { bsonType: "string" },
        contenido_neto: { bsonType: "string" },
        stock_actual: {
          bsonType: "int",
          minimum: 0,
          description: "Stock disponible — no puede ser negativo",
        },
        stock_minimo: {
          bsonType: "int",
          minimum: 0,
        },
        stock_maximo: {
          bsonType: "int",
          minimum: 0,
        },
        ubicacion_almacen: { bsonType: "string" },
        fecha_ingreso: { bsonType: ["date", "string"] },
        fecha_caducidad: { bsonType: ["date", "string"] },
        dias_para_caducar: { bsonType: ["int", "double"] },
        alerta_caducidad: { bsonType: "bool" },
        producto_vencido: { bsonType: "bool" },
        imagen_url: { bsonType: "string" },
        disponible_web: { bsonType: "bool" },
        disponible_tienda: { bsonType: "bool" },
        requiere_refrigeracion: { bsonType: "bool" },
        tags: {
          bsonType: "array",
          items: { bsonType: "string" },
        },
        historial_precios: {
          bsonType: "array",
          items: {
            bsonType: "object",
            required: ["precio", "fecha"],
            properties: {
              precio: { bsonType: ["double", "int"], minimum: 0 },
              fecha:  { bsonType: ["date", "string"] },
            },
          },
        },
      },
    },
  },

  // ── 4. Usuarios / Clientes ────────────
  Usuarios: {
    $jsonSchema: {
      bsonType: "object",
      required: ["numero_cliente", "nombre", "apellido", "email", "activo"],
      additionalProperties: true,
      properties: {
        _id: { bsonType: "objectId" },
        numero_cliente: {
          bsonType: "string",
          pattern: "^CLI-\\d{5}$",
          description: "Formato: CLI-00001",
        },
        nombre: { bsonType: "string", minLength: 2 },
        apellido: { bsonType: "string", minLength: 2 },
        email: {
          bsonType: "string",
          pattern: "^[a-zA-Z0-9._%+\\-]+@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,}$",
        },
        telefono: { bsonType: "string" },
        fecha_registro: { bsonType: ["date", "string"] },
        activo: { bsonType: "bool" },
        tipo_cliente: {
          bsonType: "string",
          enum: ["Regular", "Frecuente", "VIP", "Mayorista"],
        },
        puntos_lealtad: {
          bsonType: ["int", "double"],
          minimum: 0,
        },
        direccion_principal: {
          bsonType: "object",
          properties: {
            calle:             { bsonType: "string" },
            numero_exterior:   { bsonType: "string" },
            numero_interior:   { bsonType: "string" },
            colonia:           { bsonType: "string" },
            alcaldia:          { bsonType: "string" },
            ciudad:            { bsonType: "string" },
            estado:            { bsonType: "string" },
            cp:                { bsonType: "string", pattern: "^\\d{5}$" },
            referencias:       { bsonType: "string" },
          },
        },
        metodo_pago_preferido: { bsonType: "string" },
        historial_compras: {
          bsonType: "array",
          items: {
            bsonType: "object",
            required: ["pedido_id", "fecha", "total"],
            properties: {
              pedido_id:         { bsonType: "string" },
              fecha:             { bsonType: ["date", "string"] },
              total:             { bsonType: ["double", "int"], minimum: 0 },
              estatus_pedido:    { bsonType: "string" },
              calificacion_compra: { bsonType: ["int", "null"] },
            },
          },
        },
      },
    },
  },

  // ── 5. Ventas ─────────────────────────
  Ventas: {
    $jsonSchema: {
      bsonType: "object",
      required: ["folio", "fecha", "tipo", "canal", "total", "metodo_pago", "estatus"],
      additionalProperties: true,
      properties: {
        _id: { bsonType: "objectId" },
        folio: {
          bsonType: "string",
          pattern: "^(VTA|GTO)-\\d{4}-\\d{5}$",
          description: "Formato: VTA-2025-00001 o GTO-2025-00001",
        },
        fecha: { bsonType: ["date", "string"] },
        tipo: {
          bsonType: "string",
          enum: ["Ingreso", "Gasto"],
          description: "Tipo de movimiento financiero",
        },
        canal: {
          bsonType: "string",
          enum: ["Presencial", "En línea", "Aplicación móvil", "Teléfono", "Administrativo"],
        },
        cliente_id: { bsonType: ["objectId", "string", "null"] },
        cajero_id:  { bsonType: ["objectId", "string", "null"] },
        subtotal:   { bsonType: ["double", "int"], minimum: 0 },
        descuentos: { bsonType: ["double", "int"], minimum: 0 },
        impuestos:  { bsonType: ["double", "int"], minimum: 0 },
        costo_envio: { bsonType: ["double", "int"], minimum: 0 },
        total: {
          bsonType: ["double", "int"],
          minimum: 0,
          description: "Total del movimiento en MXN — debe ser ≥ 0",
        },
        metodo_pago: {
          bsonType: "string",
          enum: [
            "Efectivo", "Tarjeta de débito", "Tarjeta de crédito",
            "Transferencia", "OXXO Pay", "PayPal", "Otro",
          ],
        },
        estatus: {
          bsonType: "string",
          enum: ["Pendiente", "En proceso", "Pagado", "Cancelado", "Completado"],
        },
        notas: { bsonType: "string" },
      },
    },
  },

  // ── 6. Entregas ───────────────────────
  Entregas: {
    $jsonSchema: {
      bsonType: "object",
      required: ["folio_entrega", "pedido_id", "cliente_id", "tipo_envio", "costo_envio", "estatus", "fecha_pedido"],
      additionalProperties: true,
      properties: {
        _id: { bsonType: "objectId" },
        folio_entrega: {
          bsonType: "string",
          pattern: "^ENT-\\d{4}-\\d{5}$",
          description: "Formato: ENT-2025-00001",
        },
        pedido_id: { bsonType: "string" },
        cliente_id: { bsonType: ["objectId", "string"] },
        repartidor: {
          bsonType: "object",
          properties: {
            nombre:   { bsonType: "string" },
            telefono: { bsonType: "string" },
            vehiculo: { bsonType: "string" },
            placas:   { bsonType: "string" },
          },
        },
        tipo_envio: {
          bsonType: "string",
          enum: ["Express", "Estándar", "Programado", "Recolección en tienda"],
        },
        costo_envio: {
          bsonType: ["double", "int"],
          minimum: 0,
        },
        direccion_entrega: {
          bsonType: "object",
          properties: {
            calle:           { bsonType: "string" },
            numero_exterior: { bsonType: "string" },
            numero_interior: { bsonType: "string" },
            colonia:         { bsonType: "string" },
            alcaldia:        { bsonType: "string" },
            ciudad:          { bsonType: "string" },
            cp:              { bsonType: "string" },
          },
        },
        fecha_pedido:            { bsonType: ["date", "string"] },
        fecha_estimada_entrega:  { bsonType: ["date", "string"] },
        fecha_entrega_real:      { bsonType: ["date", "string", "null"] },
        estatus: {
          bsonType: "string",
          enum: ["Pendiente", "Preparando", "En camino", "Entregado", "Cancelado", "No entregado"],
        },
        tiempo_entrega_minutos: { bsonType: ["int", "double", "null"] },
        calificacion_entrega:   { bsonType: ["int", "double", "null"] },
        comentario_cliente:     { bsonType: ["string", "null"] },
        evidencia_foto_url:     { bsonType: ["string", "null"] },
      },
    },
  },

  // ── 7. Configuración Web ──────────────
  Configuracion_Web: {
    $jsonSchema: {
      bsonType: "object",
      required: ["nombre_sitio", "dominio", "activo"],
      additionalProperties: true,
      properties: {
        _id: { bsonType: "objectId" },
        nombre_sitio: { bsonType: "string" },
        dominio: {
          bsonType: "string",
          pattern: "^https?://",
          description: "URL del sitio con protocolo http/https",
        },
        logo_url: { bsonType: "string" },
        colores_marca: {
          bsonType: "object",
          properties: {
            primario:   { bsonType: "string", pattern: "^#[0-9A-Fa-f]{6}$" },
            secundario: { bsonType: "string", pattern: "^#[0-9A-Fa-f]{6}$" },
            acento:     { bsonType: "string", pattern: "^#[0-9A-Fa-f]{6}$" },
          },
        },
        redes_sociales: {
          bsonType: "object",
          properties: {
            facebook:  { bsonType: "string" },
            instagram: { bsonType: "string" },
            whatsapp:  { bsonType: "string" },
          },
        },
        costos_web: {
          bsonType: "object",
          properties: {
            hosting_mensual:                  { bsonType: ["double", "int"], minimum: 0 },
            dominio_anual:                    { bsonType: ["double", "int"], minimum: 0 },
            mantenimiento_mensual:            { bsonType: ["double", "int"], minimum: 0 },
            pasarela_pago_comision_porcentaje:{ bsonType: ["double", "int"], minimum: 0, maximum: 100 },
            total_mensual_estimado:           { bsonType: ["double", "int"], minimum: 0 },
          },
        },
        envios_config: {
          bsonType: "object",
          properties: {
            costo_express:     { bsonType: ["double", "int"], minimum: 0 },
            costo_estandar:    { bsonType: ["double", "int"], minimum: 0 },
            costo_gratis_desde:{ bsonType: ["double", "int"], minimum: 0 },
          },
        },
        activo: { bsonType: "bool" },
        ultima_actualizacion: { bsonType: ["date", "string"] },
      },
    },
  },
};

// ─────────────────────────────────────────
//  FUNCIÓN PRINCIPAL — Aplicar esquemas
// ─────────────────────────────────────────
async function aplicarEsquemas() {
  const client = new MongoClient(MONGO_URI);

  try {
    await client.connect();
    console.log("\n📋  MERCADO CENTRAL — Aplicación de Esquemas ($jsonSchema)");
    console.log("=".repeat(60));

    const db = client.db(DB_NAME);
    const existentes = await db.listCollections().toArray().then((c) => c.map((x) => x.name));

    for (const [coleccion, validador] of Object.entries(esquemas)) {
      if (!existentes.includes(coleccion)) {
        // Crear con esquema si no existe
        await db.createCollection(coleccion, {
          validator: validador,
          validationLevel: "moderate",   // Valida inserts y updates
          validationAction: "warn",      // 'warn' para no bloquear datos históricos
        });
        console.log(`✅  [CREADA + ESQUEMA] ${coleccion}`);
      } else {
        // Aplicar esquema a colección existente
        await db.command({
          collMod: coleccion,
          validator: validador,
          validationLevel: "moderate",
          validationAction: "warn",
        });
        console.log(`✅  [ESQUEMA APLICADO] ${coleccion}`);
      }
    }

    // ─────────────────────────────────────
    //  MOSTRAR RESUMEN DE VALIDADORES
    // ─────────────────────────────────────
    console.log("\n" + "=".repeat(60));
    console.log("🔍  RESUMEN DE ESQUEMAS APLICADOS\n");

    for (const nombre of Object.keys(esquemas)) {
      const info = await db.listCollections({ name: nombre }).next();
      const nivel = info?.options?.validationLevel  ?? "—";
      const accion= info?.options?.validationAction ?? "—";
      console.log(`   📂 ${nombre.padEnd(30)} | nivel: ${nivel} | acción: ${accion}`);
    }

    console.log("\n" + "=".repeat(60));
    console.log("ℹ️   validationLevel  = 'moderate' → valida docs nuevos y modificados");
    console.log("ℹ️   validationAction = 'warn'     → registra error pero NO rechaza doc");
    console.log("     (cambiar a 'error' en producción para rechazar docs inválidos)\n");
    console.log("🎉  Esquemas aplicados correctamente.\n");

  } catch (error) {
    console.error("❌  Error:", error.message);
    process.exit(1);
  } finally {
    await client.close();
    console.log("🔌  Conexión cerrada.\n");
  }
}

aplicarEsquemas();
