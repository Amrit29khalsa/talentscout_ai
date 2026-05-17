import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { useGetJobs } from '../hooks/useJobs'
import { resumesAPI } from '../services/api'
import { useUIStore } from '../store/uiStore'
import PageHeader from '../components/common/PageHeader'
import Btn from '../components/common/Btn'

const FILE_ICONS = { pdf: '📄', docx: '📝', doc: '📝', png: '🖼', jpg: '🖼', jpeg: '🖼' }
const getExt = (name) => name.split('.').pop().toLowerCase()

export default function ResumeUpload() {
  const [selectedJob, setSelectedJob] = useState('')
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const toast = useUIStore((s) => s.addToast)

  const { data: jobsData } = useGetJobs()
  const jobs = (jobsData?.data || []).filter(j => j.status !== 'closed')

  const onDrop = useCallback((accepted, rejected) => {
    rejected.forEach(f => {
      toast(`${f.file.name}: ${f.errors[0]?.message || 'Invalid file'}`, 'error')
    })
    const newFiles = accepted.map(f => ({ file: f, id: Date.now() + Math.random(), status: 'queued', progress: 0, result: null }))
    setFiles(prev => [...prev, ...newFiles].slice(0, 50))
  }, [toast])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'], 'application/msword': ['.doc'], 'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'] },
    maxSize: 20 * 1024 * 1024,
    maxFiles: 50,
  })

  const updateFile = (id, updates) => setFiles(prev => prev.map(f => f.id === id ? { ...f, ...updates } : f))

  const uploadAll = async () => {
    if (!selectedJob) { toast('Select a job first', 'error'); return }
    const queued = files.filter(f => f.status === 'queued')
    if (!queued.length) { toast('No files queued', 'error'); return }

    setUploading(true)
    for (const item of queued) {
      updateFile(item.id, { status: 'uploading', progress: 20 })
      try {
        const form = new FormData()
        form.append('resume', item.file)
        form.append('jobId', selectedJob)
        updateFile(item.id, { progress: 60 })
        const res = await resumesAPI.uploadSingle(form)
        updateFile(item.id, { status: 'done', progress: 100, result: res.data.data })
        toast(`${item.file.name} uploaded!`, 'success')
      } catch (err) {
        updateFile(item.id, { status: 'error', progress: 0 })
        toast(`${item.file.name}: ${err.response?.data?.message || 'Upload failed'}`, 'error')
      }
    }
    setUploading(false)
  }

  const STATUS_COLORS  = { queued: 'var(--text3)', uploading: 'var(--blue)', done: 'var(--green)', error: 'var(--red)' }
  const STATUS_LABELS  = { queued: 'Queued', uploading: 'Uploading…', done: 'Done ✓', error: 'Error ✗' }

  return (
    <div>
      <PageHeader title="Upload Resumes" subtitle="Add and process new resumes" />

      <div style={{ padding: 28, maxWidth: 680 }}>
        {/* Job selector */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text2)', marginBottom: 6 }}>
            Select Job *
          </label>
          <select
            value={selectedJob} onChange={e => setSelectedJob(e.target.value)}
            style={{ width: '100%', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', color: selectedJob ? 'var(--text)' : 'var(--text3)', fontSize: 14, outline: 'none', cursor: 'pointer' }}
          >
            <option value="">Choose a job posting...</option>
            {jobs.map(j => <option key={j._id} value={j._id}>{j.title}</option>)}
          </select>
        </div>

        {/* Drop zone */}
        <div
          {...getRootProps()}
          style={{
            border: `2px dashed ${isDragActive ? 'var(--accent)' : 'var(--border2)'}`,
            borderRadius: 'var(--radius)',
            padding: '48px 24px', textAlign: 'center',
            cursor: 'pointer', transition: 'all .2s',
            background: isDragActive ? 'rgba(108,71,255,.04)' : 'transparent',
          }}
        >
          <input {...getInputProps()} />
          <div style={{ fontSize: 40, marginBottom: 12 }}>📄</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
            {isDragActive ? 'Drop files here...' : 'Drop resumes here'}
          </div>
          <div style={{ fontSize: 13, color: 'var(--text3)' }}>
            PDF, DOCX, PNG · up to 20MB each · max 50 files
          </div>
        </div>

        {/* File list */}
        {files.length > 0 && (
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {files.map(item => (
              <div key={item.id} style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 20 }}>{FILE_ICONS[getExt(item.file.name)] || '📎'}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.file.name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 2 }}>
                    <span style={{ fontSize: 11, color: 'var(--text3)' }}>{(item.file.size / 1024).toFixed(0)} KB</span>
                    <span style={{ fontSize: 11, color: STATUS_COLORS[item.status] }}>{STATUS_LABELS[item.status]}</span>
                  </div>
                  <div style={{ height: 3, background: 'var(--bg4)', borderRadius: 2, marginTop: 6, overflow: 'hidden' }}>
                    <div style={{ height: '100%', borderRadius: 2, width: `${item.progress}%`, background: 'linear-gradient(90deg,var(--accent),#c084fc)', transition: 'width .5s' }} />
                  </div>
                </div>
                <button onClick={() => setFiles(prev => prev.filter(f => f.id !== item.id))}
                  style={{ background: 'none', color: 'var(--text3)', fontSize: 16, padding: 2 }}
                  onMouseEnter={e => e.target.style.color = 'var(--red)'}
                  onMouseLeave={e => e.target.style.color = 'var(--text3)'}
                >✕</button>
              </div>
            ))}
          </div>
        )}

        {files.length > 0 && (
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <Btn variant="accent" onClick={uploadAll} disabled={uploading}>
              {uploading ? 'Uploading...' : `Upload All (${files.filter(f => f.status === 'queued').length})`}
            </Btn>
            <Btn variant="ghost" onClick={() => setFiles([])}>Clear All</Btn>
          </div>
        )}
      </div>
    </div>
  )
}