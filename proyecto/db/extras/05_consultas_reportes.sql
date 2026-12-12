-- ============================================================
--  Consultas útiles para reportes o para una exposición. Solo leen.
--  phpMyAdmin: selecciona la base mercado_central y usa la pestaña SQL.
-- ============================================================

-- 1. Productos vencidos o por caducar en los próximos 10 días
SELECT nombre, categoria, stock_actual, fecha_caducidad, DATEDIFF(fecha_caducidad, CURDATE()) AS dias_restantes
  FROM productos WHERE fecha_caducidad <= CURDATE() + INTERVAL 10 DAY ORDER BY fecha_caducidad;

-- 2. Productos con stock bajo y a quién pedirlos
SELECT p.nombre, p.stock_actual, p.stock_minimo, v.nombre_empresa AS proveedor, v.telefono
  FROM productos p LEFT JOIN proveedores v ON v.id = p.proveedor_id
 WHERE p.stock_actual <= p.stock_minimo;

-- 3. Valor del inventario y margen por categoría
SELECT categoria, COUNT(*) AS productos, SUM(stock_actual * precio_compra) AS costo_inventario,
       SUM(stock_actual * precio_venta) AS valor_venta,
       ROUND(100 * (SUM(stock_actual * precio_venta) - SUM(stock_actual * precio_compra)) / NULLIF(SUM(stock_actual * precio_venta), 0), 1) AS margen_pct
  FROM productos GROUP BY categoria ORDER BY valor_venta DESC;

-- 4. Ingresos, gastos y balance por mes
SELECT DATE_FORMAT(fecha, '%Y-%m') AS mes, SUM(IF(tipo = 'Ingreso', total, 0)) AS ingresos,
       SUM(IF(tipo = 'Gasto', total, 0)) AS gastos, SUM(IF(tipo = 'Ingreso', total, -total)) AS balance
  FROM ventas GROUP BY mes ORDER BY mes;

-- 5. Mejores clientes
SELECT c.numero_cliente, CONCAT(c.nombre, ' ', c.apellido) AS cliente, COUNT(v.id) AS compras,
       COALESCE(SUM(v.total), 0) AS total_gastado, c.puntos_lealtad
  FROM clientes c LEFT JOIN ventas v ON v.cliente_id = c.id AND v.tipo = 'Ingreso'
 GROUP BY c.id, c.numero_cliente, c.nombre, c.apellido, c.puntos_lealtad ORDER BY total_gastado DESC;

-- 6. Entregas por estatus y tiempo promedio
SELECT estatus, COUNT(*) AS entregas, ROUND(AVG(tiempo_entrega_minutos)) AS minutos_promedio
  FROM entregas GROUP BY estatus;
