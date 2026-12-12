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
