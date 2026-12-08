from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Text, Numeric, Boolean, DateTime, ForeignKey, Table
)
from sqlalchemy.orm import relationship
from app.database import Base

# Tabla intermedia Muchos a Muchos: Roles y Permisos
roles_permisos = Table(
    "roles_permisos",
    Base.metadata,
    Column("rol_id", Integer, ForeignKey("roles.id", ondelete="CASCADE"), primary_key=True),
    Column("permiso_id", Integer, ForeignKey("permisos.id", ondelete="CASCADE"), primary_key=True),
)


class Rol(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(50), unique=True, nullable=False, index=True)
    descripcion = Column(String(255), nullable=True)
    activo = Column(Boolean, default=True, nullable=False)
    fecha_creacion = Column(DateTime, default=datetime.utcnow, nullable=False)

    usuarios = relationship("Usuario", back_populates="rol")
    permisos = relationship("Permiso", secondary=roles_permisos, back_populates="roles")


class Permiso(Base):
    __tablename__ = "permisos"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(100), unique=True, nullable=False, index=True)
    descripcion = Column(String(255), nullable=True)
    modulo = Column(String(50), nullable=False)
    fecha_creacion = Column(DateTime, default=datetime.utcnow, nullable=False)

    roles = relationship("Rol", secondary=roles_permisos, back_populates="permisos")


class Usuario(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(100), nullable=False)
    apellido = Column(String(100), nullable=False)
    tipo_documento = Column(String(20), default="CC", nullable=False)
    numero_documento = Column(String(30), unique=True, nullable=False, index=True)
    telefono = Column(String(25), nullable=True)
    direccion = Column(String(200), nullable=True)
    email = Column(String(150), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    rol_id = Column(Integer, ForeignKey("roles.id", ondelete="RESTRICT"), nullable=False, index=True)
    subrol = Column(String(30), nullable=True, index=True)
    activo = Column(Boolean, default=True, nullable=False)
    fecha_registro = Column(DateTime, default=datetime.utcnow, nullable=False)
    ultimo_acceso = Column(DateTime, nullable=True)

    rol = relationship("Rol", back_populates="usuarios")
    pedidos = relationship("Pedido", back_populates="usuario", foreign_keys="Pedido.usuario_id")
    pedidos_cocina = relationship("Pedido", back_populates="repostero", foreign_keys="Pedido.repostero_id")
    pedidos_entrega = relationship("Pedido", back_populates="repartidor", foreign_keys="Pedido.repartidor_id")
    resenas = relationship("Resena", back_populates="usuario", cascade="all, delete-orphan")
    notificaciones = relationship("Notificacion", back_populates="usuario", cascade="all, delete-orphan")
    direcciones = relationship("Direccion", back_populates="usuario", cascade="all, delete-orphan")
    pagos = relationship("Pago", back_populates="usuario")


class Direccion(Base):
    __tablename__ = "direcciones"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False, index=True)
    alias = Column(String(60), default="Principal", nullable=False)
    direccion = Column(String(255), nullable=False)
    ciudad = Column(String(100), default="Medellín", nullable=False)
    departamento = Column(String(100), default="Antioquia", nullable=False)
    referencia = Column(String(255), nullable=True)
    es_principal = Column(Boolean, default=False, nullable=False)
    fecha_creacion = Column(DateTime, default=datetime.utcnow, nullable=False)

    usuario = relationship("Usuario", back_populates="direcciones")


class Categoria(Base):
    __tablename__ = "categorias"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(100), unique=True, nullable=False, index=True)
    descripcion = Column(Text, nullable=True)
    activo = Column(Boolean, default=True, nullable=False)
    fecha_creacion = Column(DateTime, default=datetime.utcnow, nullable=False)

    productos = relationship("Producto", back_populates="categoria")


class Producto(Base):
    __tablename__ = "productos"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(150), nullable=False, index=True)
    descripcion = Column(Text, nullable=False)
    caracteristicas = Column(Text, nullable=True)
    porciones = Column(String(80), nullable=True)
    etiquetas = Column(String(200), nullable=True)
    precio = Column(Numeric(10, 2), nullable=False)
    stock = Column(Integer, default=0, nullable=False)
    categoria_id = Column(Integer, ForeignKey("categorias.id", ondelete="RESTRICT"), nullable=False, index=True)
    imagen_url = Column(String(500), nullable=True)
    activo = Column(Boolean, default=True, nullable=False, index=True)
    fecha_creacion = Column(DateTime, default=datetime.utcnow, nullable=False)
    fecha_actualizacion = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    categoria = relationship("Categoria", back_populates="productos")
    detalles = relationship("DetallePedido", back_populates="producto")


class Servicio(Base):
    __tablename__ = "servicios"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(150), nullable=False, index=True)
    descripcion = Column(Text, nullable=False)
    caracteristicas = Column(Text, nullable=True)
    condiciones = Column(Text, nullable=False)
    precio = Column(Numeric(10, 2), default=0.00, nullable=False)
    precio_referencial = Column(String(100), nullable=True)
    duracion_estimada = Column(String(80), nullable=True)
    imagen_url = Column(String(500), nullable=True)
    activo = Column(Boolean, default=True, nullable=False, index=True)
    fecha_creacion = Column(DateTime, default=datetime.utcnow, nullable=False)
    fecha_actualizacion = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    detalles = relationship("DetallePedido", back_populates="servicio")


