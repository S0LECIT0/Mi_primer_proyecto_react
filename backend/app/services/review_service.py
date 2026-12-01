import re
import unicodedata
from datetime import datetime
from typing import List
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.models import Resena, Usuario
from app.schemas import ResenaCreate

PALABRAS_PROHIBIDAS = {
    "puta", "puto", "putas", "putos", "hijueputa", "hijuputa", "hpta",
    "malparido", "malparida", "gonorrea", "mierda", "verga", "careverga",
    "monda", "caremonda", "pirobo", "piroba", "zorra", "pendejo", "pendeja",
    "imbecil", "cabron", "cabrona", "culero", "culera", "chingar", "follar",
    "mamaguevo", "maricon", "marica", "hp",
}


def _normalize_text(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text.lower())
    return "".join(c for c in nfkd if not unicodedata.combining(c))


def contains_profanity(text: str) -> bool:
    normalized = _normalize_text(text)
    tokens = re.findall(r"[a-z0-9]+", normalized)
    return any(tok in PALABRAS_PROHIBIDAS for tok in tokens)


def list_reviews(db: Session) -> List[Resena]:
    """Lista todas las reseñas ordenadas de la más reciente a la más antigua."""
    return (
        db.query(Resena)
        .options(joinedload(Resena.usuario))
        .order_by(Resena.fecha_creacion.desc(), Resena.id.desc())
        .all()
    )


def create_review(review_in: ResenaCreate, user: Usuario, db: Session) -> Resena:
    """Crea una reseña para el miniblog asociada al usuario autenticado."""
    cleaned_comment = review_in.comentario.strip()
    if contains_profanity(cleaned_comment):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tu comentario contiene lenguaje inapropiado y no puede publicarse.",
        )

    nueva = Resena(
        usuario_id=user.id,
        calificacion=review_in.calificacion,
        comentario=cleaned_comment,
        fecha_creacion=datetime.utcnow(),
    )
    db.add(nueva)
    db.commit()
    db.refresh(nueva)
    return (
        db.query(Resena)
        .options(joinedload(Resena.usuario))
        .filter(Resena.id == nueva.id)
        .first()
    )


def delete_review(review_id: int, user: Usuario, db: Session) -> dict:
    """Permite al autor o a un Administrador eliminar una reseña."""
    resena = db.query(Resena).filter(Resena.id == review_id).first()
    if not resena:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comentario no encontrado")

    is_admin = user.rol_id == 1 or (user.rol and user.rol.nombre == "Administrador")
    if resena.usuario_id != user.id and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo puedes eliminar tus propios comentarios.",
        )

    db.delete(resena)
    db.commit()
    return {"message": "Comentario eliminado correctamente.", "id": review_id}
