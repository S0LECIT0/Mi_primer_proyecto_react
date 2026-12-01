from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Usuario
from app.schemas import ResenaCreate, ResenaResponse
from app.security import get_current_user
from app.services import review_service

router = APIRouter(prefix="/api/reviews", tags=["Reseñas y Miniblog"])


@router.get("", response_model=List[ResenaResponse])
def get_reviews(db: Session = Depends(get_db)):
    return review_service.list_reviews(db)


@router.post("", response_model=ResenaResponse, status_code=status.HTTP_201_CREATED)
def create_review(
    review_in: ResenaCreate,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return review_service.create_review(review_in, current_user, db)


@router.delete("/{review_id}", status_code=status.HTTP_200_OK)
def delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return review_service.delete_review(review_id, current_user, db)