class Pedido(Base):
    __tablename__ = "pedidos"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="RESTRICT"), nullable=False, index=True)
    repostero_id = Column(Integer, ForeignKey("usuarios.id", ondelete="SET NULL"), nullable=True, index=True)
    repartidor_id = Column(Integer, ForeignKey("usuarios.id", ondelete="SET NULL"), nullable=True, index=True)
    subtotal = Column(Numeric(12, 2), default=0.00, nullable=False)
    costo_envio = Column(Numeric(10, 2), default=0.00, nullable=False)
    total = Column(Numeric(12, 2), default=0.00, nullable=False)
    estado = Column(String(30), default="Pendiente", nullable=False, index=True)
    metodo_pago = Column(String(50), default="Transferencia", nullable=False)
    nombre_contacto = Column(String(150), nullable=True)
    correo_contacto = Column(String(150), nullable=True)
    telefono_contacto = Column(String(25), nullable=True)
    direccion_entrega = Column(String(255), nullable=False)
    ciudad = Column(String(100), nullable=True)
    departamento = Column(String(100), nullable=True)
    notas = Column(Text, nullable=True)
    fecha_pedido = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    fecha_actualizacion = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    usuario = relationship("Usuario", back_populates="pedidos", foreign_keys=[usuario_id])
    repostero = relationship("Usuario", back_populates="pedidos_cocina", foreign_keys=[repostero_id])
    repartidor = relationship("Usuario", back_populates="pedidos_entrega", foreign_keys=[repartidor_id])
    items = relationship("DetallePedido", back_populates="pedido", cascade="all, delete-orphan")
    notificaciones = relationship("Notificacion", back_populates="pedido", cascade="all, delete-orphan")
    pagos = relationship("Pago", back_populates="pedido", cascade="all, delete-orphan")
    transacciones = relationship("Transaccion", back_populates="pedido", cascade="all, delete-orphan")


class DetallePedido(Base):
    __tablename__ = "detalle_pedidos"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    pedido_id = Column(Integer, ForeignKey("pedidos.id", ondelete="CASCADE"), nullable=False, index=True)
    producto_id = Column(Integer, ForeignKey("productos.id", ondelete="RESTRICT"), nullable=True, index=True)
    servicio_id = Column(Integer, ForeignKey("servicios.id", ondelete="RESTRICT"), nullable=True, index=True)
    tipo_item = Column(String(20), default="producto", nullable=False)
    cantidad = Column(Integer, default=1, nullable=False)
    precio_unitario = Column(Numeric(10, 2), nullable=False)
    subtotal = Column(Numeric(12, 2), nullable=False)

    pedido = relationship("Pedido", back_populates="items")
    producto = relationship("Producto", back_populates="detalles")
    servicio = relationship("Servicio", back_populates="detalles")


class Pago(Base):
    __tablename__ = "pagos"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    pedido_id = Column(Integer, ForeignKey("pedidos.id", ondelete="CASCADE"), nullable=False, index=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="RESTRICT"), nullable=False, index=True)
    pasarela = Column(String(50), default="Wompi", nullable=False)
    metodo_pago = Column(String(50), default="Wompi Sandbox", nullable=False)
    monto = Column(Numeric(12, 2), nullable=False)
    moneda = Column(String(10), default="COP", nullable=False)
    estado = Column(String(30), default="Pendiente", nullable=False, index=True)
    referencia_externa = Column(String(120), unique=True, nullable=False, index=True)
    fecha_creacion = Column(DateTime, default=datetime.utcnow, nullable=False)
    fecha_actualizacion = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    pedido = relationship("Pedido", back_populates="pagos")
    usuario = relationship("Usuario", back_populates="pagos")
    transacciones = relationship("Transaccion", back_populates="pago", cascade="all, delete-orphan")


class Transaccion(Base):
    __tablename__ = "transacciones"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    pago_id = Column(Integer, ForeignKey("pagos.id", ondelete="CASCADE"), nullable=False, index=True)
    pedido_id = Column(Integer, ForeignKey("pedidos.id", ondelete="CASCADE"), nullable=False, index=True)
    referencia = Column(String(120), nullable=False, index=True)
    transaccion_pasarela_id = Column(String(120), nullable=True, index=True)
    pasarela = Column(String(50), default="Wompi", nullable=False)
    metodo = Column(String(50), nullable=True)
    monto = Column(Numeric(12, 2), nullable=False)
    estado = Column(String(30), default="Pendiente", nullable=False, index=True)
    mensaje_respuesta = Column(String(255), nullable=True)
    payload_respuesta = Column(Text, nullable=True)
    fecha_transaccion = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    pago = relationship("Pago", back_populates="transacciones")
    pedido = relationship("Pedido", back_populates="transacciones")


class Resena(Base):
    __tablename__ = "resenas"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False, index=True)
    calificacion = Column(Integer, nullable=False)
    comentario = Column(String(250), nullable=False)
    fecha_creacion = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    usuario = relationship("Usuario", back_populates="resenas")


class Notificacion(Base):
    __tablename__ = "notificaciones"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False, index=True)
    pedido_id = Column(Integer, ForeignKey("pedidos.id", ondelete="CASCADE"), nullable=True, index=True)
    titulo = Column(String(120), nullable=False)
    mensaje = Column(String(300), nullable=False)
    tipo = Column(String(40), nullable=False, index=True)
    leida = Column(Boolean, default=False, nullable=False, index=True)
    fecha_creacion = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    usuario = relationship("Usuario", back_populates="notificaciones")
    pedido = relationship("Pedido", back_populates="notificaciones")
