from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Usuario
from app.schemas import DireccionCreate, DireccionUpdate, DireccionResponse
from app.security import get_current_user
from app.services import address_service

router = APIRouter(prefix="/api/addresses", tags=["Direcciones"])


@router.get("", response_model=List[DireccionResponse])
def get_my_addresses(
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return address_service.list_user_addresses(current_user, db)


@router.post("", response_model=DireccionResponse, status_code=status.HTTP_201_CREATED)
def create_address(
    addr_in: DireccionCreate,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return address_service.create_address(addr_in, current_user, db)


@router.put("/{address_id}", response_model=DireccionResponse)
@router.patch("/{address_id}", response_model=DireccionResponse)
def update_address(
    address_id: int,
    addr_in: DireccionUpdate,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return address_service.update_address(address_id, addr_in, current_user, db)


@router.delete("/{address_id}", status_code=status.HTTP_200_OK)
def delete_address(
    address_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    return address_service.delete_address(address_id, current_user, db)
