import hashlib
import json
import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.config import settings
from app.models import Pago, Transaccion, Pedido, Usuario
from app.schemas import IniciarPagoRequest, ProcesarPagoSandboxRequest
from app.services import notification_service

WOMPI_STATUS_MAP = {
    "APPROVED": "Aprobada",
    "DECLINED": "Rechazada",
    "ERROR": "Rechazada",
    "VOIDED": "Cancelada",
    "PENDING": "Pendiente",
    "Aprobada": "Aprobada",
    "Rechazada": "Rechazada",
    "Cancelada": "Cancelada",
    "Pendiente": "Pendiente",
}

DEFAULT_STATUS_MESSAGES = {
    "Aprobada": "Transacción aprobada exitosamente por la pasarela Wompi (Sandbox).",
    "Pendiente": "Tu pago está pendiente de confirmación por parte de la entidad financiera.",
    "Rechazada": "La transacción fue rechazada por la entidad emisora. Verifica tus datos o intenta con otro medio.",
    "Cancelada": "El proceso de pago fue cancelado por el usuario.",
}


def _compute_wompi_signature(referencia: str, monto_centavos: int, moneda: str) -> str:
    raw = f"{referencia}{monto_centavos}{moneda}{settings.WOMPI_INTEGRITY_SECRET}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _get_order_for_payment(pedido_id: int, current_user: Usuario, db: Session) -> Pedido:
    pedido = db.query(Pedido).filter(Pedido.id == pedido_id).first()
    if not pedido:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado")
    if current_user.rol_id == 3 and pedido.usuario_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No tienes permiso para pagar este pedido.",
        )
    if pedido.estado == "Cancelado":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No es posible iniciar un pago sobre un pedido cancelado.",
        )
    return pedido


def initiate_payment(req: IniciarPagoRequest, current_user: Usuario, db: Session) -> dict:
    """Genera una intención de pago y firma de integridad desde el servidor."""
    pedido = _get_order_for_payment(req.pedido_id, current_user, db)

    already_approved = (
        db.query(Pago)
        .filter(Pago.pedido_id == pedido.id, Pago.estado == "Aprobada")
        .first()
    )
    if already_approved:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El pedido #{pedido.id} ya cuenta con un pago aprobado.",
        )

    referencia = f"DD-{pedido.id}-{uuid.uuid4().hex[:8].upper()}"
    monto = float(pedido.total)
    monto_centavos = int(round(monto * 100))
    moneda = "COP"
    firma = _compute_wompi_signature(referencia, monto_centavos, moneda)

    pago = Pago(
        pedido_id=pedido.id,
        usuario_id=current_user.id,
        pasarela=req.pasarela or settings.PAYMENT_GATEWAY_PROVIDER,
        metodo_pago=req.metodo_pago,
        monto=monto,
        moneda=moneda,
        estado="Pendiente",
        referencia_externa=referencia,
        fecha_creacion=datetime.utcnow(),
        fecha_actualizacion=datetime.utcnow(),
    )
    db.add(pago)
    db.flush()

    tx = Transaccion(
        pago_id=pago.id,
        pedido_id=pedido.id,
        referencia=referencia,
        transaccion_pasarela_id=f"wompi_init_{uuid.uuid4().hex[:10]}",
        pasarela=pago.pasarela,
        metodo=req.metodo_pago,
        monto=monto,
        estado="Pendiente",
        mensaje_respuesta="Sesión de pago iniciada en ambiente Sandbox.",
        payload_respuesta=json.dumps(
            {
                "sandbox": settings.WOMPI_SANDBOX_MODE,
                "reference": referencia,
                "amount_in_cents": monto_centavos,
                "currency": moneda,
            }
        ),
        fecha_transaccion=datetime.utcnow(),
    )
    db.add(tx)
    pedido.metodo_pago = req.metodo_pago
    pedido.fecha_actualizacion = datetime.utcnow()

    db.commit()
    pago_loaded = (
        db.query(Pago)
        .options(joinedload(Pago.transacciones))
        .filter(Pago.id == pago.id)
        .first()
    )

    return {
        "pago": pago_loaded,
        "public_key": settings.WOMPI_PUBLIC_KEY,
        "referencia": referencia,
        "monto_centavos": monto_centavos,
        "moneda": moneda,
        "firma_integridad": firma,
        "sandbox": settings.WOMPI_SANDBOX_MODE,
        "checkout_url": f"/pago-pasarela?ref={referencia}",
    }


