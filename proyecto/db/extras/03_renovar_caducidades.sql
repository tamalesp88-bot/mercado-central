-- ============================================================
--  Renovar caducidades de los productos VENCIDOS (npm run db:caducidades)
--  Los datos de ejemplo tienen fechas cortas (la pechuga dura 1 día).
--  Si instalaste hace días y la tienda del cliente se ve vacía, ejecuta
--  este archivo. No toca el yogur (id 4): es el ejemplo de producto vencido.
--  ⚠ Solo para datos de ejemplo, nunca para inventario real.
-- ============================================================
UPDATE productos
   SET fecha_caducidad = CURDATE() + INTERVAL (7 + MOD(id * 5, 30)) DAY
 WHERE fecha_caducidad < CURDATE() AND codigo_barras <> '7501006500004';

SELECT id, nombre, fecha_caducidad, DATEDIFF(fecha_caducidad, CURDATE()) AS dias FROM productos ORDER BY fecha_caducidad;
