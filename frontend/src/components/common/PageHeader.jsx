export default function PageHeader({ title, subtitle, children }) {
  return (
    <div style={{
      height: 60,
      borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center',
      padding: '0 28px', gap: 12,
      background: 'var(--bg)',
      position: 'sticky', top: 0, zIndex: 50,
    }}>
      <div>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
          {title}
        </div>
        {subtitle && (
          <div style={{ fontSize: 11, color: 'var(--text3)' }}>{subtitle}</div>
        )}
      </div>
      <div style={{ flex: 1 }} />
      {children}
    </div>
  )
}