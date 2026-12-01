from datetime import datetime
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.models import Notificacion, Usuario


def notify_by_role(
    db: Session,
    rol_id: int,
    titulo: str,
    mensaje: str,
    tipo: str,
    pedido_id: Optional[int] = None,
    subrol: Optional[str] = None,
) -> None:
    """Crea notificaciones para todos los usuarios activos que coincidan con el rol y subrol."""
    query = db.query(Usuario).filter(Usuario.activo == True, Usuario.rol_id == rol_id)
    if subrol is not None:
        query = query.filter(Usuario.subrol == subrol)

    recipients = query.all()
    now = datetime.utcnow()
    for recipient in recipients:
        db.add(
            Notificacion(
                usuario_id=recipient.id,
                pedido_id=pedido_id,
                titulo=titulo,
                mensaje=mensaje,
                tipo=tipo,
                leida=False,
                fecha_creacion=now,
            )
        )


def mark_claim_notifications_read(
    db: Session,
    pedido_id: int,
    tipo: str,
    subrol: Optional[str] = None,
) -> None:
    """Marca como leídas las notificaciones de disponibilidad de un pedido ya tomado."""
    query = db.query(Notificacion).filter(
        Notificacion.pedido_id == pedido_id,
        Notificacion.tipo == tipo,
        Notificacion.leida == False,
    )
    if subrol is not None:
        sub_user_ids = [
            uid for (uid,) in db.query(Usuario.id).filter(Usuario.subrol == subrol).all()
        ]
        if not sub_user_ids:
            return
        query = query.filter(Notificacion.usuario_id.in_(sub_user_ids))

    query.update({"leida": True}, synchronize_session=False)


def list_user_notifications(db: Session, current_user: Usuario, limit: int = 30) -> dict:
    """Obtiene las notificaciones del usuario autenticado y el conteo de no leídas."""
    items = (
        db.query(Notificacion)
        .filter(Notificacion.usuario_id == current_user.id)
        .order_by(Notificacion.leida.asc(), Notificacion.fecha_creacion.desc(), Notificacion.id.desc())
        .limit(limit)
        .all()
    )
    unread_count = (
        db.query(Notificacion)
        .filter(Notificacion.usuario_id == current_user.id, Notificacion.leida == False)
        .count()
    )
    return {"unread_count": unread_count, "items": items}


def mark_notification_read(db: Session, notification_id: int, current_user: Usuario) -> Notificacion:
    """Marca una notificación individual como leída."""
    notif = (
        db.query(Notificacion)
        .filter(Notificacion.id == notification_id, Notificacion.usuario_id == current_user.id)
        .first()
    )
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notificación no encontrada")
    notif.leida = True
    db.commit()
    db.refresh(notif)
    return notif


def mark_all_notifications_read(db: Session, current_user: Usuario) -> dict:
    """Marca todas las notificaciones del usuario autenticado como leídas."""
    db.query(Notificacion).filter(
        Notificacion.usuario_id == current_user.id,
        Notificacion.leida == False,
    ).update({"leida": True}, synchronize_session=False)
    db.commit()
    return {"message": "Todas las notificaciones fueron marcadas como leídas."}
