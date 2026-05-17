import { useUIStore } from '../../store/uiStore'

const ICONS = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' }

const STYLES = {
  success: { border: '1px solid rgba(31,207,110,0.3)', background: 'rgba(31,207,110,0.06)' },
  error:   { border: '1px solid rgba(255,71,87,0.3)',  background: 'rgba(255,71,87,0.06)' },
  info:    { border: '1px solid rgba(59,158,255,0.3)', background: 'rgba(59,158,255,0.06)' },
  warning: { border: '1px solid rgba(255,176,32,0.3)', background: 'rgba(255,176,32,0.06)' },
}

export default function Toast() {
  const { toasts, removeToast } = useUIStore()

  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24,
      zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8,
    }}>
      {toasts.map((t) => (
        <div
          key={t.id}
          onClick={() => removeToast(t.id)}
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 16px',
            background: 'var(--bg3)',
            borderRadius: 'var(--radius-sm)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
            cursor: 'pointer',
            minWidth: 260, maxWidth: 360,
            animation: 'toastIn .25s ease',
            ...STYLES[t.type],
          }}
        >
          <span>{ICONS[t.type]}</span>
          <span style={{ fontSize: 13, flex: 1, color: 'var(--text)' }}>{t.message}</span>
        </div>
      ))}
      <style>{`
        @keyframes toastIn {
          from { opacity:0; transform:translateY(8px) scale(.97); }
          to   { opacity:1; transform:translateY(0) scale(1); }
        }
      `}</style>
    </div>
  )
}