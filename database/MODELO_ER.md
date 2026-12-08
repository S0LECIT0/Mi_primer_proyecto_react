# Modelo Entidad-Relación y Diccionario de Datos
## Pastelería Artesanal Dulce Delicia (Tercer Entregable E-commerce)

---

### 1. Descripción General del Sistema de Base de Datos

El sistema de base de datos de **Dulce Delicia** está diseñado bajo los principios del modelo relacional para soportar la operación integral de comercio electrónico de la pastelería artesanal:

1. **Control de Acceso Basado en Roles (RBAC):** Roles (`roles`), permisos (`permisos`) y su relación muchos a muchos (`roles_permisos`).
2. **Usuarios, Clientes y Direcciones:** Cuentas autenticadas con subroles operativos (`usuarios`) y libreta de direcciones de envío (`direcciones`).
3. **Catálogo de Productos y Servicios:** Categorías (`categorias`), postres con características comerciales (`productos`) y servicios para eventos/personalización (`servicios`).
4. **Ventas, Pedidos y Entregas:** Órdenes de compra (`pedidos`) con datos de contacto, ciudad, departamento, subtotal y costo de envío, más líneas de detalle (`detalle_pedidos`) para productos o servicios.
5. **Pasarela de Pagos Electrónica:** Intenciones de pago (`pagos`) y bitácora de transacciones (`transacciones`) con trazabilidad de estados (`Pendiente`, `Aprobada`, `Rechazada`, `Cancelada`).
6. **Experiencia y Operación:** Reseñas (`resenas`) y notificaciones internas (`notificaciones`).

---

### 2. Diagrama Entidad-Relación (Mermaid)

