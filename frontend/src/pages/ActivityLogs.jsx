/**
 * Aktivite Logları sayfası
 * Kullanıcı ve sistem işlemlerinin geçmişi
 */
import { useState, useEffect } from 'react'
import { Activity, Filter, Download, RefreshCw, Clock, User, Tag, CheckCircle, XCircle, AlertCircle } from 'lucide-react'
import api from '../services/api'
import { useToast } from '../context/ToastContext'
import { PageLoader } from '../components/Loading'

function ActivityLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    category: '',
    action: '',
    success: '',
    start_date: '',
    end_date: '',
  })
  const [stats, setStats] = useState(null)
  const toast = useToast()

  // Logları yükle
  const fetchLogs = async () => {
    setLoading(true)
    try {
      const params = {
        limit: 100,
        ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v !== ''))
      }
      const response = await api.get('/activity-logs', { params })
      if (response.data.success) {
        setLogs(response.data.data || [])
      }
    } catch (error) {
      toast.error('Loglar yüklenemedi')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  // İstatistikleri yükle
  const fetchStats = async () => {
    try {
      const response = await api.get('/activity-logs/stats', {
        params: { hours: 24 }
      })
      if (response.data.success) {
        setStats(response.data.data)
      }
    } catch (error) {
      console.error('İstatistikler yüklenemedi:', error)
    }
  }

  useEffect(() => {
    fetchLogs()
    fetchStats()
  }, [filters])

  // Sonuç ikonu
  const getSuccessIcon = (success) => {
    if (success === 'success') return <CheckCircle className="w-4 h-4 text-green-500" />
    if (success === 'error') return <XCircle className="w-4 h-4 text-red-500" />
    return <AlertCircle className="w-4 h-4 text-yellow-500" />
  }

  // Kategori rengi
  const getCategoryColor = (category) => {
    const colors = {
      auth: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
      wireguard: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400',
      user: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400',
      mikrotik: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400',
      system: 'bg-gray-100 dark:bg-gray-900/30 text-gray-700 dark:text-gray-400',
    }
    return colors[category] || colors.system
  }

  return (
    <div className="space-y-4 sm:space-y-6 p-2 sm:p-0">
      {/* Başlık */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <Activity className="w-6 h-6 sm:w-8 sm:h-8 text-primary-600 dark:text-primary-400" />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">
              Aktivite Geçmişi
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
              Kullanıcı ve sistem işlemlerinin kaydı
            </p>
          </div>
        </div>
        <button
          onClick={() => {
            fetchLogs()
            fetchStats()
          }}
          className="btn btn-primary text-xs sm:text-sm"
        >
          <RefreshCw className="w-4 h-4" />
          <span className="hidden sm:inline">Yenile</span>
        </button>
      </div>

      {/* İstatistikler */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4">
          <div className="card !p-3 sm:!p-5">
            <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Toplam</div>
            <div className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
              {stats.total}
            </div>
            <div className="text-xs text-gray-400 mt-1 hidden sm:block">Son 24 saat</div>
          </div>
          <div className="card !p-3 sm:!p-5">
            <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Başarılı</div>
            <div className="text-lg sm:text-2xl font-bold text-emerald-500 mt-1">
              {stats.by_success?.success || 0}
            </div>
          </div>
          <div className="card !p-3 sm:!p-5">
            <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Hatalı</div>
            <div className="text-lg sm:text-2xl font-bold text-red-500 mt-1">
              {stats.by_success?.error || 0}
            </div>
          </div>
          <div className="card !p-3 sm:!p-5">
            <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Kategori</div>
            <div className="text-lg sm:text-2xl font-bold text-primary-500 mt-1">
              {Object.keys(stats.by_category || {}).length}
            </div>
          </div>
        </div>
      )}

      {/* Filtreler */}
      <div className="card !p-3 sm:!p-4">
        <div className="flex items-center gap-2 mb-3 sm:mb-4">
          <Filter className="w-4 h-4 text-primary-500" />
          <h3 className="font-semibold text-sm sm:text-base text-gray-900 dark:text-gray-100">Filtreler</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 sm:gap-3">
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="input text-xs sm:text-sm"
          >
            <option value="">Tüm Kategoriler</option>
            <option value="auth">Auth</option>
            <option value="wireguard">WireGuard</option>
            <option value="user">Kullanıcı</option>
            <option value="mikrotik">MikroTik</option>
            <option value="system">Sistem</option>
          </select>

          <select
            value={filters.success}
            onChange={(e) => setFilters({ ...filters, success: e.target.value })}
            className="input text-xs sm:text-sm"
          >
            <option value="">Tüm Sonuçlar</option>
            <option value="success">Başarılı</option>
            <option value="failure">Başarısız</option>
            <option value="error">Hata</option>
          </select>

          <input
            type="date"
            value={filters.start_date}
            onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
            className="input text-xs sm:text-sm"
            placeholder="Başlangıç"
          />

          <input
            type="date"
            value={filters.end_date}
            onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
            className="input text-xs sm:text-sm"
            placeholder="Bitiş"
          />

          <button
            onClick={() => setFilters({ category: '', action: '', success: '', start_date: '', end_date: '' })}
            className="col-span-2 md:col-span-1 btn btn-secondary text-xs sm:text-sm justify-center"
          >
            Temizle
          </button>
        </div>
      </div>

      {/* Log listesi */}
      <div className="card !p-0 overflow-hidden">
        {loading ? (
          <div className="p-8 sm:p-12">
            <PageLoader message="Loglar yükleniyor..." />
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8 sm:p-12 text-center text-gray-500 dark:text-gray-400">
            <Activity className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm sm:text-base">Kayıt bulunamadı</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead className="bg-gray-50 dark:bg-white/[0.03] border-b border-gray-100 dark:border-white/[0.06]">
                <tr>
                  <th className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Zaman</th>
                  <th className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Kullanıcı</th>
                  <th className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden sm:table-cell">Kategori</th>
                  <th className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden md:table-cell">Aksiyon</th>
                  <th className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden lg:table-cell">Açıklama</th>
                  <th className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Sonuç</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/[0.04]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.04] transition-colors">
                    <td className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3 hidden sm:block text-gray-400" />
                        <span className="whitespace-nowrap font-tabular">
                          {new Date(log.created_at).toLocaleString('tr-TR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                      {/* Mobile: Kategori ve Aksiyon */}
                      <div className="sm:hidden mt-1 flex flex-wrap gap-1">
                        <span className={`px-1.5 py-0.5 rounded text-xs ${getCategoryColor(log.category)}`}>
                          {log.category}
                        </span>
                        <code className="px-1 py-0.5 bg-gray-100 dark:bg-white/[0.08] rounded text-xs font-mono">
                          {log.action}
                        </code>
                      </div>
                    </td>
                    <td className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-gray-900 dark:text-gray-100">
                      <div className="flex items-center gap-1">
                        <User className="w-3 h-3 hidden sm:block text-gray-400" />
                        <span className="truncate max-w-[60px] sm:max-w-none">{log.username || 'System'}</span>
                      </div>
                    </td>
                    <td className="px-3 sm:px-4 py-2 sm:py-3 text-sm hidden sm:table-cell">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(log.category)}`}>
                        {log.category}
                      </span>
                    </td>
                    <td className="px-3 sm:px-4 py-2 sm:py-3 text-sm text-gray-700 dark:text-gray-300 hidden md:table-cell">
                      <code className="px-1.5 py-0.5 bg-gray-100 dark:bg-white/[0.08] rounded text-xs font-mono">
                        {log.action}
                      </code>
                    </td>
                    <td className="px-3 sm:px-4 py-2 sm:py-3 text-sm text-gray-600 dark:text-gray-400 hidden lg:table-cell">
                      <span className="line-clamp-2">{log.description}</span>
                    </td>
                    <td className="px-3 sm:px-4 py-2 sm:py-3 text-sm">
                      <div className="flex items-center gap-1">
                        {getSuccessIcon(log.success)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default ActivityLogs
