# Manual de instalación — Mercado Central v5.1

Este manual explica cómo instalar el sistema en una computadora nueva y cómo publicarlo en Render. Todo lo necesario está en la carpeta `proyecto/`.

## 1. Requisitos

| Componente | Versión mínima | Para qué |
|---|---|---|
| Windows 10/11, macOS o Linux | — | Sistema operativo |
| Node.js | 18 (probado con 26) | Ejecuta el servidor |
| XAMPP (MySQL/MariaDB) | 8.x (MariaDB 10.4+) | Base de datos local |
| Navegador | Chrome, Edge, Firefox o Safari recientes | Usar el sistema |
| Git | 2.x (opcional) | Solo para publicar en Render |

Hardware: 2 núcleos, 4 GB de RAM y 500 MB libres. Se necesita internet la primera vez, para descargar las dependencias.

## 2. Instalación rápida en Windows

1. Instala **Node.js** desde https://nodejs.org (versión LTS, todo «Siguiente»).
2. Instala **XAMPP** desde https://www.apachefriends.org en `C:\xampp`.
3. Copia la carpeta `proyecto` a tu computadora.
4. Haz doble clic en **`iniciar.bat`**.

El archivo hace todo solo: enciende MySQL si está apagado, instala las dependencias, crea la configuración, crea la base con datos de ejemplo y abre http://localhost:3000. Las siguientes veces solo enciende el sistema; **no borra tus datos**.

## 3. Instalación paso a paso (cualquier sistema)

1. Abre **XAMPP Control Panel** y pulsa **Start** en **MySQL** (puerto `3306`).
2. Abre una terminal en la carpeta `proyecto` y ejecuta:

```powershell
npm install
npm run setup
npm start
```

3. Abre http://localhost:3000

`npm run setup` crea el archivo `.env` con una clave de sesión aleatoria y, solo si la base no existe, la crea con datos de ejemplo.

## 4. Alternativa: instalar la base con SQL en phpMyAdmin

1. En XAMPP enciende **Apache** y **MySQL**, y entra a http://localhost/phpmyadmin.
2. Sin elegir ninguna base, abre **Importar** y selecciona `db/instalacion_completa.sql`. Ese único archivo crea la base, las tablas y los datos.
3. En la terminal: `npm install`, `npm run setup` y `npm start`.

> **Cuidado:** importar `instalacion_completa.sql` o ejecutar `npm run seed` sobre una base existente borra sus datos.

### 4.1 Archivos SQL incluidos

| Archivo en `db/` | Para qué sirve | Comando equivalente |
|---|---|---|
| `instalacion_completa.sql` | Instala todo en un solo paso | `npm run seed` |
| `schema.sql` y `seed.sql` | Tablas y datos por separado (los usa `seed`) | — |
| `migrations/` | Cambios de estructura; se aplican solos al arrancar | — |
| `extras/01_crear_usuario_local.sql` | Usuario de MySQL propio en lugar de `root` | — |
| `extras/02_datos_demo_extra.sql` | Más productos, clientes, ventas y entregas | `npm run db:demo` |
| `extras/03_renovar_caducidades.sql` | Renueva los productos de ejemplo vencidos | `npm run db:caducidades` |
| `extras/04_verificar_instalacion.sql` | Comprueba que la base esté completa | `npm run db:verificar` |
| `extras/05_consultas_reportes.sql` | Consultas de ejemplo para reportes | — |
| `extras/06_desinstalar.sql` | Borra la base completa | — |

Los datos de ejemplo tienen caducidades cortas a partir del día de instalación. Si después de unos días la tienda se ve casi vacía, ejecuta `npm run db:caducidades`.

## 5. Configuración (`.env`)

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexión local | `127.0.0.1`, `3306`, `root`, vacío, `mercado_central` |
| `DATABASE_URL` | URL completa de MySQL; tiene prioridad sobre las `DB_*` | — |
| `DB_SSL` | `true` para bases en la nube | `false` |
| `DB_SSL_STRICT` | `true` para validar el certificado de la base | `false` |
| `SESSION_SECRET` | Firma de las sesiones | la genera `npm run setup` |
| `PORT` | Puerto HTTP | `3000` |