```mermaid
erDiagram
    ROLES ||--o{ ROLES_PERMISOS : "posee"
    PERMISOS ||--o{ ROLES_PERMISOS : "asignado a"
    ROLES ||--o{ USUARIOS : "clasifica"
    USUARIOS ||--o{ DIRECCIONES : "registra"
    USUARIOS ||--o{ PEDIDOS : "realiza"
    USUARIOS ||--o{ RESENAS : "publica"
    USUARIOS ||--o{ NOTIFICACIONES : "recibe"
    USUARIOS ||--o{ PAGOS : "efectua"
    CATEGORIAS ||--o{ PRODUCTOS : "agrupa"
    PEDIDOS ||--o{ DETALLE_PEDIDOS : "contiene"
    PRODUCTOS ||--o{ DETALLE_PEDIDOS : "incluido en"
    SERVICIOS ||--o{ DETALLE_PEDIDOS : "contratado en"
    PEDIDOS ||--o{ PAGOS : "genera"
    PAGOS ||--o{ TRANSACCIONES : "registra"
    PEDIDOS ||--o{ TRANSACCIONES : "asocia"
    PEDIDOS ||--o{ NOTIFICACIONES : "origina"

    ROLES {
        INTEGER id PK
        VARCHAR nombre UK
        VARCHAR descripcion
        BOOLEAN activo
        DATETIME fecha_creacion
    }

    PERMISOS {
        INTEGER id PK
        VARCHAR nombre UK
        VARCHAR descripcion
        VARCHAR modulo
        DATETIME fecha_creacion
    }

    ROLES_PERMISOS {
        INTEGER rol_id PK, FK
        INTEGER permiso_id PK, FK
    }

    USUARIOS {
        INTEGER id PK
        VARCHAR nombre
        VARCHAR apellido
        VARCHAR tipo_documento
        VARCHAR numero_documento UK
        VARCHAR telefono
        VARCHAR direccion
        VARCHAR email UK
        VARCHAR password_hash
        INTEGER rol_id FK
        VARCHAR subrol
        BOOLEAN activo
        DATETIME fecha_registro
        DATETIME ultimo_acceso
    }

    DIRECCIONES {
        INTEGER id PK
        INTEGER usuario_id FK
        VARCHAR alias
        VARCHAR direccion
        VARCHAR ciudad
        VARCHAR departamento
        VARCHAR referencia
        BOOLEAN es_principal
        DATETIME fecha_creacion
    }

    CATEGORIAS {
        INTEGER id PK
        VARCHAR nombre UK
        VARCHAR descripcion
        BOOLEAN activo
        DATETIME fecha_creacion
    }

    PRODUCTOS {
        INTEGER id PK
        VARCHAR nombre
        TEXT descripcion
        TEXT caracteristicas
        VARCHAR porciones
        VARCHAR etiquetas
        DECIMAL precio
        INTEGER stock
        INTEGER categoria_id FK
        VARCHAR imagen_url
        BOOLEAN activo
        DATETIME fecha_creacion
        DATETIME fecha_actualizacion
    }

    SERVICIOS {
        INTEGER id PK
        VARCHAR nombre
        TEXT descripcion
        TEXT caracteristicas
        TEXT condiciones
        DECIMAL precio
        VARCHAR precio_referencial
        VARCHAR duracion_estimada
        VARCHAR imagen_url
        BOOLEAN activo
        DATETIME fecha_creacion
        DATETIME fecha_actualizacion
    }

    PEDIDOS {
        INTEGER id PK
        INTEGER usuario_id FK
        INTEGER repostero_id FK
        INTEGER repartidor_id FK
        DECIMAL subtotal
        DECIMAL costo_envio
        DECIMAL total
        VARCHAR estado
        VARCHAR metodo_pago
        VARCHAR nombre_contacto
        VARCHAR correo_contacto
        VARCHAR telefono_contacto
        VARCHAR direccion_entrega
        VARCHAR ciudad
        VARCHAR departamento
        TEXT notas
        DATETIME fecha_pedido
        DATETIME fecha_actualizacion
    }

    DETALLE_PEDIDOS {
        INTEGER id PK
        INTEGER pedido_id FK
        INTEGER producto_id FK
        INTEGER servicio_id FK
        VARCHAR tipo_item
        INTEGER cantidad
        DECIMAL precio_unitario
        DECIMAL subtotal
    }

    PAGOS {
        INTEGER id PK
        INTEGER pedido_id FK
        INTEGER usuario_id FK
        VARCHAR pasarela
        VARCHAR metodo_pago
        DECIMAL monto
        VARCHAR moneda
        VARCHAR estado
        VARCHAR referencia_externa UK
        DATETIME fecha_creacion
        DATETIME fecha_actualizacion
    }

    TRANSACCIONES {
        INTEGER id PK
        INTEGER pago_id FK
        INTEGER pedido_id FK
        VARCHAR referencia
        VARCHAR transaccion_pasarela_id
        VARCHAR pasarela
        VARCHAR metodo
        DECIMAL monto
        VARCHAR estado
        VARCHAR mensaje_respuesta
        TEXT payload_respuesta
        DATETIME fecha_transaccion
    }

    RESENAS {
        INTEGER id PK
        INTEGER usuario_id FK
        INTEGER calificacion
        VARCHAR comentario
        DATETIME fecha_creacion
    }

    NOTIFICACIONES {
        INTEGER id PK
        INTEGER usuario_id FK
        INTEGER pedido_id FK
        VARCHAR titulo
        VARCHAR mensaje
        VARCHAR tipo
        BOOLEAN leida
        DATETIME fecha_creacion
    }
```

---

### 3. Resumen de Nuevas Entidades y Ampliaciones (Tercer Entregable)

| Tabla / Ampliación | Propósito | Campos principales añadidos |
| :--- | :--- | :--- |
| `productos` (ampliada) | Información comercial y filtrado | `caracteristicas`, `porciones`, `etiquetas` |
| `servicios` (nueva) | Catálogo de servicios y eventos | `nombre`, `descripcion`, `caracteristicas`, `condiciones`, `precio`, `precio_referencial`, `duracion_estimada` |
| `direcciones` (nueva) | Libreta de direcciones del cliente | `usuario_id`, `alias`, `direccion`, `ciudad`, `departamento`, `referencia`, `es_principal` |
| `pedidos` (ampliada) | Checkout completo y logística | `subtotal`, `costo_envio`, `nombre_contacto`, `correo_contacto`, `telefono_contacto`, `ciudad`, `departamento` |
| `detalle_pedidos` (ampliada) | Soportar productos y servicios | `servicio_id`, `tipo_item` (`producto` \| `servicio`) |
| `pagos` (nueva) | Órdenes de pago en pasarela | `pedido_id`, `pasarela`, `monto`, `moneda`, `estado`, `referencia_externa` |
| `transacciones` (nueva) | Historial e intentos en pasarela | `pago_id`, `transaccion_pasarela_id`, `metodo`, `estado`, `mensaje_respuesta`, `payload_respuesta` |
| `resenas` / `notificaciones` | Experiencias y alertas operativas | `calificacion`, `comentario`, `titulo`, `mensaje`, `tipo`, `leida` |
