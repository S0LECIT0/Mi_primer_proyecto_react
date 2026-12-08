-- ===================================================================
-- Sistema de Base de Datos Relacional: Dulce Delicia Repostería
-- Archivo: database/schema.sql
-- Descripción: Definición completa de tablas, relaciones, restricciones e índices
-- ===================================================================

PRAGMA foreign_keys = ON;

-- -------------------------------------------------------------------
-- 1. TABLA: roles
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    activo BOOLEAN NOT NULL DEFAULT 1,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- -------------------------------------------------------------------
-- 2. TABLA: permisos
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS permisos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    modulo VARCHAR(50) NOT NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- -------------------------------------------------------------------
-- 3. TABLA: roles_permisos
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles_permisos (
    rol_id INTEGER NOT NULL,
    permiso_id INTEGER NOT NULL,
    PRIMARY KEY (rol_id, permiso_id),
    FOREIGN KEY (rol_id) REFERENCES roles(id) ON DELETE CASCADE,
    FOREIGN KEY (permiso_id) REFERENCES permisos(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------
-- 4. TABLA: usuarios
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    tipo_documento VARCHAR(20) NOT NULL DEFAULT 'CC',
    numero_documento VARCHAR(30) NOT NULL UNIQUE,
    telefono VARCHAR(25),
    direccion VARCHAR(200),
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol_id INTEGER NOT NULL,
    subrol VARCHAR(30),
    activo BOOLEAN NOT NULL DEFAULT 1,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ultimo_acceso DATETIME,
    FOREIGN KEY (rol_id) REFERENCES roles(id) ON DELETE RESTRICT
);

-- -------------------------------------------------------------------
-- 5. TABLA: direcciones
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS direcciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    alias VARCHAR(60) NOT NULL DEFAULT 'Principal',
    direccion VARCHAR(255) NOT NULL,
    ciudad VARCHAR(100) NOT NULL DEFAULT 'Medellín',
    departamento VARCHAR(100) NOT NULL DEFAULT 'Antioquia',
    referencia VARCHAR(255),
    es_principal BOOLEAN NOT NULL DEFAULT 0,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------
-- 6. TABLA: categorias
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categorias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    descripcion TEXT,
    activo BOOLEAN NOT NULL DEFAULT 1,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- -------------------------------------------------------------------
-- 7. TABLA: productos
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS productos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT NOT NULL,
    caracteristicas TEXT,
    porciones VARCHAR(80),
    etiquetas VARCHAR(200),
    precio DECIMAL(10,2) NOT NULL CHECK (precio >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    categoria_id INTEGER NOT NULL,
    imagen_url VARCHAR(500),
    activo BOOLEAN NOT NULL DEFAULT 1,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON DELETE RESTRICT
);

-- -------------------------------------------------------------------
-- 8. TABLA: servicios
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS servicios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT NOT NULL,
    caracteristicas TEXT,
    condiciones TEXT NOT NULL,
    precio DECIMAL(10,2) NOT NULL DEFAULT 0.00 CHECK (precio >= 0),
    precio_referencial VARCHAR(100),
    duracion_estimada VARCHAR(80),
    imagen_url VARCHAR(500),
    activo BOOLEAN NOT NULL DEFAULT 1,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- -------------------------------------------------------------------
-- 9. TABLA: pedidos
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pedidos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    repostero_id INTEGER,
    repartidor_id INTEGER,
    subtotal DECIMAL(12,2) NOT NULL DEFAULT 0.00 CHECK (subtotal >= 0),
    costo_envio DECIMAL(10,2) NOT NULL DEFAULT 0.00 CHECK (costo_envio >= 0),
    total DECIMAL(12,2) NOT NULL DEFAULT 0.00 CHECK (total >= 0),
    estado VARCHAR(30) NOT NULL DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente', 'En Preparacion', 'Listo en Cocina', 'En Camino', 'Completado', 'Enviado', 'Entregado', 'Cancelado')),
    metodo_pago VARCHAR(50) NOT NULL DEFAULT 'Transferencia',
    nombre_contacto VARCHAR(150),
    correo_contacto VARCHAR(150),
    telefono_contacto VARCHAR(25),
    direccion_entrega VARCHAR(255) NOT NULL,
    ciudad VARCHAR(100),
    departamento VARCHAR(100),
    notas TEXT,
    fecha_pedido DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT,
    FOREIGN KEY (repostero_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    FOREIGN KEY (repartidor_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

-- -------------------------------------------------------------------
-- 10. TABLA: detalle_pedidos
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS detalle_pedidos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL,
    producto_id INTEGER,
    servicio_id INTEGER,
    tipo_item VARCHAR(20) NOT NULL DEFAULT 'producto' CHECK (tipo_item IN ('producto', 'servicio')),
    cantidad INTEGER NOT NULL DEFAULT 1 CHECK (cantidad > 0),
    precio_unitario DECIMAL(10,2) NOT NULL CHECK (precio_unitario >= 0),
    subtotal DECIMAL(12,2) NOT NULL CHECK (subtotal >= 0),
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE RESTRICT,
    FOREIGN KEY (servicio_id) REFERENCES servicios(id) ON DELETE RESTRICT
);

-- -------------------------------------------------------------------
-- 11. TABLA: pagos
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pagos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL,
    usuario_id INTEGER NOT NULL,
    pasarela VARCHAR(50) NOT NULL DEFAULT 'Wompi',
    metodo_pago VARCHAR(50) NOT NULL DEFAULT 'Wompi Sandbox',
    monto DECIMAL(12,2) NOT NULL CHECK (monto >= 0),
    moneda VARCHAR(10) NOT NULL DEFAULT 'COP',
    estado VARCHAR(30) NOT NULL DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente', 'Aprobada', 'Rechazada', 'Cancelada')),
    referencia_externa VARCHAR(120) NOT NULL UNIQUE,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT
);

-- -------------------------------------------------------------------
-- 12. TABLA: transacciones
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transacciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pago_id INTEGER NOT NULL,
    pedido_id INTEGER NOT NULL,
    referencia VARCHAR(120) NOT NULL,
    transaccion_pasarela_id VARCHAR(120),
    pasarela VARCHAR(50) NOT NULL DEFAULT 'Wompi',
    metodo VARCHAR(50),
    monto DECIMAL(12,2) NOT NULL CHECK (monto >= 0),
    estado VARCHAR(30) NOT NULL DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente', 'Aprobada', 'Rechazada', 'Cancelada')),
    mensaje_respuesta VARCHAR(255),
    payload_respuesta TEXT,
    fecha_transaccion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pago_id) REFERENCES pagos(id) ON DELETE CASCADE,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------
