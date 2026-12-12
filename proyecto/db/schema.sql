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
