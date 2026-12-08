from datetime import datetime
import re
from typing import Annotated, Literal, Optional, List
from pydantic import AfterValidator, BaseModel, EmailStr, Field, field_validator, model_validator


VALID_EMPLOYEE_SUBROLES = ("Repostero", "Repartidor")


def validate_subrol(value: Optional[str]) -> Optional[str]:
    if value is None or value == "":
        return None
    cleaned = value.strip()
    if cleaned not in VALID_EMPLOYEE_SUBROLES:
        raise ValueError("El subrol del empleado debe ser 'Repostero' o 'Repartidor'.")
    return cleaned


def validate_password(value: str) -> str:
    if not re.search(r"[A-Z]", value):
        raise ValueError("La contraseña debe incluir al menos una letra mayúscula.")
    if not re.search(r"[0-9]", value):
        raise ValueError("La contraseña debe incluir al menos un número.")
    if not re.search(r"[*_\-.,]", value):
        raise ValueError("La contraseña debe incluir al menos un carácter especial: * _ - . ,")
    if re.search(r"\s", value):
        raise ValueError("La contraseña no puede contener espacios.")
    return value


def validate_phone(value: Optional[str]) -> Optional[str]:
    if value is None or value == "":
        return value
    cleaned = value.strip()
    if not cleaned:
        return None
    if not re.fullmatch(r"[0-9]{10}", cleaned):
        raise ValueError("El teléfono debe contener exactamente 10 números (solo dígitos).")
    return cleaned


Password = Annotated[str, Field(min_length=8), AfterValidator(validate_password)]
PhoneNumber = Annotated[
    Optional[str],
    Field(max_length=25),
    AfterValidator(validate_phone),
]

# -------------------------------------------------------------
# Esquemas de Roles y Permisos
# -------------------------------------------------------------
class PermisoResponse(BaseModel):
    id: int
    nombre: str
    descripcion: Optional[str] = None
    modulo: str

    class Config:
        from_attributes = True

class RolResponse(BaseModel):
    id: int
    nombre: str
    descripcion: Optional[str] = None
    activo: bool

    class Config:
        from_attributes = True

# -------------------------------------------------------------
# Esquemas de Usuarios y Autenticación
# -------------------------------------------------------------
class UsuarioBase(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=100)
    apellido: str = Field(..., min_length=2, max_length=100)
    tipo_documento: str = Field(default="CC")
    numero_documento: str = Field(..., min_length=6, max_length=15, pattern="^[0-9]+$")
    telefono: PhoneNumber = None
    direccion: Optional[str] = None
    email: EmailStr

class UsuarioCreate(UsuarioBase):
    password: Password
    rol_id: Optional[int] = 3  # Por defecto: Cliente

class AdminUsuarioCreate(UsuarioBase):
    password: Password
    rol_id: int = Field(default=3, ge=1)
    subrol: Annotated[Optional[str], AfterValidator(validate_subrol)] = None
    activo: bool = True

class UsuarioUpdate(BaseModel):
    nombre: Optional[str] = Field(None, min_length=2, max_length=100)
    apellido: Optional[str] = Field(None, min_length=2, max_length=100)
    tipo_documento: Optional[str] = None
    numero_documento: Optional[str] = Field(
        None, min_length=6, max_length=15, pattern="^[0-9]+$"
    )
    telefono: PhoneNumber = None
    direccion: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[Password] = None
    rol_id: Optional[int] = None
    subrol: Annotated[Optional[str], AfterValidator(validate_subrol)] = None
    activo: Optional[bool] = None

class UsuarioResponse(UsuarioBase):
    id: int
    rol_id: int
    subrol: Optional[str] = None
    activo: bool
    fecha_registro: datetime
    ultimo_acceso: Optional[datetime] = None
    rol: Optional[RolResponse] = None

    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class RecoverPasswordRequest(BaseModel):
    email: EmailStr

class RecoverPasswordResponse(BaseModel):
    message: str
    email: EmailStr
    reset_token: str
    expires_in_minutes: int

class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=10)
    new_password: Password

class MessageResponse(BaseModel):
    message: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UsuarioResponse

# -------------------------------------------------------------
# Esquemas de Categorías
# -------------------------------------------------------------
class CategoriaBase(BaseModel):
    nombre: str = Field(..., min_length=3, max_length=100)
    descripcion: Optional[str] = None
    activo: bool = True

class CategoriaCreate(CategoriaBase):
    pass

class CategoriaResponse(CategoriaBase):
    id: int
    fecha_creacion: datetime

    class Config:
        from_attributes = True

# -------------------------------------------------------------
# Esquemas de Productos (Pastelería)
# -------------------------------------------------------------
class ProductoBase(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=150)
    descripcion: str
    caracteristicas: Optional[str] = None
    porciones: Optional[str] = Field(None, max_length=80)
    etiquetas: Optional[str] = Field(None, max_length=200)
    precio: float = Field(..., ge=0)
    stock: int = Field(default=0, ge=0)
    categoria_id: int
    imagen_url: Optional[str] = None
    activo: bool = True

