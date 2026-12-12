-- ============================================================
--  OPCIONAL · Usuario de MySQL exclusivo para la aplicación
--  (en lugar de root). Ejecutar como root en la base LOCAL.
--  1. Cambia 'cambia_esta_clave' por una contraseña tuya.
--  2. Pon en .env:  DB_USER=mercado_app  y  DB_PASSWORD=<esa contraseña>
-- ============================================================
CREATE DATABASE IF NOT EXISTS mercado_central CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'mercado_app'@'localhost' IDENTIFIED BY 'cambia_esta_clave';
CREATE USER IF NOT EXISTS 'mercado_app'@'127.0.0.1' IDENTIFIED BY 'cambia_esta_clave';
GRANT ALL PRIVILEGES ON mercado_central.* TO 'mercado_app'@'localhost';
GRANT ALL PRIVILEGES ON mercado_central.* TO 'mercado_app'@'127.0.0.1';
FLUSH PRIVILEGES;
