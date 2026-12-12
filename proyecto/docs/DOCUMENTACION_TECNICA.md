# Documentación técnica — Mercado Central v5.1

## 1. Descripción general
Aplicación web de gestión para un mercado. Es una aplicación de página única (SPA) que consume una API REST servida por un solo proceso de Node.js, con MySQL/MariaDB como base de datos.

{{ARQUITECTURA}}

## 2. Tecnologías

| Capa | Tecnología | Versión | Motivo |
|---|---|---|---|
| Servidor | Node.js + Express | ≥ 18 / 4.22 | API REST y archivos estáticos |
| Base de datos | MySQL / MariaDB | MariaDB 10.4+ | Datos relacionales y transacciones |
| Controlador | mysql2 | 3.26 | Pool de conexiones y consultas parametrizadas |
| Compresión | compression | 1.8 | Respuestas gzip |
| Configuración | dotenv | 16.6 | Variables de entorno |
| Interfaz | HTML, CSS y JavaScript | — | Sin framework ni compilación |
| Pruebas | autocannon y scripts propios | 7.15 | Estrés, funcionales y seguridad |

Las contraseñas y los tokens usan el módulo `crypto` de Node, sin librerías externas.

## 3. Estructura de archivos

```
mercado-central/
├── documentacion/             Los seis documentos en PDF
├── render.yaml, package.json  Despliegue en Render
└── proyecto/
    ├── iniciar.bat            Instala y arranca en Windows
    ├── server.js              Rutas de la API, reglas de negocio y errores
    ├── src/
    │   ├── db.js              Pool, transacciones y conversión de tipos
    │   ├── auth.js            Contraseñas, tokens, roles y límite de intentos
    │   └── migrate.js         Aplica db/migrations al arrancar
    ├── public/                index.html, styles.css, app.js, eggs.js
    ├── db/                    schema, seed, instalación completa, migraciones, extras
    ├── scripts/               setup, seed, pruebas, generación de SQL y PDF
    ├── docs/                  Fuentes de los PDF y resultados de pruebas (JSON)
    └── legacy-mongodb/        Versión anterior, solo referencia
```

## 4. Base de datos

{{ER}}

| Tabla | Contenido | Columnas destacadas |
|---|---|---|
| `usuarios_sistema` | Cuentas de acceso | `usuario` único, `password` (hash), `rol`, `activo`, `cliente_id` |
| `productos` | Catálogo e inventario | `codigo_barras` único, tres precios, `stock_*`, `fecha_caducidad`, `historial_precios` (JSON) |
| `proveedores` | Empresas que surten | `direccion` y `productos_suministrados` (JSON), `calificacion` |
| `clientes` | Fichas de cliente | `numero_cliente` único, `puntos_lealtad`, `historial_compras` (JSON) |
| `personal` | Empleados | `numero_empleado` único, `permisos` (JSON), `salario` |
| `ventas` | Ingresos y gastos | `folio` único, `tipo`, `canal`, `total` |
| `entregas` | Envíos a domicilio | `folio_entrega` único, `estatus`, `repartidor` (JSON) |
| `configuracion_web` | Datos del sitio | `envios_config`, `costos_web` (JSON) |
| `schema_migrations` | Control de migraciones | `nombre`, `aplicada_en` |

**Decisiones de diseño**
- Las cinco llaves foráneas usan `ON DELETE SET NULL`: borrar un proveedor o cliente no borra productos ni ventas.
- Los datos que solo se leen junto a su registro (direcciones, historial) van en columnas JSON.
- `entregas.pedido_id` guarda el folio del pedido como texto; no es una llave foránea.
- Los días para caducar **no se guardan**: se calculan con `DATEDIFF` en cada consulta, así nunca quedan desactualizados.
- Hay índices en categoría, caducidad, nombre, fecha, tipo y estatus.

**Migraciones:** al arrancar, el servidor aplica en orden alfabético los archivos de `db/migrations/` que no estén en `schema_migrations`. Para cambiar la estructura se agrega un archivo nuevo (`002_….sql`) y se ejecuta `npm run build:sql`.

## 5. API REST

Todas las respuestas usan `{"success": true, "data": …}` o `{"success": false, "error": "mensaje"}`. La sesión viaja en la cabecera `Authorization: Bearer <token>`. El superadmin hereda los permisos del admin.

