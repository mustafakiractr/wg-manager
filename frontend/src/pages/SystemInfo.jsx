/**
 * Sistem Bilgisi Sayfası
 * CPU, RAM, Disk, Timezone ayarları ve sistem güncellemeleri
 */
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useToast } from '../context/ToastContext'
import {
  Server,
  Cpu,
  HardDrive,
  Clock,
  RefreshCw,
  Download,
  Power,
  AlertTriangle,
  CheckCircle,
  Activity,
  Calendar
} from 'lucide-react'

export default function SystemInfo() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  
  const [systemInfo, setSystemInfo] = useState(null)
  const [availableTimezones, setAvailableTimezones] = useState([])
  const [selectedTimezone, setSelectedTimezone] = useState('')
  const [timezoneSearch, setTimezoneSearch] = useState('')
  const [selectedRegion, setSelectedRegion] = useState('')
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [upgrading, setUpgrading] = useState(false)
  const [changingTimezone, setChangingTimezone] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())

  // Saat formatlama fonksiyonu
  const formatTime = useCallback((date, timezone) => {
    try {
      return new Intl.DateTimeFormat('sv-SE', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(date).replace(' ', ' ')
    } catch {
      return date.toISOString().slice(0, 19).replace('T', ' ')
    }
  }, [])

  useEffect(() => {
    fetchSystemInfo()
    fetchTimezones()

    // Her 10 saniyede bir sistem bilgisini güncelle
    const systemInterval = setInterval(fetchSystemInfo, 10000)

    // Her saniye saati güncelle
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => {
      clearInterval(systemInterval)
      clearInterval(timeInterval)
    }
  }, [])

  const fetchSystemInfo = async () => {
    try {
      const response = await api.get('/system/info')
      setSystemInfo(response.data.data)
      setLoading(false)
    } catch (error) {
      console.error('Sistem bilgisi alınamadı:', error)
      showToast('Sistem bilgisi alınamadı', 'error')
      setLoading(false)
    }
  }

  const fetchTimezones = async () => {
    try {
      const response = await api.get('/system/timezones')
      setAvailableTimezones(response.data.data || [])
    } catch (error) {
      console.error('Timezone listesi alınamadı:', error)
      showToast('Timezone listesi alınamadı', 'error')
    }
  }

  // Timezone'ları filtrele (useMemo ile optimize et)
  const filteredTimezones = useMemo(() => {
    if (!Array.isArray(availableTimezones)) return []
    
    return availableTimezones.filter((tz) => {
      const matchesSearch = tz.label?.toLowerCase().includes(timezoneSearch.toLowerCase()) ||
                           tz.value?.toLowerCase().includes(timezoneSearch.toLowerCase())
      const matchesRegion = !selectedRegion || tz.region === selectedRegion
      return matchesSearch && matchesRegion
    })
  }, [availableTimezones, timezoneSearch, selectedRegion])

  // Bölgeleri (region) al (useMemo ile optimize et)
  const regions = useMemo(() => {
    if (!Array.isArray(availableTimezones)) return []
    
    const uniqueRegions = [...new Set(availableTimezones.map(tz => tz.region).filter(Boolean))]
    return uniqueRegions.sort()
  }, [availableTimezones])

  const handleChangeTimezone = async () => {
    if (!selectedTimezone) {
      showToast('Lütfen bir timezone seçin', 'error')
      return
    }

    if (!confirm(`Sistem timezone'u ${selectedTimezone} olarak değiştirilecek. Onaylıyor musunuz?`)) {
      return
    }

    setChangingTimezone(true)
    try {
      const response = await api.post('/system/timezone', {
        timezone: selectedTimezone
      })
      
      showToast(response.data.message, 'success')
      fetchSystemInfo()
      setSelectedTimezone('')
    } catch (error) {
      console.error('Timezone değiştirilemedi:', error)
      showToast(error.response?.data?.detail || 'Timezone değiştirilemedi', 'error')
    } finally {
      setChangingTimezone(false)
    }
  }

  const handleUpdate = async () => {
    if (!confirm('Paket listesi güncellenecek (apt update). Devam edilsin mi?')) {
      return
    }

    setUpdating(true)
    try {
      const response = await api.post('/system/update')
      showToast(response.data.message, 'success')
    } catch (error) {
      console.error('Update başarısız:', error)
      showToast(error.response?.data?.detail || 'Update başarısız', 'error')
    } finally {
      setUpdating(false)
    }
  }

  const handleUpgrade = async () => {
    if (!confirm('⚠️ DİKKAT: Sistem paketleri yükseltilecek (apt upgrade). Bu işlem 5-10 dakika sürebilir. Devam edilsin mi?')) {
      return
    }

    setUpgrading(true)
    try {
      const response = await api.post('/system/upgrade')
      showToast(response.data.message, 'success')
    } catch (error) {
      console.error('Upgrade başarısız:', error)
      showToast(error.response?.data?.detail || 'Upgrade başarısız', 'error')
    } finally {
      setUpgrading(false)
    }
  }

  const handleReboot = async () => {
    if (!confirm('⚠️ UYARI: Sistem yeniden başlatılacak! Tüm bağlantılar kopacak. Onaylıyor musunuz?')) {
      return
    }

    try {
      const response = await api.post('/system/reboot')
      showToast(response.data.message, 'warning')
      
      // 5 saniye sonra login sayfasına yönlendir
      setTimeout(() => {
        navigate('/login')
      }, 5000)
    } catch (error) {
      console.error('Reboot başarısız:', error)
      showToast(error.response?.data?.detail || 'Reboot başarısız', 'error')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    )
  }

  if (!systemInfo) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="mx-auto h-12 w-12 text-red-500 mb-4" />
        <p className="text-gray-600 dark:text-gray-400">Bilgi yüklenemedi</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-500/15 flex items-center justify-center">
            <Server className="h-5 w-5 text-primary-500" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Sunucu Bilgisi</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">Sunucu durumu ve yönetimi</p>
          </div>
        </div>

        <button onClick={fetchSystemInfo} className="btn btn-secondary">
          <RefreshCw className="h-4 w-4" />
          <span>Yenile</span>
        </button>
      </div>

      {/* Kaynaklar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {/* CPU */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
                <Cpu className="h-4 w-4 text-violet-500" />
              </div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">CPU</h2>
            </div>
            <span className="text-2xl font-bold text-violet-500 font-tabular">
              {systemInfo.cpu.percent.toFixed(1)}%
            </span>
          </div>
          <div className="space-y-2">
            <div className="w-full bg-gray-100 dark:bg-white/[0.06] rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  systemInfo.cpu.percent > 80 ? 'bg-red-500' :
                  systemInfo.cpu.percent > 60 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${systemInfo.cpu.percent}%` }}
              />
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">{systemInfo.cpu.count} Çekirdek</p>
          </div>
        </div>

        {/* RAM */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary-500/10 flex items-center justify-center">
                <Activity className="h-4 w-4 text-primary-500" />
              </div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">Bellek</h2>
            </div>
            <span className="text-2xl font-bold text-primary-500 font-tabular">
              {systemInfo.memory.percent.toFixed(1)}%
            </span>
          </div>
          <div className="space-y-2">
            <div className="w-full bg-gray-100 dark:bg-white/[0.06] rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  systemInfo.memory.percent > 80 ? 'bg-red-500' :
                  systemInfo.memory.percent > 60 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${systemInfo.memory.percent}%` }}
              />
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {systemInfo.memory.used_gb.toFixed(2)} / {systemInfo.memory.total_gb.toFixed(2)} GB
            </p>
          </div>
        </div>

        {/* Disk */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center">
                <HardDrive className="h-4 w-4 text-indigo-500" />
              </div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">Disk</h2>
            </div>
            <span className="text-2xl font-bold text-indigo-500 font-tabular">
              {systemInfo.disk.percent.toFixed(1)}%
            </span>
          </div>
          <div className="space-y-2">
            <div className="w-full bg-gray-100 dark:bg-white/[0.06] rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  systemInfo.disk.percent > 80 ? 'bg-red-500' :
                  systemInfo.disk.percent > 60 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${systemInfo.disk.percent}%` }}
              />
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {systemInfo.disk.used_gb.toFixed(2)} / {systemInfo.disk.total_gb.toFixed(2)} GB
            </p>
          </div>
        </div>
      </div>

      {/* İşletim Sistemi ve Uptime */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* İşletim Sistemi */}
        <div className="card">
          <h2 className="text-base font-semibold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
            <Server className="h-4 w-4 text-primary-500" />
            İşletim Sistemi
          </h2>
          <div className="space-y-0">
            <div className="flex justify-between items-center py-2.5 border-b border-gray-100 dark:border-white/[0.04]">
              <span className="text-sm text-gray-500 dark:text-gray-400">Sistem</span>
              <span className="font-medium text-sm text-gray-900 dark:text-white">{systemInfo.os.system}</span>
            </div>
            <div className="flex justify-between items-center py-2.5 border-b border-gray-100 dark:border-white/[0.04]">
              <span className="text-sm text-gray-500 dark:text-gray-400">Sürüm</span>
              <span className="font-medium text-sm text-gray-900 dark:text-white">{systemInfo.os.release}</span>
            </div>
            <div className="flex justify-between items-center py-2.5">
              <span className="text-sm text-gray-500 dark:text-gray-400">Mimari</span>
              <span className="font-medium text-sm text-gray-900 dark:text-white">{systemInfo.os.machine}</span>
            </div>
          </div>
        </div>

        {/* Uptime */}
        <div className="card">
          <h2 className="text-base font-semibold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
            <Calendar className="h-4 w-4 text-primary-500" />
            Çalışma Süresi
          </h2>
          <div className="space-y-0">
            <div className="flex justify-between items-center py-2.5 border-b border-gray-100 dark:border-white/[0.04]">
              <span className="text-sm text-gray-500 dark:text-gray-400">Gün</span>
              <span className="font-bold text-lg text-primary-500 font-tabular">{systemInfo.uptime.days}</span>
            </div>
            <div className="flex justify-between items-center py-2.5 border-b border-gray-100 dark:border-white/[0.04]">
              <span className="text-sm text-gray-500 dark:text-gray-400">Saat</span>
              <span className="font-medium text-sm text-gray-900 dark:text-white font-tabular">{systemInfo.uptime.hours}</span>
            </div>
            <div className="flex justify-between items-center py-2.5">
              <span className="text-sm text-gray-500 dark:text-gray-400">Dakika</span>
              <span className="font-medium text-sm text-gray-900 dark:text-white font-tabular">{systemInfo.uptime.minutes}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Timezone Ayarları */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-base font-semibold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
          <Clock className="h-4 w-4 text-primary-500" />
          Saat Dilimi Ayarları
        </h2>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wider">Mevcut Timezone</label>
              <div className="px-3 py-2.5 bg-gray-50 dark:bg-white/[0.04] border border-gray-200 dark:border-white/[0.08] rounded-lg font-medium text-sm text-gray-900 dark:text-white">
                {systemInfo.timezone.current}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wider">
                <span className="inline-flex items-center gap-1.5">
                  Sunucu Saati
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                </span>
              </label>
              <div className="px-3 py-2.5 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-lg font-mono font-medium text-sm text-emerald-700 dark:text-emerald-400">
                {formatTime(currentTime, systemInfo.timezone.current)}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wider">
                <span className="inline-flex items-center gap-1.5">
                  Türkiye (UTC+3)
                  <span className="w-1.5 h-1.5 bg-primary-500 rounded-full animate-pulse"></span>
                </span>
              </label>
              <div className="px-3 py-2.5 bg-primary-50 dark:bg-primary-500/10 border border-primary-200 dark:border-primary-500/20 rounded-lg font-mono font-medium text-sm text-primary-700 dark:text-primary-400">
                {formatTime(currentTime, 'Europe/Istanbul')}
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 dark:border-white/[0.06] pt-4">
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider">Timezone Değiştir</label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-2">
              <input
                type="text"
                placeholder="Ara: Istanbul, Tokyo, New York..."
                value={timezoneSearch}
                onChange={(e) => setTimezoneSearch(e.target.value)}
                className="input"
              />
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="input"
              >
                <option value="">Tüm Bölgeler</option>
                {regions.map((region) => (
                  <option key={region} value={region}>{region}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <select
                value={selectedTimezone}
                onChange={(e) => setSelectedTimezone(e.target.value)}
                className="input flex-1"
                size="1"
              >
                <option value="">Timezone seçin... ({filteredTimezones.length} sonuç)</option>
                {filteredTimezones.map((tz) => (
                  <option key={tz.value} value={tz.value}>{tz.label}</option>
                ))}
              </select>
              <button
                onClick={handleChangeTimezone}
                disabled={!selectedTimezone || changingTimezone}
                className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {changingTimezone ? (
                  <><RefreshCw className="h-4 w-4 animate-spin" /><span>Değiştiriliyor...</span></>
                ) : (
                  <><CheckCircle className="h-4 w-4" /><span>Uygula</span></>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Güncellemeler */}
      <div className="card">
        <h2 className="text-base font-semibold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
          <Download className="h-4 w-4 text-primary-500" />
          Paket Güncellemeleri
        </h2>

        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-700 dark:text-amber-400">
              Güncelleme işlemi sırasında servisler etkilenebilir. Öncesinde yedek almanız önerilir.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={handleUpdate}
              disabled={updating}
              className="btn btn-secondary justify-center py-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {updating ? (
                <><RefreshCw className="h-4 w-4 animate-spin" /><span>Güncelleniyor...</span></>
              ) : (
                <><RefreshCw className="h-4 w-4" /><span>Paket Listesi Güncelle</span></>
              )}
            </button>

            <button
              onClick={handleUpgrade}
              disabled={upgrading}
              className="btn btn-primary justify-center py-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {upgrading ? (
                <><RefreshCw className="h-4 w-4 animate-spin" /><span>Yükseltiliyor...</span></>
              ) : (
                <><Download className="h-4 w-4" /><span>Paketleri Yükselt</span></>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Yönetim */}
      <div className="card border-red-100 dark:border-red-500/20">
        <h2 className="text-base font-semibold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
          <Power className="h-4 w-4 text-red-500" />
          Yönetim
        </h2>

        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 dark:text-red-400">
              <strong>UYARI:</strong> Yeniden başlatmada tüm bağlantılar kopacak ve servisler geçici olarak duraccak.
            </p>
          </div>

          <button
            onClick={handleReboot}
            className="btn btn-danger py-3"
          >
            <Power className="h-4 w-4" />
            <span>Yeniden Başlat</span>
          </button>
        </div>
      </div>
    </div>
  )
}
