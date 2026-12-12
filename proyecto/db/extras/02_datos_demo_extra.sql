-- ============================================================
--  OPCIONAL · Más datos de ejemplo (npm run db:demo)
--  12 productos, 3 clientes, 8 movimientos y 3 entregas adicionales.
--  Se puede ejecutar varias veces: no duplica ni borra nada.
--  phpMyAdmin: selecciona primero la base mercado_central.
-- ============================================================
SET NAMES utf8mb4;

INSERT IGNORE INTO productos (codigo_barras, nombre, descripcion, categoria, subcategoria, marca, proveedor_id, precio_compra, precio_venta, precio_web, unidad_medida, contenido_neto, stock_actual, stock_minimo, stock_maximo, ubicacion_almacen, fecha_caducidad, requiere_refrigeracion, tags, historial_precios) VALUES
  ('DEMO-0001', 'Crema Ácida 200ml',        'Crema ácida de vaca.',            'Lácteos',           'Crema',       'Lala',   (SELECT id FROM proveedores WHERE id = 1), 14.00, 21.00, 20.00, 'Pieza',     '200 ml', 60, 15, 150, 'Refrigerados - Pasillo A', CURDATE() + INTERVAL 25 DAY,  1, '["lácteo","crema"]',    '[]'),
  ('DEMO-0002', 'Queso Panela 400g',        'Queso panela fresco.',            'Lácteos',           'Quesos',      'Lala',   (SELECT id FROM proveedores WHERE id = 1), 48.00, 72.00, 70.00, 'Pieza',     '400 g',  34, 10, 80,  'Refrigerados - Pasillo A', CURDATE() + INTERVAL 18 DAY,  1, '["lácteo","queso"]',    '[]'),
  ('DEMO-0003', 'Carne Molida de Res kg',   'Molida especial, por kilogramo.', 'Carnes',            'Res',         'Carnes del Centro', (SELECT id FROM proveedores WHERE id = 2), 115.00, 168.00, 165.00, 'Kilogramo', '1 kg', 28, 10, 60, 'Carnicería', CURDATE() + INTERVAL 5 DAY, 1, '["carne","res"]', '[]'),
  ('DEMO-0004', 'Chuleta de Cerdo kg',      'Chuleta natural, por kilogramo.', 'Carnes',            'Cerdo',       'Carnes del Centro', (SELECT id FROM proveedores WHERE id = 2), 82.00, 124.00, 122.00, 'Kilogramo', '1 kg', 22, 8, 50, 'Carnicería', CURDATE() + INTERVAL 12 DAY, 1, '["carne","cerdo"]', '[]'),
  ('DEMO-0005', 'Pan Integral 620g',        'Pan de caja integral.',           'Panadería',         'Pan de caja', 'Bimbo',  (SELECT id FROM proveedores WHERE id = 3), 36.00, 52.00, 50.00, 'Pieza',     '620 g',  48, 15, 120, 'Panadería - Pasillo C',    CURDATE() + INTERVAL 14 DAY,  0, '["pan","integral"]',    '[]'),
  ('DEMO-0006', 'Medias Noches 8 pzas',     'Pan para hot dog.',               'Panadería',         'Bollería',    'Bimbo',  (SELECT id FROM proveedores WHERE id = 3), 28.00, 41.00, 40.00, 'Paquete',   '8 pzas', 9,  12, 80,  'Panadería - Pasillo C',    CURDATE() + INTERVAL 16 DAY,  0, '["pan"]',               '[]'),
  ('DEMO-0007', 'Aguacate Hass kg',         'Aguacate de primera.',            'Frutas y Verduras', 'Frutas',      'Campo Fresco', (SELECT id FROM proveedores WHERE id = 4), 52.00, 79.00, 78.00, 'Kilogramo', '1 kg', 40, 12, 90, 'Frutas y Verduras - Pasillo B', CURDATE() + INTERVAL 7 DAY, 0, '["fruta"]', '[]'),
  ('DEMO-0008', 'Plátano Tabasco kg',       'Plátano por kilogramo.',          'Frutas y Verduras', 'Frutas',      'Campo Fresco', (SELECT id FROM proveedores WHERE id = 4), 13.00, 24.00, 23.00, 'Kilogramo', '1 kg', 85, 20, 160, 'Frutas y Verduras - Pasillo B', CURDATE() + INTERVAL 11 DAY, 0, '["fruta"]', '[]'),
  ('DEMO-0009', 'Doritos Nacho 65g',        'Totopos sabor queso.',            'Snacks',            'Totopos',     'Sabritas', (SELECT id FROM proveedores WHERE id = 5), 11.00, 19.00, 18.00, 'Pieza',   '65 g',   230, 50, 600, 'Snacks - Pasillo D',     CURDATE() + INTERVAL 90 DAY,  0, '["snack"]',             '[]'),
  ('DEMO-0010', 'Pepsi 600ml',              'Refresco de cola.',               'Bebidas',           'Refrescos',   'Pepsi',  (SELECT id FROM proveedores WHERE id = 5), 11.50, 18.00, 17.50, 'Pieza',     '600 ml', 310, 60, 800, 'Bebidas - Pasillo E',      CURDATE() + INTERVAL 160 DAY, 0, '["bebida","refresco"]', '[]'),
  ('DEMO-0011', 'Agua Natural 1.5L',        'Agua purificada.',                'Bebidas',           'Agua',        'Epura',  (SELECT id FROM proveedores WHERE id = 5), 8.00,  15.00, 14.00, 'Pieza',     '1.5 L',  190, 40, 500, 'Bebidas - Pasillo E',      CURDATE() + INTERVAL 300 DAY, 0, '["bebida","agua"]',     '[]'),
  ('DEMO-0012', 'Pizza Congelada Pepperoni','Pizza familiar congelada.',       'Refrigerados',      'Congelados',  'Genérico', NULL, 62.00, 99.00, 96.00, 'Pieza', '850 g', 18, 6, 40, 'Congeladores - Pasillo F', CURDATE() + INTERVAL 120 DAY, 1, '["congelado","pizza"]', '[]');

