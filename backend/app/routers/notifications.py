from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Usuario
from app.schemas import MessageResponse, NotificacionListResponse, NotificacionResponse
from app.security import get_current_user
from app.services import notification_service

router = APIRouter(prefix="/api/notifications", tags=["Notificaciones"])


@router.get("", response_model=NotificacionListResponse)
def get_my_notifications(
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return notification_service.list_user_notifications(db, current_user)


@router.put("/read-all", response_model=MessageResponse, status_code=status.HTTP_200_OK)
def read_all_notifications(
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return notification_service.mark_all_notifications_read(db, current_user)


@router.put("/{notification_id}/read", response_model=NotificacionResponse)
def read_notification(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return notification_service.mark_notification_read(db, notification_id, current_user)
