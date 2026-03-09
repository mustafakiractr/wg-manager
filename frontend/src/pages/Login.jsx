/**
 * Login sayfası bileşeni
 * Kullanıcı girişi için form
 */
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { useToast } from '../context/ToastContext'
import { Network, Shield, Eye, EyeOff, ChevronRight, Lock } from 'lucide-react'

function Login() {
  const navigate = useNavigate()
  const { login, verify2FA, isAuthenticated, requires2FA } = useAuthStore()
  const toast = useToast()
  const [username, setUsername]         = useState('')
  const [password, setPassword]         = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [twoFactorCode, setTwoFactorCode] = useState('')
  const [rememberMe, setRememberMe]     = useState(false)
  const [error, setError]               = useState('')
  const [loading, setLoading]           = useState(false)
  const [show2FA, setShow2FA]           = useState(false)

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard')
  }, [isAuthenticated, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const result = await login(username, password, rememberMe)
    if (result.success) {
      if (result.requires2FA) {
        setShow2FA(true)
        toast.info('2FA kodu girmeniz gerekiyor')
      } else {
        toast.success('Giriş başarılı!')
        navigate('/dashboard')
      }
    } else {
      const msg = result.message || 'Giriş başarısız'
      setError(msg)
      toast.error(msg)
    }
    setLoading(false)
  }

  const handle2FASubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const result = await verify2FA(twoFactorCode)
    if (result.success) {
      toast.success('2FA doğrulama başarılı!')
      navigate('/dashboard')
    } else {
      const msg = result.message || '2FA doğrulama başarısız'
      setError(msg)
      toast.error(msg)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center px-4 overflow-hidden
      bg-gray-950">

      {/* ── Animasyonlu arka plan ────────────────────────────── */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Izgara deseni */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(20,184,166,0.8) 1px, transparent 1px),
              linear-gradient(90deg, rgba(20,184,166,0.8) 1px, transparent 1px)
            `,
            backgroundSize: '48px 48px',
          }}
        />

        {/* Blob ışıkları */}
        <div
          className="absolute -top-32 -left-32 w-96 h-96 rounded-full animate-blob"
          style={{
            background: 'radial-gradient(circle, rgba(20,184,166,0.25) 0%, transparent 70%)',
            filter: 'blur(40px)',
          }}
        />
        <div
          className="absolute top-1/2 -right-48 w-[500px] h-[500px] rounded-full animate-blob-slow"
          style={{
            background: 'radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)',
            filter: 'blur(60px)',
            animationDelay: '3s',
          }}
        />
        <div
          className="absolute -bottom-48 left-1/3 w-80 h-80 rounded-full animate-blob"
          style={{
            background: 'radial-gradient(circle, rgba(20,184,166,0.15) 0%, transparent 70%)',
            filter: 'blur(50px)',
            animationDelay: '5s',
          }}
        />
      </div>

      {/* ── Kart ────────────────────────────────────────────── */}
      <div className="relative w-full max-w-md animate-slide-up">

        {/* Logo bölümü */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14
            bg-primary-500/20 border border-primary-500/40 rounded-2xl mb-4
            shadow-glow-sm">
            <Shield className="w-7 h-7 text-primary-400" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mb-1">
            Router Manager
          </h1>
          <p className="text-sm text-gray-500">
            MikroTik WireGuard Yönetim Paneli
          </p>
        </div>

        {/* Form kartı */}
        <div className="rounded-2xl border border-white/[0.09] overflow-hidden
          bg-white/[0.04] backdrop-blur-xl shadow-2xl">

          {!show2FA ? (
            /* ── Normal giriş formu ─────────────────────────── */
            <form onSubmit={handleSubmit} className="p-7 space-y-5">

              {/* Hata */}
              {error && (
                <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/20
                  text-sm text-red-400 animate-fade-in flex items-start gap-2">
                  <span className="mt-0.5 flex-shrink-0 w-4 h-4 rounded-full bg-red-500/20
                    flex items-center justify-center text-[10px]">!</span>
                  {error}
                </div>
              )}

              {/* Kullanıcı adı */}
              <div className="space-y-1.5">
                <label htmlFor="username"
                  className="block text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Kullanıcı Adı
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  required
                  autoFocus
                  className="w-full px-4 py-3 rounded-xl
                    bg-white/[0.06] border border-white/[0.10]
                    text-white placeholder-gray-600 text-sm
                    focus:outline-none focus:ring-2 focus:ring-primary-500/50
                    focus:border-primary-500/50
                    transition-all duration-200"
                />
              </div>

              {/* Şifre */}
              <div className="space-y-1.5">
                <label htmlFor="password"
                  className="block text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Şifre
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full pl-4 pr-11 py-3 rounded-xl
                      bg-white/[0.06] border border-white/[0.10]
                      text-white placeholder-gray-600 text-sm
                      focus:outline-none focus:ring-2 focus:ring-primary-500/50
                      focus:border-primary-500/50
                      transition-all duration-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2
                      p-1 text-gray-500 hover:text-gray-300 transition-colors"
                  >
                    {showPassword
                      ? <EyeOff className="w-4 h-4" />
                      : <Eye className="w-4 h-4" />
                    }
                  </button>
                </div>
              </div>

              {/* Remember me */}
              <label className="flex items-center gap-2.5 cursor-pointer group">
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-4 h-4 rounded border border-white/20
                    bg-white/[0.06] peer-checked:bg-primary-500
                    peer-checked:border-primary-500
                    transition-all flex items-center justify-center">
                    {rememberMe && (
                      <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 12 12">
                        <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5"
                          strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                </div>
                <span className="text-sm text-gray-400 group-hover:text-gray-300 transition-colors">
                  Beni hatırla <span className="text-gray-600">(30 gün)</span>
                </span>
              </label>

              {/* Giriş butonu */}
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2
                  py-3 px-6 rounded-xl font-medium text-sm
                  bg-primary-500 hover:bg-primary-400 text-white
                  shadow-glow-sm hover:shadow-glow
                  disabled:opacity-50 disabled:cursor-not-allowed
                  active:scale-[0.98] transition-all duration-200"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Giriş yapılıyor...
                  </>
                ) : (
                  <>
                    Giriş Yap
                    <ChevronRight className="w-4 h-4 opacity-70" />
                  </>
                )}
              </button>
            </form>
          ) : (
            /* ── 2FA formu ──────────────────────────────────── */
            <form onSubmit={handle2FASubmit} className="p-7 space-y-5">
              <div className="text-center pb-2">
                <div className="inline-flex items-center justify-center w-10 h-10
                  bg-primary-500/20 border border-primary-500/30 rounded-xl mb-3">
                  <Lock className="w-5 h-5 text-primary-400" />
                </div>
                <h2 className="text-base font-semibold text-white mb-1">
                  İki Faktörlü Doğrulama
                </h2>
                <p className="text-xs text-gray-500">
                  Authenticator uygulamanızdaki 6 haneli kodu girin
                </p>
              </div>

              {error && (
                <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/20
                  text-sm text-red-400">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="twoFactorCode"
                  className="block text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Doğrulama Kodu
                </label>
                <input
                  id="twoFactorCode"
                  type="text"
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  required
                  autoFocus
                  className="w-full px-4 py-4 rounded-xl
                    bg-white/[0.06] border border-white/[0.10]
                    text-white placeholder-gray-600
                    text-center text-2xl font-mono tracking-[0.5em]
                    focus:outline-none focus:ring-2 focus:ring-primary-500/50
                    focus:border-primary-500/50 transition-all duration-200"
                />
                <p className="text-[11px] text-gray-600 text-center mt-1">
                  Yedek kodunuzu da kullanabilirsiniz (xxxx-xxxx formatında)
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2
                  py-3 px-6 rounded-xl font-medium text-sm
                  bg-primary-500 hover:bg-primary-400 text-white
                  shadow-glow-sm hover:shadow-glow
                  disabled:opacity-50 disabled:cursor-not-allowed
                  active:scale-[0.98] transition-all duration-200"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Doğrulanıyor...
                  </>
                ) : 'Doğrula'}
              </button>

              <button
                type="button"
                onClick={() => { setShow2FA(false); setTwoFactorCode(''); setError('') }}
                className="w-full py-2.5 rounded-xl text-sm font-medium
                  text-gray-500 hover:text-gray-300
                  border border-white/[0.08] hover:border-white/[0.15]
                  hover:bg-white/[0.04] transition-all"
              >
                Geri Dön
              </button>
            </form>
          )}
        </div>

        {/* Alt bilgi */}
        <p className="text-center text-xs text-gray-700 mt-6">
          Router Manager &mdash; Güvenli Ağ Yönetimi
        </p>
      </div>
    </div>
  )
}

export default Login