INSERT IGNORE INTO clientes (numero_cliente, nombre, apellido, email, telefono, tipo_cliente, puntos_lealtad, direccion_principal, metodo_pago_preferido, historial_compras) VALUES
  ('CLI-DEMO1', 'Lucía',  'Ramírez Soto', 'lucia.demo@example.com',  '+52 55 0000 0001', 'Frecuente', 420, '{"calle":"Av. Universidad","numero_exterior":"100","colonia":"Narvarte","ciudad":"Ciudad de México","cp":"03020"}', 'Tarjeta de débito', '[]'),
  ('CLI-DEMO2', 'Jorge',  'Medina Paz',   'jorge.demo@example.com',  '+52 55 0000 0002', 'Regular',   85,  '{"calle":"Calle Durango","numero_exterior":"55","colonia":"Roma Norte","ciudad":"Ciudad de México","cp":"06700"}', 'Efectivo', '[]'),
  ('CLI-DEMO3', 'Teresa', 'Olvera Cruz',  'teresa.demo@example.com', '+52 55 0000 0003', 'Regular',   0,   NULL, 'Transferencia', '[]');

INSERT IGNORE INTO ventas (folio, fecha, tipo, canal, cliente_id, subtotal, costo_envio, total, metodo_pago, estatus, concepto) VALUES
  ('VTA-DEMO-01', NOW() - INTERVAL 1 DAY, 'Ingreso', 'Presencial',     (SELECT id FROM clientes WHERE numero_cliente = 'CLI-DEMO1'), 640.00,  0.00,  640.00,  'Tarjeta de débito', 'Pagado', 'Venta de mostrador'),
  ('VTA-DEMO-02', NOW() - INTERVAL 2 DAY, 'Ingreso', 'En línea',       (SELECT id FROM clientes WHERE numero_cliente = 'CLI-DEMO2'), 310.00,  45.00, 355.00,  'Efectivo',          'Pagado', 'Pedido en línea'),
  ('VTA-DEMO-03', NOW() - INTERVAL 3 DAY, 'Ingreso', 'Presencial',     NULL, 1280.50, 0.00, 1280.50, 'Efectivo',          'Pagado', 'Corte de caja matutino'),
  ('VTA-DEMO-04', NOW() - INTERVAL 5 DAY, 'Ingreso', 'En línea',       (SELECT id FROM clientes WHERE numero_cliente = 'CLI-DEMO1'), 720.00, 0.00, 720.00, 'Transferencia', 'Pagado', 'Pedido en línea'),
  ('VTA-DEMO-05', NOW() - INTERVAL 8 DAY, 'Ingreso', 'Presencial',     NULL, 8450.00, 0.00, 8450.00, 'Tarjeta de crédito', 'Pagado', 'Venta mayoreo'),
  ('VTA-DEMO-06', NOW() - INTERVAL 6 HOUR, 'Ingreso', 'En línea',      (SELECT id FROM clientes WHERE numero_cliente = 'CLI-DEMO3'), 198.00, 35.00, 233.00, 'OXXO Pay', 'Pagado', 'Pedido en línea'),
  ('GTO-DEMO-01', NOW() - INTERVAL 4 DAY, 'Gasto',   'Operación',      NULL, 1850.00, 0.00, 1850.00, 'Transferencia', 'Pagado', 'Recibo de luz'),
  ('GTO-DEMO-02', NOW() - INTERVAL 9 DAY, 'Gasto',   'Operación',      NULL, 620.00,  0.00, 620.00,  'Efectivo',      'Pagado', 'Bolsas y empaques');