def _apply_transaction_update(
    pago: Pago,
    nuevo_estado: str,
    metodo: Optional[str],
    mensaje: Optional[str],
    pasarela_tx_id: Optional[str],
    raw_payload: dict,
    db: Session,
) -> Pago:
    estado_norm = WOMPI_STATUS_MAP.get(nuevo_estado, "Pendiente")
    pago.estado = estado_norm
    if metodo:
        pago.metodo_pago = metodo
    pago.fecha_actualizacion = datetime.utcnow()

    tx = Transaccion(
        pago_id=pago.id,
        pedido_id=pago.pedido_id,
        referencia=pago.referencia_externa,
        transaccion_pasarela_id=pasarela_tx_id or f"wompi_tx_{uuid.uuid4().hex[:12]}",
        pasarela=pago.pasarela,
        metodo=metodo or pago.metodo_pago,
        monto=pago.monto,
        estado=estado_norm,
        mensaje_respuesta=mensaje or DEFAULT_STATUS_MESSAGES.get(estado_norm),
        payload_respuesta=json.dumps(raw_payload, ensure_ascii=False),
        fecha_transaccion=datetime.utcnow(),
    )
    db.add(tx)

    pedido = db.query(Pedido).filter(Pedido.id == pago.pedido_id).first()
    if pedido:
        if metodo:
            pedido.metodo_pago = metodo
        pedido.fecha_actualizacion = datetime.utcnow()

    if estado_norm == "Aprobada":
        notification_service.notify_by_role(
            db=db,
            rol_id=1,
            pedido_id=pago.pedido_id,
            titulo=f"Pago aprobado - Pedido #{pago.pedido_id}",
            mensaje=f"Referencia {pago.referencia_externa} aprobada por ${float(pago.monto):,.0f} COP ({pago.pasarela}).",
            tipo="pago_aprobado",
        )

    db.commit()
    return (
        db.query(Pago)
        .options(joinedload(Pago.transacciones))
        .filter(Pago.id == pago.id)
        .first()
    )


def process_sandbox_payment(req: ProcesarPagoSandboxRequest, current_user: Usuario, db: Session) -> Pago:
    """Procesa el resultado simulado de la pasarela Wompi Sandbox."""
    pago = db.query(Pago).filter(Pago.referencia_externa == req.referencia).first()
    if not pago:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Referencia de pago no encontrada")

    if current_user.rol_id == 3 and pago.usuario_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Acceso denegado a este pago.")

    payload = {
        "sandbox": True,
        "provider": pago.pasarela,
        "reference": pago.referencia_externa,
        "status": req.estado,
        "method": req.metodo,
        "processed_at": datetime.utcnow().isoformat(),
    }
    return _apply_transaction_update(
        pago=pago,
        nuevo_estado=req.estado,
        metodo=req.metodo,
        mensaje=req.mensaje_respuesta,
        pasarela_tx_id=f"wompi_sbx_{uuid.uuid4().hex[:10].upper()}",
        raw_payload=payload,
        db=db,
    )


def handle_webhook(payload: dict, db: Session) -> dict:
    """Recibe notificaciones Webhook de Wompi (u otra pasarela compatible)."""
    data_obj = payload.get("data") or {}
    tx_obj = data_obj.get("transaction") or payload
    referencia = tx_obj.get("reference") or payload.get("referencia")
    status_raw = tx_obj.get("status") or payload.get("estado") or "PENDING"

    if not referencia:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Referencia no incluida en Webhook")

    pago = db.query(Pago).filter(Pago.referencia_externa == referencia).first()
    if not pago:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pago no encontrado para esa referencia")

    updated = _apply_transaction_update(
        pago=pago,
        nuevo_estado=status_raw,
        metodo=tx_obj.get("payment_method_type") or pago.metodo_pago,
        mensaje=tx_obj.get("status_message"),
        pasarela_tx_id=tx_obj.get("id"),
        raw_payload=payload,
        db=db,
    )
    return {
        "received": True,
        "referencia": updated.referencia_externa,
        "estado": updated.estado,
        "pedido_id": updated.pedido_id,
    }


def get_payment_by_reference(referencia: str, current_user: Usuario, db: Session) -> Pago:
    pago = (
        db.query(Pago)
        .options(joinedload(Pago.transacciones))
        .filter(Pago.referencia_externa == referencia)
        .first()
    )
    if not pago:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pago no encontrado")
    if current_user.rol_id == 3 and pago.usuario_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Acceso denegado a este pago")
    return pago


def list_order_payments(pedido_id: int, current_user: Usuario, db: Session) -> List[Pago]:
    pedido = db.query(Pedido).filter(Pedido.id == pedido_id).first()
    if not pedido:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado")
    if current_user.rol_id == 3 and pedido.usuario_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Acceso denegado")

    return (
        db.query(Pago)
        .options(joinedload(Pago.transacciones))
        .filter(Pago.pedido_id == pedido_id)
        .order_by(Pago.id.desc())
        .all()
    )
