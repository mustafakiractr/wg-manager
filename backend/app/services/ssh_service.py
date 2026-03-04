"""
SSH Bağlantı servisi
Uzak sunuculara SSH bağlantısı ve komut çalıştırma işlemlerini yönetir
"""
import asyncio
import io
import logging
import socket
from typing import Optional, Dict, Any

import paramiko

logger = logging.getLogger(__name__)

# SSH bağlantı için varsayılan zaman aşımı (saniye)
SSH_CONNECT_TIMEOUT = 10
SSH_COMMAND_TIMEOUT = 30


async def test_ssh_connection(
    host: str,
    port: int,
    username: str,
    password: Optional[str] = None,
    private_key: Optional[str] = None,
) -> Dict[str, Any]:
    """
    SSH bağlantısını test eder.

    Args:
        host: Sunucu IP adresi veya hostname
        port: SSH port numarası
        username: SSH kullanıcı adı
        password: SSH şifresi (opsiyonel)
        private_key: PEM formatında SSH özel anahtarı (opsiyonel)

    Returns:
        Bağlantı test sonucu dictionary'si
    """
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(
        None,
        _test_ssh_connection_sync,
        host,
        port,
        username,
        password,
        private_key,
    )


def _test_ssh_connection_sync(
    host: str,
    port: int,
    username: str,
    password: Optional[str],
    private_key: Optional[str],
) -> Dict[str, Any]:
    """
    SSH bağlantısını senkron olarak test eder (thread pool'da çalışır)
    """
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())

    try:
        connect_kwargs = {
            "hostname": host,
            "port": port,
            "username": username,
            "timeout": SSH_CONNECT_TIMEOUT,
            "allow_agent": False,
            "look_for_keys": False,
        }

        if private_key:
            # Özel anahtar ile bağlantı
            pkey = _load_private_key(private_key)
            connect_kwargs["pkey"] = pkey
        elif password:
            connect_kwargs["password"] = password
        else:
            return {
                "success": False,
                "message": "Şifre veya özel anahtar gereklidir",
            }

        client.connect(**connect_kwargs)

        # Bağlantı başarılıysa basit bir komut çalıştır
        _, stdout, _ = client.exec_command("echo bağlantı_başarılı", timeout=5)
        stdout.read()

        # Sunucu bilgilerini al
        _, stdout_info, _ = client.exec_command("uname -a", timeout=5)
        server_info = stdout_info.read().decode("utf-8", errors="replace").strip()

        return {
            "success": True,
            "message": f"SSH bağlantısı başarıyla kuruldu: {host}:{port}",
            "server_info": server_info,
        }

    except paramiko.AuthenticationException:
        return {
            "success": False,
            "message": "Kimlik doğrulama hatası: Kullanıcı adı veya şifre/anahtar geçersiz",
        }
    except paramiko.SSHException as e:
        return {
            "success": False,
            "message": f"SSH protokol hatası: {str(e)}",
        }
    except socket.timeout:
        return {
            "success": False,
            "message": f"Bağlantı zaman aşımı: {host}:{port} adresine {SSH_CONNECT_TIMEOUT} saniye içinde ulaşılamadı",
        }
    except OSError as e:
        return {
            "success": False,
            "message": f"Ağ hatası: {str(e)}",
        }
    except Exception as e:
        logger.error(f"SSH bağlantı testi hatası [{host}:{port}]: {e}")
        return {
            "success": False,
            "message": f"Beklenmeyen hata: {str(e)}",
        }
    finally:
        try:
            client.close()
        except Exception:
            pass


async def execute_ssh_command(
    host: str,
    port: int,
    username: str,
    command: str,
    password: Optional[str] = None,
    private_key: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Uzak sunucuda SSH komutu çalıştırır.

    Args:
        host: Sunucu IP adresi veya hostname
        port: SSH port numarası
        username: SSH kullanıcı adı
        command: Çalıştırılacak komut
        password: SSH şifresi (opsiyonel)
        private_key: PEM formatında SSH özel anahtarı (opsiyonel)

    Returns:
        Komut çıktısı ve hata mesajı içeren dictionary
    """
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(
        None,
        _execute_ssh_command_sync,
        host,
        port,
        username,
        command,
        password,
        private_key,
    )


def _execute_ssh_command_sync(
    host: str,
    port: int,
    username: str,
    command: str,
    password: Optional[str],
    private_key: Optional[str],
) -> Dict[str, Any]:
    """
    SSH komutu senkron olarak çalıştırır (thread pool'da çalışır)
    """
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())

    try:
        connect_kwargs = {
            "hostname": host,
            "port": port,
            "username": username,
            "timeout": SSH_CONNECT_TIMEOUT,
            "allow_agent": False,
            "look_for_keys": False,
        }

        if private_key:
            pkey = _load_private_key(private_key)
            connect_kwargs["pkey"] = pkey
        elif password:
            connect_kwargs["password"] = password
        else:
            return {
                "success": False,
                "stdout": "",
                "stderr": "Şifre veya özel anahtar gereklidir",
                "exit_code": -1,
            }

        client.connect(**connect_kwargs)

        _, stdout, stderr = client.exec_command(command, timeout=SSH_COMMAND_TIMEOUT)

        stdout_data = stdout.read().decode("utf-8", errors="replace")
        stderr_data = stderr.read().decode("utf-8", errors="replace")
        exit_code = stdout.channel.recv_exit_status()

        return {
            "success": exit_code == 0,
            "stdout": stdout_data,
            "stderr": stderr_data,
            "exit_code": exit_code,
        }

    except paramiko.AuthenticationException:
        return {
            "success": False,
            "stdout": "",
            "stderr": "Kimlik doğrulama hatası: Kullanıcı adı veya şifre/anahtar geçersiz",
            "exit_code": -1,
        }
    except paramiko.SSHException as e:
        return {
            "success": False,
            "stdout": "",
            "stderr": f"SSH protokol hatası: {str(e)}",
            "exit_code": -1,
        }
    except socket.timeout:
        return {
            "success": False,
            "stdout": "",
            "stderr": f"Bağlantı zaman aşımı: {host}:{port} adresine ulaşılamadı",
            "exit_code": -1,
        }
    except Exception as e:
        logger.error(f"SSH komut çalıştırma hatası [{host}:{port}]: {e}")
        return {
            "success": False,
            "stdout": "",
            "stderr": f"Beklenmeyen hata: {str(e)}",
            "exit_code": -1,
        }
    finally:
        try:
            client.close()
        except Exception:
            pass


def _load_private_key(private_key_str: str) -> paramiko.PKey:
    """
    PEM formatındaki özel anahtarı paramiko PKey nesnesine dönüştürür.

    Args:
        private_key_str: PEM formatında SSH özel anahtarı

    Returns:
        paramiko.PKey nesnesi

    Raises:
        paramiko.SSHException: Geçersiz anahtar formatı
    """
    key_file = io.StringIO(private_key_str)

    # RSA, DSA, ECDSA ve Ed25519 formatlarını dene
    for key_class in [
        paramiko.RSAKey,
        paramiko.DSSKey,
        paramiko.ECDSAKey,
        paramiko.Ed25519Key,
    ]:
        try:
            key_file.seek(0)
            return key_class.from_private_key(key_file)
        except paramiko.SSHException:
            continue

    raise paramiko.SSHException("Desteklenmeyen veya geçersiz SSH özel anahtar formatı")
