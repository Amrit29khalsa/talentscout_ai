import { create } from 'zustand'

export const useAuthStore = create((set) => ({
  company: null,
  token: null,
  isAuthenticated: false,

  login: (company, token) => {
    localStorage.setItem('ts_token', token)
    localStorage.setItem('ts_company', JSON.stringify(company))
    set({ company, token, isAuthenticated: true })
  },

  logout: () => {
    localStorage.removeItem('ts_token')
    localStorage.removeItem('ts_company')
    set({ company: null, token: null, isAuthenticated: false })
  },

  loadFromStorage: () => {
    const token = localStorage.getItem('ts_token')
    const raw = localStorage.getItem('ts_company')
    if (token && raw) {
      try {
        const company = JSON.parse(raw)
        set({ token, company, isAuthenticated: true })
      } catch { /* ignore */ }
    }
  },
}))