El archivo `.env` es privado: no lo compartas ni lo subas a GitHub (ya está en `.gitignore`).

## 6. Verificación

| Prueba | Resultado esperado |
|---|---|
| `npm run db:verificar` | Las 7 filas dicen `OK` |
| http://localhost:3000/api/health | `{"success":true,"data":{"db":"ok"}}` |
| Iniciar sesión con una cuenta de prueba | Se abre el panel del rol |
| `npm test` (con el servidor encendido) | 67 de 67 pruebas aprobadas |

## 7. Cuentas iniciales (solo local)

| Usuario | Contraseña | Rol |
|---|---|---|
| Rafael Kalid Matus Valladares | KMV07 | Superadmin |
| Renata Yonatzin Molina Medina | NataBirria11 | Superadmin |
| empleado | emp123 | Empleado |
| Alma Delia prof | MongoDB | Cliente |

## 8. Publicación en Render

El repositorio ya trae `render.yaml` en la raíz, que indica a Render que la aplicación está en `proyecto/`.

1. **Base en la nube:** crea un MySQL (por ejemplo en Aiven) y copia su URL `mysql://usuario:contraseña@host:puerto/base`.
2. **Carga los datos** desde tu PC, en la carpeta `proyecto`. Este comando **borra** lo que haya en esa base, úsalo solo la primera vez:

```powershell
$env:DATABASE_URL="mysql://..."; $env:DB_SSL="true"; npm run seed
```

3. **Sube el repositorio a GitHub.**
4. En https://dashboard.render.com elige **New → Blueprint** y selecciona el repositorio.
5. Pega tu `DATABASE_URL` cuando la pida. `SESSION_SECRET` se genera sola.
6. **Cambia las contraseñas de prueba.** Las nuevas se muestran una sola vez:

```powershell
$env:DATABASE_URL="mysql://..."; $env:DB_SSL="true"; node scripts/set-passwords.js
```

**Si el servicio ya existía** (creado cuando el proyecto estaba en la raíz), no hay que cambiar nada: el `package.json` de la raíz instala y arranca `proyecto/`. Si prefieres configurarlo a mano: **Settings → Root Directory → `proyecto`**.

Cada `git push` a `main` vuelve a desplegar. El plan gratuito se duerme tras 15 minutos sin uso; la primera visita tarda unos 30 segundos o más en despertar.

## 9. Solución de problemas

| Síntoma | Causa | Solución |
|---|---|---|
| «MySQL está apagado» o `ECONNREFUSED` | MySQL apagado | Start en XAMPP |
| `Access denied for user 'root'` | Tu MySQL tiene contraseña | Escríbela en `DB_PASSWORD` de `.env` |
| `Unknown database 'mercado_central'` | Base sin crear | `npm run setup` |
| `EADDRINUSE :3000` | Otro programa usa el puerto | Ciérralo o cambia `PORT` en `.env` |
| MySQL de XAMPP no arranca | Otro MySQL ocupa el 3306 | Detén el servicio MySQL de Windows |
| La tienda del cliente está vacía | Productos de ejemplo vencidos | `npm run db:caducidades` |
| Pantalla en blanco tras actualizar | Archivos viejos en caché | Ctrl + F5 |
| «Demasiados intentos» al entrar | Límite de 20 intentos en 10 min | Espera 10 minutos o reinicia el servidor local |
| En Render: `Access denied` | URL de la base incorrecta | Revisa `DATABASE_URL` en **Environment** |

## 10. Respaldo y restauración

Desde el **Símbolo del sistema** (cmd):

```bat
C:\xampp\mysql\bin\mysqldump -u root mercado_central > respaldo.sql
C:\xampp\mysql\bin\mysql -u root mercado_central < respaldo.sql
```
