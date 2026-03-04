# CLAUDE.md — WireGuard Manager Panel

This file documents the codebase structure, conventions, and workflows for AI assistants working on this repository.

---

## Project Overview

**WireGuard Manager Panel** is a modern web UI for managing MikroTik RouterOS v7+ WireGuard VPN configurations. It provides full CRUD for WireGuard interfaces and peers, real-time traffic monitoring, IP pool automation, peer templates, backup/restore, 2FA, Telegram/email notifications, and an activity audit log.

- **Version:** 2.0
- **Language:** Turkish (UI labels, code comments, commit messages)
- **Default dev credentials:** `admin` / `admin123`

---

## Architecture

```
wg-manager/
├── backend/                  # Python FastAPI application
│   ├── app/
│   │   ├── api/              # HTTP route handlers (20+ modules)
│   │   ├── models/           # SQLAlchemy ORM models (14 models)
│   │   ├── services/         # Business logic layer (15 services)
│   │   ├── mikrotik/         # MikroTik RouterOS API client
│   │   ├── database/         # Async SQLAlchemy engine & session factory
│   │   ├── security/         # JWT auth, 2FA, lockout, session management
│   │   ├── utils/            # Crypto, caching, QR code, schedulers, logging
│   │   ├── websocket/        # WebSocket connection manager
│   │   ├── config.py         # Pydantic Settings (reads backend/.env)
│   │   └── main.py           # FastAPI app, middleware, router mounts
│   ├── alembic/              # Database migration scripts
│   ├── alembic.ini           # Alembic configuration
│   ├── requirements.txt      # Python dependencies
│   ├── init_db.py            # One-time DB table creation helper
│   └── run.py                # Uvicorn entry point
├── frontend/                 # React 18 + Vite SPA
│   ├── src/
│   │   ├── pages/            # Full-page React components (16 pages)
│   │   ├── components/       # Shared UI components (Layout, Toasts, etc.)
│   │   ├── services/         # Axios API clients (one file per domain)
│   │   ├── store/            # Zustand stores (authStore.js)
│   │   ├── context/          # React contexts (Toast, Notification)
│   │   ├── utils/            # Frontend helpers
│   │   ├── App.jsx           # Router + protected routes
│   │   └── main.jsx          # React entry point
│   ├── vite.config.js        # Dev proxy: /api → localhost:8001
│   ├── tailwind.config.js
│   └── package.json
├── nginx/
│   └── wg-manager.conf       # Production Nginx reverse proxy config
├── systemd/
│   ├── wg-backend.service    # Systemd unit for backend
│   └── wg-frontend.service   # Systemd unit for frontend (dev mode)
├── .github/
│   ├── agents/claude.agent.md
│   └── copilot-instructions.md
├── *.sh                      # Management/install scripts
├── README.md
├── DOCUMENTATION.md          # Full operational documentation
├── PROJECT_GUIDE.md          # Developer reference
└── CHANGELOG.md
```

---

## Technology Stack

### Backend
| Component | Technology |
|-----------|-----------|
| Framework | FastAPI 0.104 (async) |
| ORM | SQLAlchemy 2.x async + aiosqlite / asyncpg |
| Database | SQLite (dev) / PostgreSQL (prod) |
| Migrations | Alembic 1.12 |
| Auth | JWT via python-jose, bcrypt via passlib |
| 2FA | TOTP via pyotp |
| Rate Limiting | slowapi |
| MikroTik API | routeros-api 0.19 |
| Caching | Redis (redis-py) |
| Metrics | Prometheus (prometheus-client) |
| Notifications | aiohttp (Telegram), aiosmtplib (email) |
| QR Codes | qrcode[pil] |
| Background tasks | Custom asyncio schedulers |

### Frontend
| Component | Technology |
|-----------|-----------|
| Framework | React 18 |
| Build tool | Vite 5 |
| Styling | Tailwind CSS 3 |
| State | Zustand 4 |
| Routing | React Router v6 |
| HTTP | Axios |
| Charts | Chart.js 4 + react-chartjs-2 |
| Icons | Lucide React |
| Drag/drop | @dnd-kit |
| Toasts | react-hot-toast |

---

## Development Setup

### Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Copy and configure environment
cp .env.example .env
# Edit .env — at minimum set SECRET_KEY (32+ chars)

# Initialize database tables
python init_db.py

# Start development server on port 8001
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

### Frontend

```bash
cd frontend
npm install

# Copy and configure environment
cp .env.example .env
# VITE_API_URL=http://localhost:8000/api/v1  (optional — Vite proxy handles /api)

# Start dev server on port 5173
npm run dev
```

