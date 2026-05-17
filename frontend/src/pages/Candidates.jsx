import { useState } from 'react'
import { useGetJobs } from '../hooks/useJobs'
import { useGetResumes, useUpdateResumeStatus, useDeleteResume } from '../hooks/useResumes'
import PageHeader from '../components/common/PageHeader'
import Badge from '../components/common/Badge'
import ScoreRing from '../components/common/ScoreRing'
import Btn from '../components/common/Btn'

const FILTERS = ['all', 'pending', 'shortlisted', 'rejected']

export default function Candidates() {
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedJob, setSelectedJob]   = useState('')
  const [search, setSearch]             = useState('')

  const { data: jobsData } = useGetJobs()
  const jobs = jobsData?.data || []

  const { data: resumesData, isLoading } = useGetResumes(selectedJob || jobs[0]?._id, statusFilter !== 'all' ? { status: statusFilter } : {})
  const resumes = (resumesData?.data || []).filter(r => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      r.parsedData?.fullName?.toLowerCase().includes(q) ||
      r.parsedData?.email?.toLowerCase().includes(q) ||
      r.parsedData?.skills?.some(s => s.toLowerCase().includes(q))
    )
  })

  const updateStatus = useUpdateResumeStatus()
  const deleteResume = useDeleteResume()

  return (
    <div>
      <PageHeader title="Candidates" subtitle="All uploaded resumes">
        <select
          value={selectedJob}
          onChange={e => setSelectedJob(e.target.value)}
          style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '7px 12px', color: 'var(--text)', fontSize: 13, outline: 'none', cursor: 'pointer' }}
        >
          <option value="">All Jobs</option>
          {jobs.map(j => <option key={j._id} value={j._id}>{j.title}</option>)}
        </select>
        <div style={{ position: 'relative' }}>
          <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text3)', fontSize: 13 }}>🔍</span>
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search candidates..."
            style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '7px 12px 7px 30px', color: 'var(--text)', fontSize: 13, outline: 'none', width: 220 }}
            onFocus={e => e.target.style.borderColor = 'var(--accent)'}
            onBlur={e => e.target.style.borderColor = 'var(--border)'}
          />
        </div>
      </PageHeader>

      <div style={{ padding: 28 }}>
        {/* Status filters */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {FILTERS.map(f => (
            <button key={f} onClick={() => setStatusFilter(f)}
              style={{
                padding: '5px 16px', borderRadius: 20, fontSize: 12.5, fontWeight: 500,
                cursor: 'pointer', border: '1px solid', textTransform: 'capitalize', transition: 'all .15s',
                borderColor: statusFilter === f ? 'rgba(108,71,255,.4)' : 'var(--border)',
                background:  statusFilter === f ? 'rgba(108,71,255,.12)' : 'var(--bg2)',
                color:       statusFilter === f ? 'var(--accent2)' : 'var(--text2)',
              }}>
              {f}
            </button>
          ))}
          <div style={{ flex: 1 }} />
          <span style={{ fontSize: 12, color: 'var(--text3)', alignSelf: 'center' }}>
            {resumes.length} candidate{resumes.length !== 1 ? 's' : ''}
          </span>
        </div>

        {isLoading ? (
          <div style={{ color: 'var(--text3)', fontSize: 13 }}>Loading candidates...</div>
        ) : resumes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 24px', color: 'var(--text3)' }}>
            <div style={{ fontSize: 48, marginBottom: 14, opacity: 0.4 }}>👥</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--text2)', marginBottom: 8 }}>
              No candidates found
            </div>
            <div style={{ fontSize: 13 }}>Upload resumes to see candidates here</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {resumes.map((r, i) => (
              <CandidateRow key={r._id} resume={r} rank={i + 1}
                onShortlist={() => updateStatus.mutate({ id: r._id, status: 'shortlisted' })}
                onReject={()    => updateStatus.mutate({ id: r._id, status: 'rejected' })}
                onDelete={()    => deleteResume.mutate(r._id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function CandidateRow({ resume: r, rank, onShortlist, onReject, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const p = r.parsedData || {}
  const s = r.scores    || {}

  return (
    <div style={{
      background: 'var(--bg2)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius)', overflow: 'hidden', transition: 'border-color .2s',
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border2)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
    >
      <div style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 800, color: 'var(--text3)', width: 24 }}>
          #{rank}
        </span>
        <ScoreRing score={s.overall || 0} size={48} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{p.fullName || 'Unknown'}</div>
          <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 6 }}>
            {p.email} · {p.totalExperienceYears || 0}y experience
          </div>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {(p.skills || []).slice(0,5).map(sk => (
              <span key={sk} style={{ background: 'var(--bg4)', border: '1px solid var(--border)', borderRadius: 5, padding: '2px 7px', fontSize: 11, color: 'var(--text2)' }}>{sk}</span>
            ))}
          </div>
        </div>
        <Badge status={r.status} />
        <div style={{ display: 'flex', gap: 6 }}>
          <Btn variant="ghost" size="sm" onClick={() => setExpanded(!expanded)}>
            {expanded ? '▲' : '🔍'}
          </Btn>
          {r.status !== 'shortlisted' && (
            <Btn variant="success" size="sm" onClick={onShortlist}>✓</Btn>
          )}
          {r.status !== 'rejected' && (
            <Btn variant="danger" size="sm" onClick={onReject}>✗</Btn>
          )}
          <Btn variant="danger" size="sm" onClick={onDelete}>🗑</Btn>
        </div>
      </div>

      {expanded && r.aiAnalysis?.reasoning && (
        <div style={{
          padding: '12px 18px', borderTop: '1px solid var(--border)',
          background: 'rgba(108,71,255,.03)',
          fontSize: 13, color: 'var(--text2)', lineHeight: 1.7,
        }}>
          <span style={{ fontWeight: 600, color: 'var(--accent2)' }}>AI Analysis: </span>
          {r.aiAnalysis.reasoning}
        </div>
      )}
    </div>
  )
}