from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload
from app.config import settings
from app.models import Pedido, DetallePedido, Producto, Servicio, Usuario, Pago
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
        joinedload(Pedido.items).joinedload(DetallePedido.servicio),
        joinedload(Pedido.pagos).joinedload(Pago.transacciones),
    )


def _get_loaded_order(order_id: int, db: Session) -> Optional[Pedido]:
    return _base_order_query(db).filter(Pedido.id == order_id).first()


def _parse_date_boundary(value: Optional[str], end_of_day: bool = False) -> Optional[datetime]:
    if not value:
        return None
    try:
        dt = datetime.strptime(value.strip(), "%Y-%m-%d")
        if end_of_day:
            return dt + timedelta(days=1) - timedelta(microseconds=1)
        return dt
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Formato de fecha inválido. Usa YYYY-MM-DD.",
        )


def list_orders(
    current_user: Usuario,
    db: Session,
    estado: Optional[str] = None,
    search: Optional[str] = None,
    fecha_inicio: Optional[str] = None,
    fecha_fin: Optional[str] = None,
) -> List[Pedido]:
    """Lista pedidos según rol, con filtros opcionales de estado, búsqueda y fechas."""
    query = _base_order_query(db)

    if current_user.rol_id == 3 or (current_user.rol and current_user.rol.nombre == "Cliente"):
        query = query.filter(Pedido.usuario_id == current_user.id)

    if estado:
        query = query.filter(Pedido.estado == estado)

    dt_inicio = _parse_date_boundary(fecha_inicio, end_of_day=False)
    dt_fin = _parse_date_boundary(fecha_fin, end_of_day=True)
    if dt_inicio:
        query = query.filter(Pedido.fecha_pedido >= dt_inicio)
    if dt_fin:
        query = query.filter(Pedido.fecha_pedido <= dt_fin)

    if search and search.strip():
        term = search.strip()
        conditions = [
            Pedido.nombre_contacto.ilike(f"%{term}%"),
            Pedido.correo_contacto.ilike(f"%{term}%"),
            Pedido.usuario.has(
                or_(
                    Usuario.nombre.ilike(f"%{term}%"),
                    Usuario.apellido.ilike(f"%{term}%"),
                    Usuario.email.ilike(f"%{term}%"),
                )
            ),
        ]
        cleaned_id = term.lstrip("#")
        if cleaned_id.isdigit():
            conditions.append(Pedido.id == int(cleaned_id))
        query = query.filter(or_(*conditions))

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
    """Crea un pedido (productos y/o servicios), calcula subtotal/envío/total y notifica."""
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
        subtotal=0.00,
        costo_envio=0.00,
        total=0.00,
        estado="Pendiente",
        metodo_pago=order_in.metodo_pago,
        nombre_contacto=(order_in.nombre_contacto or _full_name(target_user)).strip(),
        correo_contacto=(order_in.correo_contacto or target_user.email).strip(),
        telefono_contacto=(order_in.telefono_contacto or target_user.telefono or "").strip() or None,
        direccion_entrega=order_in.direccion_entrega.strip(),
        ciudad=(order_in.ciudad or "Medellín").strip(),
        departamento=(order_in.departamento or "Antioquia").strip(),
        notas=order_in.notas.strip() if order_in.notas else None,
        fecha_pedido=datetime.utcnow(),
        fecha_actualizacion=datetime.utcnow(),
    )
    db.add(nuevo_pedido)
    db.flush()

    subtotal_calculado = 0.0
    tiene_productos_fisicos = False

    for item in order_in.items:
        if item.tipo_item == "servicio" or (item.servicio_id and not item.producto_id):
            servicio = db.query(Servicio).filter(Servicio.id == item.servicio_id).first()
            if not servicio or not servicio.activo:
                db.rollback()
                raise HTTPException(
                    status_code=400,
                    detail=f"El servicio con ID {item.servicio_id} no está disponible.",
                )
            precio_unit = float(servicio.precio)
            line_subtotal = precio_unit * item.cantidad
            subtotal_calculado += line_subtotal

            detalle = DetallePedido(
                pedido_id=nuevo_pedido.id,
                producto_id=None,
                servicio_id=servicio.id,
                tipo_item="servicio",
                cantidad=item.cantidad,
                precio_unitario=servicio.precio,
                subtotal=line_subtotal,
            )
            db.add(detalle)
        else:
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

            tiene_productos_fisicos = True
            precio_unit = float(producto.precio)
            line_subtotal = precio_unit * item.cantidad
            subtotal_calculado += line_subtotal
            producto.stock -= item.cantidad

            detalle = DetallePedido(
                pedido_id=nuevo_pedido.id,
                producto_id=producto.id,
                servicio_id=None,
                tipo_item="producto",
                cantidad=item.cantidad,
                precio_unitario=producto.precio,
                subtotal=line_subtotal,
            )
            db.add(detalle)

    if subtotal_calculado >= settings.FREE_SHIPPING_THRESHOLD or not tiene_productos_fisicos:
        costo_envio = 0.0
    else:
        costo_envio = float(settings.DEFAULT_SHIPPING_COST)

    total_calculado = subtotal_calculado + costo_envio
    nuevo_pedido.subtotal = subtotal_calculado
    nuevo_pedido.costo_envio = costo_envio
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


