/**
 * SSH Bağlantı Yönetimi API servisi
 * Uzak sunucu SSH profilleri için CRUD işlemleri ve komut çalıştırma
 */
import api from './api'

const sshService = {
  /**
   * Tüm SSH bağlantı profillerini listeler
   */
  async listConnections() {
    const response = await api.get('/ssh/connections')
    return response.data
  },

  /**
   * Yeni SSH bağlantı profili oluşturur
   * @param {Object} data - Profil bilgileri (name, host, port, username, password, private_key, description)
   */
  async createConnection(data) {
    const response = await api.post('/ssh/connections', data)
    return response.data
  },

  /**
   * Belirtilen SSH bağlantı profilini getirir
   * @param {number} id - Profil ID'si
   */
  async getConnection(id) {
    const response = await api.get(`/ssh/connections/${id}`)
    return response.data
  },

  /**
   * SSH bağlantı profilini günceller
   * @param {number} id - Profil ID'si
   * @param {Object} data - Güncellenecek alanlar
   */
  async updateConnection(id, data) {
    const response = await api.put(`/ssh/connections/${id}`, data)
    return response.data
  },

  /**
   * SSH bağlantı profilini siler
   * @param {number} id - Silinecek profil ID'si
   */
  async deleteConnection(id) {
    const response = await api.delete(`/ssh/connections/${id}`)
    return response.data
  },

  /**
   * SSH bağlantı profilini test eder
   * @param {number} id - Test edilecek profil ID'si
   */
  async testConnection(id) {
    const response = await api.post(`/ssh/connections/${id}/test`)
    return response.data
  },

  /**
   * SSH profili üzerinden komut çalıştırır
   * @param {number} id - Kullanılacak profil ID'si
   * @param {string} command - Çalıştırılacak komut
   */
  async executeCommand(id, command) {
    const response = await api.post(`/ssh/connections/${id}/execute`, { command })
    return response.data
  },
}

export default sshService
