/**
 * Ana layout bileşeni
 * Sidebar, topbar ve sayfa içeriğini içerir
 */
import { useState, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import api from '../services/api'
import {
  LayoutDashboard,
  Network,
  FileText,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  Wifi,
  Power,
  PowerOff,
  TrendingUp,
  Users,
  Settings as SettingsIcon,
  User,
  Database,
  Layers,
  Archive,
  Clock,
  Shield,
} from 'lucide-react'
import NotificationDropdown from './NotificationDropdown'

function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const getSystemTheme = () => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    }
    return false
  }

  const [darkMode, setDarkMode] = useState(() => {
    const stored = localStorage.getItem('darkMode')
    if (stored !== null) return stored === 'true'
    return getSystemTheme()
  })

  const [mikrotikConnected, setMikrotikConnected] = useState(false)
  const [checkingConnection, setCheckingConnection] = useState(false)
  const [userProfile, setUserProfile] = useState(null)

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('darkMode', 'true')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('darkMode', 'false')
    }
  }, [darkMode])

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const response = await api.get('/users/me')
        if (response.data.success) setUserProfile(response.data.data)
      } catch (error) {
        console.error('Kullanıcı profili yüklenemedi:', error)
      }
    }
    fetchUserProfile()
  }, [])

  const checkMikrotikStatus = async () => {
    try {
      const response = await api.get('/mikrotik/status')
      if (response.data.success) {
        setMikrotikConnected(response.data.connected || false)
      }
    } catch (error) {
      console.error('MikroTik durum kontrolü hatası:', error)
      setMikrotikConnected(false)
    }
  }

  const toggleMikrotikConnection = async () => {
    setCheckingConnection(true)
    try {
      if (mikrotikConnected) {
        await checkMikrotikStatus()
      } else {
        const response = await api.get('/mikrotik/test')
        if (response.data.success && response.data.connected) {
          setMikrotikConnected(true)
        } else {
          setMikrotikConnected(false)
        }
      }
    } catch (error) {
      console.error('MikroTik bağlantı hatası:', error)
      setMikrotikConnected(false)
    } finally {
      setCheckingConnection(false)
    }
  }

  useEffect(() => {
    checkMikrotikStatus()
    const interval = setInterval(checkMikrotikStatus, 10000)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!mikrotikConnected && !checkingConnection) {
      const retryTimeout = setTimeout(() => {
        toggleMikrotikConnection()
      }, 30000)
      return () => clearTimeout(retryTimeout)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mikrotikConnected, checkingConnection])

  const menuItems = [
    { path: '/dashboard',      icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/wireguard',      icon: Network,          label: 'WireGuard' },
    { path: '/ip-pools',       icon: Database,         label: 'IP Pool' },
    { path: '/peer-templates', icon: Layers,           label: 'Peer Şablonları' },
    { path: '/mikrotik',       icon: Wifi,             label: 'MikroTik Bağlantı' },
    { path: '/logs',           icon: FileText,         label: 'Loglar' },
    { path: '/traffic',        icon: TrendingUp,       label: 'Trafik Geçmişi' },
    { path: '/users',          icon: Users,            label: 'Kullanıcılar' },
    { path: '/activity',       icon: Power,            label: 'Aktivite Geçmişi' },
    { path: '/backup',         icon: Archive,          label: 'Backup Yönetimi' },
    { path: '/settings',       icon: SettingsIcon,     label: 'Ayarlar' },
    { path: '/system',         icon: Shield,           label: 'Sistem Bilgisi' },
  ]

  const isActive = (path) => {
    if (path === '/dashboard') return location.pathname === '/dashboard'
    return location.pathname.startsWith(path)
  }

  const getAvatarUrl = () => {
    if (!userProfile?.avatar_url) return null
    return userProfile.avatar_url
  }

  const handleAvatarClick = (e) => {
    e.preventDefault()
    e.stopPropagation()
    navigate('/settings')
    setSidebarOpen(false)
  }

  const activeLabel = menuItems.find((item) => isActive(item.path))?.label || 'Dashboard'

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">

      {/* ── Sidebar ────────────────────────────────────────────── */}
      <aside
        className={`fixed top-0 left-0 z-40 h-screen w-64
          bg-white dark:bg-gray-900
          border-r border-gray-100 dark:border-white/[0.06]
          transition-transform duration-300
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        <div className="h-full flex flex-col">

          {/* Logo */}
          <div className="px-5 py-4 border-b border-gray-100 dark:border-white/[0.06]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary-500 flex items-center justify-center shadow-glow-sm flex-shrink-0">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-semibold text-gray-900 dark:text-white tracking-tight leading-none">
                  Router Manager
                </h1>
                <p className="text-[11px] text-gray-400 dark:text-gray-600 mt-0.5">
                  MikroTik Yönetim
                </p>
              </div>
            </div>
          </div>

          {/* Menü */}
          <nav className="flex-1 p-2.5 space-y-0.5 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon
              const active = isActive(item.path)
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`nav-link ${active ? 'nav-link-active' : 'nav-link-inactive'}`}
                >
                  <Icon className={`w-4 h-4 flex-shrink-0 transition-colors ${
                    active ? 'text-primary-500' : 'text-gray-400 dark:text-gray-500'
                  }`} />
                  <span className="flex-1">{item.label}</span>
                  {active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-500 opacity-80" />
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Kullanıcı bölümü */}
          <div className="p-2.5 border-t border-gray-100 dark:border-white/[0.06] space-y-0.5">
            <Link
              to="/settings"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg
                hover:bg-gray-50 dark:hover:bg-white/[0.04]
                transition-colors cursor-pointer group"
            >
              <div className="flex-shrink-0">
                {getAvatarUrl() ? (
                  <img
                    src={getAvatarUrl()}
                    alt="Profil"
                    className="w-8 h-8 rounded-full object-cover
                      ring-2 ring-primary-500/30 group-hover:ring-primary-500/60
                      transition-all"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full
                    bg-primary-500/15 dark:bg-primary-500/20
                    ring-2 ring-primary-500/30 group-hover:ring-primary-500/60
                    flex items-center justify-center transition-all">
                    <User className="w-4 h-4 text-primary-500" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate leading-none">
                  {userProfile?.username || user?.username}
                </p>
                <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate mt-0.5">
                  {userProfile?.email || user?.email || 'Kullanıcı'}
                </p>
              </div>
            </Link>

            <button
              onClick={logout}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium
                text-red-500 dark:text-red-400
                hover:bg-red-50 dark:hover:bg-red-500/10
                transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Çıkış Yap</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Ana içerik ──────────────────────────────────────────── */}
      <div className="lg:pl-64">

        {/* Topbar */}
        <header className="sticky top-0 z-20
          bg-white/80 dark:bg-gray-900/80
          backdrop-blur-md
          border-b border-gray-100 dark:border-white/[0.06]">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-14">

              {/* Mobil menü butonu */}
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-lg text-gray-500 dark:text-gray-400
                  hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
              >
                {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              {/* Sayfa başlığı */}
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 tracking-tight">
                {activeLabel}
              </h2>

              {/* Sağ köşe */}
              <div className="flex items-center gap-1">
                <NotificationDropdown />

                {/* MikroTik durum butonu */}
                <button
                  onClick={toggleMikrotikConnection}
                  disabled={checkingConnection}
                  title={mikrotikConnected
                    ? 'MikroTik Bağlı — yeniden bağlanmak için tıkla'
                    : 'MikroTik Bağlı Değil — bağlanmak için tıkla'}
                  className={`relative flex items-center gap-2 px-3 py-1.5 rounded-lg
                    text-xs font-medium transition-all
                    ${mikrotikConnected
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-500/20'
                      : 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20'
                    }
                    ${checkingConnection ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {checkingConnection ? (
                    <>
                      <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      <span className="hidden sm:inline">Bağlanıyor</span>
                    </>
                  ) : (
                    <>
                      <span className={mikrotikConnected ? 'status-dot-online' : 'status-dot-offline'} />
                      <span className="hidden sm:inline">
                        {mikrotikConnected ? 'MikroTik' : 'Bağlantı Yok'}
                      </span>
                    </>
                  )}
                </button>

                {/* Tema toggle */}
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  className="p-2 rounded-lg text-gray-500 dark:text-gray-400
                    hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
                  title={darkMode ? 'Aydınlık Tema' : 'Karanlık Tema'}
                >
                  {darkMode
                    ? <Sun  className="w-4 h-4 text-amber-500" />
                    : <Moon className="w-4 h-4 text-indigo-400" />
                  }
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Sayfa içeriği */}
        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default Layout
