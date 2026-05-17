import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { authAPI } from '../services/api'
import { useAuthStore } from '../store/authStore'

const schema = z.object({
  email:    z.string().email('Valid email required'),
  password: z.string().min(6, 'Password min 6 characters'),
})

export default function Login() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [apiError, setApiError] = useState('')
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema) })

  const onSubmit = async (data) => {
    setApiError('')
    setLoading(true)
    try {
      const res = await authAPI.login(data)
      login(res.data.company, res.data.token)
      navigate('/dashboard')
    } catch (err) {
      setApiError(err.response?.data?.message || 'Login failed. Check credentials.')
    } finally {
      setLoading(false)
    }
  }

  const Input = ({ label, name, type = 'text', placeholder }) => (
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
          transition: 'border-color .2s',
        }}
        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
        onBlur={e => e.target.style.borderColor = errors[name] ? 'var(--red)' : 'var(--border)'}
      />
      {errors[name] && <p style={{ color: 'var(--red)', fontSize: 12, marginTop: 4 }}>{errors[name].message}</p>}
    </div>
  )

  return (
    <div style={{
      minHeight: '100vh', display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      padding: 24, position: 'relative',
    }}>
      {/* bg glow */}
      <div style={{
        position: 'fixed', width: 600, height: 600, borderRadius: '50%',
        background: 'radial-gradient(circle,rgba(108,71,255,.14) 0%,transparent 70%)',
        top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
        pointerEvents: 'none',
      }} />

      <div style={{
        background: 'var(--bg2)', border: '1px solid var(--border2)',
        borderRadius: 20, padding: 40,
        width: '100%', maxWidth: 440,
        position: 'relative', zIndex: 1,
        boxShadow: '0 0 80px rgba(108,71,255,.07), 0 40px 80px rgba(0,0,0,.4)',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
          <div style={{
            width: 38, height: 38,
            background: 'linear-gradient(135deg,var(--accent),#c084fc)',
            borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
          }}>🎯</div>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, letterSpacing: '-0.3px' }}>
            Talent<span style={{ color: 'var(--accent2)' }}>Scout</span> AI
          </span>
        </div>

        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px', marginBottom: 6 }}>
          Welcome back
        </h1>
        <p style={{ color: 'var(--text2)', fontSize: 13.5, marginBottom: 28 }}>
          Sign in to your hiring dashboard
        </p>

        {apiError && (
          <div style={{
            background: 'var(--red-bg)', border: '1px solid rgba(255,71,87,.2)',
            color: '#fca5a5', borderRadius: 'var(--radius-sm)',
            padding: '10px 14px', fontSize: 13, marginBottom: 18,
          }}>
            ⚠ {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)}>
          <Input label="Work Email" name="email" type="email" placeholder="you@company.com" />
          <Input label="Password" name="password" type="password" placeholder="••••••••" />

          <button
            type="submit" disabled={loading}
            style={{
              width: '100%', padding: '12px',
              background: loading ? 'var(--bg4)' : 'linear-gradient(135deg,var(--accent),#9f7aea)',
              border: 'none', borderRadius: 'var(--radius-sm)',
              color: '#fff', fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 14,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1, marginTop: 4,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            {loading ? (
              <>
                <span style={{
                  width: 14, height: 14, border: '2px solid rgba(255,255,255,.3)',
                  borderTopColor: '#fff', borderRadius: '50%',
                  animation: 'spin .6s linear infinite', display: 'inline-block',
                }} />
                Signing in...
              </>
            ) : 'Sign In →'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text2)' }}>
          New to TalentScout?{' '}
          <Link to="/register" style={{ color: 'var(--accent2)', fontWeight: 500 }}>
            Create account →
          </Link>
        </p>

        {/* Demo hint */}
        <div style={{
          marginTop: 20, padding: '10px 14px',
          background: 'var(--bg3)', borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border)',
          fontSize: 12, color: 'var(--text3)',
        }}>
          <b style={{ color: 'var(--text2)' }}>Demo:</b> Make sure backend is running at{' '}
          <code style={{ color: 'var(--accent2)' }}>localhost:5000</code>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}