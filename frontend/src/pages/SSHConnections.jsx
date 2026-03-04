/**
 * SSH Bağlantı Yönetimi sayfası
 * Uzak sunucu SSH profillerinin eklenmesi, düzenlenmesi, test edilmesi ve komut çalıştırılması
 */
import { useState, useEffect } from 'react'
import {
  Terminal,
  Plus,
  Pencil,
  Trash2,
  Play,
  CheckCircle,
  XCircle,
  Loader2,
  Server,
  Key,
  Lock,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import sshService from '../services/sshService'
import { useToast } from '../context/ToastContext'

// --- Bağlantı Formu Modalı ---
function ConnectionModal({ connection, onClose, onSaved }) {
  const { showToast } = useToast()
  const [loading, setLoading] = useState(false)
  const [authMode, setAuthMode] = useState(connection?.has_private_key ? 'key' : 'password')
  const [form, setForm] = useState({
    name: connection?.name || '',
    host: connection?.host || '',
    port: connection?.port || 22,
    username: connection?.username || '',
    password: '',
    private_key: '',
    description: connection?.description || '',
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = {
        name: form.name,
        host: form.host,
        port: Number(form.port),
        username: form.username,
        description: form.description || null,
      }

      if (authMode === 'password') {
        if (!form.password && !connection) {
          showToast('Şifre gereklidir', 'error')
          return
        }
        if (form.password) payload.password = form.password
      } else {
        if (!form.private_key && !connection) {
          showToast('SSH özel anahtarı gereklidir', 'error')
          return
        }
        if (form.private_key) payload.private_key = form.private_key
      }

      if (connection) {
        await sshService.updateConnection(connection.id, payload)
        showToast('SSH profili güncellendi', 'success')
      } else {
        await sshService.createConnection(payload)
        showToast('SSH profili oluşturuldu', 'success')
      }
      onSaved()
      onClose()
    } catch (err) {
      showToast(err.response?.data?.detail || 'İşlem başarısız', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {connection ? 'SSH Profilini Düzenle' : 'Yeni SSH Profili'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Profil Adı */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Profil Adı *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Örn: Production Server"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {/* Host ve Port */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Host / IP *
              </label>
              <input
                type="text"
                required
                value={form.host}
                onChange={(e) => setForm({ ...form, host: e.target.value })}
                placeholder="192.168.1.100"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Port *
              </label>
              <input
                type="number"
                required
                min="1"
                max="65535"
                value={form.port}
                onChange={(e) => setForm({ ...form, port: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          {/* Kullanıcı Adı */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Kullanıcı Adı *
            </label>
            <input
              type="text"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="root"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {/* Kimlik Doğrulama Modu */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Kimlik Doğrulama
            </label>
            <div className="flex gap-3 mb-3">
              <button
                type="button"
                onClick={() => setAuthMode('password')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  authMode === 'password'
                    ? 'bg-primary-100 dark:bg-primary-900/30 border-primary-500 text-primary-700 dark:text-primary-300'
                    : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <Lock className="w-4 h-4" />
                Şifre
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('key')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  authMode === 'key'
                    ? 'bg-primary-100 dark:bg-primary-900/30 border-primary-500 text-primary-700 dark:text-primary-300'
                    : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <Key className="w-4 h-4" />
                SSH Anahtarı
              </button>
            </div>

            {authMode === 'password' ? (
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={connection ? 'Değiştirmek için yeni şifre girin' : 'SSH şifresi'}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            ) : (
              <textarea
                value={form.private_key}
                onChange={(e) => setForm({ ...form, private_key: e.target.value })}
                rows={5}
                placeholder={
                  connection && connection.has_private_key
                    ? 'Değiştirmek için yeni anahtarı yapıştırın'
                    : '-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----'
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500 font-mono text-xs"
              />
            )}
          </div>

          {/* Açıklama */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Açıklama
            </label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Opsiyonel açıklama"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {/* Butonlar */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {connection ? 'Güncelle' : 'Oluştur'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// --- Komut Terminali Paneli ---
function CommandPanel({ connection }) {
  const { showToast } = useToast()
  const [command, setCommand] = useState('')
  const [executing, setExecuting] = useState(false)
  const [history, setHistory] = useState([])

  const handleExecute = async (e) => {
    e.preventDefault()
    if (!command.trim()) return

    const cmd = command.trim()
    setExecuting(true)
    setCommand('')

    try {
      const result = await sshService.executeCommand(connection.id, cmd)
      setHistory((prev) => [
        {
          command: cmd,
          stdout: result.stdout,
          stderr: result.stderr,
          exit_code: result.exit_code,
          success: result.success,
          timestamp: new Date().toLocaleTimeString('tr-TR'),
        },
        ...prev,
      ])
    } catch (err) {
      showToast(err.response?.data?.detail || 'Komut çalıştırılamadı', 'error')
    } finally {
      setExecuting(false)
    }
  }

  return (
    <div className="mt-4 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
      {/* Terminal başlığı */}
      <div className="flex items-center gap-2 px-4 py-2 bg-gray-800 dark:bg-gray-900">
        <div className="flex gap-1.5">
          <span className="w-3 h-3 rounded-full bg-red-500" />
          <span className="w-3 h-3 rounded-full bg-yellow-500" />
          <span className="w-3 h-3 rounded-full bg-green-500" />
        </div>
        <span className="text-xs text-gray-400 font-mono ml-2">
          {connection.username}@{connection.host}
        </span>
      </div>

      {/* Komut geçmişi */}
      <div className="bg-gray-900 p-4 min-h-[200px] max-h-[400px] overflow-y-auto font-mono text-sm space-y-3">
        {history.length === 0 && (
          <p className="text-gray-500 text-xs">Komut girin ve çalıştırmak için Enter'a basın...</p>
        )}
        {history.map((entry, idx) => (
          <div key={idx} className="space-y-1">
            <div className="flex items-center gap-2 text-green-400">
              <span className="text-gray-500 text-xs">[{entry.timestamp}]</span>
              <span className="text-blue-400">$</span>
              <span>{entry.command}</span>
            </div>
            {entry.stdout && (
              <pre className="text-gray-300 whitespace-pre-wrap text-xs pl-4">{entry.stdout}</pre>
            )}
            {entry.stderr && (
              <pre className="text-red-400 whitespace-pre-wrap text-xs pl-4">{entry.stderr}</pre>
            )}
            <div className="text-xs text-gray-600">
              Çıkış kodu: {entry.exit_code}
            </div>
          </div>
        ))}
      </div>

      {/* Komut girişi */}
      <form
        onSubmit={handleExecute}
        className="flex items-center gap-2 bg-gray-800 px-4 py-2 border-t border-gray-700"
      >
        <span className="text-green-400 font-mono text-sm">$</span>
        <input
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          disabled={executing}
          placeholder="Komut girin..."
          className="flex-1 bg-transparent text-gray-100 font-mono text-sm focus:outline-none disabled:opacity-50"
          autoComplete="off"
          spellCheck={false}
        />
        <button
          type="submit"
          disabled={executing || !command.trim()}
          className="flex items-center gap-1 px-3 py-1 bg-green-700 hover:bg-green-600 text-white rounded text-xs font-medium transition-colors disabled:opacity-50"
        >
          {executing ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Play className="w-3 h-3" />
          )}
          Çalıştır
        </button>
      </form>
    </div>
  )
}

// --- SSH Bağlantı Kartı ---
function ConnectionCard({ connection, onEdit, onDelete, onRefresh }) {
  const { showToast } = useToast()
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)
  const [terminalOpen, setTerminalOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleTest = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const result = await sshService.testConnection(connection.id)
      setTestResult(result)
      if (result.success) {
        showToast(`Bağlantı başarılı: ${connection.host}`, 'success')
        onRefresh()
      } else {
        showToast(result.message || 'Bağlantı başarısız', 'error')
      }
    } catch (err) {
      const msg = err.response?.data?.detail || 'Bağlantı testi başarısız'
      setTestResult({ success: false, message: msg })
      showToast(msg, 'error')
    } finally {
      setTesting(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(`"${connection.name}" profilini silmek istediğinizden emin misiniz?`)) return
    setDeleting(true)
    try {
      await sshService.deleteConnection(connection.id)
      showToast('SSH profili silindi', 'success')
      onRefresh()
    } catch (err) {
      showToast(err.response?.data?.detail || 'Silinemedi', 'error')
      setDeleting(false)
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Kart başlığı */}
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
            <Server className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100">{connection.name}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">
              {connection.username}@{connection.host}:{connection.port}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Durum rozeti */}
          <span
            className={`px-2 py-1 text-xs font-medium rounded-full ${
              connection.is_active
                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
            }`}
          >
            {connection.is_active ? 'Aktif' : 'Pasif'}
          </span>

          {/* Kimlik doğrulama türü */}
          <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full">
            {connection.has_private_key ? (
              <><Key className="w-3 h-3" /> Anahtar</>
            ) : (
              <><Lock className="w-3 h-3" /> Şifre</>
            )}
          </span>
        </div>
      </div>

      {/* Açıklama ve son bağlantı */}
      {(connection.description || connection.last_connected_at) && (
        <div className="px-4 pb-3 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <span>{connection.description}</span>
          {connection.last_connected_at && (
            <span>
              Son bağlantı: {new Date(connection.last_connected_at).toLocaleString('tr-TR')}
            </span>
          )}
        </div>
      )}

      {/* Bağlantı test sonucu */}
      {testResult && (
        <div
          className={`mx-4 mb-3 flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
            testResult.success
              ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
              : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'
          }`}
        >
          {testResult.success ? (
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span className="break-all">{testResult.message}</span>
        </div>
      )}

      {/* Terminal paneli */}
      {terminalOpen && <div className="px-4 pb-4"><CommandPanel connection={connection} /></div>}

      {/* Aksiyon butonları */}
      <div className="flex items-center gap-2 px-4 py-3 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
        {/* Bağlantı Test */}
        <button
          onClick={handleTest}
          disabled={testing}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
        >
          {testing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <CheckCircle className="w-3.5 h-3.5" />
          )}
          Test Et
        </button>

        {/* Terminal Aç/Kapat */}
        <button
          onClick={() => setTerminalOpen(!terminalOpen)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
        >
          <Terminal className="w-3.5 h-3.5" />
          {terminalOpen ? 'Terminali Kapat' : 'Terminal'}
          {terminalOpen ? (
            <ChevronDown className="w-3 h-3" />
          ) : (
            <ChevronRight className="w-3 h-3" />
          )}
        </button>

        <div className="flex-1" />

        {/* Düzenle */}
        <button
          onClick={() => onEdit(connection)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
        >
          <Pencil className="w-3.5 h-3.5" />
          Düzenle
        </button>

        {/* Sil */}
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
        >
          {deleting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
          Sil
        </button>
      </div>
    </div>
  )
}

// --- Ana Sayfa ---
export default function SSHConnections() {
  const { showToast } = useToast()
  const [connections, setConnections] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingConnection, setEditingConnection] = useState(null)

  const fetchConnections = async () => {
    try {
      const result = await sshService.listConnections()
      setConnections(result.data || [])
    } catch (err) {
      showToast('SSH profilleri yüklenemedi', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchConnections()
  }, [])

  const handleEdit = (connection) => {
    setEditingConnection(connection)
    setModalOpen(true)
  }

  const handleModalClose = () => {
    setModalOpen(false)
    setEditingConnection(null)
  }

  return (
    <div className="space-y-6">
      {/* Sayfa başlığı */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            SSH Bağlantıları
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Uzak sunucu SSH profillerini yönetin ve komut çalıştırın
          </p>
        </div>
        <button
          onClick={() => { setEditingConnection(null); setModalOpen(true) }}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Yeni Profil
        </button>
      </div>

      {/* İçerik */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
        </div>
      ) : connections.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-full mb-4">
            <Terminal className="w-10 h-10 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">
            SSH Profili Yok
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 max-w-sm">
            Uzak sunucularla SSH bağlantısı kurmak için yeni bir profil ekleyin.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            İlk Profili Ekle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {connections.map((conn) => (
            <ConnectionCard
              key={conn.id}
              connection={conn}
              onEdit={handleEdit}
              onDelete={fetchConnections}
              onRefresh={fetchConnections}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <ConnectionModal
          connection={editingConnection}
          onClose={handleModalClose}
          onSaved={fetchConnections}
        />
      )}
    </div>
  )
}