**Important:** In development, Vite proxies all `/api` requests to `localhost:8001` (configured in `vite.config.js`). No separate API URL configuration is needed for the dev server.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `ENVIRONMENT` | `development` | `development` or `production` |
| `SECRET_KEY` | *(required)* | JWT signing key, minimum 32 characters |
| `DATABASE_URL` | `sqlite:///./router_manager.db` | SQLite or `postgresql+asyncpg://user:pass@host/db` |
| `MIKROTIK_HOST` | `192.168.1.1` | MikroTik device IP |
| `MIKROTIK_PORT` | `8728` | MikroTik API port (8729 for TLS) |
| `MIKROTIK_USER` | `admin` | MikroTik API username |
| `MIKROTIK_PASSWORD` | `` | MikroTik API password |
| `MIKROTIK_USE_TLS` | `False` | Enable TLS for MikroTik API |
| `ALGORITHM` | `HS256` | JWT algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | Access token lifetime |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | Refresh token lifetime |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated allowed origins |
| `RATE_LIMIT_PER_MINUTE` | `200` | Global API rate limit |
| `RATE_LIMIT_LOGIN` | `5` | Login endpoint rate limit |
| `MAX_FAILED_LOGIN_ATTEMPTS` | `5` | Before account lockout |
| `ACCOUNT_LOCKOUT_DURATION_MINUTES` | `15` | Lockout duration |
| `LOG_LEVEL` | `INFO` | Logging verbosity |
| `LOG_FILE` | `logs/app.log` | Log file path |

### Frontend (`frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend API URL (e.g., `http://localhost:8001/api/v1`) |
| `VITE_WS_URL` | WebSocket URL (e.g., `ws://localhost:8001/ws`) |

---

## API Reference

All endpoints are under `/api/v1/`. The FastAPI auto-generated docs are available at `/docs` (dev only).

### Route Prefixes

| Prefix | Module | Description |
|--------|--------|-------------|
| `/api/v1/auth` | `auth.py` | Login, token refresh, current user |
| `/api/v1/2fa` | `two_factor.py` | TOTP setup and verification |
| `/api/v1/wg` | `wireguard.py` | WireGuard interfaces and peers |
| `/api/v1/mikrotik` | `mikrotik.py` | MikroTik connection management |
| `/api/v1/users` | `users.py` | User CRUD, role management |
| `/api/v1/traffic` | `traffic.py` | WAN + WireGuard traffic stats |
| `/api/v1/ip-pools` | `ip_pool.py` | IP pool CRUD and auto-allocation |
| `/api/v1/peer-templates` | `peer_template.py` | Peer configuration templates |
| `/api/v1/activity-logs` | `activity_logs.py` | Audit log with filtering |
| `/api/v1/notifications` | `notifications.py` | In-app notification management |
| `/api/v1/backup` | `backup.py` | Database backup and restore |
| `/api/v1/system` | `system.py` | System info, timezone management |
| `/api/v1/dashboard` | `dashboard.py` | Aggregated dashboard stats |
| `/api/v1/telegram-settings` | `telegram_settings.py` | Telegram bot configuration |
| `/api/v1/email-settings` | `email_settings.py` | Email/SMTP configuration |
| `/ws` | `websocket.py` | WebSocket for real-time events |
| `/metrics` | `main.py` | Prometheus metrics (no auth) |
| `/health` | `main.py` | Health check (no auth) |

### API Response Conventions

**Success:**
```json
{ "success": true, "data": {}, "message": "..." }
```

**Error:**
```json
{ "detail": "Error message", "status_code": 400 }
```

**Paginated:**
```json
{ "items": [], "total": 100, "limit": 50, "offset": 0 }
```

---

## Database

### ORM Pattern

All models inherit from `app.database.database.Base`. All DB operations use async SQLAlchemy sessions via the `get_db()` dependency.

```python
from app.database.database import get_db
from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

@router.get("/example")
async def example(db: AsyncSession = Depends(get_db)):
    ...
```

### Models

| Model | File | Description |
|-------|------|-------------|
| `User` | `user.py` | Users with roles, lockout, 2FA |
| `ActivityLog` | `activity_log.py` | Audit trail |
| `Notification` | `notification.py` | In-app notifications |
| `IPPool` | `ip_pool.py` | IP address pools |
| `PeerTemplate` | `peer_template.py` | WireGuard peer templates |
| `PeerMetadata` | `peer_metadata.py` | Extra metadata for peers |
| `PeerKey` | `peer_key.py` | Stored WireGuard key pairs |
| `PeerHandshake` | `peer_handshake.py` | Last handshake records |
| `PeerTrafficLog` | `peer_traffic_log.py` | Per-peer traffic history |
| `TrafficLog` | `traffic_log.py` | WAN traffic history |
| `LogEntry` | `log_entry.py` | System log entries |
| `Session` | `session.py` | Active user sessions |
| `MikroTikSettings` | `settings.py` | MikroTik connection config |
| `TelegramSettings` | `telegram_settings.py` | Telegram bot config |

