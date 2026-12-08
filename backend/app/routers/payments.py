from typing import Any, Dict, List
from fastapi import APIRouter, Body, Depends, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Usuario
from app.schemas import (
    IniciarPagoRequest,
    IniciarPagoResponse,
    PagoResponse,
    ProcesarPagoSandboxRequest,
)
from app.security import get_current_user
from app.services import payment_service

router = APIRouter(prefix="/api/payments", tags=["Pagos y Pasarela"])


@router.post("/initiate", response_model=IniciarPagoResponse, status_code=status.HTTP_201_CREATED)
def initiate_payment(
    req: IniciarPagoRequest,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    """Inicia una transacción de pago con firma de integridad desde el servidor."""
    return payment_service.initiate_payment(req, current_user, db)


@router.post("/sandbox/process", response_model=PagoResponse)
def process_sandbox_payment(
    req: ProcesarPagoSandboxRequest,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    """Simula la respuesta de la pasarela Wompi Sandbox (Pendiente, Aprobada, Rechazada, Cancelada)."""
    return payment_service.process_sandbox_payment(req, current_user, db)


@router.get("/status/{referencia}", response_model=PagoResponse)
def get_payment_status(
    referencia: str,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    """Consulta el estado actual de una transacción de pago por referencia."""
    return payment_service.get_payment_by_reference(referencia, current_user, db)


@router.get("/order/{pedido_id}", response_model=List[PagoResponse])
def get_order_payments(
    pedido_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    """Lista los pagos y transacciones asociados a un pedido."""
    return payment_service.list_order_payments(pedido_id, current_user, db)


@router.post("/webhook")
def payment_webhook(
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
):
    """Recibe y procesa notificaciones asíncronas de la pasarela mediante Webhooks."""
    return payment_service.handle_webhook(payload, db)
