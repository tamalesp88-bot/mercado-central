# Manual de usuario — Mercado Central v5

Mercado Central es un sistema web para administrar un mercado: inventario con alertas de caducidad, proveedores, clientes, personal, ventas, entregas y tienda en línea.

## 1. Acceso

### 1.1 Iniciar sesión
1. Abre la dirección del sistema (por ejemplo https://mercado-central-d6q8.onrender.com).
2. Escribe tu **usuario** y **contraseña** y pulsa **Iniciar sesión**. El ojo 👁 muestra la contraseña.
3. Se abre el panel que corresponde a tu rol.

Tras 20 intentos en 10 minutos el sistema bloquea temporalmente el acceso desde tu equipo.

### 1.2 Crear cuenta (clientes)
En la pantalla de acceso pulsa **Crear cuenta**, llena nombre, apellido, correo, usuario y contraseña (mínimo 8 caracteres, dos veces) y pulsa **Crear cuenta**. Entrarás directo a la tienda.

### 1.3 Cambiar contraseña y salir
En el menú lateral: **Cambiar contraseña** (pide la actual y la nueva) y **Cerrar sesión**.

## 2. Roles

| Rol | Qué puede hacer |
|---|---|
| 👑 Superadmin | Todo lo del admin + **Cuentas** (crear, editar, cambiar rango, suspender, restablecer contraseña, eliminar) |
| 🛡️ Admin | Dashboard, productos, proveedores, clientes, personal, ventas, entregas y configuración web |
| 🧑‍🍳 Empleado | Inventario, alertas de caducidad y entregas |
| 🛍️ Cliente | Tienda, carrito, pedidos y su cuenta |

## 3. Elementos comunes
- **Menú lateral:** secciones de tu rol. En el celular se abre con ☰.
- **Barra superior:** buscador (tecla `/`), campana de alertas, carrito (clientes) y botón de tema claro/oscuro 🌙.
- **Indicador de base de datos:** punto verde = conectado.
- **Avisos:** mensajes breves abajo a la derecha confirman cada acción. Las acciones destructivas piden confirmación.

## 4. Administrador

### 4.1 Dashboard
Indicadores del mes: ingresos, gastos, balance, productos, vencidos, por caducar (10 días), stock bajo y clientes. Debajo, las listas de productos que requieren atención.

### 4.2 Productos
- **Buscar** por nombre, marca o código y **filtrar** por categoría.
- **Nuevo producto:** código de barras, nombre, categoría, precios (compra, venta, web), stock (actual, mínimo, máximo), caducidad, ubicación y disponibilidad en tienda/web.
- **Editar** ✏️: los cambios de precio quedan en el historial.
- **Eliminar** 🗑️ pide confirmación.
- Etiquetas de estado: *Vencido* (rojo), *Por caducar* (ámbar), *Stock bajo*.

### 4.3 Proveedores, Clientes y Personal
Listados con búsqueda, alta, detalle y baja. En clientes se ven puntos de lealtad e historial de compras; en personal, puesto, turno y salario.

### 4.4 Ventas
Resumen de ingresos, gastos, balance y ventas por canal (presencial / en línea). **Nueva venta** registra un movimiento.

### 4.5 Entregas
Pedidos en línea con su estatus: *Pendiente → En preparación → En camino → Entregado* (o *Cancelado*). Cambia el estatus con el selector de cada fila.

### 4.6 Web
Configura la tienda en línea: nombre, mensaje de bienvenida, envío y montos mínimos.

## 5. Superadmin: Cuentas
- **Indicadores:** total, admins, empleados, clientes y suspendidas.
- **Nueva cuenta:** nombre, usuario, rol y contraseña. Si dejas la contraseña vacía se genera una y se muestra **una sola vez**.
- **Editar:** datos, cargo, correo y **rango** (admin, empleado, cliente).
- **Restablecer contraseña** 🔑, **Suspender/Activar** ⏸ y **Eliminar** 🗑️.
- Las filas con 🔒 (tu cuenta y otros superadmins) no se pueden modificar.

## 6. Empleado
- **Inventario:** existencias, ubicación y estado de cada producto.
- **Alertas:** productos vencidos y por caducar, con la acción sugerida (descuento, donación, merma).
- **Entregas:** actualizar el estatus de los pedidos.

## 7. Cliente
1. **Tienda:** explora productos, busca y filtra. **Agregar** los manda al carrito.
2. **Carrito** 🛍️: ajusta cantidades, elige dirección y método de pago y pulsa **Confirmar pedido**. Se descuenta el stock, se suman puntos de lealtad y se crea la entrega.
3. **Pedidos:** historial y estatus de cada entrega.
4. **Mi cuenta:** datos personales, direcciones y puntos.

## 8. Easter eggs 🥚
El contador del menú lateral muestra cuántos encontraste. Pistas: el código Konami, el logo, tu avatar y algunas palabras secretas escritas en cualquier parte… 🛒🔥

## 9. Preguntas frecuentes
| Pregunta | Respuesta |
|---|---|
| Olvidé mi contraseña | Pide a un superadmin que la restablezca |
| «Tu cuenta está suspendida» | Un superadmin debe reactivarla |
| La página se ve en blanco | Ctrl + F5 |
| La primera carga tarda | El servidor gratuito estaba dormido; espera ~30 s |
