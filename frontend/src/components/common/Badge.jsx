const MAP = {
  open:        { bg: 'var(--green-bg)', color: 'var(--green)',  border: 'rgba(31,207,110,.2)' },
  draft:       { bg: 'var(--bg4)',      color: 'var(--text3)',  border: 'var(--border)' },
  closed:      { bg: 'var(--red-bg)',   color: 'var(--red)',    border: 'rgba(255,71,87,.2)' },
  shortlisted: { bg: 'var(--green-bg)', color: 'var(--green)',  border: 'rgba(31,207,110,.2)' },
  pending:     { bg: 'var(--amber-bg)', color: 'var(--amber)',  border: 'rgba(255,176,32,.2)' },
  rejected:    { bg: 'var(--red-bg)',   color: 'var(--red)',    border: 'rgba(255,71,87,.2)' },
  interviewing:{ bg: 'var(--blue-bg)',  color: 'var(--blue)',   border: 'rgba(59,158,255,.2)' },
  free:        { bg: 'var(--blue-bg)',  color: 'var(--blue)',   border: 'rgba(59,158,255,.2)' },
  pro:         { bg: 'rgba(108,71,255,.15)', color: 'var(--accent2)', border: 'rgba(108,71,255,.3)' },
}

export default function Badge({ status, children }) {
  const s = MAP[status] || MAP.draft
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '2px 9px', borderRadius: 20,
      fontSize: 11, fontWeight: 600, letterSpacing: '0.3px',
      background: s.bg, color: s.color,
      border: `1px solid ${s.border}`,
    }}>
      {children || status}
    </span>
  )
}