import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { authAPI } from '../services/api'
import { useAuthStore } from '../store/authStore'

const schema = z.object({
  name:     z.string().min(2, 'Company name min 2 characters'),
  email:    z.string().email('Valid email required'),
  password: z.string().min(6, 'Password min 6 characters'),
  confirm:  z.string(),
}).refine(d => d.password === d.confirm, { message: 'Passwords do not match', path: ['confirm'] })

export default function Register() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [apiError, setApiError] = useState('')
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema) })

  const onSubmit = async (data) => {
    setApiError('')
    setLoading(true)
    try {
      const res = await authAPI.register({ name: data.name, email: data.email, password: data.password })
      login(res.data.company, res.data.token)
      navigate('/dashboard')
    } catch (err) {
      setApiError(err.response?.data?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const Field = ({ label, name, type = 'text', placeholder }) => (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text2)', marginBottom: 6 }}>
        {label}
      </label>
      <input
        type={type} placeholder={placeholder}
        {...register(name)}
        style={{
          width: '100%', background: 'var(--bg3)',
          border: `1px solid ${errors[name] ? 'var(--red)' : 'var(--border)'}`,
          borderRadius: 'var(--radius-sm)', padding: '11px 14px',
          color: 'var(--text)', fontSize: 14, outline: 'none',
        }}
        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
        onBlur={e => e.target.style.borderColor = errors[name] ? 'var(--red)' : 'var(--border)'}
      />
      {errors[name] && <p style={{ color: 'var(--red)', fontSize: 12, marginTop: 4 }}>{errors[name].message}</p>}
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ position: 'fixed', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle,rgba(108,71,255,.14) 0%,transparent 70%)', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', pointerEvents: 'none' }} />

      <div style={{
        background: 'var(--bg2)', border: '1px solid var(--border2)', borderRadius: 20, padding: 40,
        width: '100%', maxWidth: 440, position: 'relative', zIndex: 1,
        boxShadow: '0 40px 80px rgba(0,0,0,.4)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
          <div style={{ width: 38, height: 38, background: 'linear-gradient(135deg,var(--accent),#c084fc)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🎯</div>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18 }}>
            Talent<span style={{ color: 'var(--accent2)' }}>Scout</span> AI
          </span>
        </div>

        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px', marginBottom: 6 }}>Create account</h1>
        <p style={{ color: 'var(--text2)', fontSize: 13.5, marginBottom: 28 }}>Start shortlisting smarter today</p>

        {apiError && (
          <div style={{ background: 'var(--red-bg)', border: '1px solid rgba(255,71,87,.2)', color: '#fca5a5', borderRadius: 'var(--radius-sm)', padding: '10px 14px', fontSize: 13, marginBottom: 18 }}>
            ⚠ {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)}>
          <Field label="Company Name" name="name" placeholder="Acme Corp" />
          <Field label="Work Email" name="email" type="email" placeholder="you@company.com" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Field label="Password" name="password" type="password" placeholder="••••••••" />
            <Field label="Confirm" name="confirm" type="password" placeholder="••••••••" />
          </div>
          <button
            type="submit" disabled={loading}
            style={{
              width: '100%', padding: 12, marginTop: 4,
              background: loading ? 'var(--bg4)' : 'linear-gradient(135deg,var(--accent),#9f7aea)',
              border: 'none', borderRadius: 'var(--radius-sm)',
              color: '#fff', fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 14,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Creating account...' : 'Create Account →'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text2)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--accent2)', fontWeight: 500 }}>Sign in</Link>
        </p>
      </div>
    </div>
  )
}