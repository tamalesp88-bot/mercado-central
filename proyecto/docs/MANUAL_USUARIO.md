# Manual de usuario — Mercado Central v5.1

Mercado Central es un sistema web para administrar un mercado: inventario con alertas de caducidad, proveedores, clientes, personal, ventas, entregas y tienda en línea.

## 1. Acceso

![Pantalla de acceso](img/acceso.jpg)

### 1.1 Iniciar sesión
1. Abre la dirección del sistema: http://localhost:3000 en tu equipo, o https://mercado-central-d6q8.onrender.com en internet.
2. Escribe tu **usuario** y **contraseña** y pulsa **Iniciar sesión**. El ojo muestra la contraseña.
3. Se abre el panel que corresponde a tu rol.

Tras 20 intentos en 10 minutos el sistema bloquea temporalmente el acceso desde tu conexión.

### 1.2 Crear cuenta (clientes)
Pulsa **Crear cuenta**, llena tus datos y una contraseña de al menos 8 caracteres. Entrarás directo a la tienda.

### 1.3 Cambiar contraseña y salir
En la parte baja del menú lateral están **Cambiar contraseña** (pide la actual y la nueva) y **Cerrar sesión**. La sesión dura 12 horas o hasta que cierres la pestaña.

## 2. Roles

| Rol | Qué puede hacer |
|---|---|
| Superadmin | Todo lo del admin y además **Cuentas** |
| Admin | Dashboard, productos, proveedores, clientes, personal, ventas, entregas y configuración web |
| Empleado | Inventario, alertas y entregas |
| Cliente | Tienda, carrito, pedidos y su cuenta |

## 3. Elementos comunes
- **Menú lateral:** secciones de tu rol. En el celular se abre con el botón ☰.
- **Barra superior:** buscador de productos (tecla `/`, solo administradores), campana de alertas, carrito (clientes) y botón de tema claro/oscuro.
- **Indicador de base de datos:** punto verde = conectado.
- **Avisos:** mensajes breves abajo a la derecha confirman cada acción. Eliminar siempre pide confirmación.

## 4. Administrador

### 4.1 Dashboard

![Dashboard](img/dashboard.jpg)

Muestra ingresos, gastos, balance, total de productos, vencidos, por caducar (próximos 10 días), stock bajo y clientes. Debajo están las listas de productos que requieren atención, el balance y las entregas en curso. Los importes suman todos los movimientos registrados.

### 4.2 Productos

![Productos](img/productos.jpg)

- **Buscar** por nombre, marca o código y **filtrar** por categoría.
- **Nuevo producto:** código de barras, nombre y fecha de caducidad son obligatorios; además precios, stock, ubicación y disponibilidad.
- Haz clic en un producto para ver su **detalle**; con el lápiz lo **editas** (los cambios de precio quedan en el historial) y con el bote lo **eliminas**.

Los días para caducar se calculan solos. Un producto vencido deja de venderse en la tienda automáticamente.

![Formulario de nuevo producto](img/nuevo-producto.jpg)

### 4.3 Proveedores, Clientes y Personal

![Proveedores](img/proveedores.jpg)

- **Nuevo proveedor / cliente / empleado** abre el formulario de alta.
- **Proveedores y clientes:** haz clic para ver el detalle; en clientes incluye puntos de lealtad e historial de compras.
- **Personal:** muestra puesto, turno y salario.
- **Eliminar** da de baja el registro, previa confirmación.

### 4.4 Ventas

![Ventas](img/ventas.jpg)

Resumen de ingresos, gastos, balance y ventas por canal. **Registrar movimiento** captura un ingreso o un gasto y le asigna folio (`VTA-…` o `GTO-…`). Los pedidos de la tienda se registran solos.

### 4.5 Entregas

![Entregas](img/entregas.jpg)

Cada pedido a domicilio crea una entrega **En camino**. Al llegar, pulsa **Marcar como entregada**: se guarda la hora y los minutos que tardó. Filtra con **Todas**, **En camino** o **Entregadas**.

### 4.6 Config. web

![Configuración web](img/web.jpg)

Consulta los datos del sitio, redes sociales, costos mensuales, tarifas de envío y colores de marca. Esta pantalla es informativa.

## 5. Superadmin: Cuentas

![Cuentas](img/cuentas.jpg)

- **Nueva cuenta:** nombre, usuario, rango y contraseña. Si la dejas vacía se genera una y se muestra **una sola vez**.
- Los botones de cada fila, de izquierda a derecha: **editar** (datos, correo y rango), **restablecer contraseña**, **suspender/reactivar** y **eliminar**.
- Las filas con candado (tu cuenta y otros superadmins) no se pueden modificar.

Un cambio de rango o una suspensión se aplica al instante, aunque la persona tenga la sesión abierta.

## 6. Empleado

![Inventario](img/inventario.jpg)

- **Inventario:** existencias, caducidad y estado de cada producto. El botón **Stock** actualiza la cantidad.
- **Alertas:** productos vencidos, por caducar o con stock bajo, con su ubicación en el almacén.
- **Entregas:** marcar pedidos como entregados.

![Alertas](img/alertas.jpg)

## 7. Cliente

### 7.1 Comprar

![Tienda](img/tienda.jpg)

1. **Tienda:** busca o filtra por categoría y pulsa **Agregar**.
2. **Mi carrito:** ajusta cantidades con − y +, y pulsa **Continuar al pago**.
3. Elige el **tipo de envío** y el **método de pago**, y pulsa **Realizar pedido**.

![Confirmar pedido](img/confirmar.jpg)

| Envío | Costo |
|---|---|
| Estándar | $45, gratis desde $500 |
| Express | $35 |
| Recolección en tienda | Gratis |

Al confirmar se descuenta el stock, se registra la venta y ganas 1 punto por cada $10. El método de pago queda registrado, pero el sistema **no cobra** ni pide datos de tarjeta.

### 7.2 Pedidos y cuenta

![Mis pedidos](img/pedidos.jpg)

**Mis pedidos** muestra el historial con productos, total y estatus. **Mi cuenta** muestra tus datos, puntos y nivel de lealtad.

## 8. Preguntas frecuentes

| Pregunta | Respuesta |
|---|---|
| Olvidé mi contraseña | Pide a un superadmin que la restablezca |
| «Tu cuenta está suspendida» | Un superadmin debe reactivarla |
| La página se ve en blanco | Ctrl + F5 |
| La primera carga tarda | El servidor gratuito estaba dormido; espera alrededor de un minuto |
| ¿Qué es el huevo del menú? | Un juego de sorpresas ocultas. Pista: haz clic varias veces en el logo |
