from datetime import datetime
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.models import Servicio
from app.schemas import ServicioCreate, ServicioUpdate


def list_services(
    db: Session,
    search: Optional[str] = None,
    solo_activos: bool = True,
) -> List[Servicio]:
    """Lista los servicios ofrecidos por Dulce Delicia."""
    query = db.query(Servicio)
    if solo_activos:
        query = query.filter(Servicio.activo == True)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (Servicio.nombre.ilike(term))
            | (Servicio.descripcion.ilike(term))
            | (Servicio.caracteristicas.ilike(term))
        )
    return query.order_by(Servicio.id.asc()).all()


def get_service_or_404(service_id: int, db: Session) -> Servicio:
    """Obtiene un servicio por ID o lanza 404."""
    servicio = db.query(Servicio).filter(Servicio.id == service_id).first()
    if not servicio:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Servicio no encontrado")
    return servicio


def create_service(serv_in: ServicioCreate, db: Session) -> Servicio:
    """Registra un nuevo servicio en el catálogo."""
    nuevo = Servicio(
        nombre=serv_in.nombre.strip(),
        descripcion=serv_in.descripcion.strip(),
        caracteristicas=serv_in.caracteristicas.strip() if serv_in.caracteristicas else None,
        condiciones=serv_in.condiciones.strip(),
        precio=serv_in.precio,
        precio_referencial=serv_in.precio_referencial.strip() if serv_in.precio_referencial else None,
        duracion_estimada=serv_in.duracion_estimada.strip() if serv_in.duracion_estimada else None,
        imagen_url=serv_in.imagen_url,
        activo=serv_in.activo,
        fecha_creacion=datetime.utcnow(),
        fecha_actualizacion=datetime.utcnow(),
    )
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return nuevo


def update_service(service_id: int, serv_in: ServicioUpdate, db: Session) -> Servicio:
    """Actualiza parcial o totalmente un servicio."""
    servicio = get_service_or_404(service_id, db)
    update_data = serv_in.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        if isinstance(value, str) and field in (
            "nombre", "descripcion", "caracteristicas", "condiciones", "precio_referencial", "duracion_estimada"
        ):
            value = value.strip()
        setattr(servicio, field, value)

    servicio.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(servicio)
    return servicio


def delete_service(service_id: int, db: Session) -> dict:
    """Elimina un servicio o lo desactiva si ya está asociado a pedidos."""
    servicio = get_service_or_404(service_id, db)
    if servicio.detalles and len(servicio.detalles) > 0:
        servicio.activo = False
        servicio.fecha_actualizacion = datetime.utcnow()
        db.commit()
        return {
            "message": "El servicio se ha desactivado para proteger el historial de pedidos.",
            "id": service_id,
            "desactivado": True,
        }

    db.delete(servicio)
    db.commit()
    return {
        "message": "Servicio eliminado exitosamente.",
        "id": service_id,
        "desactivado": False,
    }
