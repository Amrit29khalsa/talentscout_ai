import { useGetJobs } from '../hooks/useJobs'
import PageHeader from '../components/common/PageHeader'
import Badge from '../components/common/Badge'
import Btn from '../components/common/Btn'
import { useNavigate } from 'react-router-dom'

export default function Reports() {
  const { data } = useGetJobs({ limit: 50 })
  const jobs = data?.data || []
  const navigate = useNavigate()

  const totalResumes    = jobs.reduce((s,j) => s + (j.analytics?.totalResumes||0), 0)
  const totalShortlisted = jobs.reduce((s,j) => s + (j.analytics?.shortlisted||0), 0)
  const avgScore = jobs.length ? Math.round(jobs.reduce((s,j) => s + (j.analytics?.avgScore||0), 0) / jobs.length) : 0
  const maxResumes = Math.max(...jobs.map(j => j.analytics?.totalResumes||0), 1)

  return (
    <div>
      <PageHeader title="Reports" subtitle="Insights across all jobs">
        <Btn variant="ghost" size="sm">⬇ Export PDF</Btn>
      </PageHeader>

      <div style={{ padding: 28 }}>
        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 28 }}>
          {[
            { label:'Total Processed', value: totalResumes, color:'var(--accent2)' },
            { label:'Total Shortlisted', value: totalShortlisted, color:'var(--green)' },
            { label:'Avg Match Score', value: `${avgScore}%`, color:'var(--amber)' },
          ].map((s,i) => (
            <div key={i} style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'var(--radius)', padding:20 }}>
              <div style={{ fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.8px', color:'var(--text3)', marginBottom:8 }}>{s.label}</div>
              <div style={{ fontFamily:'var(--font-display)', fontSize:34, fontWeight:800, color:s.color, letterSpacing:'-1px' }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Bar chart */}
        <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'var(--radius)', padding:24, marginBottom:20 }}>
          <div style={{ fontFamily:'var(--font-display)', fontSize:15, fontWeight:700, marginBottom:20 }}>Resumes per Job</div>
          {jobs.length === 0 ? (
            <div style={{ color:'var(--text3)', fontSize:13 }}>No jobs yet</div>
          ) : (
            <div style={{ display:'flex', alignItems:'flex-end', gap:12, height:140 }}>
              {jobs.map((j,i) => (
                <div key={j._id} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:6 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:'var(--accent2)' }}>{j.analytics?.totalResumes||0}</div>
                  <div style={{
                    width:'100%', borderRadius:'4px 4px 0 0',
                    background:`linear-gradient(180deg,var(--accent),var(--accent3))`,
                    height: `${((j.analytics?.totalResumes||0)/maxResumes)*100}px`,
                    minHeight:4, transition:'height .5s ease',
                    animationDelay:`${i*0.1}s`,
                  }} />
                  <div style={{ fontSize:10, color:'var(--text3)', textAlign:'center', maxWidth:80, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {j.title.split(' ').slice(0,2).join(' ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Table */}
        <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'var(--radius)', padding:24 }}>
          <div style={{ fontFamily:'var(--font-display)', fontSize:15, fontWeight:700, marginBottom:16 }}>Job Performance</div>
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse' }}>
              <thead>
                <tr>
                  {['Job','Status','Resumes','Shortlisted','Avg Score'].map(h => (
                    <th key={h} style={{ textAlign:'left', fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.8px', color:'var(--text3)', padding:'10px 14px', borderBottom:'1px solid var(--border)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {jobs.map(j => (
                  <tr key={j._id} onClick={() => navigate('/shortlist')} style={{ cursor:'pointer' }}
                    onMouseEnter={e => Array.from(e.currentTarget.cells).forEach(c => c.style.background='rgba(255,255,255,.02)')}
                    onMouseLeave={e => Array.from(e.currentTarget.cells).forEach(c => c.style.background='')}>
                    <td style={{ padding:'13px 14px', borderBottom:'1px solid var(--border)' }}>
                      <div style={{ fontWeight:600, fontSize:13.5 }}>{j.title}</div>
                      <div style={{ fontSize:11, color:'var(--text3)' }}>{j.department}</div>
                    </td>
                    <td style={{ padding:'13px 14px', borderBottom:'1px solid var(--border)' }}><Badge status={j.status} /></td>
                    <td style={{ padding:'13px 14px', borderBottom:'1px solid var(--border)', fontSize:13.5 }}>{j.analytics?.totalResumes||0}</td>
                    <td style={{ padding:'13px 14px', borderBottom:'1px solid var(--border)', fontSize:13.5 }}>{j.analytics?.shortlisted||0}</td>
                    <td style={{ padding:'13px 14px', borderBottom:'1px solid var(--border)' }}>
                      <span style={{ fontFamily:'var(--font-display)', fontWeight:700, color:(j.analytics?.avgScore||0)>=70?'var(--green)':(j.analytics?.avgScore||0)>=50?'var(--amber)':'var(--red)' }}>
                        {j.analytics?.avgScore||0}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}