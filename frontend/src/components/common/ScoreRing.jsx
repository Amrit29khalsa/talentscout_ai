export default function ScoreRing({ score, size = 52 }) {
  const color = score >= 75 ? 'var(--green)' : score >= 50 ? 'var(--amber)' : 'var(--red)'
  const bg    = score >= 75 ? 'var(--green-bg)' : score >= 50 ? 'var(--amber-bg)' : 'var(--red-bg)'

  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0,
      border: `2px solid ${color}`,
      background: bg,
      fontFamily: 'var(--font-display)',
      fontSize: size * 0.3,
      fontWeight: 800,
      color,
    }}>
      {score}
    </div>
  )
}