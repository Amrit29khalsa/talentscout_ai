import { useState, useRef, useEffect } from 'react'
import { chatAPI } from '../services/api'
import { useGetJobs } from '../hooks/useJobs'
import { useUIStore } from '../store/uiStore'
import PageHeader from '../components/common/PageHeader'
import Btn from '../components/common/Btn'

const SUGGESTIONS = [
  'Find Python experts with 3+ years',
  'Who has leadership experience?',
  'Compare the top 2 candidates',
  'Show candidates missing React skills',
]

export default function AIChat() {
  const [messages, setMessages]     = useState([])
  const [input, setInput]           = useState('')
  const [sessionId, setSessionId]   = useState(null)
  const [selectedJob, setSelectedJob] = useState('')
  const [loading, setLoading]       = useState(false)
  const bottomRef = useRef(null)
  const toast = useUIStore(s => s.addToast)

  const { data: jobsData } = useGetJobs()
  const jobs = jobsData?.data || []
  const jobId = selectedJob || jobs[0]?._id
  const activeJob = jobs.find(j => j._id === jobId)

  useEffect(() => {
    if (jobId && !sessionId) {
      chatAPI.startSession(jobId)
        .then(res => setSessionId(res.data.sessionId))
        .catch(() => {})
    }
  }, [jobId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async (text) => {
    const msg = (text || input).trim()
    if (!msg || !sessionId) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: msg }])
    setLoading(true)
    try {
      const res = await chatAPI.query({ message: msg, jobId, sessionId })
      setMessages(prev => [...prev, { role: 'assistant', content: res.data.answer, citations: res.data.citations }])
    } catch (err) {
      toast(err.response?.data?.message || 'Chat error', 'error')
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, something went wrong. Make sure the backend is running.' }])
    } finally {
      setLoading(false)
    }
  }

  const clearChat = async () => {
    if (sessionId) {
      await chatAPI.clearSession(sessionId).catch(() => {})
      setSessionId(null)
    }
    setMessages([])
    if (jobId) chatAPI.startSession(jobId).then(res => setSessionId(res.data.sessionId)).catch(() => {})
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <PageHeader title="AI Chat" subtitle="Natural language candidate search">
        <select value={selectedJob} onChange={e => { setSelectedJob(e.target.value); setMessages([]); setSessionId(null) }}
          style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '7px 12px', color: 'var(--text)', fontSize: 13, outline: 'none', cursor: 'pointer' }}>
          <option value="">Select job...</option>
          {jobs.map(j => <option key={j._id} value={j._id}>{j.title}</option>)}
        </select>
        <Btn variant="ghost" size="sm" onClick={clearChat}>Clear</Btn>
      </PageHeader>

      <div style={{ flex: 1, padding: 28, display: 'grid', gridTemplateColumns: '1fr 260px', gap: 20, overflow: 'hidden' }}>
        {/* Chat area */}
        <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {messages.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px 24px', color: 'var(--text3)' }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>🤖</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, color: 'var(--text2)', marginBottom: 6 }}>AI Chat Assistant</div>
                <div style={{ fontSize: 13 }}>Ask anything about your candidates</div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} style={{
                maxWidth: '75%',
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                padding: '11px 15px', borderRadius: 12,
                fontSize: 13.5, lineHeight: 1.6,
                background: m.role === 'user' ? 'linear-gradient(135deg,var(--accent),#9f7aea)' : 'var(--bg3)',
                border:     m.role === 'user' ? 'none' : '1px solid var(--border)',
                color: 'var(--text)',
                borderBottomRightRadius: m.role === 'user' ? 4 : 12,
                borderBottomLeftRadius:  m.role === 'assistant' ? 4 : 12,
              }} dangerouslySetInnerHTML={{ __html: m.content.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>') }} />
            ))}
            {loading && (
              <div style={{ alignSelf: 'flex-start', padding: '11px 15px', borderRadius: 12, background: 'var(--bg3)', border: '1px solid var(--border)' }}>
                <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: 'var(--text3)', marginRight: 4, animation: 'blink 1s .0s infinite' }} />
                <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: 'var(--text3)', marginRight: 4, animation: 'blink 1s .2s infinite' }} />
                <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: 'var(--text3)', animation: 'blink 1s .4s infinite' }} />
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions */}
          {messages.length === 0 && (
            <div style={{ padding: '0 20px 12px', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {SUGGESTIONS.map(s => (
                <button key={s} onClick={() => send(s)}
                  style={{
                    background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 20,
                    padding: '5px 12px', fontSize: 12, color: 'var(--text2)', cursor: 'pointer', transition: 'all .15s',
                  }}
                  onMouseEnter={e => { e.target.style.borderColor = 'var(--accent)'; e.target.style.color = 'var(--accent2)' }}
                  onMouseLeave={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.color = 'var(--text2)' }}
                >{s}</button>
              ))}
            </div>
          )}

          {/* Input */}
          <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border)', display: 'flex', gap: 10 }}>
            <textarea
              value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
              placeholder="Ask about your candidates... (Enter to send)"
              rows={1}
              style={{ flex: 1, background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', color: 'var(--text)', fontSize: 13.5, outline: 'none', resize: 'none', fontFamily: 'var(--font-body)', transition: 'border-color .2s' }}
              onFocus={e => e.target.style.borderColor = 'var(--accent)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'}
            />
            <Btn variant="accent" onClick={() => send()} disabled={loading || !input.trim()}>Send →</Btn>
          </div>
        </div>

        {/* Side panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 18 }}>
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--text3)', marginBottom: 10 }}>Active Job</div>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>{activeJob?.title || 'No job selected'}</div>
            {activeJob && (
              <>
                <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 12 }}>
                  {activeJob.analytics?.totalResumes || 0} resumes · {activeJob.analytics?.shortlisted || 0} shortlisted
                </div>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--text3)', marginBottom: 8 }}>Requirements</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {(activeJob.requirements || []).map(r => (
                    <span key={r} style={{ background: 'var(--bg4)', border: '1px solid var(--border)', borderRadius: 5, padding: '2px 7px', fontSize: 11, color: 'var(--text2)' }}>{r}</span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes blink { 0%,80%,100%{opacity:.2} 40%{opacity:1} }
      `}</style>
    </div>
  )
}