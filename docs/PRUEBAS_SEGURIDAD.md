# Pruebas de seguridad — Mercado Central v5

## 1. Objetivo
Comprobar que el sistema resiste intentos de inyectar comandos maliciosos (SQL, scripts) en formularios, búsquedas y reportes, y que nadie puede acceder a lo que no le corresponde.

## 2. Método
Script automático `scripts/security-test.js` que ataca la API real con **61 pruebas** en 8 categorías y verifica la respuesta de cada una.

```powershell
npm start              # en una terminal
npm run security       # en otra
```
Úsalo solo contra el servidor local (crea y borra registros de prueba). Los resultados quedan en `docs/resultados-seguridad.json`.

Entorno: 7 de diciembre de 2026, Node.js 26, MariaDB 10.11 (XAMPP), base de ejemplo.

## 3. Ataques probados

| Categoría | Qué se intentó | Pruebas |
|---|---|---|
| **Inyección SQL** | `' OR '1'='1`, `admin'--`, `UNION SELECT` para robar contraseñas, `DROP TABLE`, `SLEEP()` (inyección a ciegas) en login, buscador, filtros de reportes de ventas e IDs de la URL; objetos y arreglos en lugar de texto (`?desde[a]=1`) | 29 |
| **XSS** (scripts guardados) | Guardar `<script>` y `<img onerror>` en proveedores y en el registro; verificar que la interfaz los muestra como texto | 3 |
| **Control de acceso** | Cliente intentando ver cuentas, ventas, dashboard, borrar productos o cambiar la configuración; peticiones sin sesión; registrarse enviando `rol: superadmin`; superadmin modificándose a sí mismo; cliente viendo precios de compra | 12 |
| **Sesión / tokens** | Token inventado, token con datos alterados (cambiar id/rol), token sin firma, truco `alg: none` de JWT | 4 |
| **Lógica de negocio** | Pedido con cantidad negativa o mayor al stock, precio enviado por el cliente | 2 |
| **Archivos** | Descargar `.env`, `server.js`, `src/db.js`, `package.json`, `db/seed.sql`, recorrido de carpetas `../` | 7 |
| **Entradas malformadas** | JSON roto, petición de 2 MB | 2 |
| **Fuerza bruta** | 25 contraseñas seguidas | 1 |
| **Limpieza** | Borrar los datos de prueba | 1 |

## 4. Resultados

### 4.1 Vulnerabilidades encontradas y corregidas

| # | Hallazgo | Riesgo | Corrección |
|---|---|---|---|
| 1 | **Inyección por tipos en filtros:** `GET /api/ventas?desde[a]=1` llegaba como objeto y la librería de MySQL lo convertía en SQL (`fecha >= \`a\` = '1'`), alterando el reporte | Medio (requiere ser admin) | Middleware que rechaza con 400 cualquier parámetro de URL que no sea texto |
| 2 | Arreglos en filtros (`?categoria[]=x&categoria[]=y`) causaban error 500 | Bajo | Mismo middleware |
| 3 | Petición mayor a 200 KB devolvía 500 | Bajo | Ahora responde 413 «demasiado grande» |

### 4.2 Resultado final

| Categoría | Aprobadas |
|---|---|
| Inyección SQL | 29 / 29 |
| XSS | 3 / 3 |
| Control de acceso | 12 / 12 |
| Sesión | 4 / 4 |
| Lógica de negocio | 2 / 2 |
| Archivos | 7 / 7 |
| Entradas | 2 / 2 |
| Fuerza bruta | 1 / 1 |
| Limpieza | 1 / 1 |
| **Total** | **61 / 61** |

## 5. Por qué resiste
- **Consultas parametrizadas:** todo dato del usuario viaja separado del SQL (`?`), así que `' OR 1=1` se busca como texto literal y nunca se ejecuta.
- **Validación de tipos:** filtros solo texto, IDs solo enteros positivos, columnas permitidas en listas blancas.
- **Escapado de HTML:** la interfaz pasa todo dato por `esc()` antes de mostrarlo; un `<script>` guardado se ve como texto.
- **Permisos en el servidor:** cada ruta revisa el rol consultando la base en cada petición; el rol que envía el navegador se ignora.
- **Tokens firmados (HMAC-SHA256):** alterar cualquier byte invalida la firma; comparación en tiempo constante.
- **Contraseñas con scrypt** y límite de 20 intentos cada 10 minutos por IP.
- **Solo se sirve `public/`:** el código y `.env` no son accesibles por la web.
- **Errores genéricos:** nunca se muestran mensajes de SQL ni rutas internas.

## 6. Recomendaciones
1. Cambiar las contraseñas de prueba en producción (ya hecho con `set-passwords.js`).
2. Mantener `SESSION_SECRET` largo y secreto (Render lo genera).
3. Ejecutar `npm audit` periódicamente para revisar dependencias.
4. Agregar cabecera *Content-Security-Policy* como defensa extra contra XSS.

## 7. Conclusión
Tras corregir los 3 hallazgos, el sistema **aprueba las 61 pruebas**: no fue posible inyectar SQL ni scripts, saltarse permisos, falsificar sesiones ni leer archivos internos.