### Migrations

This project uses **Alembic** for schema migrations. DB URL is read from `backend/.env`.

```bash
cd backend
source venv/bin/activate

# Create a new migration after model changes
alembic revision --autogenerate -m "description"

# Apply pending migrations
alembic upgrade head

# Rollback one step
alembic downgrade -1
```

**Note:** For initial setup, `python init_db.py` creates all tables directly via `Base.metadata.create_all`. This bypasses Alembic — use Alembic for all subsequent schema changes.

---

## Frontend Structure

### Pages (`frontend/src/pages/`)

| Page | Route | Description |
|------|-------|-------------|
| `Login.jsx` | `/login` | Authentication page |
| `Dashboard.jsx` | `/dashboard` | Real-time stats overview |
| `WireGuardInterfaces.jsx` | `/wireguard` | Interface list |
| `WireGuardInterfaceDetail.jsx` | `/wireguard/:name` | Peer management for an interface |
| `MikroTikConnection.jsx` | `/mikrotik` | MikroTik connection settings |
| `IPPoolManagement.jsx` | `/ip-pools` | IP pool CRUD |
| `PeerTemplates.jsx` | `/peer-templates` | Template management |
| `Logs.jsx` | `/logs` | System logs viewer |
| `TrafficHistory.jsx` | `/traffic` | Traffic graphs |
| `Users.jsx` | `/users` | User management (admin only) |
| `ActivityLogs.jsx` | `/activity` | Audit log |
| `BackupManagement.jsx` | `/backup` | Backup and restore |
| `Settings.jsx` | `/settings` | App settings (notifications, etc.) |
| `SystemInfo.jsx` | `/system` | Server system information |

### State Management

- **Auth state:** Zustand store at `src/store/authStore.js` — persists JWT tokens and user info.
- **Notifications:** React context at `src/context/NotificationContext.jsx` — manages notification badge count.
- **Toasts:** React context at `src/context/ToastContext.jsx` + `react-hot-toast`.

### API Services (`frontend/src/services/`)

Each service file wraps a domain's API calls. All use the shared `api.js` Axios instance which automatically injects the `Authorization: Bearer` header.

| File | Domain |
|------|--------|
| `api.js` | Base Axios instance with auth interceptors |
| `wireguardService.js` | WireGuard interfaces and peers |
| `dashboardService.js` | Dashboard statistics |
| `ipPoolService.js` | IP pool operations |
| `peerTemplateService.js` | Peer templates |
| `peerMetadataService.js` | Peer metadata |
| `userService.js` | User management |
| `trafficService.js` | Traffic statistics |
| `wanTrafficService.js` | WAN traffic |
| `wanTrafficWebSocket.js` | WebSocket for WAN traffic |
| `logService.js` | Log retrieval |
| `sessionService.js` | Session management |
| `telegramAPI.js` | Telegram settings |
| `mikrotikService.js` | MikroTik connection |
| `websocket.js` | General WebSocket client |

---

## Security Architecture

- **Authentication:** JWT access tokens (30 min) + refresh tokens (7 days)
- **Password hashing:** bcrypt via passlib
- **2FA:** TOTP (Google Authenticator compatible) via pyotp
- **Rate limiting:** slowapi — 200 req/min global, 5 req/min for login
- **Account lockout:** 5 failed attempts → 15 min lockout
- **Session management:** Multi-session support, max 5 active sessions per user
- **CORS:** Whitelist-based; production mode excludes localhost origins
- **Security headers:** X-Frame-Options, X-Content-Type-Options, X-XSS-Protection, HSTS (production)
- **Request size limit:** 10 MB maximum
- **Encryption:** Sensitive config (MikroTik password) stored encrypted in DB via `app/utils/crypto.py`

---

## Production Deployment

### Service Names
| Service | Description |
|---------|-------------|
| `wg-backend` | FastAPI backend (port 8001) |
| `wg-frontend` | Frontend dev server (port 5173, optional) |

### Service Management
```bash
# Quick scripts
bash start_all.sh           # Start all services
bash restart_services.sh    # Restart all services
bash status_services.sh     # Check service status

# Systemd (production)
sudo systemctl start wg-backend
sudo systemctl restart wg-backend
sudo journalctl -u wg-backend -f
```

### Production Build
```bash
# Build React app
cd frontend && npm run build
# Output: frontend/dist/ (served by Nginx)

# Using the build script
bash build_frontend.sh
```

### Nginx
Configuration template at `nginx/wg-manager.conf`. Install:
```bash
sudo cp nginx/wg-manager.conf /etc/nginx/sites-available/wg-manager
sudo ln -s /etc/nginx/sites-available/wg-manager /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

Nginx routes:
- `/` → `frontend/dist/` static files
- `/api/` → `http://127.0.0.1:8001` (backend)
- `/api/v1/ws` → WebSocket with upgrade headers
- `/api/v1/auth/login` → separate rate limit zone (5 req/min)

