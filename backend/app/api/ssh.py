"""
SSH bağlantı yönetimi API endpoint'leri
Uzak sunucu SSH profillerinin CRUD işlemleri ve komut çalıştırma
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Dict, Any, Optional, List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from app.database.database import get_db
from app.security.auth import get_current_user
from app.models.user import User
from app.models.ssh_connection import SSHConnection
from app.services import ssh_service
from app.utils.crypto import encrypt_password, decrypt_password
import logging

logger = logging.getLogger(__name__)

router = APIRouter()


# --- Pydantic şemaları ---

class SSHConnectionCreate(BaseModel):
    """Yeni SSH bağlantı profili oluşturma şeması"""
    name: str = Field(..., min_length=1, max_length=255, description="Profil adı")
    host: str = Field(..., min_length=1, max_length=255, description="Sunucu IP veya hostname")
    port: int = Field(default=22, ge=1, le=65535, description="SSH port")
    username: str = Field(..., min_length=1, max_length=255, description="SSH kullanıcı adı")
    password: Optional[str] = Field(None, description="SSH şifresi")
    private_key: Optional[str] = Field(None, description="SSH özel anahtar (PEM formatı)")
    description: Optional[str] = Field(None, max_length=500, description="Açıklama")


class SSHConnectionUpdate(BaseModel):
    """SSH bağlantı profili güncelleme şeması"""
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    host: Optional[str] = Field(None, min_length=1, max_length=255)
    port: Optional[int] = Field(None, ge=1, le=65535)
    username: Optional[str] = Field(None, min_length=1, max_length=255)
    password: Optional[str] = None
    private_key: Optional[str] = None
    description: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None


class SSHCommandRequest(BaseModel):
    """SSH komut çalıştırma isteği şeması"""
    command: str = Field(..., min_length=1, description="Çalıştırılacak komut")


# --- Helper fonksiyonu ---

async def _get_connection_or_404(connection_id: int, db: AsyncSession) -> SSHConnection:
    """Bağlantı profilini getirir, bulunamazsa 404 fırlatır"""
    result = await db.execute(
        select(SSHConnection).where(SSHConnection.id == connection_id)
    )
    conn = result.scalar_one_or_none()
    if not conn:
        raise HTTPException(status_code=404, detail="SSH bağlantı profili bulunamadı")
    return conn


# --- Endpoint'ler ---

@router.get("/connections", response_model=None)
async def list_ssh_connections(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """
    Tüm SSH bağlantı profillerini listeler.

    Returns:
        SSH bağlantı profilleri listesi
    """
    result = await db.execute(select(SSHConnection).order_by(SSHConnection.created_at.desc()))
    connections = result.scalars().all()

    return {
        "success": True,
        "data": [conn.to_dict() for conn in connections],
        "total": len(connections),
    }


@router.post("/connections", response_model=None)
async def create_ssh_connection(
    data: SSHConnectionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """
    Yeni SSH bağlantı profili oluşturur.

    Args:
        data: Bağlantı profili bilgileri

    Returns:
        Oluşturulan profil bilgisi
    """
    if not data.password and not data.private_key:
        raise HTTPException(
            status_code=400,
            detail="Şifre veya SSH özel anahtarı gereklidir",
        )

    # Şifreyi şifrele
    encrypted_password = encrypt_password(data.password) if data.password else None

    new_conn = SSHConnection(
        name=data.name,
        host=data.host,
        port=data.port,
        username=data.username,
        password=encrypted_password,
        private_key=data.private_key,
        description=data.description,
    )

    db.add(new_conn)
    await db.commit()
    await db.refresh(new_conn)

    logger.info(f"SSH bağlantı profili oluşturuldu: {new_conn.name} ({new_conn.host}:{new_conn.port})")

    return {
        "success": True,
        "message": "SSH bağlantı profili başarıyla oluşturuldu",
        "data": new_conn.to_dict(),
    }


@router.get("/connections/{connection_id}", response_model=None)
async def get_ssh_connection(
    connection_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """
    Belirtilen SSH bağlantı profilini getirir.

    Args:
        connection_id: Bağlantı profili ID'si

    Returns:
        Bağlantı profili bilgisi
    """
    conn = await _get_connection_or_404(connection_id, db)
    return {
        "success": True,
        "data": conn.to_dict(),
    }


@router.put("/connections/{connection_id}", response_model=None)
async def update_ssh_connection(
    connection_id: int,
    data: SSHConnectionUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """
    SSH bağlantı profilini günceller.

    Args:
        connection_id: Güncellenecek profil ID'si
        data: Güncellenecek alanlar

    Returns:
        Güncellenmiş profil bilgisi
    """
    conn = await _get_connection_or_404(connection_id, db)

    if data.name is not None:
        conn.name = data.name
    if data.host is not None:
        conn.host = data.host
    if data.port is not None:
        conn.port = data.port
    if data.username is not None:
        conn.username = data.username
    if data.password is not None:
        conn.password = encrypt_password(data.password)
    if data.private_key is not None:
        conn.private_key = data.private_key
    if data.description is not None:
        conn.description = data.description
    if data.is_active is not None:
        conn.is_active = data.is_active

    await db.commit()
    await db.refresh(conn)

    logger.info(f"SSH bağlantı profili güncellendi: {conn.name} (ID: {connection_id})")

    return {
        "success": True,
        "message": "SSH bağlantı profili başarıyla güncellendi",
        "data": conn.to_dict(),
    }


@router.delete("/connections/{connection_id}", response_model=None)
async def delete_ssh_connection(
    connection_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """
    SSH bağlantı profilini siler.

    Args:
        connection_id: Silinecek profil ID'si

    Returns:
        Silme işlemi sonucu
    """
    conn = await _get_connection_or_404(connection_id, db)
    name = conn.name

    await db.delete(conn)
    await db.commit()

    logger.info(f"SSH bağlantı profili silindi: {name} (ID: {connection_id})")

    return {
        "success": True,
        "message": f"'{name}' SSH bağlantı profili başarıyla silindi",
    }


@router.post("/connections/{connection_id}/test", response_model=None)
async def test_ssh_connection(
    connection_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """
    SSH bağlantı profilini test eder.

    Args:
        connection_id: Test edilecek profil ID'si

    Returns:
        Bağlantı test sonucu
    """
    conn = await _get_connection_or_404(connection_id, db)

    # Şifreyi çöz
    plain_password = decrypt_password(conn.password) if conn.password else None

    result = await ssh_service.test_ssh_connection(
        host=conn.host,
        port=conn.port,
        username=conn.username,
        password=plain_password,
        private_key=conn.private_key,
    )

    # Başarılıysa son bağlantı zamanını güncelle
    if result["success"]:
        conn.last_connected_at = datetime.utcnow()
        await db.commit()

    return {
        "success": result["success"],
        "message": result["message"],
        "host": conn.host,
        "port": conn.port,
        "server_info": result.get("server_info", ""),
    }


@router.post("/connections/{connection_id}/execute", response_model=None)
async def execute_command(
    connection_id: int,
    request: SSHCommandRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """
    SSH profili üzerinden uzak sunucuda komut çalıştırır.

    Args:
        connection_id: Kullanılacak profil ID'si
        request: Çalıştırılacak komut

    Returns:
        Komut çıktısı ve durum bilgisi
    """
    conn = await _get_connection_or_404(connection_id, db)

    if not conn.is_active:
        raise HTTPException(status_code=400, detail="Bu SSH profili aktif değil")

    # Şifreyi çöz
    plain_password = decrypt_password(conn.password) if conn.password else None

    logger.info(f"SSH komutu çalıştırılıyor: [{conn.host}:{conn.port}] {request.command[:100]}")

    result = await ssh_service.execute_ssh_command(
        host=conn.host,
        port=conn.port,
        username=conn.username,
        command=request.command,
        password=plain_password,
        private_key=conn.private_key,
    )

    # Başarılıysa son bağlantı zamanını güncelle
    if result["success"]:
        conn.last_connected_at = datetime.utcnow()
        await db.commit()

    return {
        "success": result["success"],
        "stdout": result["stdout"],
        "stderr": result["stderr"],
        "exit_code": result["exit_code"],
        "host": conn.host,
        "command": request.command,
    }
