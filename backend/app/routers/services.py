from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import ServicioCreate, ServicioUpdate, ServicioResponse
from app.security import require_staff
from app.services import service_catalog_service

router = APIRouter(prefix="/api/services", tags=["Servicios"])


@router.get("", response_model=List[ServicioResponse])
def get_services(
    search: Optional[str] = Query(None, description="Buscar servicios por nombre, descripción o características"),
    solo_activos: bool = Query(True, description="Mostrar solo servicios activos"),
    db: Session = Depends(get_db),
):
    return service_catalog_service.list_services(db, search=search, solo_activos=solo_activos)


@router.get("/{service_id}", response_model=ServicioResponse)
def get_service(service_id: int, db: Session = Depends(get_db)):
    return service_catalog_service.get_service_or_404(service_id, db)


@router.post("", response_model=ServicioResponse, status_code=status.HTTP_201_CREATED)
def create_service(
    serv_in: ServicioCreate,
    db: Session = Depends(get_db),
    staff=Depends(require_staff),
):
    return service_catalog_service.create_service(serv_in, db)


@router.put("/{service_id}", response_model=ServicioResponse)
@router.patch("/{service_id}", response_model=ServicioResponse)
def update_service(
    service_id: int,
    serv_in: ServicioUpdate,
    db: Session = Depends(get_db),
    staff=Depends(require_staff),
):
    return service_catalog_service.update_service(service_id, serv_in, db)


@router.delete("/{service_id}", status_code=status.HTTP_200_OK)
def delete_service(
    service_id: int,
    db: Session = Depends(get_db),
    staff=Depends(require_staff),
):
    return service_catalog_service.delete_service(service_id, db)
