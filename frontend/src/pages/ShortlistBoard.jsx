import { useState } from 'react'
import { useGetJobs } from '../hooks/useJobs'
import { useGetResumes, useUpdateResumeStatus } from '../hooks/useResumes'
import { shortlistAPI } from '../services/api'
import { useUIStore } from '../store/uiStore'
import PageHeader from '../components/common/PageHeader'
import ScoreRing from '../components/common/ScoreRing'
import Badge from '../components/common/Badge'
import Btn from '../components/common/Btn'

export default function ShortlistBoard() {
  const [selectedJob, setSelectedJob] = useState('')
  const [minScore, setMinScore]       = useState(0)
  const toast = useUIStore(s => s.addToast)

  const { data: jobsData }    = useGetJobs()
  const jobs = jobsData?.data || []
  const jobId = selectedJob || jobs[0]?._id

  const { data: resumesData, isLoading } = useGetResumes(jobId)
  const allResumes = resumesData?.data || []
  const filtered = allResumes.filter(r => (r.scores?.overall || 0) >= minScore)
    .sort((a,b) => (b.scores?.overall||0) - (a.scores?.overall||0))
  const shortlisted = allResumes.filter(r => r.status === 'shortlisted')

  const updateStatus = useUpdateResumeStatus()

  const exportCSV = () => {
    if (!shortlisted.length) { toast('No shortlisted candidates','error'); return }
    const rows = [
      ['Name','Email','Skills','Experience','Score','Status'],
      ...shortlisted.map(r => [
        r.parsedData?.fullName||'', r.parsedData?.email||'',
        (r.parsedData?.skills||[]).join('; '),
        `${r.parsedData?.totalExperienceYears||0}y`,
        `${r.scores?.overall||0}%`, r.status,
      ])
    ]
    const csv = rows.map(row => row.map(v => `"${v}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)
    a.download = 'shortlist.csv'; a.click()
    toast('CSV exported!','success')
  }

  const finalize = async () => {
    if (!jobId) return
    try {
      await shortlistAPI.finalize(jobId)
      toast(`Shortlist finalized — ${shortlisted.length} candidates!`, 'success')
    } catch { toast('Failed to finalize','error') }
  }

  return (
    <div>
      <PageHeader title="Shortlist Board" subtitle="AI-ranked candidates">
        <select value={selectedJob} onChange={e => setSelectedJob(e.target.value)}
          style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '7px 12px', color: 'var(--text)', fontSize: 13, outline: 'none', cursor: 'pointer' }}>
          <option value="">All Jobs</option>
          {jobs.map(j => <option key={j._id} value={j._id}>{j.title}</option>)}
        </select>
        <Btn variant="success" size="sm" onClick={finalize}>✓ Finalize</Btn>
        <Btn variant="ghost"   size="sm" onClick={exportCSV}>⬇ CSV</Btn>
      </PageHeader>

      <div style={{ padding: 28, display: 'grid', gridTemplateColumns: '1fr 280px', gap: 24 }}>
        {/* Main list */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <span style={{ fontSize: 12, color: 'var(--text3)' }}>Min Score:</span>
            <input type="range" min="0" max="100" value={minScore} onChange={e => setMinScore(+e.target.value)}
              style={{ width: 140, accentColor: 'var(--accent)' }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent2)', minWidth: 32 }}>{minScore}%</span>
            <div style={{ flex: 1 }} />
            <span style={{ fontSize: 12, color: 'var(--text3)' }}>{filtered.length} candidates</span>
          </div>

          {isLoading ? (
            <div style={{ color: 'var(--text3)', fontSize: 13 }}>Loading...</div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 24px', color: 'var(--text3)' }}>
              <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.4 }}>✨</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, color: 'var(--text2)' }}>
                No candidates match the current filters
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filtered.map((r, i) => <ShortlistCard key={r._id} resume={r} rank={i+1} onUpdate={updateStatus} />)}
            </div>
          )}
        </div>

        {/* Shortlist panel */}
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, marginBottom: 12, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            My Shortlist ({shortlisted.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {shortlisted.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--text3)', fontSize: 13, background: 'var(--bg2)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                Shortlist candidates using the ✓ button
              </div>
            ) : shortlisted.map(r => (
              <div key={r._id} style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <ScoreRing score={r.scores?.overall||0} size={36} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.parsedData?.fullName}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>{r.parsedData?.totalExperienceYears||0}y exp</div>
                </div>
                <Btn variant="danger" size="sm" onClick={() => updateStatus.mutate({ id: r._id, status: 'pending' })}>✗</Btn>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function ShortlistCard({ resume: r, rank, onUpdate }) {
  const p = r.parsedData || {}
  const s = r.scores    || {}

  return (
    <div style={{
      background: 'var(--bg2)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius)', padding: '14px 18px',
      display: 'flex', alignItems: 'center', gap: 14,
      transition: 'border-color .2s',
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border2)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
    >
      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 11, color: 'var(--text3)', width: 22 }}>#{rank}</span>
      <ScoreRing score={s.overall||0} size={50} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{p.fullName || 'Unknown'}</div>
        <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 7 }}>{p.email} · {p.totalExperienceYears||0}y exp</div>
        <div style={{ display: 'flex', gap: 5 }}>
          {(p.skills||[]).slice(0,4).map(sk => (
            <span key={sk} style={{ background: 'var(--bg4)', border: '1px solid var(--border)', borderRadius: 5, padding: '2px 7px', fontSize: 11, color: 'var(--text2)' }}>{sk}</span>
          ))}
        </div>
      </div>
      <div style={{ textAlign: 'center', flexShrink: 0 }}>
        <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Semantic</div>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14, color: 'var(--accent2)' }}>{s.semanticMatch||0}%</div>
      </div>
      <Badge status={r.status} />
      <div style={{ display: 'flex', gap: 6 }}>
        {r.status !== 'shortlisted' && <Btn variant="success" size="sm" onClick={() => onUpdate.mutate({ id: r._id, status: 'shortlisted' })}>✓</Btn>}
        {r.status !== 'rejected'    && <Btn variant="danger"  size="sm" onClick={() => onUpdate.mutate({ id: r._id, status: 'rejected'    })}>✗</Btn>}
      </div>
    </div>
  )
}