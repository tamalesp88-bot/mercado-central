-- ============================================================
--  MERCADO CENTRAL — INSTALACIÓN COMPLETA EN UN SOLO ARCHIVO
--  Crea la base, las tablas, los datos de ejemplo y las migraciones.
--  phpMyAdmin: pestaña Importar (sin elegir base) → este archivo.
--  ⚠ Si la base ya existe, BORRA sus tablas y las vuelve a crear.
--  Generado con: npm run build:sql
-- ============================================================
CREATE DATABASE IF NOT EXISTS mercado_central CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mercado_central;

-- ============================================================
--  MERCADO CENTRAL — Esquema MySQL / MariaDB (XAMPP)
--  Importar en phpMyAdmin o ejecutar:  npm run seed
-- ============================================================
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS schema_migrations, usuarios_sistema, entregas, ventas, productos, proveedores, clientes, personal, configuracion_web;

CREATE TABLE personal (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  numero_empleado   VARCHAR(20)  NOT NULL UNIQUE,
  nombre            VARCHAR(100) NOT NULL,
  apellido          VARCHAR(100) NOT NULL,
  rol               VARCHAR(60)  NOT NULL,
  nivel_acceso      TINYINT      NOT NULL DEFAULT 1,
  email             VARCHAR(150) NOT NULL,
  telefono          VARCHAR(40),
  turno             VARCHAR(30),
  fecha_ingreso     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  activo            TINYINT(1)   NOT NULL DEFAULT 1,
  permisos          JSON,
  sucursal_asignada VARCHAR(60)  DEFAULT 'Principal',
  salario           DECIMAL(12,2) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE proveedores (
  id                      INT AUTO_INCREMENT PRIMARY KEY,
  nombre_empresa          VARCHAR(150) NOT NULL,
  nombre_contacto         VARCHAR(120) NOT NULL,
  telefono                VARCHAR(40),
  email                   VARCHAR(150) NOT NULL,
  ciudad                  VARCHAR(80),
  direccion               JSON,
  categoria_principal     VARCHAR(60),
  productos_suministrados JSON,
  condiciones_pago        VARCHAR(80),
  frecuencia_entrega      VARCHAR(60),
  calificacion            DECIMAL(3,1) NOT NULL DEFAULT 5.0,
  activo                  TINYINT(1)   NOT NULL DEFAULT 1,
  contrato_vigente_hasta  DATE,
  fecha_alta              DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE productos (
  id                      INT AUTO_INCREMENT PRIMARY KEY,
  codigo_barras           VARCHAR(40)  NOT NULL UNIQUE,
  nombre                  VARCHAR(150) NOT NULL,
  descripcion             TEXT,
  categoria               VARCHAR(60)  NOT NULL,
  subcategoria            VARCHAR(60),
  marca                   VARCHAR(80),
  proveedor_id            INT NULL,
  precio_compra           DECIMAL(10,2) NOT NULL DEFAULT 0,
  precio_venta            DECIMAL(10,2) NOT NULL DEFAULT 0,
  precio_web              DECIMAL(10,2) NOT NULL DEFAULT 0,
  impuesto                DECIMAL(5,2)  NOT NULL DEFAULT 0,
  unidad_medida           VARCHAR(30),
  contenido_neto          VARCHAR(40),
  stock_actual            INT NOT NULL DEFAULT 0,
  stock_minimo            INT NOT NULL DEFAULT 0,
  stock_maximo            INT NOT NULL DEFAULT 0,
  ubicacion_almacen       VARCHAR(60),
  fecha_ingreso           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_caducidad         DATE NOT NULL,
  imagen_url              VARCHAR(255),
  disponible_web          TINYINT(1) NOT NULL DEFAULT 1,
  disponible_tienda       TINYINT(1) NOT NULL DEFAULT 1,
  requiere_refrigeracion  TINYINT(1) NOT NULL DEFAULT 0,
  tags                    JSON,
  historial_precios       JSON,
  accion_producto_vencido TEXT,
  INDEX idx_categoria (categoria),
  INDEX idx_caducidad (fecha_caducidad),
  INDEX idx_nombre (nombre),
  CONSTRAINT fk_prod_proveedor FOREIGN KEY (proveedor_id) REFERENCES proveedores(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE clientes (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  numero_cliente        VARCHAR(20)  NOT NULL UNIQUE,
  nombre                VARCHAR(100) NOT NULL,
  apellido              VARCHAR(100) NOT NULL,
  email                 VARCHAR(150) NOT NULL,
  telefono              VARCHAR(40),
  fecha_registro        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  activo                TINYINT(1) NOT NULL DEFAULT 1,
  tipo_cliente          VARCHAR(30) NOT NULL DEFAULT 'Regular',
  puntos_lealtad        INT NOT NULL DEFAULT 0,
  direccion_principal   JSON,
  metodo_pago_preferido VARCHAR(40),
  historial_compras     JSON
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ventas (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  folio       VARCHAR(30) NOT NULL UNIQUE,
  fecha       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  tipo        ENUM('Ingreso','Gasto') NOT NULL DEFAULT 'Ingreso',
  canal       VARCHAR(30),
  cliente_id  INT NULL,
  cajero_id   INT NULL,
  subtotal    DECIMAL(12,2) NOT NULL DEFAULT 0,
  descuentos  DECIMAL(12,2) NOT NULL DEFAULT 0,
  impuestos   DECIMAL(12,2) NOT NULL DEFAULT 0,
  costo_envio DECIMAL(10,2) NOT NULL DEFAULT 0,
  total       DECIMAL(12,2) NOT NULL DEFAULT 0,
  metodo_pago VARCHAR(40),
  estatus     VARCHAR(30),
  notas       TEXT,
  concepto    VARCHAR(200),
  INDEX idx_fecha (fecha),
  INDEX idx_tipo (tipo),
  CONSTRAINT fk_venta_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL,
  CONSTRAINT fk_venta_cajero  FOREIGN KEY (cajero_id)  REFERENCES personal(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE entregas (
  id                     INT AUTO_INCREMENT PRIMARY KEY,
  folio_entrega          VARCHAR(30) NOT NULL UNIQUE,
  pedido_id              VARCHAR(30),
  cliente_id             INT NULL,
  repartidor             JSON,
  tipo_envio             VARCHAR(40),
  costo_envio            DECIMAL(10,2) NOT NULL DEFAULT 0,
  direccion_entrega      JSON,
  fecha_pedido           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_estimada_entrega DATETIME,
  fecha_entrega_real     DATETIME,
  estatus                VARCHAR(30) NOT NULL DEFAULT 'En camino',
  tiempo_entrega_minutos INT,
  calificacion_entrega   TINYINT,
  comentario_cliente     TEXT,
  evidencia_foto_url     VARCHAR(255),
  INDEX idx_estatus (estatus),
  CONSTRAINT fk_entrega_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE configuracion_web (
  id                   INT AUTO_INCREMENT PRIMARY KEY,
  nombre_sitio         VARCHAR(120),
  dominio              VARCHAR(120),
  logo_url             VARCHAR(255),
  colores_marca        JSON,
  redes_sociales       JSON,
  costos_web           JSON,
  envios_config        JSON,
  activo               TINYINT(1) NOT NULL DEFAULT 1,
  ultima_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Cuentas de acceso. La contraseña se guarda en texto plano solo en este
-- archivo semilla: el servidor la convierte a hash (scrypt) en el primer login.
CREATE TABLE usuarios_sistema (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  usuario        VARCHAR(100) NOT NULL UNIQUE,
  password       VARCHAR(255) NOT NULL,
  rol            ENUM('admin','empleado','cliente') NOT NULL,
  nombre_display VARCHAR(100) NOT NULL,
  cargo          VARCHAR(80),
  cliente_id     INT NULL,
  CONSTRAINT fk_us_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
--  MERCADO CENTRAL — Datos iniciales (generado desde mercado_central_db.json)
-- ============================================================
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- personal
INSERT INTO personal (id, numero_empleado, nombre, apellido, rol, nivel_acceso, email, telefono, turno, fecha_ingreso, activo, permisos, sucursal_asignada, salario) VALUES
  (1, 'EMP-001', 'Carlos Mendoza', 'Ríos', 'Gerente General', 5, 'c.mendoza@mercadocentral.mx', '+52 55 1234 5678', 'Completo', '2019-03-15', 1, '["inventario","caja","reportes","usuarios","proveedores","configuracion"]', 'Principal', 28000.00),
  (2, 'EMP-002', 'Ana Lucía', 'Torres Vega', 'Encargada de Inventario', 3, 'a.torres@mercadocentral.mx', '+52 55 2345 6789', 'Matutino', '2021-06-01', 1, '["inventario","proveedores","reportes_inventario"]', 'Principal', 14500.00),
  (3, 'EMP-003', 'Miguel Ángel', 'Sánchez Ruiz', 'Cajero', 1, 'm.sanchez@mercadocentral.mx', '+52 55 3456 7890', 'Vespertino', '2022-09-10', 1, '["caja","ventas"]', 'Principal', 9800.00),
  (4, 'EMP-004', 'Patricia', 'Gómez Luna', 'Jefe de Piso', 2, 'p.gomez@mercadocentral.mx', '+52 55 4567 8901', 'Matutino', '2020-01-20', 1, '["inventario","ventas","reportes_piso"]', 'Principal', 12000.00),
  (5, 'EMP-005', 'Roberto', 'Flores Díaz', 'Encargado de Logística', 3, 'r.flores@mercadocentral.mx', '+52 55 5678 9012', 'Completo', '2021-11-05', 1, '["entregas","inventario","reportes_logistica"]', 'Principal', 13500.00);

-- proveedores
INSERT INTO proveedores (id, nombre_empresa, nombre_contacto, telefono, email, ciudad, direccion, categoria_principal, productos_suministrados, condiciones_pago, frecuencia_entrega, calificacion, activo, contrato_vigente_hasta) VALUES
  (1, 'Grupo Lala S.A. de C.V.', 'Héctor Ramírez', '+52 800 505 2522', 'ventas@lala.com.mx', 'Monterrey', '{"calle":"Blvd. Díaz Ordaz","numero":"1000","colonia":"Escobedo","ciudad":"Monterrey","estado":"Nuevo León","cp":"66050"}', 'Lácteos', '["Leche entera Lala 1L","Yogur natural Lala","Crema Lala 200ml","Mantequilla Lala 90g"]', '30 días crédito', 'Semanal', 4.8, 1, '2026-12-31'),
  (2, 'Carnes del Centro S.A.', 'Jorge Villanueva', '+52 55 7890 1234', 'pedidos@carnasdelcentro.mx', 'Ciudad de México', '{"calle":"Calle Matadero","numero":"45","colonia":"Industrial Vallejo","ciudad":"Ciudad de México","estado":"CDMX","cp":"07700"}', 'Carnes', '["Res molida","Pechuga de pollo","Costilla de cerdo","Filete de res"]', '15 días crédito', 'Tres veces por semana', 4.5, 1, '2026-06-30'),
  (3, 'Bimbo S.A. de C.V.', 'Sandra López', '+52 800 216 2626', 'distribución@bimbo.com', 'Ciudad de México', '{"calle":"Mario Pani","numero":"100","colonia":"Santa Fe","ciudad":"Ciudad de México","estado":"CDMX","cp":"05348"}', 'Panadería', '["Pan de caja blanco","Pan de caja integral","Bimbollos","Medias noches"]', 'Contado', 'Diaria', 4.9, 1, '2027-01-15'),
  (4, 'Verduras Frescas del Campo', 'Ernesto Huerta', '+52 55 6789 0123', 'ernesto@verdurasfrescas.mx', 'Ciudad de México', '{"calle":"Central de Abastos, Bodega 5","numero":"S/N","colonia":"Iztapalapa","ciudad":"Ciudad de México","estado":"CDMX","cp":"09040"}', 'Frutas y Verduras', '["Jitomate saladet","Cebolla blanca","Chile serrano","Manzana golden","Plátano tabasco","Aguacate hass"]', 'Contado', 'Diaria', 4.3, 1, '2025-12-31'),
  (5, 'PepsiCo México', 'Diana Castillo', '+52 800 737 7426', 'distribución@pepsico.mx', 'Ciudad de México', '{"calle":"Ejército Nacional","numero":"843-B","colonia":"Granada","ciudad":"Ciudad de México","estado":"CDMX","cp":"11520"}', 'Snacks y Bebidas', '["Sabritas Original 45g","Doritos Nachos 65g","Pepsi 600ml","Gatorade Tropical 600ml"]', '30 días crédito', 'Semanal', 4.7, 1, '2026-09-30');

-- productos
INSERT INTO productos (id, codigo_barras, nombre, descripcion, categoria, subcategoria, marca, proveedor_id, precio_compra, precio_venta, precio_web, impuesto, unidad_medida, contenido_neto, stock_actual, stock_minimo, stock_maximo, ubicacion_almacen, fecha_ingreso, fecha_caducidad, imagen_url, disponible_web, disponible_tienda, requiere_refrigeracion, tags, historial_precios, accion_producto_vencido) VALUES
  (1, '7501055300002', 'Leche Entera Lala 1L', 'Leche entera pasteurizada ultrafiltrada, caja de 1 litro.', 'Lácteos', 'Leche', 'Lala', 1, 18.50, 24.00, 24.00, 0.00, 'Litro', '1 L', 320, 50, 500, 'Refrigerados - Pasillo A - Estante 2', '2025-06-10', '2025-07-05', 'https://mercadocentral.mx/img/productos/leche-lala-1l.jpg', 1, 1, 1, '["lácteo","bebida","refrigerado","lala"]', '[{"precio":22.00,"fecha":"2024-01-01"},{"precio":23.50,"fecha":"2024-07-01"},{"precio":24.00,"fecha":"2025-01-01"}]', NULL),
  (2, '7501030400003', 'Pan de Caja Blanco Bimbo 680g', 'Pan de caja blanco Bimbo, bolsa de 24 rebanadas.', 'Panadería', 'Pan de caja', 'Bimbo', 3, 32.00, 45.50, 44.00, 0.00, 'Pieza', '680 g', 85, 20, 200, 'Panadería - Pasillo C - Estante 1', '2025-06-08', '2025-06-18', 'https://mercadocentral.mx/img/productos/pan-bimbo-blanco.jpg', 1, 1, 0, '["panadería","pan","bimbo","desayuno"]', '[{"precio":42.00,"fecha":"2024-01-01"},{"precio":44.00,"fecha":"2024-09-01"},{"precio":45.50,"fecha":"2025-03-01"}]', NULL),
  (3, '7500478000009', 'Pechuga de Pollo kg', 'Pechuga de pollo fresca, precio por kilogramo.', 'Carnes', 'Pollo', 'Carnes del Centro', 2, 58.00, 89.00, 88.00, 0.00, 'Kilogramo', '1 kg', 45, 10, 100, 'Carnicería - Refrigerador Central', '2025-06-11', '2025-06-13', 'https://mercadocentral.mx/img/productos/pechuga-pollo.jpg', 1, 1, 1, '["carne","pollo","proteína","refrigerado","fresco"]', '[{"precio":75.00,"fecha":"2024-01-01"},{"precio":82.00,"fecha":"2024-08-01"},{"precio":89.00,"fecha":"2025-01-01"}]', NULL),
  (4, '7501006500004', 'Yogur Natural Lala 1kg', 'Yogur natural sin azúcar agregada, recipiente de 1 kilogramo.', 'Lácteos', 'Yogur', 'Lala', 1, 38.00, 55.00, 53.00, 0.00, 'Kilogramo', '1 kg', 12, 15, 80, 'Refrigerados - Pasillo A - Estante 3', '2025-05-28', '2025-06-11', 'https://mercadocentral.mx/img/productos/yogur-lala-natural.jpg', 0, 0, 1, '["lácteo","yogur","refrigerado","lala","VENCIDO"]', '[{"precio":48.00,"fecha":"2024-01-01"},{"precio":52.00,"fecha":"2024-06-01"},{"precio":55.00,"fecha":"2025-01-01"}]', 'Retirar de anaquel - Contactar proveedor para devolución'),
  (5, '7501006600123', 'Jitomate Saladet kg', 'Jitomate saladet fresco seleccionado, precio por kilogramo.', 'Frutas y Verduras', 'Verduras', 'Campo Fresco', 4, 12.00, 22.00, 21.50, 0.00, 'Kilogramo', '1 kg', 75, 20, 200, 'Frutas y Verduras - Pasillo B', '2025-06-10', '2025-06-20', 'https://mercadocentral.mx/img/productos/jitomate.jpg', 1, 1, 0, '["verdura","jitomate","fresco","orgánico"]', '[{"precio":18.00,"fecha":"2024-01-01"},{"precio":20.00,"fecha":"2024-09-01"},{"precio":22.00,"fecha":"2025-01-01"}]', NULL),
  (6, '7501006700456', 'Sabritas Original 45g', 'Papas fritas Sabritas sabor original, bolsa individual.', 'Snacks', 'Papas fritas', 'Sabritas', 5, 9.00, 16.50, 15.00, 0.08, 'Pieza', '45 g', 540, 100, 1000, 'Snacks - Pasillo D - Estante 4', '2025-06-01', '2025-09-01', 'https://mercadocentral.mx/img/productos/sabritas-original.jpg', 1, 1, 0, '["snack","papas","sabritas","botana"]', '[{"precio":13.50,"fecha":"2024-01-01"},{"precio":15.00,"fecha":"2024-07-01"},{"precio":16.50,"fecha":"2025-02-01"}]', NULL);

-- clientes
INSERT INTO clientes (id, numero_cliente, nombre, apellido, email, telefono, fecha_registro, activo, tipo_cliente, puntos_lealtad, direccion_principal, metodo_pago_preferido, historial_compras) VALUES
  (1, 'CLI-00001', 'Sofía', 'Hernández Morales', 'sofia.hernandez@gmail.com', '+52 55 9876 5432', '2023-02-14', 1, 'Frecuente', 1250, '{"calle":"Av. Insurgentes Sur","numero_exterior":"1602","numero_interior":"4B","colonia":"Crédito Constructor","alcaldia":"Benito Juárez","ciudad":"Ciudad de México","estado":"CDMX","cp":"03940","referencias":"Edificio frente a la farmacia"}', 'Tarjeta de crédito', '[{"pedido_id":"PED-2025-00423","fecha":"2025-06-08","lugar_compra":"En línea","canal":"Página web oficial","total":387.50,"subtotal":370.00,"descuentos":15.00,"costo_envio":35.00,"tipo_envio":"Express","metodo_pago":"Tarjeta de crédito BBVA","estatus_pedido":"Entregado","calificacion_compra":5,"productos":[{"producto_id":1,"nombre":"Leche Entera Lala 1L","cantidad":4,"precio_unitario":24.00,"subtotal":96.00},{"producto_id":5,"nombre":"Jitomate Saladet kg","cantidad":2,"precio_unitario":22.00,"subtotal":44.00},{"producto_id":6,"nombre":"Sabritas Original 45g","cantidad":5,"precio_unitario":16.50,"subtotal":82.50}]},{"pedido_id":"PED-2025-00389","fecha":"2025-05-22","lugar_compra":"Presencial","canal":"Tienda física","total":256.00,"subtotal":256.00,"descuentos":0.00,"costo_envio":0.00,"tipo_envio":"N/A","metodo_pago":"Efectivo","estatus_pedido":"Completado","calificacion_compra":4,"productos":[{"producto_id":3,"nombre":"Pechuga de Pollo kg","cantidad":2,"precio_unitario":89.00,"subtotal":178.00},{"producto_id":2,"nombre":"Pan de Caja Blanco Bimbo","cantidad":2,"precio_unitario":45.50,"subtotal":91.00}]}]'),
  (2, 'CLI-00002', 'Fernando', 'Castro Jiménez', 'fcastro@hotmail.com', '+52 55 8765 4321', '2024-01-10', 1, 'Regular', 380, '{"calle":"Calle Moctezuma","numero_exterior":"210","colonia":"Doctores","alcaldia":"Cuauhtémoc","ciudad":"Ciudad de México","estado":"CDMX","cp":"06720","referencias":"Casa verde con portón negro"}', 'Efectivo', '[{"pedido_id":"PED-2025-00441","fecha":"2025-06-11","lugar_compra":"En línea","canal":"Aplicación móvil","total":145.00,"subtotal":123.00,"descuentos":0.00,"costo_envio":45.00,"tipo_envio":"Estándar","metodo_pago":"OXXO Pay","estatus_pedido":"En camino","calificacion_compra":null,"productos":[{"producto_id":1,"nombre":"Leche Entera Lala 1L","cantidad":2,"precio_unitario":24.00,"subtotal":48.00},{"producto_id":5,"nombre":"Jitomate Saladet kg","cantidad":1,"precio_unitario":22.00,"subtotal":22.00},{"producto_id":6,"nombre":"Sabritas Original 45g","cantidad":3,"precio_unitario":16.50,"subtotal":49.50}]}]');

-- ventas
INSERT INTO ventas (id, folio, fecha, tipo, canal, cliente_id, cajero_id, subtotal, descuentos, impuestos, costo_envio, total, metodo_pago, estatus, notas, concepto) VALUES
  (1, 'VTA-2025-00423', '2025-06-08 14:32:00', 'Ingreso', 'En línea', 1, NULL, 370.00, 15.00, 18.50, 35.00, 387.50, 'Tarjeta de crédito', 'Pagado', 'Cliente frecuente - descuento aplicado automáticamente', NULL),
  (2, 'VTA-2025-00389', '2025-05-22 10:15:00', 'Ingreso', 'Presencial', 1, 3, 256.00, 0.00, 0.00, 0.00, 256.00, 'Efectivo', 'Pagado', '', NULL),
  (3, 'GTO-2025-00056', '2025-06-01 09:00:00', 'Gasto', 'Administrativo', NULL, 1, 8500.00, 0.00, 1360.00, 0.00, 9860.00, 'Transferencia bancaria', 'Pagado', 'Renovación anual - se pagó el primer mes', 'Pago mensual hosting + dominio + mantenimiento página web oficial');

-- entregas
INSERT INTO entregas (id, folio_entrega, pedido_id, cliente_id, repartidor, tipo_envio, costo_envio, direccion_entrega, fecha_pedido, fecha_estimada_entrega, fecha_entrega_real, estatus, tiempo_entrega_minutos, calificacion_entrega, comentario_cliente, evidencia_foto_url) VALUES
  (1, 'ENT-2025-00423', 'PED-2025-00423', 1, '{"nombre":"Luis Pérez","telefono":"+52 55 1111 2222","vehiculo":"Moto","placas":"ABC-123"}', 'Express', 35.00, '{"calle":"Av. Insurgentes Sur","numero_exterior":"1602","numero_interior":"4B","colonia":"Crédito Constructor","alcaldia":"Benito Juárez","ciudad":"Ciudad de México","cp":"03940"}', '2025-06-08 14:32:00', '2025-06-08 15:30:00', '2025-06-08 15:22:00', 'Entregado', 50, 5, 'Llegó rápido y en perfectas condiciones', 'https://mercadocentral.mx/entregas/evidencias/ENT-2025-00423.jpg'),
  (2, 'ENT-2025-00441', 'PED-2025-00441', 2, '{"nombre":"Mario González","telefono":"+52 55 3333 4444","vehiculo":"Bicicleta eléctrica","placas":"N/A"}', 'Estándar', 45.00, '{"calle":"Calle Moctezuma","numero_exterior":"210","colonia":"Doctores","alcaldia":"Cuauhtémoc","ciudad":"Ciudad de México","cp":"06720"}', '2025-06-11 11:00:00', '2025-06-11 14:00:00', NULL, 'En camino', NULL, NULL, NULL, NULL);

-- configuracion_web
INSERT INTO configuracion_web (id, nombre_sitio, dominio, logo_url, colores_marca, redes_sociales, costos_web, envios_config, activo, ultima_actualizacion) VALUES
  (1, 'Mercado Central', 'https://www.mercadocentral.mx', 'https://mercadocentral.mx/assets/logo.png', '{"primario":"#1A6B3C","secundario":"#F4A623","acento":"#E63946"}', '{"facebook":"https://facebook.com/mercadocentral","instagram":"https://instagram.com/mercadocentral","whatsapp":"+52 55 0000 1111"}', '{"hosting_mensual":850.00,"dominio_anual":280.00,"mantenimiento_mensual":1500.00,"pasarela_pago_comision_porcentaje":3.5,"total_mensual_estimado":2653.33}', '{"costo_express":35.00,"costo_estandar":45.00,"costo_gratis_desde":500.00,"tiempo_express_minutos":60,"tiempo_estandar_horas":24,"zona_cobertura":"CDMX y Zona Metropolitana"}', 1, '2025-06-01');

-- usuarios_sistema (las contraseñas se convierten a hash en el primer inicio de sesión)
INSERT INTO usuarios_sistema (usuario, password, rol, nombre_display, cargo, cliente_id) VALUES
  ('Rafael Kalid Matus Valladares', 'KMV07', 'admin', 'Rafael Kalid', 'Administrador', NULL),
  ('Renata Yonatzin Molina Medina', 'NataBirria11', 'admin', 'Renata Yonatzin', 'Administradora', NULL),
  ('empleado', 'emp123', 'empleado', 'Carlos Mendoza', 'Encargado de Turno', NULL),
  ('Alma Delia prof', 'MongoDB', 'cliente', 'Alma Delia', 'Cliente', 1);
-- Las caducidades del JSON original corresponden al 12-jun-2025: se desplazan
-- a la fecha de importación para que las alertas sigan siendo realistas.
UPDATE productos
   SET fecha_caducidad = DATE_ADD(CURDATE(), INTERVAL DATEDIFF(fecha_caducidad, '2025-06-12') DAY);

SET FOREIGN_KEY_CHECKS = 1;

-- Migraciones (se registran para que el servidor no las repita)
CREATE TABLE IF NOT EXISTS schema_migrations (
  nombre      VARCHAR(120) PRIMARY KEY,
  aplicada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Rango superadmin, estado de cuenta, email y fecha de creación
ALTER TABLE usuarios_sistema MODIFY rol ENUM('superadmin','admin','empleado','cliente') NOT NULL;
ALTER TABLE usuarios_sistema
  ADD COLUMN email     VARCHAR(150) NULL,
  ADD COLUMN activo    TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;
UPDATE usuarios_sistema
   SET rol = 'superadmin',
       cargo = CASE usuario WHEN 'Renata Yonatzin Molina Medina' THEN 'Superadministradora' ELSE 'Superadministrador' END
 WHERE usuario IN ('Rafael Kalid Matus Valladares', 'Renata Yonatzin Molina Medina');
INSERT INTO schema_migrations (nombre) VALUES ('001_cuentas.sql');
