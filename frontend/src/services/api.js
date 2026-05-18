import axios from 'axios'
import { useAuthStore } from '../store/authStore'

// ✅ baseURL sirf domain tak — NO /api/v1 here
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      useAuthStore.getState().logout()
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ── Auth ─────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/api/v1/auth/register', data),
  login:    (data) => api.post('/api/v1/auth/login', data),
  getMe:    ()     => api.get('/api/v1/auth/me'),
  updateProfile: (data) => api.put('/api/v1/auth/update-profile', data),
}

// ── Jobs ─────────────────────────────────
export const jobsAPI = {
  create:    (data)     => api.post('/api/v1/jobs', data),
  getAll:    (params)   => api.get('/api/v1/jobs', { params }),
  getOne:    (id)       => api.get(`/api/v1/jobs/${id}`),
  update:    (id, data) => api.put(`/api/v1/jobs/${id}`, data),
  delete:    (id)       => api.delete(`/api/v1/jobs/${id}`),
  duplicate: (id)       => api.post(`/api/v1/jobs/${id}/duplicate`),
}

// ── Resumes ───────────────────────────────
export const resumesAPI = {
  uploadSingle: (form) =>
    api.post('/api/v1/resumes/upload-single', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  uploadBatch: (form) =>
    api.post('/api/v1/resumes/upload-batch', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getByJob:     (jobId, params) => api.get(`/api/v1/resumes/job/${jobId}`, { params }),
  getOne:       (id)            => api.get(`/api/v1/resumes/${id}`),
  delete:       (id)            => api.delete(`/api/v1/resumes/${id}`),
  updateStatus: (id, status)    => api.patch(`/api/v1/resumes/${id}/status`, { status }),
}

// ── Shortlist ─────────────────────────────
export const shortlistAPI = {
  getRanked: (jobId, params) => api.get(`/api/v1/shortlist/ranked/${jobId}`, { params }),
  finalize:  (jobId)         => api.post(`/api/v1/shortlist/finalize/${jobId}`),
}

// ── Chat ──────────────────────────────────
export const chatAPI = {
  startSession: (jobId)      => api.post('/api/v1/chat/session/start', { jobId }),
  query:        (data)       => api.post('/api/v1/chat/query', data),
  getHistory:   (jobId, sid) => api.get(`/api/v1/chat/history/${jobId}`, { params: { sessionId: sid } }),
  clearSession: (sid)        => api.delete(`/api/v1/chat/clear/${sid}`),
}

// ── Analytics ─────────────────────────────
export const analyticsAPI = {
  exportCSV:        (jobId, status = 'all') =>
    api.get(`/api/v1/analytics/export-csv/${jobId}`, {
      params: { status },
      responseType: 'blob',
    }),
  shortlistMetrics: (companyId) =>
    api.get(`/api/v1/analytics/shortlist-metrics/${companyId}`),
}

export default api