INSERT IGNORE INTO entregas (folio_entrega, pedido_id, cliente_id, repartidor, tipo_envio, costo_envio, direccion_entrega, fecha_pedido, fecha_estimada_entrega, fecha_entrega_real, estatus, tiempo_entrega_minutos, calificacion_entrega) VALUES
  ('ENT-DEMO-01', 'PED-DEMO-02', (SELECT id FROM clientes WHERE numero_cliente = 'CLI-DEMO2'), '{"nombre":"Luis Pérez","vehiculo":"Moto"}',      'Estándar', 45.00, '{"calle":"Calle Durango","numero_exterior":"55","colonia":"Roma Norte","cp":"06700"}',  NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 44 HOUR, NOW() - INTERVAL 45 HOUR, 'Entregado', 180, 5),
  ('ENT-DEMO-02', 'PED-DEMO-04', (SELECT id FROM clientes WHERE numero_cliente = 'CLI-DEMO1'), '{"nombre":"Mario González","vehiculo":"Bicicleta"}', 'Estándar', 0.00, '{"calle":"Av. Universidad","numero_exterior":"100","colonia":"Narvarte","cp":"03020"}', NOW() - INTERVAL 5 DAY, NOW() - INTERVAL 116 HOUR, NULL, 'Cancelado', NULL, NULL),
  ('ENT-DEMO-03', 'PED-DEMO-06', (SELECT id FROM clientes WHERE numero_cliente = 'CLI-DEMO3'), '{"nombre":"Por asignar"}', 'Express', 35.00, NULL, NOW() - INTERVAL 6 HOUR, NOW() - INTERVAL 5 HOUR, NULL, 'En camino', NULL, NULL);

SELECT (SELECT COUNT(*) FROM productos) AS productos, (SELECT COUNT(*) FROM clientes) AS clientes,
       (SELECT COUNT(*) FROM ventas) AS ventas, (SELECT COUNT(*) FROM entregas) AS entregas;
