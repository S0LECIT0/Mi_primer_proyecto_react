from datetime import datetime
from typing import List
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.models import Direccion, Usuario
from app.schemas import DireccionCreate, DireccionUpdate


def list_user_addresses(current_user: Usuario, db: Session) -> List[Direccion]:
    """Lista las direcciones registradas del usuario autenticado."""
    return (
        db.query(Direccion)
        .filter(Direccion.usuario_id == current_user.id)
        .order_by(Direccion.es_principal.desc(), Direccion.id.desc())
        .all()
    )


def get_address_or_404(address_id: int, current_user: Usuario, db: Session) -> Direccion:
    direccion = db.query(Direccion).filter(Direccion.id == address_id).first()
    if not direccion:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dirección no encontrada")
    if direccion.usuario_id != current_user.id and current_user.rol_id != 1:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No tienes permiso sobre esta dirección.")
    return direccion


def create_address(addr_in: DireccionCreate, current_user: Usuario, db: Session) -> Direccion:
    if addr_in.es_principal:
        db.query(Direccion).filter(Direccion.usuario_id == current_user.id).update({"es_principal": False})

    nueva = Direccion(
        usuario_id=current_user.id,
        alias=addr_in.alias.strip(),
        direccion=addr_in.direccion.strip(),
        ciudad=addr_in.ciudad.strip(),
        departamento=addr_in.departamento.strip(),
        referencia=addr_in.referencia.strip() if addr_in.referencia else None,
        es_principal=addr_in.es_principal,
        fecha_creacion=datetime.utcnow(),
    )
    db.add(nueva)
    db.commit()
    db.refresh(nueva)
    return nueva


def update_address(address_id: int, addr_in: DireccionUpdate, current_user: Usuario, db: Session) -> Direccion:
    direccion = get_address_or_404(address_id, current_user, db)
    update_data = addr_in.model_dump(exclude_unset=True)

    if update_data.get("es_principal"):
        db.query(Direccion).filter(
            Direccion.usuario_id == direccion.usuario_id,
            Direccion.id != direccion.id,
        ).update({"es_principal": False})

    for field, value in update_data.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(direccion, field, value)

    db.commit()
    db.refresh(direccion)
    return direccion


def delete_address(address_id: int, current_user: Usuario, db: Session) -> dict:
    direccion = get_address_or_404(address_id, current_user, db)
    db.delete(direccion)
    db.commit()
    return {"message": "Dirección eliminada correctamente.", "id": address_id}
