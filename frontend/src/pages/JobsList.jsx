import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useGetJobs, useCreateJob, useDeleteJob, useDuplicateJob } from '../hooks/useJobs'
import PageHeader from '../components/common/PageHeader'
import Badge from '../components/common/Badge'
import Btn from '../components/common/Btn'
import Modal from '../components/common/Modal'

const schema = z.object({
  title:               z.string().min(2, 'Title required'),
  department:          z.string().optional(),
  description:         z.string().min(10, 'Description too short'),
  minYearsExperience:  z.coerce.number().min(0).max(30).optional(),
  status:              z.enum(['open', 'draft']),
})

const FILTER_CHIPS = ['all', 'open', 'draft', 'closed']

export default function JobsList() {
  const navigate = useNavigate()
  const [filter, setFilter] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [skills, setSkills] = useState([])
  const [skillInput, setSkillInput] = useState('')

  const params = filter !== 'all' ? { status: filter } : {}
  const { data, isLoading } = useGetJobs(params)
  const jobs = data?.data || []

  const createJob  = useCreateJob()
  const deleteJob  = useDeleteJob()
  const dupJob     = useDuplicateJob()

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { status: 'open', minYearsExperience: 0 },
  })

  const addSkill = (val) => {
    const trimmed = val.trim().replace(',', '')
    if (trimmed && !skills.includes(trimmed)) setSkills(p => [...p, trimmed])
  }

  const handleSkillKey = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addSkill(skillInput)
      setSkillInput('')
    } else if (e.key === 'Backspace' && !skillInput) {
      setSkills(p => p.slice(0, -1))
    }
  }

  const onSubmit = (data) => {
    createJob.mutate({ ...data, requirements: skills }, {
      onSuccess: () => { setShowModal(false); reset(); setSkills([]) },
    })
  }

  const F = ({ label, name, type = 'text', placeholder, as: As = 'input', children, style }) => (
    <div style={{ marginBottom: 16, ...style }}>
      <label style={{ display: 'block', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text2)', marginBottom: 6 }}>
        {label}
      </label>
      {As === 'input' ? (
        <input type={type} placeholder={placeholder} {...register(name)}
          style={{ width: '100%', background: 'var(--bg3)', border: `1px solid ${errors[name] ? 'var(--red)' : 'var(--border)'}`, borderRadius: 'var(--radius-sm)', padding: '10px 13px', color: 'var(--text)', fontSize: 13.5, outline: 'none' }}
          onFocus={e => e.target.style.borderColor = 'var(--accent)'}
          onBlur={e => e.target.style.borderColor = errors[name] ? 'var(--red)' : 'var(--border)'}
        />
      ) : As === 'textarea' ? (
        <textarea {...register(name)} placeholder={placeholder} rows={3}
          style={{ width: '100%', background: 'var(--bg3)', border: `1px solid ${errors[name] ? 'var(--red)' : 'var(--border)'}`, borderRadius: 'var(--radius-sm)', padding: '10px 13px', color: 'var(--text)', fontSize: 13.5, outline: 'none', resize: 'vertical' }}
          onFocus={e => e.target.style.borderColor = 'var(--accent)'}
          onBlur={e => e.target.style.borderColor = errors[name] ? 'var(--red)' : 'var(--border)'}
        />
      ) : (
        <select {...register(name)}
          style={{ width: '100%', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '10px 13px', color: 'var(--text)', fontSize: 13.5, outline: 'none', cursor: 'pointer' }}>
          {children}
        </select>
      )}
      {errors[name] && <p style={{ color: 'var(--red)', fontSize: 12, marginTop: 4 }}>{errors[name].message}</p>}
    </div>
  )

  return (
    <div>
      <PageHeader title="Jobs" subtitle="Manage your job postings">
        <Btn variant="accent" size="sm" onClick={() => setShowModal(true)}>+ Create Job</Btn>
      </PageHeader>

      <div style={{ padding: 28 }}>
        {/* Filter chips */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          {FILTER_CHIPS.map(f => (
            <button key={f} onClick={() => setFilter(f)}
              style={{
                padding: '5px 16px', borderRadius: 20, fontSize: 12.5, fontWeight: 500,
                cursor: 'pointer', border: '1px solid',
                borderColor: filter === f ? 'rgba(108,71,255,.4)' : 'var(--border)',
                background:  filter === f ? 'rgba(108,71,255,.12)' : 'var(--bg2)',
                color:       filter === f ? 'var(--accent2)' : 'var(--text2)',
                textTransform: 'capitalize', transition: 'all .15s',
              }}>
              {f}
            </button>
          ))}
        </div>

        {/* Jobs grid */}
        {isLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 16 }}>
            {[1,2,3].map(i => (
              <div key={i} style={{ height: 200, background: 'var(--bg2)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', opacity: 0.4 }} />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 24px', color: 'var(--text3)' }}>
            <div style={{ fontSize: 48, marginBottom: 14, opacity: 0.4 }}>💼</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--text2)', marginBottom: 8 }}>
              {filter === 'all' ? 'No jobs yet' : `No ${filter} jobs`}
            </div>
            <Btn variant="accent" size="sm" onClick={() => setShowModal(true)}>Create your first job</Btn>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 16 }}>
            {jobs.map((job, i) => (
              <div key={job._id} style={{
                background: 'var(--bg2)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', padding: 20, cursor: 'pointer',
                transition: 'all .2s', animation: `fadeUp .3s ease ${i*0.05}s both`,
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(108,71,255,.3)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, gap: 10 }}>
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, marginBottom: 3 }}>{job.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>📁 {job.department || 'General'}</div>
                  </div>
                  <Badge status={job.status} />
                </div>

                {/* Skills */}
                {job.requirements?.length > 0 && (
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 12 }}>
                    {job.requirements.slice(0,4).map(r => (
                      <span key={r} style={{ background: 'var(--bg4)', border: '1px solid var(--border)', borderRadius: 5, padding: '2px 7px', fontSize: 11, color: 'var(--text2)' }}>
                        {r}
                      </span>
                    ))}
                    {job.requirements.length > 4 && (
                      <span style={{ fontSize: 11, color: 'var(--text3)' }}>+{job.requirements.length - 4}</span>
                    )}
                  </div>
                )}

                {/* Stats */}
                <div style={{ display: 'flex', gap: 16, padding: '10px 0', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', marginBottom: 14 }}>
                  {[
                    { val: job.analytics?.totalResumes || 0, label: 'Resumes', color: 'var(--accent2)' },
                    { val: job.analytics?.shortlisted  || 0, label: 'Shortlisted', color: 'var(--green)' },
                    { val: `${job.analytics?.avgScore  || 0}%`, label: 'Avg Score', color: 'var(--amber)' },
                  ].map(s => (
                    <div key={s.label} style={{ textAlign: 'center', flex: 1 }}>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700, color: s.color }}>{s.val}</div>
                      <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{s.label}</div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <Btn variant="ghost" size="sm" onClick={() => navigate('/shortlist')}>✨ Shortlist</Btn>
                  <Btn variant="ghost" size="sm" onClick={() => navigate('/upload')}>📤 Upload</Btn>
                  <Btn variant="ghost" size="sm" onClick={() => dupJob.mutate(job._id)}>⧉</Btn>
                  <Btn variant="danger" size="sm" onClick={() => deleteJob.mutate(job._id)}>🗑</Btn>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Job Modal */}
      <Modal
        open={showModal}
        onClose={() => { setShowModal(false); reset(); setSkills([]) }}
        title="Create New Job"
        footer={
          <>
            <Btn variant="ghost" onClick={() => { setShowModal(false); reset(); setSkills([]) }}>Cancel</Btn>
            <Btn variant="accent" onClick={handleSubmit(onSubmit)} disabled={createJob.isPending}>
              {createJob.isPending ? 'Creating...' : 'Create Job'}
            </Btn>
          </>
        }
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <F label="Job Title *" name="title" placeholder="e.g. Senior React Developer" />
          <F label="Department" name="department" placeholder="e.g. Engineering" />
        </div>
        <F label="Job Description *" name="description" placeholder="Describe the role..." as="textarea" />

        {/* Skills input */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text2)', marginBottom: 6 }}>
            Required Skills
          </label>
          <div
            onClick={() => document.getElementById('skill-inp').focus()}
            style={{
              background: 'var(--bg3)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)', padding: 10,
              minHeight: 72, display: 'flex', flexWrap: 'wrap', gap: 6,
              alignContent: 'flex-start', cursor: 'text',
            }}
          >
            {skills.map((s, i) => (
              <span key={i} style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                background: 'rgba(108,71,255,.15)', border: '1px solid rgba(108,71,255,.3)',
                color: 'var(--accent2)', borderRadius: 6, padding: '2px 8px', fontSize: 12,
              }}>
                {s}
                <span style={{ cursor: 'pointer', opacity: 0.6, fontSize: 14 }}
                  onClick={(e) => { e.stopPropagation(); setSkills(p => p.filter((_, j) => j !== i)) }}>
                  ×
                </span>
              </span>
            ))}
            <input
              id="skill-inp" value={skillInput}
              onChange={e => setSkillInput(e.target.value)}
              onKeyDown={handleSkillKey}
              placeholder={skills.length ? '' : 'Type a skill, press Enter...'}
              style={{ background: 'none', border: 'none', outline: 'none', color: 'var(--text)', fontSize: 13, minWidth: 120, flex: 1 }}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <F label="Min Experience (years)" name="minYearsExperience" type="number" placeholder="2" />
          <F label="Status" name="status" as="select">
            <option value="open">Open</option>
            <option value="draft">Draft</option>
          </F>
        </div>
      </Modal>

      <style>{`@keyframes fadeUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }`}</style>
    </div>
  )
}