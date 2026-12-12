# Mercado Central — Sistema de gestión v5.1

Panel de gestión para un mercado: inventario con alertas de caducidad, proveedores, clientes, personal, ventas, entregas y tienda en línea. Node.js + Express + MySQL, con interfaz HTML/CSS/JS sin framework.

| Carpeta | Contenido |
|---|---|
| [`proyecto/`](proyecto) | Todo lo necesario para ejecutar el sistema |
| [`documentacion/`](documentacion) | Manuales, documentación técnica y reportes de pruebas en PDF |

`render.yaml` y `package.json` están en la raíz solo para el despliegue en Render.

## Documentación

1. [Manual de instalación](documentacion/1_Manual_de_instalacion.pdf)
2. [Manual de usuario](documentacion/2_Manual_de_usuario.pdf)
3. [Documentación técnica](documentacion/3_Documentacion_tecnica.pdf)
4. [Pruebas funcionales](documentacion/4_Pruebas_funcionales.pdf)
5. [Pruebas de estrés](documentacion/5_Pruebas_de_estres.pdf)
6. [Pruebas de seguridad](documentacion/6_Pruebas_de_seguridad.pdf)

## Ejecutar en local

Necesitas [Node.js](https://nodejs.org) 18 o superior y [XAMPP](https://www.apachefriends.org).

**Windows:** doble clic en `proyecto/iniciar.bat`.

**Cualquier sistema**, con MySQL encendido:

```
cd proyecto
npm install
npm run setup
npm start
```

Abre http://localhost:3000. Las cuentas de prueba están en el manual de instalación.
