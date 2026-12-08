from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Usuario
from app.schemas import PedidoCreate, PedidoResponse, PedidoStatusUpdate
from app.security import get_current_user, require_admin, require_staff
from app.services import order_service

router = APIRouter(prefix="/api/orders", tags=["Pedidos"])


@router.get("", response_model=List[PedidoResponse])
def get_orders(
    estado: Optional[str] = Query(None, description="Filtrar por estado del pedido"),
    search: Optional[str] = Query(None, description="Buscar por número de pedido o cliente"),
    fecha_inicio: Optional[str] = Query(None, description="Fecha inicial YYYY-MM-DD"),
    fecha_fin: Optional[str] = Query(None, description="Fecha final YYYY-MM-DD"),
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return order_service.list_orders(
        current_user,
        db,
        estado=estado,
        search=search,
        fecha_inicio=fecha_inicio,
        fecha_fin=fecha_fin,
    )


@router.get("/reports/summary")
def get_sales_report(
    fecha_inicio: Optional[str] = Query(None, description="Fecha inicial YYYY-MM-DD"),
    fecha_fin: Optional[str] = Query(None, description="Fecha final YYYY-MM-DD"),
    db: Session = Depends(get_db),
    admin: Usuario = Depends(require_admin),
):
    return order_service.get_sales_report(db, fecha_inicio=fecha_inicio, fecha_fin=fecha_fin)


@router.get("/{order_id}", response_model=PedidoResponse)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return order_service.get_order_or_404(order_id, current_user, db)


@router.post("", response_model=PedidoResponse, status_code=status.HTTP_201_CREATED)
def create_order(
    order_in: PedidoCreate,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return order_service.create_order(order_in, current_user, db)


@router.post("/{order_id}/claim-kitchen", response_model=PedidoResponse)
def claim_kitchen_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_staff),
):
    return order_service.claim_kitchen_order(order_id, current_user, db)


@router.post("/{order_id}/finish-kitchen", response_model=PedidoResponse)
def finish_kitchen_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_staff),
):
    return order_service.finish_kitchen_order(order_id, current_user, db)


@router.post("/{order_id}/claim-delivery", response_model=PedidoResponse)
def claim_delivery_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_staff),
):
    return order_service.claim_delivery_order(order_id, current_user, db)


@router.post("/{order_id}/complete-delivery", response_model=PedidoResponse)
def complete_delivery_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_staff),
):
    return order_service.complete_delivery_order(order_id, current_user, db)


@router.put("/{order_id}/status", response_model=PedidoResponse)
@router.patch("/{order_id}/status", response_model=PedidoResponse)
def update_order_status(
    order_id: int,
    status_in: PedidoStatusUpdate,
    db: Session = Depends(get_db),
    admin: Usuario = Depends(require_admin),
):
    return order_service.update_order_status(order_id, status_in.estado, db)
