# Pruebas de rendimiento — Mercado Central v5

## 1. Objetivo
Evaluar la capacidad y estabilidad del servidor simulando tráfico concurrente con una herramienta profesional de pruebas HTTP (**autocannon**), midiendo:

| Concepto | Qué significa | Cómo se midió aquí |
|---|---|---|
| **Prueba de carga** | Comportamiento con el volumen esperado | 50 usuarios simultáneos durante 20 s |
| **Prueba de estrés** | Llevar el servidor al límite | 100 → 200 → 400 → 800 → 1200 usuarios, 10 s cada etapa |
| **Usuarios concurrentes** | Peticiones HTTP simultáneas | Cada «usuario» es una conexión abierta enviando peticiones sin pausa |
| **Latencia** | Tiempo de respuesta de cada petición | Promedio, mediana (p50), p99 y máximo, en milisegundos |
| **Throughput** | Peticiones atendidas por segundo | Req/s promedio |

## 2. Entorno

| Elemento | Valor |
|---|---|
| Fecha | 7 de diciembre de 2026 |
| Equipo | AMD Ryzen 5 8645HS (12 hilos), 8 GB RAM, Windows 11 |
| Servidor | Node.js 26.14, Express 4, un solo proceso |
| Base de datos | MariaDB 10.11 (XAMPP), misma máquina |
| Herramienta | autocannon 7 (cliente en la misma máquina) |
| Usuario de prueba | Superadmin con sesión iniciada (token) |

**Mezcla de peticiones** (simula un panel en uso): listado de productos, dashboard, búsqueda «leche», entregas y configuración web, en rotación.

## 3. Cómo repetir las pruebas
```powershell
npm install
npm start            # en una terminal
npm run perf         # en otra
```
Contra otro servidor: `$env:PERF_URL="https://..."; $env:PERF_USER="..."; $env:PERF_PASS="..."; npm run perf`. Versión corta: `$env:PERF_QUICK="1"`.
El script es `scripts/perf.js` y guarda los datos crudos en `docs/resultados-rendimiento.json`.

## 4. Resultados

### 4.1 Latencia base (1 usuario)
| Endpoint | Req/s | Lat. promedio | p99 | Máx |
|---|---|---|---|---|
| `/api/health` | 2 280 | < 1 ms | 1 ms | 16 ms |
| `/api/productos` | 1 263 | < 1 ms | 1 ms | 13 ms |
| `/api/dashboard` | 1 185 | < 1 ms | 1 ms | 8 ms |
| `/api/ventas/resumen` | 1 625 | < 1 ms | 1 ms | 16 ms |
| `/` (página) | 2 400 | < 1 ms | 0 ms | 20 ms |

### 4.2 Carga y estrés
| Prueba | Usuarios | Peticiones | Throughput (req/s) | Lat. prom. | p50 | p99 | Máx | Errores |
|---|---|---|---|---|---|---|---|---|
| Carga | 50 | 83 916 | **4 197** | 11 ms | 11 ms | 22 ms | 31 ms | 0 |
| Estrés | 100 | 42 662 | 3 879 | 25 ms | 23 ms | 59 ms | 88 ms | 0 |
| Estrés | 200 | 47 530 | **4 321** | 46 ms | 42 ms | 83 ms | 149 ms | 0 |
| Estrés | 400 | 40 209 | 4 021 | 99 ms | 89 ms | 192 ms | 222 ms | 0 |
| Estrés | 800 | 37 039 | 3 704 | 213 ms | 187 ms | 414 ms | 443 ms | 0 |
| Estrés | 1 200 | 36 005 | 3 601 | 331 ms | 305 ms | 640 ms | 688 ms | 0 |

Total: **≈ 370 000 peticiones** sin un solo error, tiempo agotado ni respuesta distinta de 2xx.

```
Throughput (req/s)            Latencia p99 (ms)
  50 ██████████████████ 4197    22 ▏
 100 █████████████████  3879    59 █
 200 ███████████████████ 4321   83 █▌
 400 ██████████████████ 4021   192 ███▌
 800 ████████████████   3704   414 ███████▌
1200 ████████████████   3601   640 ███████████▌
```

## 5. Análisis
- **Carga:** con 50 usuarios simultáneos el sistema responde en 11 ms de promedio y el 99 % de las peticiones en menos de 22 ms. Es muy superior a lo que necesita un mercado (decenas de usuarios).
- **Punto de saturación:** el throughput máximo es ~4 300 req/s, alcanzado con unos 200 usuarios. Desde ahí el servidor ya no atiende más por segundo y las peticiones extra esperan en cola, por eso la latencia crece casi en proporción al número de usuarios.
- **Estrés:** con 1 200 usuarios (24 veces la carga esperada) el servidor **no colapsa**: sigue respondiendo todo sin errores, solo más lento (p99 de 0,64 s, todavía aceptable para una aplicación web).
- **Cuello de botella:** Node.js usa un solo núcleo para el JavaScript; el CPU de ese proceso se satura antes que la base de datos. El pool de conexiones a MySQL evita esperas por la base.
- **Umbral recomendado:** hasta ~400 usuarios concurrentes con latencia p99 < 200 ms.

## 6. Producción (Render, plan gratuito)
El plan gratuito ofrece 0,1 CPU y 512 MB, y la base está en otro proveedor (Aiven), así que cada consulta suma la latencia de red (decenas de ms). Se espera un throughput mucho menor que en local, del orden de decenas de req/s. No se ejecutó la prueba de estrés contra producción para no saturar un servicio compartido; puede hacerse con `PERF_URL` y la versión corta.

## 7. Recomendaciones para escalar
1. Ejecutar varios procesos de Node (modo cluster / PM2) para usar todos los núcleos.
2. Plan de pago en Render con más CPU y la base en la misma región.
3. Caché corta (5–30 s) para el dashboard y la configuración web.
4. Índices adicionales si el catálogo crece a decenas de miles de productos.

## 8. Conclusión
El sistema **aprueba** las pruebas de carga y estrés: 0 % de errores en todos los escenarios, latencia de 11 ms con la carga esperada y degradación gradual (sin caída) hasta 1 200 usuarios simultáneos.
