-- ============================================================
--  Comprobar que la base quedó bien instalada (npm run db:verificar)
--  Solo lee: no modifica nada. Todas las filas deben decir OK.
-- ============================================================
SELECT '1. Tablas (9)' AS prueba, COUNT(*) AS encontrado, IF(COUNT(*) = 9, 'OK', 'FALTA') AS resultado
  FROM information_schema.tables
 WHERE table_schema = DATABASE()
   AND table_name IN ('usuarios_sistema','entregas','ventas','productos','proveedores','clientes','personal','configuracion_web','schema_migrations')
UNION ALL
SELECT '2. Llaves foráneas (5)', COUNT(*), IF(COUNT(*) = 5, 'OK', 'FALTA')
  FROM information_schema.referential_constraints WHERE constraint_schema = DATABASE()
UNION ALL SELECT '3. Migraciones aplicadas', COUNT(*), IF(COUNT(*) >= 1, 'OK', 'FALTA') FROM schema_migrations
UNION ALL SELECT '4. Cuentas superadmin', COUNT(*), IF(COUNT(*) >= 1, 'OK', 'FALTA') FROM usuarios_sistema WHERE rol = 'superadmin'
UNION ALL SELECT '5. Productos', COUNT(*), IF(COUNT(*) > 0, 'OK', 'FALTA') FROM productos
UNION ALL SELECT '6. Productos visibles en la tienda', COUNT(*), IF(COUNT(*) > 0, 'OK', 'Ejecuta 03_renovar_caducidades.sql')
            FROM productos WHERE disponible_web = 1 AND stock_actual > 0 AND fecha_caducidad >= CURDATE()
UNION ALL SELECT '7. Configuración web', COUNT(*), IF(COUNT(*) = 1, 'OK', 'REVISAR') FROM configuracion_web;
