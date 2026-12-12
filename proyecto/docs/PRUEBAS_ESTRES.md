# Reporte de pruebas de estrés — Mercado Central v5.1

## 1. Objetivo
Medir la capacidad y estabilidad del servidor simulando tráfico simultáneo con **autocannon**.

| Concepto | Qué significa | Cómo se midió |
|---|---|---|
| **Prueba de carga** | Comportamiento con el volumen esperado | 50 usuarios simultáneos, 20 s |
| **Prueba de estrés** | Llevar el servidor al límite | 100, 200, 400, 800 y 1 200 usuarios, 10 s cada etapa |
| **Latencia** | Tiempo de respuesta | Promedio, mediana (p50), p99 y máximo |
| **Throughput** | Peticiones atendidas por segundo | Promedio de req/s |

Cada «usuario» es una conexión que envía peticiones sin pausa, mucho más exigente que una persona real.

## 2. Entorno

| Elemento | Valor |
|---|---|
| Fecha | {{FECHA_PERF}} |
| Equipo | AMD Ryzen 5 8645HS, Windows 11, plan de energía equilibrado |
| Servidor | {{NODE}}, Express 4, un solo proceso |
| Base de datos | MariaDB 10.11, misma máquina |
| Herramienta | autocannon 7.15, misma máquina |

**Mezcla de peticiones:** listado de productos, dashboard, búsqueda «leche», entregas y configuración web, en rotación y con sesión iniciada.

## 3. Cómo repetir las pruebas

```powershell
npm install          # instala también las herramientas de prueba
npm start            # en una terminal
npm run perf         # en otra
```

Versión corta: `$env:PERF_QUICK="1"; npm run perf`. Los datos crudos quedan en `docs/resultados-rendimiento.json`.

## 4. Resultados

### 4.1 Latencia base (1 usuario)

{{PERF_BASE}}

### 4.2 Carga y estrés

{{PERF_TABLA}}

{{PERF_GRAFICA}}

## 5. Análisis
{{PERF_ANALISIS}}
- **Cuello de botella probable:** el servidor usa un solo proceso, así que el JavaScript se ejecuta en un núcleo. Al saturarse, las peticiones esperan en cola y la latencia crece casi en proporción a los usuarios.

### 5.1 Comparación con la prueba anterior
El 7 de diciembre de 2026 la misma prueba dio 4 197 req/s con 50 usuarios. Para saber si la diferencia venía del código, se probaron la versión anterior y la actual en el mismo equipo, alternadas en rondas de 6 s:

| Ronda | Versión anterior | Versión actual |
|---|---|---|
| 1 | 2 283 req/s | 2 083 req/s |
| 2 | 986 req/s | 1 512 req/s |

Ninguna versión es consistentemente más rápida, y la anterior varió más del doble entre rondas. La diferencia se atribuye al entorno (energía, otros programas y configuración de la base), no a los cambios. Las cifras deben leerse como **orden de magnitud**.

## 6. Producción (Render, plan gratuito)
**No se hizo la prueba contra producción**, para no saturar un servicio compartido. El plan gratuito tiene mucha menos CPU y la base está en otro proveedor, por lo que se espera un rendimiento bastante menor que el local.

## 7. Recomendaciones para escalar
1. Ejecutar varios procesos de Node (modo cluster o PM2) para usar todos los núcleos.
2. Plan de pago en Render y base de datos en la misma región.
3. Caché corta (5 a 30 s) para el dashboard y la configuración web.

## 8. Conclusión
{{PERF_CONCLUSION}}