class ProductoCreate(ProductoBase):
    pass

class ProductoUpdate(BaseModel):
    nombre: Optional[str] = None
    descripcion: Optional[str] = None
    caracteristicas: Optional[str] = None
    porciones: Optional[str] = Field(None, max_length=80)
    etiquetas: Optional[str] = Field(None, max_length=200)
    precio: Optional[float] = None
    stock: Optional[int] = None
    categoria_id: Optional[int] = None
    imagen_url: Optional[str] = None
    activo: Optional[bool] = None

class ProductoResponse(ProductoBase):
    id: int
    fecha_creacion: datetime
    fecha_actualizacion: datetime
    categoria: Optional[CategoriaResponse] = None

    class Config:
        from_attributes = True

# -------------------------------------------------------------
# Esquemas de Servicios de Repostería y Eventos
# -------------------------------------------------------------
class ServicioBase(BaseModel):
    nombre: str = Field(..., min_length=3, max_length=150)
    descripcion: str = Field(..., min_length=5)
    caracteristicas: Optional[str] = None
    condiciones: str = Field(..., min_length=5)
    precio: float = Field(default=0.0, ge=0)
    precio_referencial: Optional[str] = Field(None, max_length=100)
    duracion_estimada: Optional[str] = Field(None, max_length=80)
    imagen_url: Optional[str] = None
    activo: bool = True

class ServicioCreate(ServicioBase):
    pass

class ServicioUpdate(BaseModel):
    nombre: Optional[str] = Field(None, min_length=3, max_length=150)
    descripcion: Optional[str] = None
    caracteristicas: Optional[str] = None
    condiciones: Optional[str] = None
    precio: Optional[float] = Field(None, ge=0)
    precio_referencial: Optional[str] = Field(None, max_length=100)
    duracion_estimada: Optional[str] = Field(None, max_length=80)
    imagen_url: Optional[str] = None
    activo: Optional[bool] = None

class ServicioResponse(ServicioBase):
    id: int
    fecha_creacion: datetime
    fecha_actualizacion: datetime

    class Config:
        from_attributes = True

# -------------------------------------------------------------
# Esquemas de Direcciones de Entrega
# -------------------------------------------------------------
class DireccionBase(BaseModel):
    alias: str = Field(default="Principal", min_length=2, max_length=60)
    direccion: str = Field(..., min_length=4, max_length=255)
    ciudad: str = Field(default="Medellín", min_length=2, max_length=100)
    departamento: str = Field(default="Antioquia", min_length=2, max_length=100)
    referencia: Optional[str] = Field(None, max_length=255)
    es_principal: bool = False

class DireccionCreate(DireccionBase):
    pass

class DireccionUpdate(BaseModel):
    alias: Optional[str] = Field(None, min_length=2, max_length=60)
    direccion: Optional[str] = Field(None, min_length=4, max_length=255)
    ciudad: Optional[str] = Field(None, min_length=2, max_length=100)
    departamento: Optional[str] = Field(None, min_length=2, max_length=100)
    referencia: Optional[str] = Field(None, max_length=255)
    es_principal: Optional[bool] = None

class DireccionResponse(DireccionBase):
    id: int
    usuario_id: int
    fecha_creacion: datetime

    class Config:
        from_attributes = True

# -------------------------------------------------------------
# Esquemas de Pagos y Transacciones (Pasarela Electrónica)
# -------------------------------------------------------------
VALID_PAYMENT_STATES = ("Pendiente", "Aprobada", "Rechazada", "Cancelada")

class TransaccionResponse(BaseModel):
    id: int
    pago_id: int
    pedido_id: int
    referencia: str
    transaccion_pasarela_id: Optional[str] = None
    pasarela: str
    metodo: Optional[str] = None
    monto: float
    estado: str
    mensaje_respuesta: Optional[str] = None
    fecha_transaccion: datetime

    class Config:
        from_attributes = True

class PagoResponse(BaseModel):
    id: int
    pedido_id: int
    usuario_id: int
    pasarela: str
    metodo_pago: str
    monto: float
    moneda: str
    estado: str
    referencia_externa: str
    fecha_creacion: datetime
    fecha_actualizacion: datetime
    transacciones: List[TransaccionResponse] = []

    class Config:
        from_attributes = True

class IniciarPagoRequest(BaseModel):
    pedido_id: int
    metodo_pago: str = Field(default="Tarjeta de Crédito / Débito")
    pasarela: str = Field(default="Wompi")

class IniciarPagoResponse(BaseModel):
    pago: PagoResponse
    public_key: str
    referencia: str
    monto_centavos: int
    moneda: str
    firma_integridad: str
    sandbox: bool
    checkout_url: Optional[str] = None

