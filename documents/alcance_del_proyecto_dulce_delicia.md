# 🎯 Documento de Alcance del Proyecto — Dulce Delicia

**Nombre del Proyecto:** Dulce Delicia | Repostería Artesanal & Postres Gourmet  
**URL de Despliegue:** <https://mi-primer-proyecto-react.onrender.com/>  
**Plataforma:** Aplicación Web (Single Page Application en React)  
**Estado:** Versión Inicial / MVP Desplegado  

---

## 1. Propósito y Objetivo General

Desarrollar una vitrina digital moderna, atractiva y responsiva para **Dulce Delicia**, orientada a presentar su oferta de repostería artesanal y postres gourmet. El objetivo principal de esta versión es fortalecer la presencia digital de la marca, exhibir su catálogo de productos de manera organizada y facilitar el contacto inicial con clientes potenciales.

---

## 2. Público Objetivo

* **Clientes finales:** Personas interesadas en postres artesanales, tortas personalizadas y repostería gourmet para consumo personal, regalos o celebraciones.
* **Organizadores de eventos:** Usuarios que buscan opciones de mesas dulces o pedidos especiales para reuniones, cumpleaños o eventos corporativos.

---

## 3. Alcance Funcional (Lo que INCLUYE la aplicación)

En su versión actual, el proyecto contempla las siguientes capacidades funcionales:

### 3.1. Presentación e Identidad de Marca
* Sección principal (*Hero / Inicio*) con el nombre de la marca, eslogan y propuesta de valor enfocada en lo artesanal y gourmet.
* Línea gráfica y tipográfica acorde al rubro gastronómico y de pastelería.

### 3.2. Catálogo Digital de Productos
* Exhibición visual de productos (tortas, postres individuales, especialidades de la casa).
* Fichas o tarjetas de producto con imagen, nombre y descripción breve.
* Organización clara para facilitar la exploración del menú disponible.

### 3.3. Navegación y Experiencia de Usuario (UX/UI)
* Navegación fluida sin recargas de página mediante arquitectura **SPA (Single Page Application)** en React.
* Diseño responsivo (*Mobile-First* / adaptable) compatible con teléfonos móviles, tabletas y pantallas de escritorio.

### 3.4. Información de Contacto y Pedidos
* Sección o enlaces visibles para que los usuarios puedan comunicarse con la marca, realizar consultas o solicitar pedidos por canales externos (ej. formulario de contacto, redes sociales o mensajería directa).

### 3.5. Despliegue y Disponibilidad Web
* Publicación continua en entorno productivo a través de **Render** con acceso público mediante HTTPS.

---

## 4. Exclusiones (Lo que NO INCLUYE esta versión)

Para mantener el enfoque en una primera versión funcional (MVP), quedan fuera del alcance actual los siguientes módulos:

* **Pasarela de pagos en línea:** No se procesan pagos con tarjeta de crédito, débito ni transferencias automatizadas dentro de la web.
* **Gestión de cuentas de usuario:** No incluye registro, inicio de sesión ni perfiles de clientes.
* **Panel de administración (CMS):** La actualización de productos, precios o imágenes se realiza directamente desde el código fuente y no mediante un panel administrativo web.
* **Control de inventario en tiempo real:** No existe sincronización automática con stock físico ni gestión de disponibilidad por horarios.
* **Seguimiento de envíos en vivo:** No cuenta con módulo de rastreo logístico ni cálculo automatizado de tarifas de domicilio por geolocalización.

---

## 5. Alcance Técnico

* **Frontend:** Desarrollado bajo arquitectura basada en componentes reutilizables en **React**.
* **Rendimiento:** Carga optimizada de activos estáticos y empaquetado para producción.
* **Compatibilidad:** Soporte para navegadores web modernos (Google Chrome, Mozilla Firefox, Microsoft Edge, Safari).

---

## 6. Criterios de Aceptación

Se considera que esta versión cumple con su alcance cuando:

1. La aplicación carga correctamente desde la URL pública sin errores de consola críticos.
2. Todos los productos y secciones principales son visibles y legibles tanto en dispositivos móviles como en escritorio.
3. Los enlaces de navegación y canales de contacto responden adecuadamente a la interacción del usuario.
4. El código fuente mantiene una estructura modular que permite escalar hacia futuras fases.

---

## 7. Posibles Fases Futuras (Evolución del Producto)

Una vez validada esta primera versión, el alcance podría ampliarse hacia:

* **Fase 2:** Carrito de compras interactivo con resumen de pedido enviado directamente a WhatsApp.
* **Fase 3:** Filtros avanzados por categoría (sin azúcar, sin gluten, tortas temáticas, postres fríos).
* **Fase 4:** Integración con base de datos o CMS (como Firebase o Supabase) y pasarela de pagos.