-- 13. TABLA: resenas
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS resenas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    calificacion INTEGER NOT NULL CHECK (calificacion BETWEEN 1 AND 5),
    comentario VARCHAR(250) NOT NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------
-- 14. TABLA: notificaciones
-- -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notificaciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    pedido_id INTEGER,
    titulo VARCHAR(120) NOT NULL,
    mensaje VARCHAR(300) NOT NULL,
    tipo VARCHAR(40) NOT NULL,
    leida BOOLEAN NOT NULL DEFAULT 0,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------------
-- ÍNDICES DE RENDIMIENTO
-- -------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);
CREATE INDEX IF NOT EXISTS idx_usuarios_rol ON usuarios(rol_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_doc ON usuarios(numero_documento);
CREATE INDEX IF NOT EXISTS idx_direcciones_usuario ON direcciones(usuario_id);

CREATE INDEX IF NOT EXISTS idx_productos_categoria ON productos(categoria_id);
CREATE INDEX IF NOT EXISTS idx_productos_activo ON productos(activo);
CREATE INDEX IF NOT EXISTS idx_servicios_activo ON servicios(activo);

CREATE INDEX IF NOT EXISTS idx_pedidos_usuario ON pedidos(usuario_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_estado ON pedidos(estado);
CREATE INDEX IF NOT EXISTS idx_pedidos_fecha ON pedidos(fecha_pedido);

CREATE INDEX IF NOT EXISTS idx_detalle_pedidos_pedido ON detalle_pedidos(pedido_id);
CREATE INDEX IF NOT EXISTS idx_detalle_pedidos_producto ON detalle_pedidos(producto_id);
CREATE INDEX IF NOT EXISTS idx_detalle_pedidos_servicio ON detalle_pedidos(servicio_id);

CREATE INDEX IF NOT EXISTS idx_pagos_pedido ON pagos(pedido_id);
CREATE INDEX IF NOT EXISTS idx_pagos_referencia ON pagos(referencia_externa);
CREATE INDEX IF NOT EXISTS idx_transacciones_pago ON transacciones(pago_id);
CREATE INDEX IF NOT EXISTS idx_transacciones_pedido ON transacciones(pedido_id);