class ProcesarPagoSandboxRequest(BaseModel):
    referencia: str
    estado: Literal["Pendiente", "Aprobada", "Rechazada", "Cancelada"]
    metodo: Optional[str] = Field(default="Tarjeta de Crédito (Sandbox)")
    mensaje_respuesta: Optional[str] = None

# -------------------------------------------------------------
# Esquemas de Pedidos y Detalles
# -------------------------------------------------------------
class DetallePedidoCreate(BaseModel):
    producto_id: Optional[int] = None
    servicio_id: Optional[int] = None
    tipo_item: Literal["producto", "servicio"] = "producto"
    cantidad: int = Field(..., gt=0)

    @model_validator(mode="after")
    def validate_item_reference(self):
        if self.tipo_item == "producto" and not self.producto_id:
            if self.servicio_id:
                self.tipo_item = "servicio"
            else:
                raise ValueError("Debes indicar producto_id para un ítem de tipo producto.")
        if self.tipo_item == "servicio" and not self.servicio_id:
            raise ValueError("Debes indicar servicio_id para un ítem de tipo servicio.")
        return self

class DetallePedidoResponse(BaseModel):
    id: int
    producto_id: Optional[int] = None
    servicio_id: Optional[int] = None
    tipo_item: str = "producto"
    cantidad: int
    precio_unitario: float
    subtotal: float
    producto: Optional[ProductoResponse] = None
    servicio: Optional[ServicioResponse] = None

    class Config:
        from_attributes = True

class UsuarioResumen(BaseModel):
    id: int
    nombre: str
    apellido: str
    email: Optional[str] = None
    telefono: Optional[str] = None
    subrol: Optional[str] = None

    class Config:
        from_attributes = True


class PedidoCreate(BaseModel):
    cliente_id: Optional[int] = None
    metodo_pago: str = Field(default="Wompi")
    nombre_contacto: Optional[str] = Field(None, max_length=150)
    correo_contacto: Optional[EmailStr] = None
    telefono_contacto: Optional[str] = Field(None, max_length=25)
    direccion_entrega: str = Field(..., min_length=3, max_length=255)
    ciudad: Optional[str] = Field(None, max_length=100)
    departamento: Optional[str] = Field(None, max_length=100)
    notas: Optional[str] = None
    items: List[DetallePedidoCreate] = Field(..., min_length=1)

class PedidoStatusUpdate(BaseModel):
    estado: str = Field(
        ...,
        pattern="^(Pendiente|En Preparacion|Listo en Cocina|En Camino|Completado|Enviado|Entregado|Cancelado)$",
    )

class PedidoResponse(BaseModel):
    id: int
    usuario_id: int
    repostero_id: Optional[int] = None
    repartidor_id: Optional[int] = None
    subtotal: float = 0.0
    costo_envio: float = 0.0
    total: float
    estado: str
    metodo_pago: str
    nombre_contacto: Optional[str] = None
    correo_contacto: Optional[str] = None
    telefono_contacto: Optional[str] = None
    direccion_entrega: str
    ciudad: Optional[str] = None
    departamento: Optional[str] = None
    notas: Optional[str] = None
    fecha_pedido: datetime
    fecha_actualizacion: datetime
    usuario: Optional[UsuarioResumen] = None
    repostero: Optional[UsuarioResumen] = None
    repartidor: Optional[UsuarioResumen] = None
    items: List[DetallePedidoResponse] = []
    pagos: List[PagoResponse] = []

    class Config:
        from_attributes = True


# -------------------------------------------------------------
# Esquemas de Notificaciones
# -------------------------------------------------------------
class NotificacionResponse(BaseModel):
    id: int
    usuario_id: int
    pedido_id: Optional[int] = None
    titulo: str
    mensaje: str
    tipo: str
    leida: bool
    fecha_creacion: datetime

    class Config:
        from_attributes = True


class NotificacionListResponse(BaseModel):
    unread_count: int
    items: List[NotificacionResponse] = []


# -------------------------------------------------------------
# Esquemas de Reseñas / Miniblog de Experiencias
# -------------------------------------------------------------
class ResenaCreate(BaseModel):
    calificacion: int = Field(..., ge=1, le=5)
    comentario: str = Field(..., min_length=3, max_length=250)

    @field_validator("comentario")
    @classmethod
    def validate_comentario(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("El comentario debe tener al menos 3 caracteres.")
        if len(cleaned) > 250:
            raise ValueError("El comentario no puede superar los 250 caracteres.")
        return cleaned


class ResenaAutorResponse(BaseModel):
    id: int
    nombre: str
    apellido: str

    class Config:
        from_attributes = True


class ResenaResponse(BaseModel):
    id: int
    usuario_id: int
    calificacion: int
    comentario: str
    fecha_creacion: datetime
    usuario: Optional[ResenaAutorResponse] = None

    class Config:
        from_attributes = True
