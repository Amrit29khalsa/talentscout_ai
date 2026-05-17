import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'

import Toast    from './components/common/Toast'
import Layout   from './components/common/Layout'

import Login     from './pages/Login'
import Register  from './pages/Register'
import Dashboard from './pages/Dashboard'
import JobsList  from './pages/JobsList'
import ResumeUpload from './pages/ResumeUpload'
import Candidates   from './pages/Candidates'
import ShortlistBoard from './pages/ShortlistBoard'
import AIChat    from './pages/AIChat'
import Reports   from './pages/Reports'
import Settings  from './pages/Settings'

function Protected({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return isAuthenticated ? children : <Navigate to="/login" replace />
}

export default function App() {
  const loadFromStorage = useAuthStore((s) => s.loadFromStorage)

  useEffect(() => { loadFromStorage() }, [])

  return (
    <>
      <Routes>
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/" element={<Protected><Layout /></Protected>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"  element={<Dashboard />} />
          <Route path="jobs"       element={<JobsList />} />
          <Route path="candidates" element={<Candidates />} />
          <Route path="upload"     element={<ResumeUpload />} />
          <Route path="shortlist"  element={<ShortlistBoard />} />
          <Route path="chat"       element={<AIChat />} />
          <Route path="reports"    element={<Reports />} />
          <Route path="settings"   element={<Settings />} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      <Toast />
    </>
  )
}