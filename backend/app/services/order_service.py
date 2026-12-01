from datetime import datetime
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.models import Pedido, DetallePedido, Producto, Usuario
from app.schemas import PedidoCreate
from app.services import notification_service


def _full_name(user: Usuario) -> str:
    return f"{user.nombre} {user.apellido}".strip()


def _is_admin(user: Usuario) -> bool:
    return user.rol_id == 1 or (user.rol is not None and user.rol.nombre == "Administrador")


def _require_employee_subrol(user: Usuario, expected_subrol: str) -> None:
    if user.rol_id != 2:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Esta acción es exclusiva para empleados con subrol {expected_subrol}.",
        )
    if not user.subrol:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tu cuenta de empleado aún no tiene subrol asignado. Solicita al Administrador asignarte como Repostero o Repartidor.",
        )
    if user.subrol != expected_subrol:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Esta acción corresponde a {expected_subrol}, y tu subrol actual es {user.subrol}.",
        )


def _base_order_query(db: Session):
    return db.query(Pedido).options(
        joinedload(Pedido.usuario),
        joinedload(Pedido.repostero),
        joinedload(Pedido.repartidor),
        joinedload(Pedido.items).joinedload(DetallePedido.producto),
    )


def _get_loaded_order(order_id: int, db: Session) -> Optional[Pedido]:
    return _base_order_query(db).filter(Pedido.id == order_id).first()


def list_orders(current_user: Usuario, db: Session, estado: Optional[str] = None) -> List[Pedido]:
    """Lista pedidos según el rol del usuario autenticado."""
    query = _base_order_query(db)

    if current_user.rol_id == 3 or (current_user.rol and current_user.rol.nombre == "Cliente"):
        query = query.filter(Pedido.usuario_id == current_user.id)

    if estado:
        query = query.filter(Pedido.estado == estado)

    return query.order_by(Pedido.fecha_pedido.desc(), Pedido.id.desc()).all()


def get_order_or_404(order_id: int, current_user: Usuario, db: Session) -> Pedido:
    """Obtiene un pedido por ID validando que un cliente solo vea los suyos."""
    pedido = _get_loaded_order(order_id, db)
    if not pedido:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado")

    if current_user.rol_id == 3 and pedido.usuario_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Acceso denegado a este pedido.")

    return pedido


def create_order(order_in: PedidoCreate, current_user: Usuario, db: Session) -> Pedido:
    """Crea un pedido en estado Pendiente, descuenta stock y notifica a los Reposteros."""
    target_user = current_user
    if order_in.cliente_id is not None and order_in.cliente_id != current_user.id:
        if current_user.rol_id not in (1, 2):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No puedes registrar pedidos a nombre de otro usuario.",
            )
        target_user = db.query(Usuario).filter(Usuario.id == order_in.cliente_id).first()
        if not target_user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="El cliente seleccionado no existe.",
            )

    nuevo_pedido = Pedido(
        usuario_id=target_user.id,
        total=0.00,
        estado="Pendiente",
        metodo_pago=order_in.metodo_pago,
        direccion_entrega=order_in.direccion_entrega.strip(),
        notas=order_in.notas.strip() if order_in.notas else None,
        fecha_pedido=datetime.utcnow(),
        fecha_actualizacion=datetime.utcnow(),
    )
    db.add(nuevo_pedido)
    db.flush()

    total_calculado = 0.0

    for item in order_in.items:
        producto = db.query(Producto).filter(Producto.id == item.producto_id).first()
        if not producto or not producto.activo:
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail=f"El producto con ID {item.producto_id} no está disponible.",
            )
        if producto.stock < item.cantidad:
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail=f"Stock insuficiente para '{producto.nombre}'. Disponible: {producto.stock}, Solicitado: {item.cantidad}",
            )

        subtotal = float(producto.precio) * item.cantidad
        total_calculado += subtotal
        producto.stock -= item.cantidad

        detalle = DetallePedido(
            pedido_id=nuevo_pedido.id,
            producto_id=producto.id,
            cantidad=item.cantidad,
            precio_unitario=producto.precio,
            subtotal=subtotal,
        )
        db.add(detalle)

    nuevo_pedido.total = total_calculado

    notification_service.notify_by_role(
        db=db,
        rol_id=2,
        subrol="Repostero",
        pedido_id=nuevo_pedido.id,
        titulo=f"Nuevo pedido #{nuevo_pedido.id} pendiente",
        mensaje=f"Cliente: {_full_name(target_user)} · Total: ${total_calculado:,.0f}. Elige tomarlo en Pedidos y Cocina.",
        tipo="nuevo_pedido",
    )

    db.commit()
    return _get_loaded_order(nuevo_pedido.id, db)