### Database Admin
```bash
cd backend && source venv/bin/activate

# Reset admin password
python reset_admin_password.py

# Initialize database
python init_db.py

# Run migrations
alembic upgrade head
```

---

## Code Conventions

### Python (Backend)

- All docstrings and comments are **in Turkish**
- All database operations use `async/await`
- Use `AsyncSession` from `app.database.database.get_db` as a FastAPI dependency
- Log critical operations via `app.utils.activity_logger`
- Use `app.utils.datetime_helper.utcnow()` for timezone-aware timestamps (not `datetime.utcnow()`)
- `app/config.py` `Settings` class is the single source of truth for configuration
- Never hardcode secrets — always read from `settings`
- Pydantic v2 is used for schema validation

### JavaScript (Frontend)

- React functional components only (no class components)
- `async/await` for all API calls
- Axios service files call the shared `api.js` instance — never use raw `fetch`
- Zustand for cross-component state; React Context for provider-pattern state
- Tailwind CSS utility classes; no separate CSS files
- All API errors should show a toast notification to the user

### Git Commit Messages

Follows Conventional Commits (in Turkish):
```
feat: Yeni özellik açıklaması
fix: Hata düzeltme açıklaması
refactor: Yeniden yapılandırma
docs: Dokümantasyon güncellemesi
chore: Bakım işlemi
```

---

## Background Schedulers

The backend starts several asyncio background tasks at startup (`app/main.py` lifespan):

| Scheduler | Module | Purpose |
|-----------|--------|---------|
| Traffic scheduler | `app/utils/traffic_scheduler.py` | Periodically records WAN/WireGuard traffic |
| Peer monitoring | `app/utils/peer_monitoring_scheduler.py` | Monitors peer handshake status |
| Peer expiry | `app/services/peer_expiry_service.py` | Disables/removes expired peers |

---

## WebSocket Events

The WebSocket endpoint is at `/api/v1/ws` (proxied to `/ws` in some configs). It broadcasts real-time events to connected clients:

- WireGuard peer status changes
- Traffic updates
- Notification events
- System alerts

Connection manager: `app/websocket/connection_manager.py`

---

## Common Tasks

### Add a New API Endpoint

1. Create or edit a file in `backend/app/api/`
2. Define an `APIRouter` and add route handlers
3. Mount the router in `backend/app/main.py` with `app.include_router(...)`
4. Create corresponding service logic in `backend/app/services/` if needed

### Add a New Frontend Page

1. Create `frontend/src/pages/NewPage.jsx`
2. Add a `<Route>` in `frontend/src/App.jsx`
3. Add navigation link in `frontend/src/components/Layout.jsx`
4. Create a service file in `frontend/src/services/` for any new API calls

### Add a Database Model

1. Create the model file in `backend/app/models/`
2. Import the model in `backend/app/database/database.py`'s `init_db()` function
3. Generate and apply an Alembic migration:
   ```bash
   alembic revision --autogenerate -m "add new model"
   alembic upgrade head
   ```

### Run Tests

```bash
# Backend (pytest)
cd backend && source venv/bin/activate
pytest

# Frontend (no test runner currently configured)
cd frontend && npm run test  # not yet set up
```

---

## Logs

| Log | Location |
|-----|----------|
| Backend application log | `backend/logs/backend.log` |
| Backend error log | `backend/logs/backend_error.log` |
| Systemd journal | `journalctl -u wg-backend` |

---

## Key Files for AI Assistants

When modifying specific features, start by reading these files:

| Feature | Key Files |
|---------|-----------|
| Auth flow | `backend/app/security/auth.py`, `backend/app/api/auth.py`, `frontend/src/store/authStore.js` |
| WireGuard management | `backend/app/api/wireguard.py`, `frontend/src/services/wireguardService.js`, `frontend/src/pages/WireGuardInterfaceDetail.jsx` |
| Dashboard | `backend/app/api/dashboard.py`, `backend/app/services/`, `frontend/src/pages/Dashboard.jsx` |
| IP Pool | `backend/app/api/ip_pool.py`, `backend/app/services/ip_pool_service.py`, `frontend/src/pages/IPPoolManagement.jsx` |
| Notifications | `backend/app/api/notifications.py`, `backend/app/services/notification_service.py`, `frontend/src/context/NotificationContext.jsx` |
| WebSocket | `backend/app/api/websocket.py`, `backend/app/websocket/connection_manager.py`, `frontend/src/services/websocket.js` |
| Settings/Config | `backend/app/config.py`, `backend/.env` |
| Database | `backend/app/database/database.py`, `backend/app/models/` |

---

*Last updated: 2026-03-04*