def get_sales_report(
    db: Session,
    fecha_inicio: Optional[str] = None,
    fecha_fin: Optional[str] = None,
) -> dict:
    """Genera un reporte básico de ventas para el panel administrativo."""
    query = _base_order_query(db)
    dt_inicio = _parse_date_boundary(fecha_inicio, end_of_day=False)
    dt_fin = _parse_date_boundary(fecha_fin, end_of_day=True)
    if dt_inicio:
        query = query.filter(Pedido.fecha_pedido >= dt_inicio)
    if dt_fin:
        query = query.filter(Pedido.fecha_pedido <= dt_fin)

    orders = query.order_by(Pedido.fecha_pedido.desc()).all()
    valid_orders = [o for o in orders if o.estado != "Cancelado"]

    total_ingresos = sum(float(o.total or 0) for o in valid_orders)
    ticket_promedio = (total_ingresos / len(valid_orders)) if valid_orders else 0.0

    por_estado = {}
    por_metodo_pago = {}
    por_estado_pago = {"Aprobada": 0, "Pendiente": 0, "Rechazada": 0, "Cancelada": 0, "Sin pasarela": 0}
    productos_vendidos = {}

    for o in orders:
        por_estado[o.estado] = por_estado.get(o.estado, 0) + 1
        if o.estado != "Cancelado":
            por_metodo_pago[o.metodo_pago] = por_metodo_pago.get(o.metodo_pago, 0) + float(o.total or 0)

        if o.pagos:
            ultimo_pago = sorted(o.pagos, key=lambda p: p.id, reverse=True)[0]
            por_estado_pago[ultimo_pago.estado] = por_estado_pago.get(ultimo_pago.estado, 0) + 1
        else:
            por_estado_pago["Sin pasarela"] += 1

        if o.estado != "Cancelado":
            for item in o.items:
                nombre = (
                    item.producto.nombre
                    if item.producto
                    else (item.servicio.nombre if item.servicio else "Ítem")
                )
                entry = productos_vendidos.setdefault(
                    nombre, {"nombre": nombre, "tipo": item.tipo_item, "cantidad": 0, "total": 0.0}
                )
                entry["cantidad"] += item.cantidad
                entry["total"] += float(item.subtotal or 0)

    top_items = sorted(productos_vendidos.values(), key=lambda x: x["total"], reverse=True)[:8]

    return {
        "fecha_inicio": fecha_inicio,
        "fecha_fin": fecha_fin,
        "total_pedidos": len(orders),
        "pedidos_validos": len(valid_orders),
        "pedidos_cancelados": len(orders) - len(valid_orders),
        "total_ingresos": round(total_ingresos, 2),
        "ticket_promedio": round(ticket_promedio, 2),
        "por_estado": por_estado,
        "por_metodo_pago": por_metodo_pago,
        "por_estado_pago": por_estado_pago,
        "top_items": top_items,
    }
