const VARIANTS = {
  accent:  { background: 'linear-gradient(135deg,var(--accent),#9f7aea)', color: '#fff', border: 'none' },
  ghost:   { background: 'var(--bg3)', color: 'var(--text2)', border: '1px solid var(--border)' },
  success: { background: 'var(--green-bg)', color: 'var(--green)', border: '1px solid rgba(31,207,110,.2)' },
  danger:  { background: 'var(--red-bg)',   color: 'var(--red)',   border: '1px solid rgba(255,71,87,.2)' },
  amber:   { background: 'var(--amber-bg)', color: 'var(--amber)', border: '1px solid rgba(255,176,32,.2)' },
}

export default function Btn({ variant = 'ghost', size = 'md', children, style, ...props }) {
  const pad = size === 'sm' ? '5px 11px' : size === 'lg' ? '12px 22px' : '8px 16px'
  const fs  = size === 'sm' ? 12 : size === 'lg' ? 15 : 13

  return (
    <button
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 7,
        padding: pad, borderRadius: 'var(--radius-sm)',
        fontSize: fs, fontWeight: 500,
        cursor: 'pointer', whiteSpace: 'nowrap',
        transition: 'all .15s',
        ...VARIANTS[variant],
        ...style,
      }}
      onMouseEnter={e => { e.currentTarget.style.opacity = '.82'; e.currentTarget.style.transform = 'translateY(-1px)' }}
      onMouseLeave={e => { e.currentTarget.style.opacity = '1';   e.currentTarget.style.transform = 'translateY(0)' }}
      {...props}
    >
      {children}
    </button>
  )
}