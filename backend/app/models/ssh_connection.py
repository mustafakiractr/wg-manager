"""
SSH Bağlantı profili modeli
Uzak sunuculara SSH bağlantısı için profil bilgilerini saklar
"""
from sqlalchemy import Column, String, Integer, Boolean, DateTime, Text
from sqlalchemy.sql import func
from app.database.database import Base


class SSHConnection(Base):
    """
    SSH bağlantı profilleri tablosu
    Her kayıt bir uzak sunucuya bağlantı profilini temsil eder
    """
    __tablename__ = "ssh_connections"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(255), nullable=False)               # Profil adı (görüntüleme için)
    host = Column(String(255), nullable=False)               # Sunucu IP adresi veya hostname
    port = Column(Integer, nullable=False, default=22)       # SSH port (varsayılan: 22)
    username = Column(String(255), nullable=False)           # SSH kullanıcı adı
    password = Column(String(1024), nullable=True)           # Şifrelenmiş SSH şifresi
    private_key = Column(Text, nullable=True)                # SSH özel anahtar (PEM formatı)
    description = Column(String(500), nullable=True)         # Bağlantı açıklaması
    is_active = Column(Boolean, nullable=False, default=True)  # Aktif/pasif durumu
    last_connected_at = Column(DateTime(timezone=True), nullable=True)  # Son bağlantı zamanı
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    def to_dict(self, hide_sensitive: bool = True):
        """Model'i dictionary'ye dönüştürür"""
        return {
            "id": self.id,
            "name": self.name,
            "host": self.host,
            "port": self.port,
            "username": self.username,
            "password": "***" if (self.password and hide_sensitive) else (self.password or ""),
            "has_private_key": bool(self.private_key),
            "description": self.description,
            "is_active": self.is_active,
            "last_connected_at": self.last_connected_at.isoformat() if self.last_connected_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
