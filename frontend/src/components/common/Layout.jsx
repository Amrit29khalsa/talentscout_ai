import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

const NAV = [
  { to: '/dashboard',  icon: '▦',  label: 'Dashboard' },
  { to: '/jobs',       icon: '⬡',  label: 'Jobs' },
  { to: '/candidates', icon: '◉',  label: 'Candidates' },
  { to: '/upload',     icon: '⬆',  label: 'Upload' },
  { to: '/shortlist',  icon: '★',  label: 'Shortlist', divider: true },
  { to: '/chat',       icon: '◈',  label: 'AI Chat' },
  { to: '/reports',    icon: '▤',  label: 'Reports', divider: true },
  { to: '/settings',   icon: '◎',  label: 'Settings' },
]

export default function Layout() {
  const { company, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* ── SIDEBAR ── */}
      <aside style={{
        width: 220, flexShrink: 0,
        background: 'var(--bg2)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        position: 'fixed', top: 0, left: 0, bottom: 0,
        zIndex: 100,
      }}>
        {/* Logo */}
        <div style={{
          padding: '22px 20px 16px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <div style={{
            width: 32, height: 32,
            background: 'linear-gradient(135deg, var(--accent), #c084fc)',
            borderRadius: 8,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, flexShrink: 0,
          }}>🎯</div>
          <span style={{
            fontFamily: 'var(--font-display)', fontWeight: 800,
            fontSize: 15, letterSpacing: '-0.3px',
          }}>
            Talent<span style={{ color: 'var(--accent2)' }}>Scout</span>
          </span>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 10px', overflowY: 'auto' }}>
          {NAV.map((item) => (
            <div key={item.to}>
              {item.divider && (
                <div style={{
                  height: 1, background: 'var(--border)',
                  margin: '8px 10px',
                }} />
              )}
              <NavLink
                to={item.to}
                style={({ isActive }) => ({
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '9px 12px', borderRadius: 'var(--radius-sm)',
                  marginBottom: 2, textDecoration: 'none',
                  fontSize: 13.5, fontWeight: 500,
                  transition: 'all .15s',
                  color: isActive ? 'var(--accent2)' : 'var(--text2)',
                  background: isActive ? 'rgba(108,71,255,0.14)' : 'transparent',
                })}
              >
                <span style={{ fontSize: 15, width: 20, textAlign: 'center' }}>
                  {item.icon}
                </span>
                {item.label}
              </NavLink>
            </div>
          ))}
        </nav>

        {/* Company chip */}
        <div style={{ padding: '12px 10px', borderTop: '1px solid var(--border)' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 12px', borderRadius: 'var(--radius-sm)',
            background: 'var(--bg3)',
          }}>
            <div style={{
              width: 28, height: 28, flexShrink: 0,
              background: 'linear-gradient(135deg, var(--accent), #c084fc)',
              borderRadius: 6,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: 12, color: '#fff',
            }}>
              {company?.name?.[0]?.toUpperCase() || 'C'}
            </div>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <div style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {company?.name || 'Company'}
              </div>
              <div style={{ fontSize: 10, color: 'var(--accent2)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {company?.plan || 'free'} plan
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Logout"
              style={{
                background: 'none', color: 'var(--text3)',
                fontSize: 16, padding: 2,
                transition: 'color .15s',
              }}
              onMouseEnter={e => e.target.style.color = 'var(--red)'}
              onMouseLeave={e => e.target.style.color = 'var(--text3)'}
            >⇥</button>
          </div>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main style={{ marginLeft: 220, flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Outlet />
      </main>
    </div>
  )
}