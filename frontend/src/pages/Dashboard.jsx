import { useGetJobs } from '../hooks/useJobs'
import PageHeader from '../components/common/PageHeader'
import Badge from '../components/common/Badge'
import ScoreRing from '../components/common/ScoreRing'
import Btn from '../components/common/Btn'
import { useNavigate } from 'react-router-dom'

const STAT_CARDS = [
  { label: 'Total Resumes', value: '247', color: 'var(--accent2)', sub: '↑ 18 this week' },
  { label: 'Shortlisted',   value: '38',  color: 'var(--green)',   sub: '↑ 5 today' },
  { label: 'Active Jobs',   value: '3',   color: 'var(--amber)',   sub: '2 open · 1 draft' },
  { label: 'Hours Saved',   value: '142', color: 'var(--blue)',    sub: 'AI processed 82% faster' },
]

const DEMO_CANDIDATES = [
  { name: 'Arjun Sharma',  score: 92, skills: ['React', 'TypeScript'], exp: '5y', status: 'shortlisted' },
  { name: 'Ananya Roy',    score: 94, skills: ['Python', 'LLMs'],      exp: '3y', status: 'shortlisted' },
  { name: 'Sneha Patel',   score: 88, skills: ['Product', 'Agile'],    exp: '6y', status: 'shortlisted' },
]

const ACTIVITY = [
  { icon: '🤖', text: 'AI scored Arjun Sharma — 92% match', time: '2m ago' },
  { icon: '✅', text: 'Ananya Roy shortlisted for ML Engineer', time: '8m ago' },
  { icon: '📤', text: '6 resumes uploaded for Product Manager', time: '22m ago' },
  { icon: '🆕', text: 'Job posted: DevOps Engineer', time: '1h ago' },
]

export default function Dashboard() {
  const { data, isLoading } = useGetJobs({ limit: 3 })
  const jobs = data?.data || []
  const navigate = useNavigate()

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Overview of your hiring pipeline">
        <Btn variant="accent" size="sm" onClick={() => navigate('/jobs')}>+ New Job</Btn>
      </PageHeader>

      <div style={{ padding: 28 }}>
        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 28 }}>
          {STAT_CARDS.map((s, i) => (
            <div key={i} style={{
              background: 'var(--bg2)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius)', padding: 20, position: 'relative', overflow: 'hidden',
              animation: `fadeUp .35s ease ${i * 0.06}s both`,
            }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--text3)', marginBottom: 8 }}>
                {s.label}
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 800, letterSpacing: '-1px', color: s.color, lineHeight: 1, marginBottom: 6 }}>
                {s.value}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text3)' }}>{s.sub}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24 }}>
          {/* Recent Jobs */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700 }}>Recent Jobs</span>
              <Btn variant="ghost" size="sm" onClick={() => navigate('/jobs')}>View all →</Btn>
            </div>

            {isLoading ? (
              <div style={{ color: 'var(--text3)', fontSize: 13 }}>Loading jobs...</div>
            ) : jobs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 24px', color: 'var(--text3)' }}>
                <div style={{ fontSize: 36, marginBottom: 12 }}>💼</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, color: 'var(--text2)', marginBottom: 6 }}>No jobs yet</div>
                <Btn variant="accent" size="sm" onClick={() => navigate('/jobs')}>Create your first job</Btn>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {jobs.map((job) => (
                  <div key={job._id} style={{
                    background: 'var(--bg2)', border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)', padding: '16px 20px',
                    display: 'flex', alignItems: 'center', gap: 16,
                    transition: 'border-color .2s',
                  }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(108,71,255,.3)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{job.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text3)' }}>{job.department} · {job.analytics?.totalResumes || 0} resumes</div>
                    </div>
                    <Badge status={job.status} />
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 20, color: 'var(--accent2)' }}>
                        {job.analytics?.shortlisted || 0}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase' }}>shortlisted</div>
                    </div>
                    <Btn variant="ghost" size="sm" onClick={() => navigate('/shortlist')}>View →</Btn>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right column */}
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Top Candidates</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
              {DEMO_CANDIDATES.map((c, i) => (
                <div key={i} style={{
                  background: 'var(--bg2)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)', padding: '12px 14px',
                  display: 'flex', alignItems: 'center', gap: 12,
                }}>
                  <ScoreRing score={c.score} size={40} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)' }}>{c.skills.join(', ')} · {c.exp}</div>
                  </div>
                  <Badge status={c.status} />
                </div>
              ))}
            </div>

            <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, marginBottom: 12 }}>AI Activity</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {ACTIVITY.map((a, i) => (
                <div key={i} style={{
                  display: 'flex', gap: 10, padding: '9px 0',
                  borderBottom: i < ACTIVITY.length - 1 ? '1px solid var(--border)' : 'none',
                }}>
                  <span style={{ fontSize: 15 }}>{a.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12.5 }}>{a.text}</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)' }}>{a.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity:0; transform:translateY(14px); }
          to   { opacity:1; transform:translateY(0); }
        }
      `}</style>
    </div>
  )
}