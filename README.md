# Mercado Central — Sistema de Gestión v5

Panel de gestión para un mercado: inventario con alertas de caducidad, proveedores, clientes, personal, ventas, entregas y tienda en línea. **Express + MySQL** (XAMPP en local, cualquier MySQL en la nube al publicar en Render) con un frontend HTML/CSS/JS sin dependencias.

```
Navegador (public/: index.html · styles.css · app.js)
        ↕  fetch + token de sesión
Servidor Express (server.js · src/)
        ↕  mysql2 (pool de conexiones)
MySQL / MariaDB  (base: mercado_central)
```

## Documentación

- [Manual de instalación](docs/MANUAL_INSTALACION.md)
- [Manual de usuario](docs/MANUAL_USUARIO.md)
- [Pruebas de rendimiento](docs/PRUEBAS_RENDIMIENTO.md) (`npm run perf`)
- [Pruebas de seguridad](docs/PRUEBAS_SEGURIDAD.md) (`npm run security`)

## Cuentas de prueba

| Usuario | Contraseña | Rol |
|---|---|---|
| Rafael Kalid Matus Valladares | KMV07 | Superadmin |
| Renata Yonatzin Molina Medina | NataBirria11 | Superadmin |
| empleado | emp123 | Empleado |
| Alma Delia prof | MongoDB | Cliente |

**Rangos:** superadmin › admin › empleado › cliente. El superadmin tiene todo lo del admin más la sección **Cuentas**: crear cuentas, editar datos, cambiar el rango (admin, empleado o cliente), suspender, restablecer contraseñas y eliminar. No puede modificarse a sí mismo ni a otro superadmin. Cualquier persona puede registrarse como cliente desde «Crear cuenta», y todos pueden cambiar su contraseña desde el menú.

Los cambios de base de datos viven en `db/migrations/` y se aplican solos al arrancar el servidor.

Las contraseñas ya no viven en el JavaScript del navegador: están en la tabla `usuarios_sistema` y el servidor las convierte a hash (scrypt) en el primer inicio de sesión.

## 1. Correr en local con XAMPP

1. Abre el **XAMPP Control Panel** y pulsa **Start** en **MySQL**.
2. Instala Node.js 18 o superior (https://nodejs.org).
3. En la carpeta del proyecto:

```powershell
copy .env.example .env
npm install
npm run seed
npm start
```

4. Abre http://localhost:3000

`npm run seed` crea la base `mercado_central`, las tablas y los datos de ejemplo. **Borra y vuelve a crear las tablas**, así que úsalo solo para instalar o reiniciar la base.

**Alternativa con phpMyAdmin:** crea la base `mercado_central` (cotejamiento `utf8mb4_unicode_ci`) e importa `db/schema.sql` y luego `db/seed.sql`.

## 2. Publicar en Render

Render no ofrece MySQL administrado y el XAMPP de tu PC no es accesible desde internet, así que la base debe estar en un MySQL en la nube. Opciones con plan gratuito: **Aiven for MySQL**, **TiDB Cloud Serverless**, **Clever Cloud**, o **Railway**.

1. Crea la base MySQL en el proveedor y copia su URL de conexión (`mysql://usuario:contraseña@host:puerto/basededatos`).
2. Carga las tablas y los datos en esa base desde tu PC:

```powershell
$env:DATABASE_URL="mysql://usuario:contraseña@host:puerto/mercado_central"; $env:DB_SSL="true"; npm run seed
```

   (o importa `db/schema.sql` y `db/seed.sql` con MySQL Workbench / el panel del proveedor).
3. Sube el proyecto a GitHub (el `.gitignore` ya excluye `node_modules` y `.env`).
4. En Render: **New → Blueprint** y elige el repositorio. `render.yaml` configura el servicio solo.
5. Cuando lo pida, pega tu `DATABASE_URL`. `SESSION_SECRET` se genera automáticamente.

La conexión va cifrada con SSL. Proveedores como Aiven firman con su propia CA, así que por defecto no se valida el certificado; si tu proveedor usa una CA pública y quieres validarla, agrega `DB_SSL_STRICT=true`.

6. **Cambia las contraseñas de prueba en producción** (son públicas en este README):

```powershell
$env:DATABASE_URL="mysql://..."; node scripts/set-passwords.js
```

   Genera contraseñas aleatorias para todas las cuentas y las muestra una sola vez.

## Variables de entorno

| Variable | Uso | Por defecto |
|---|---|---|
| `DATABASE_URL` | URL completa de MySQL (tiene prioridad sobre las demás `DB_*`) | — |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | Conexión por partes (XAMPP) | `127.0.0.1` / `3306` / `root` / vacío / `mercado_central` |
| `DB_SSL` | `true` para bases en la nube | `false` |
| `SESSION_SECRET` | Firma de los tokens de sesión | aleatorio en cada arranque |
| `PORT` | Puerto HTTP | `3000` |

## Estructura

| Ruta | Contenido |
|---|---|
| `server.js` | API REST y servidor estático |
| `src/db.js` | Pool de MySQL y conversión de tipos (JSON, booleanos) |
| `src/auth.js` | Hash de contraseñas, tokens firmados y control de roles |
| `db/schema.sql` | Tablas, índices y llaves foráneas |
| `db/seed.sql` | Datos de ejemplo (generados desde `db/mercado_central_db.json`) |
| `scripts/seed.js` | `npm run seed` |
| `public/` | Frontend |
| `render.yaml` | Configuración de despliegue en Render |
| `legacy-mongodb/` | Scripts de la versión anterior con MongoDB (solo referencia) |

## Qué cambió respecto a la versión MongoDB

- **Base de datos:** 8 tablas MySQL con llaves foráneas e índices. Los datos anidados (historial de compras, direcciones, permisos) se guardan en columnas JSON.
- **Caducidad automática:** días restantes, alertas y vencidos se calculan en cada consulta con `DATEDIFF`, así que ya no hay que recalcular a mano.
- **Seguridad:** inicio de sesión en el servidor, contraseñas con hash, permisos por rol en cada ruta de la API, HTML escapado (sin XSS) y solo `public/` se sirve (antes se podía descargar `.env` o `server.js`).
- **Pedidos reales:** el carrito del cliente crea la venta, descuenta el stock, suma puntos de lealtad y genera la entrega, todo en una transacción.
- **Rendimiento:** pool de conexiones, compresión gzip, caché de archivos estáticos, el dashboard filtra en SQL y la búsqueda espera a que termines de escribir (debounce).
- **Interfaz:** rediseño completo con tema claro/oscuro, iconos SVG, skeleton loaders, diálogos de confirmación, diseño responsive con menú móvil y atajo `/` para buscar.