| Método y ruta | Rol | Función |
|---|---|---|
| `GET /api/health` | público | Estado del servidor y la base |
| `POST /api/login` | público | Iniciar sesión |
| `POST /api/registro` | público | Crear cuenta de cliente |
| `GET /api/sesion` | cualquiera | Usuario actual |
| `PUT /api/mi-password` | cualquiera | Cambiar la propia contraseña |
| `GET /api/dashboard` | admin, empleado | Indicadores y alertas |
| `GET /api/productos`, `GET /api/productos/:id` | cualquiera | Catálogo. Filtros `q`, `categoria`, `estado` |
| `POST`, `PUT`, `DELETE /api/productos` | admin | Alta, edición y baja |
| `PATCH /api/productos/:id/stock` | admin, empleado | Actualizar existencias |
| `GET`, `POST`, `DELETE /api/proveedores` | admin | Proveedores |
| `GET`, `POST`, `DELETE /api/usuarios` | admin | Fichas de clientes |
| `GET`, `POST`, `PUT`, `DELETE /api/personal` | admin | Empleados |
| `GET /api/ventas`, `POST /api/ventas` | admin | Movimientos. Filtros `tipo`, `canal`, `desde`, `hasta` |
| `GET /api/ventas/resumen` | admin | Totales por tipo |
| `GET /api/entregas` | admin, empleado | Entregas |
| `PUT /api/entregas/:id/estatus` | admin, empleado | En camino, Entregado o Cancelado |
| `GET /api/config-web` | cualquiera | Configuración del sitio |
| `PUT /api/config-web` | admin | Modificarla (sin pantalla en la interfaz) |
| `POST /api/recalcular-alertas` | admin | Compatibilidad con la versión anterior; no cambia datos |
| `GET /api/mi-cuenta` | cliente | Ficha propia |
| `POST /api/pedidos` | cliente | Realizar un pedido |
| `GET`, `POST`, `PUT`, `DELETE /api/cuentas` | superadmin | Gestión de cuentas |
| `POST /api/cuentas/:id/reset-password` | superadmin | Nueva contraseña aleatoria |

| Código | Significado |
|---|---|
| 400 | Datos inválidos |
| 401 / 403 | Sin sesión válida / sin permiso |
| 404 | No existe |
| 409 | Conflicto: valor repetido o stock insuficiente |
| 413 / 429 | Petición mayor a 200 KB / demasiados intentos |
| 500 / 503 | Error interno / base de datos no disponible |

## 6. Flujo de un pedido
`POST /api/pedidos` guarda todo en **una sola transacción**: si algo falla, no se guarda nada.

1. Valida el carrito y suma las líneas repetidas de un mismo producto.
2. Bloquea los productos con `SELECT … FOR UPDATE` para que dos clientes no compren la última pieza a la vez.
3. Comprueba disponibilidad, caducidad y stock.
4. Calcula el total con los precios **de la base**; los que envíe el navegador se ignoran.
5. Descuenta el stock y registra la venta.
6. Agrega el pedido al historial del cliente y suma 1 punto por cada $10.
7. Si es a domicilio, crea la entrega.

## 7. Seguridad
- **Contraseñas:** hash `scrypt` con sal aleatoria. Las cuentas de ejemplo vienen en texto plano en `seed.sql` y se convierten a hash en su primer inicio de sesión.
- **Sesión:** token firmado con HMAC-SHA256 que dura 12 horas y se guarda en `sessionStorage`.
- **Permisos:** el rol se consulta en la base en cada petición, nunca se toma del navegador.
- **Inyección SQL:** consultas parametrizadas y columnas en lista blanca.
- **XSS:** los datos se escapan con `esc()` antes de mostrarse.
- **Fuerza bruta:** 20 intentos por IP cada 10 minutos, contados en memoria.

El detalle está en el *Reporte de pruebas de seguridad*.

## 8. Comandos

| Comando | Función |
|---|---|
| `npm run setup` | Prepara `.env` y la base sin borrar datos |
| `npm start` / `npm run dev` | Arranca / arranca y reinicia al guardar cambios |
| `npm run seed` | Reinstala la base de ejemplo (**borra todo**) |
| `npm run db:demo`, `db:caducidades`, `db:verificar` | SQL adicionales |
| `npm test` | Pruebas funcionales |
| `npm run perf` | Pruebas de carga y estrés |
| `npm run security` | Pruebas de seguridad |
| `npm run build:sql` | Regenera `db/instalacion_completa.sql` |
| `npm run pdf` | Regenera los PDF de `documentacion/` (requiere Edge o Chrome) |

## 9. Despliegue
El código está en GitHub; Render lo descarga, instala y arranca en cada `push` a `main`. La base está en un MySQL externo, porque Render no ofrece MySQL administrado.

- `render.yaml` define el servicio con `rootDir: proyecto` y la revisión de salud en `/api/health`.
- El `package.json` de la raíz es un respaldo: permite desplegar aunque el servicio no tenga configurado el directorio raíz.
- Variables en Render: `NODE_ENV`, `SESSION_SECRET`, `DATABASE_URL` y `DB_SSL`.

## 10. Limitaciones conocidas
- No hay pasarela de pago: el método elegido solo se registra.
- Cancelar una entrega no devuelve el stock ni anula la venta, y solo se puede hacer por la API.
- El límite de intentos vive en memoria: se reinicia con el servidor y no se comparte entre varios procesos.
- Por defecto no se valida el certificado de la base en la nube, aunque la conexión va cifrada. Se activa con `DB_SSL_STRICT=true`.
- Los indicadores del dashboard suman todo el historial, no solo el mes actual.
