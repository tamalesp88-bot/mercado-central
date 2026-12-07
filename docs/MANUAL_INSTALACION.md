# Manual de instalación — Mercado Central v5

## 1. Requisitos

| Componente | Versión mínima | Para qué |
|---|---|---|
| Windows 10/11, macOS o Linux | — | Sistema operativo |
| Node.js | 18 (probado con 26) | Ejecuta el servidor |
| XAMPP (MySQL/MariaDB) | 8.x (MariaDB 10.4+) | Base de datos local |
| Git | 2.x | Descargar el código y publicar |
| Navegador | Chrome, Edge, Firefox o Safari recientes | Usar el sistema |

Hardware: 2 núcleos, 4 GB de RAM y 500 MB libres bastan.

## 2. Instalación local (XAMPP)

### 2.1 Base de datos
1. Instala XAMPP desde https://www.apachefriends.org.
2. Abre **XAMPP Control Panel** y pulsa **Start** en **MySQL**. El puerto debe quedar en `3306`.

### 2.2 Código
```powershell
git clone https://github.com/<tu-usuario>/mercado-central.git
cd mercado-central
copy .env.example .env
npm install
npm run seed
npm start
```
Abre http://localhost:3000.

- `npm run seed` crea la base `mercado_central`, las tablas, los datos de ejemplo y aplica las migraciones. **Borra los datos existentes**: úsalo solo al instalar o para reiniciar.
- Atajo en Windows: doble clic en `iniciar.bat`. Arranca MySQL de XAMPP si está apagado, inicia el servidor y abre el navegador.

### 2.3 Alternativa con phpMyAdmin
1. Entra a http://localhost/phpmyadmin y crea la base `mercado_central` con cotejamiento `utf8mb4_unicode_ci`.
2. Importa `db/schema.sql` y después `db/seed.sql`.
3. Ejecuta `npm start`; las migraciones de `db/migrations/` se aplican solas al arrancar.

### 2.4 Variables de entorno (`.env`)

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `DATABASE_URL` | URL completa de MySQL; tiene prioridad sobre las `DB_*` | — |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexión por partes (XAMPP) | `127.0.0.1`, `3306`, `root`, vacío, `mercado_central` |
| `DB_SSL` | `true` para bases en la nube | `false` |
| `DB_SSL_STRICT` | `true` para validar el certificado de la base | `false` |
| `SESSION_SECRET` | Firma de las sesiones. Cámbiala | aleatoria por arranque |
| `PORT` | Puerto HTTP | `3000` |

## 3. Publicación en Render

1. **Base en la nube:** crea un MySQL gratuito (Aiven, TiDB Cloud, Railway o Clever Cloud) y copia su URL `mysql://usuario:contraseña@host:puerto/base`.
2. **Cargar datos** desde tu PC:
   ```powershell
   $env:DATABASE_URL="mysql://..."; $env:DB_SSL="true"; npm run seed
   ```
3. **Subir a GitHub** (el `.gitignore` excluye `.env` y `node_modules`).
4. En https://dashboard.render.com: **New → Blueprint** y elige el repositorio. `render.yaml` configura todo.
5. Pega tu `DATABASE_URL` cuando lo pida. `SESSION_SECRET` se genera solo.
6. **Cambia las contraseñas de prueba:**
   ```powershell
   $env:DATABASE_URL="mysql://..."; node scripts/set-passwords.js
   ```
   Las nuevas contraseñas se muestran una sola vez; guárdalas.

Cada `git push` a `main` vuelve a desplegar. El plan gratuito de Render se duerme tras 15 min sin uso; la primera visita tarda ~30 s en despertar.

## 4. Verificación

| Prueba | Resultado esperado |
|---|---|
| http://localhost:3000/api/health | `{"success":true,"data":{"db":"ok"}}` |
| Iniciar sesión con una cuenta de prueba | Se abre el panel del rol |
| `npm run perf` | Tabla de rendimiento sin errores (ver `PRUEBAS_RENDIMIENTO.md`) |

## 5. Cuentas iniciales (solo local)

| Usuario | Contraseña | Rol |
|---|---|---|
| Rafael Kalid Matus Valladares | KMV07 | Superadmin |
| Renata Yonatzin Molina Medina | NataBirria11 | Superadmin |
| empleado | emp123 | Empleado |
| Alma Delia prof | MongoDB | Cliente |

## 6. Solución de problemas

| Síntoma | Causa | Solución |
|---|---|---|
| `ECONNREFUSED 127.0.0.1:3306` | MySQL apagado | Start en XAMPP |
| `Unknown database 'mercado_central'` | Base sin crear | `npm run seed` |
| `EADDRINUSE :3000` | Otro proceso usa el puerto | Cierra el otro servidor o cambia `PORT` |
| MySQL de XAMPP no arranca | Otro MySQL ocupa el 3306 | Detén el servicio MySQL de Windows o cambia el puerto |
| Pantalla en blanco tras actualizar | Archivos viejos en caché | Ctrl + F5 |
| «Demasiados intentos» al iniciar sesión | Límite de 20 intentos en 10 min | Espera 10 minutos |
| En Render: `Access denied` | URL o contraseña de la base incorrecta | Revisa `DATABASE_URL` en Environment |

## 7. Respaldo y restauración
```powershell
C:\xampp\mysql\bin\mysqldump -u root mercado_central > respaldo.sql
C:\xampp\mysql\bin\mysql -u root mercado_central < respaldo.sql
```