def claim_kitchen_order(order_id: int, current_user: Usuario, db: Session) -> Pedido:
    """Permite a un Repostero tomar un pedido Pendiente para prepararlo."""
    _require_employee_subrol(current_user, "Repostero")

    pedido = _get_loaded_order(order_id, db)
    if not pedido:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado")

    if pedido.estado != "Pendiente" or pedido.repostero_id is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Este pedido ya fue tomado por otro repostero o ya no está pendiente.",
        )

    pedido.repostero_id = current_user.id
    pedido.estado = "En Preparacion"
    pedido.fecha_actualizacion = datetime.utcnow()

    notification_service.mark_claim_notifications_read(
        db=db,
        pedido_id=pedido.id,
        tipo="nuevo_pedido",
        subrol="Repostero",
    )

    db.commit()
    return _get_loaded_order(order_id, db)


def finish_kitchen_order(order_id: int, current_user: Usuario, db: Session) -> Pedido:
    """El Repostero marca el pedido como listo en cocina; notifica a Repartidores y Administrador."""
    pedido = _get_loaded_order(order_id, db)
    if not pedido:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado")

    if pedido.estado != "En Preparacion":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Solo se pueden completar en cocina pedidos que estén 'En Preparacion'.",
        )

    if not _is_admin(current_user):
        _require_employee_subrol(current_user, "Repostero")
        if pedido.repostero_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo el repostero que tomó este pedido puede marcarlo como listo en cocina.",
            )

    pedido.estado = "Listo en Cocina"
    pedido.fecha_actualizacion = datetime.utcnow()

    repostero_nombre = _full_name(pedido.repostero) if pedido.repostero else _full_name(current_user)

    notification_service.notify_by_role(
        db=db,
        rol_id=2,
        subrol="Repartidor",
        pedido_id=pedido.id,
        titulo=f"Pedido #{pedido.id} listo para entrega",
        mensaje=f"Preparado por {repostero_nombre}. Dirección: {pedido.direccion_entrega}. Tómalo para llevarlo.",
        tipo="listo_cocina",
    )
    notification_service.notify_by_role(
        db=db,
        rol_id=1,
        pedido_id=pedido.id,
        titulo=f"Pedido #{pedido.id} ya está en la cocina",
        mensaje=f"{repostero_nombre} terminó el pedido #{pedido.id} y ya está listo en la cocina esperando repartidor.",
        tipo="listo_cocina",
    )

    db.commit()
    return _get_loaded_order(order_id, db)


def claim_delivery_order(order_id: int, current_user: Usuario, db: Session) -> Pedido:
    """Permite a un Repartidor tomar un pedido Listo en Cocina; pasa a En Camino y notifica al Admin."""
    _require_employee_subrol(current_user, "Repartidor")

    pedido = _get_loaded_order(order_id, db)
    if not pedido:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado")

    if pedido.estado != "Listo en Cocina" or pedido.repartidor_id is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Este pedido ya fue tomado por otro repartidor o aún no está listo en cocina.",
        )

    pedido.repartidor_id = current_user.id
    pedido.estado = "En Camino"
    pedido.fecha_actualizacion = datetime.utcnow()

    notification_service.mark_claim_notifications_read(
        db=db,
        pedido_id=pedido.id,
        tipo="listo_cocina",
        subrol="Repartidor",
    )
    notification_service.notify_by_role(
        db=db,
        rol_id=1,
        pedido_id=pedido.id,
        titulo=f"Pedido #{pedido.id} en camino",
        mensaje=f"El repartidor {_full_name(current_user)} tomó el pedido #{pedido.id} y va en camino a {pedido.direccion_entrega}.",
        tipo="en_camino",
    )

    db.commit()
    return _get_loaded_order(order_id, db)


def complete_delivery_order(order_id: int, current_user: Usuario, db: Session) -> Pedido:
    """El Repartidor marca el pedido como entregado (Completado) y notifica al Administrador."""
    pedido = _get_loaded_order(order_id, db)
    if not pedido:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado")

    if pedido.estado != "En Camino":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Solo se pueden completar entregas que estén 'En Camino'.",
        )

    if not _is_admin(current_user):
        _require_employee_subrol(current_user, "Repartidor")
        if pedido.repartidor_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo el repartidor asignado a este pedido puede marcarlo como completado.",
            )

    pedido.estado = "Completado"
    pedido.fecha_actualizacion = datetime.utcnow()

    repartidor_nombre = _full_name(pedido.repartidor) if pedido.repartidor else _full_name(current_user)

    notification_service.notify_by_role(
        db=db,
        rol_id=1,
        pedido_id=pedido.id,
        titulo=f"Pedido #{pedido.id} completado",
        mensaje=f"El repartidor {repartidor_nombre} entregó el pedido #{pedido.id}. Estado: Completado.",
        tipo="completado",
    )

    db.commit()
    return _get_loaded_order(order_id, db)


def update_order_status(order_id: int, estado: str, db: Session) -> Pedido:
    """Actualiza manualmente el estado de un pedido (uso administrativo)."""
    pedido = _get_loaded_order(order_id, db)
    if not pedido:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado")

    pedido.estado = estado
    pedido.fecha_actualizacion = datetime.utcnow()
    db.commit()
    return _get_loaded_order(order_id, db)
