from typing import List, Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Usuario
from app.security import get_optional_current_user
from app.services import chatbot_service

router = APIRouter(prefix="/api/chatbot", tags=["Asistente Virtual (Chatbot)"])


class ChatMessageRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=500)


class ChatMessageResponse(BaseModel):
    reply: str
    understood: bool
    suggestions: List[str] = []


@router.get("/info")
def get_chatbot_info():
    """Consulta información general y preguntas frecuentes de Dulce Delicia."""
    return chatbot_service.get_public_info()


@router.post("/query", response_model=ChatMessageResponse)
@router.post("/message", response_model=ChatMessageResponse)
def send_chatbot_query(
    payload: ChatMessageRequest,
    db: Session = Depends(get_db),
    current_user: Optional[Usuario] = Depends(get_optional_current_user),
):
    """Procesa preguntas del usuario y genera respuestas conectadas a la base de datos."""
    return chatbot_service.process_chat_query(payload.message, db, current_user=current_user)
