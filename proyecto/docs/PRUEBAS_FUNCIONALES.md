# Reporte de pruebas funcionales — Mercado Central v5.1

## 1. Objetivo
Comprobar que cada módulo hace lo que debe para cada rol, incluyendo los casos de error.

## 2. Método
El script `scripts/functional-test.js` usa la API real igual que la interfaz: inicia sesión con cada rol, realiza la operación y compara el resultado esperado con el obtenido. En las altas y los cambios **vuelve a leer el dato** para confirmar que se guardó.

```powershell
npm start        # en una terminal
npm test         # en otra
```

Debe usarse contra un servidor local con la base de ejemplo, porque crea pedidos y ventas de prueba. `npm run seed` la deja como nueva. Si se ejecuta junto con las pruebas de seguridad, hay que reiniciar el servidor entre ambas por el límite de intentos de acceso.

## 3. Entorno

| Elemento | Valor |
|---|---|
| Fecha | {{FECHA_FUNC}} |
| Servidor | {{NODE}}, Windows 11, local |
| Base de datos | MariaDB 10.11 en modo estricto, base de ejemplo recién instalada |

## 4. Resumen

{{RESUMEN_FUNC}}

## 5. Error encontrado y corregido

| Caso | Hallazgo | Riesgo | Corrección |
|---|---|---|---|
| PED-11 | Un pedido con el mismo producto en dos líneas validaba cada línea por separado. Con 26 piezas en existencia aceptó vender 52 y dejó el stock en **−26** | Medio: no ocurre desde la interfaz, que agrupa el carrito, pero sí llamando a la API | El servidor suma las líneas repetidas antes de validar. Ahora responde 409 y el stock no cambia |

La primera ejecución dio 66 de 67; tras la corrección se repitió completa sobre una base nueva.

## 6. Revisión de la interfaz
Además de la API, se recorrieron en un navegador (Microsoft Edge) las pantallas principales con los roles superadmin, empleado y cliente, incluida una compra completa y la tienda en tamaño de celular. **No hubo errores de JavaScript.** Las capturas del manual de usuario provienen de ese recorrido.

## 7. Detalle de los casos

{{DETALLE_FUNC}}

## 8. Conclusión
{{CONCLUSION_FUNC}}
