import { useState, useRef, useEffect, useCallback } from 'react'
import { chatAPI } from '../services/api'
import { useGetJobs } from '../hooks/useJobs'
import { useGetResumes } from '../hooks/useResumes'
import { useUIStore } from '../store/uiStore'
import PageHeader from '../components/common/PageHeader'
import Btn from '../components/common/Btn'
import ScoreRing from '../components/common/ScoreRing'

const SUGGESTIONS = [
  { icon: '🏆', text: 'Who is the strongest candidate overall?' },
  { icon: '⚡', text: 'Find candidates with React and TypeScript' },
  { icon: '📊', text: 'Compare top 2 candidates for me' },
  { icon: '🎯', text: 'Who has the most relevant experience?' },
  { icon: '❌', text: 'Which candidates are missing key skills?' },
  { icon: '🚀', text: 'Who should I interview first and why?' },
]

const TypingDots = () => (
  <div style={{ display: 'flex', gap: 4, alignItems: 'center', padding: '4px 2px' }}>
    {[0,1,2].map(i => (
      <div key={i} style={{
        width: 7, height: 7, borderRadius: '50%',
        background: 'var(--accent2)',
        animation: `typingBounce 1.2s ease-in-out ${i * 0.2}s infinite`,
      }} />
    ))}
  </div>
)

const MessageBubble = ({ msg, onCandidateClick }) => {
  const isUser = msg.role === 'user'

  // Bold **text** renderer
  const renderContent = (text) => {
    const parts = text.split(/(\*\*.*?\*\*)/g)
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} style={{ color: isUser ? '#fff' : 'var(--accent2)', fontWeight: 700 }}>
          {part.slice(2, -2)}
        </strong>
      }
      return <span key={i}>{part}</span>
    })
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: isUser ? 'row-reverse' : 'row',
      alignItems: 'flex-end',
      gap: 10,
      animation: 'msgSlideIn .25s ease',
    }}>
      {/* Avatar */}
      <div style={{
        width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 14,
        background: isUser
          ? 'linear-gradient(135deg,var(--accent),#c084fc)'
          : 'var(--bg4)',
        border: '1px solid var(--border)',
      }}>
        {isUser ? '👤' : '🤖'}
      </div>

      <div style={{ maxWidth: '72%', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {/* Bubble */}
        <div style={{
          padding: '11px 16px',
          borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
          fontSize: 13.5, lineHeight: 1.65,
          background: isUser
            ? 'linear-gradient(135deg, var(--accent), #9f7aea)'
            : 'var(--bg3)',
          color: 'var(--text)',
          border: isUser ? 'none' : '1px solid var(--border)',
          boxShadow: isUser
            ? '0 4px 20px rgba(108,71,255,0.3)'
            : '0 2px 8px rgba(0,0,0,0.2)',
        }}>
          {msg.typing ? <TypingDots /> : renderContent(msg.content)}
        </div>

        {/* Timestamp */}
        <div style={{
          fontSize: 10, color: 'var(--text3)',
          textAlign: isUser ? 'right' : 'left',
          paddingLeft: isUser ? 0 : 4,
          paddingRight: isUser ? 4 : 0,
        }}>
          {msg.time}
        </div>

        {/* Candidate citations */}
        {msg.candidates?.length > 0 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
            {msg.candidates.map((c, i) => (
              <button key={i} onClick={() => onCandidateClick(c)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: 'var(--bg4)', border: '1px solid var(--border2)',
                  borderRadius: 20, padding: '4px 10px',
                  cursor: 'pointer', transition: 'all .15s',
                  fontSize: 12, color: 'var(--text2)',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent2)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border2)'; e.currentTarget.style.color = 'var(--text2)' }}
              >
                <ScoreRing score={c.score} size={18} />
                {c.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function AIChat() {
  const [messages, setMessages]       = useState([])
  const [input, setInput]             = useState('')
  const [sessionId, setSessionId]     = useState(null)
  const [selectedJob, setSelectedJob] = useState('')
  const [loading, setLoading]         = useState(false)
  const [showPanel, setShowPanel]     = useState(true)
  const [selectedCandidate, setSelectedCandidate] = useState(null)

  const bottomRef    = useRef(null)
  const inputRef     = useRef(null)
  const toast        = useUIStore(s => s.addToast)

  const { data: jobsData }                    = useGetJobs()
  const jobs                                  = jobsData?.data || []
  const jobId                                 = selectedJob || jobs[0]?._id
  const activeJob                             = jobs.find(j => j._id === jobId)

  const { data: resumesData }                 = useGetResumes(jobId)
  const candidates                            = (resumesData?.data || [])
    .sort((a, b) => (b.scores?.overall || 0) - (a.scores?.overall || 0))

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Start session when job changes
  useEffect(() => {
    if (!jobId) return
    setMessages([])
    setSessionId(null)

    chatAPI.startSession(jobId)
      .then(res => {
        setSessionId(res.data.sessionId)
        // Welcome message
        const jobName = jobs.find(j => j._id === jobId)?.title || 'this job'
        setMessages([{
          id: Date.now(),
          role: 'assistant',
          content: `Hey! 👋 I've analysed **${candidates.length || 'all'}** candidates for **${jobName}**. Ask me anything — who's the best fit, skill comparisons, interview suggestions, or anything else!`,
          time: now(),
          candidates: [],
        }])
      })
      .catch(() => {})
  }, [jobId])

  const now = () => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })

  const send = useCallback(async (text) => {
    const msg = (text || input).trim()
    if (!msg || !sessionId || loading) return

    setInput('')
    inputRef.current?.focus()

    const userMsg = { id: Date.now(), role: 'user', content: msg, time: now() }
    const typingMsg = { id: 'typing', role: 'assistant', typing: true, time: '' }

    setMessages(prev => [...prev, userMsg, typingMsg])
    setLoading(true)

    try {
      const res = await chatAPI.query({ message: msg, jobId, sessionId })
      const answer = res.data.answer

      // Match cited candidates from response text
      const citedCandidates = candidates
        .filter(c => answer.includes(c.parsedData?.fullName?.split(' ')[0] || ''))
        .slice(0, 3)
        .map(c => ({
          name:  c.parsedData?.fullName,
          score: c.scores?.overall || 0,
          data:  c,
        }))

      setMessages(prev => [
        ...prev.filter(m => m.id !== 'typing'),
        {
          id:         Date.now(),
          role:       'assistant',
          content:    answer,
          time:       now(),
          candidates: citedCandidates,
        },
      ])
    } catch (err) {
      setMessages(prev => [
        ...prev.filter(m => m.id !== 'typing'),
        {
          id:      Date.now(),
          role:    'assistant',
          content: 'Something went wrong. Please try again.',
          time:    now(),
        },
      ])
      toast('Chat error — check backend', 'error')
    } finally {
      setLoading(false)
    }
  }, [input, sessionId, jobId, loading, candidates])

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  const clearChat = async () => {
    if (sessionId) await chatAPI.clearSession(sessionId).catch(() => {})
    setMessages([])
    setSessionId(null)
    chatAPI.startSession(jobId)
      .then(res => setSessionId(res.data.sessionId))
      .catch(() => {})
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      <PageHeader title="AI Chat" subtitle="Ask anything about your candidates">
        {/* Job selector */}
        <select
          value={selectedJob}
          onChange={e => setSelectedJob(e.target.value)}
          style={{
            background: 'var(--bg3)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)', padding: '7px 12px',
            color: 'var(--text)', fontSize: 13, outline: 'none', cursor: 'pointer',
          }}
        >
          <option value="">Select job...</option>
          {jobs.map(j => <option key={j._id} value={j._id}>{j.title}</option>)}
        </select>

        <Btn variant="ghost" size="sm" onClick={() => setShowPanel(p => !p)}>
          {showPanel ? '◧ Hide Panel' : '◨ Show Panel'}
        </Btn>
        <Btn variant="danger" size="sm" onClick={clearChat}>🗑 Clear</Btn>
      </PageHeader>

      <div style={{
        flex: 1, display: 'grid',
        gridTemplateColumns: showPanel ? '1fr 300px' : '1fr',
        gap: 0, overflow: 'hidden',
      }}>

        {/* ── CHAT MAIN ── */}
        <div style={{
          display: 'flex', flexDirection: 'column',
          borderRight: showPanel ? '1px solid var(--border)' : 'none',
          overflow: 'hidden',
        }}>

          {/* Messages */}
          <div style={{
            flex: 1, overflowY: 'auto',
            padding: '24px 28px',
            display: 'flex', flexDirection: 'column', gap: 20,
          }}>

            {messages.length === 0 && (
              <div style={{ textAlign: 'center', padding: '60px 24px' }}>
                <div style={{ fontSize: 56, marginBottom: 16 }}>🤖</div>
                <div style={{
                  fontFamily: 'var(--font-display)', fontSize: 22,
                  fontWeight: 800, marginBottom: 8, letterSpacing: '-0.5px',
                }}>
                  AI Hiring Assistant
                </div>
                <div style={{ fontSize: 14, color: 'var(--text3)', maxWidth: 340, margin: '0 auto' }}>
                  Select a job above and ask me anything about your candidates
                </div>
              </div>
            )}

            {messages.map(msg => (
              <MessageBubble
                key={msg.id}
                msg={msg}
                onCandidateClick={(c) => setSelectedCandidate(c.data)}
              />
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Suggestion chips — only show when just welcome message */}
          {messages.length <= 1 && jobId && (
            <div style={{
              padding: '0 28px 16px',
              display: 'flex', gap: 8, flexWrap: 'wrap',
            }}>
              {SUGGESTIONS.map((s, i) => (
                <button key={i} onClick={() => send(s.text)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    background: 'var(--bg2)', border: '1px solid var(--border)',
                    borderRadius: 20, padding: '6px 14px',
                    fontSize: 12.5, color: 'var(--text2)',
                    cursor: 'pointer', transition: 'all .15s',
                    animation: `fadeUp .3s ease ${i * 0.05}s both`,
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = 'var(--accent)'
                    e.currentTarget.style.color = 'var(--accent2)'
                    e.currentTarget.style.background = 'rgba(108,71,255,.08)'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = 'var(--border)'
                    e.currentTarget.style.color = 'var(--text2)'
                    e.currentTarget.style.background = 'var(--bg2)'
                  }}
                >
                  <span>{s.icon}</span> {s.text}
                </button>
              ))}
            </div>
          )}

          {/* Input area */}
          <div style={{
            padding: '16px 28px 20px',
            borderTop: '1px solid var(--border)',
            background: 'var(--bg)',
          }}>
            <div style={{
              display: 'flex', gap: 10, alignItems: 'flex-end',
              background: 'var(--bg2)',
              border: '1px solid var(--border2)',
              borderRadius: 14, padding: '10px 14px',
              transition: 'border-color .2s, box-shadow .2s',
            }}
              onFocusCapture={e => {
                e.currentTarget.style.borderColor = 'var(--accent)'
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(108,71,255,.12)'
              }}
              onBlurCapture={e => {
                e.currentTarget.style.borderColor = 'var(--border2)'
                e.currentTarget.style.boxShadow = 'none'
              }}
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => {
                  setInput(e.target.value)
                  // Auto resize
                  e.target.style.height = 'auto'
                  e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
                }}
                onKeyDown={handleKey}
                placeholder={loading ? 'AI is thinking...' : 'Ask about candidates... (Enter to send)'}
                disabled={loading || !sessionId}
                rows={1}
                style={{
                  flex: 1, background: 'none', border: 'none', outline: 'none',
                  color: loading ? 'var(--text3)' : 'var(--text)',
                  fontSize: 14, lineHeight: 1.5, resize: 'none',
                  fontFamily: 'var(--font-body)',
                  minHeight: 24, maxHeight: 120,
                }}
              />

              {/* Send button */}
              <button
                onClick={() => send()}
                disabled={loading || !input.trim() || !sessionId}
                style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: loading || !input.trim()
                    ? 'var(--bg4)'
                    : 'linear-gradient(135deg,var(--accent),#9f7aea)',
                  border: 'none', cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 16, transition: 'all .15s', flexShrink: 0,
                  opacity: loading || !input.trim() ? 0.4 : 1,
                }}
              >
                {loading ? (
                  <div style={{
                    width: 14, height: 14,
                    border: '2px solid rgba(255,255,255,.3)',
                    borderTopColor: '#fff',
                    borderRadius: '50%',
                    animation: 'spin .6s linear infinite',
                  }} />
                ) : '↑'}
              </button>
            </div>

            <div style={{
              display: 'flex', justifyContent: 'space-between',
              marginTop: 8, fontSize: 11, color: 'var(--text3)',
            }}>
              <span>Enter to send · Shift+Enter for new line</span>
              <span style={{ color: sessionId ? 'var(--green)' : 'var(--text3)' }}>
                {sessionId ? '● Connected' : '○ Connecting...'}
              </span>
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        {showPanel && (
          <div style={{
            overflowY: 'auto', padding: 20,
            display: 'flex', flexDirection: 'column', gap: 16,
          }}>

            {/* Selected candidate detail */}
            {selectedCandidate ? (
              <div style={{
                background: 'var(--bg2)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', padding: 16,
                animation: 'fadeUp .2s ease',
              }}>
                <div style={{
                  display: 'flex', justifyContent: 'space-between',
                  alignItems: 'flex-start', marginBottom: 14,
                }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14 }}>
                    Candidate Detail
                  </div>
                  <button onClick={() => setSelectedCandidate(null)}
                    style={{ background: 'none', color: 'var(--text3)', fontSize: 16, cursor: 'pointer' }}>
                    ✕
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                  <ScoreRing score={selectedCandidate.scores?.overall || 0} size={52} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      {selectedCandidate.parsedData?.fullName}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>
                      {selectedCandidate.parsedData?.email}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>
                      {selectedCandidate.parsedData?.totalExperienceYears || 0}y experience
                    </div>
                  </div>
                </div>

                {/* Score bars */}
                {[
                  { label: 'Semantic',   val: selectedCandidate.scores?.semanticMatch  || 0, color: 'var(--accent)' },
                  { label: 'Keywords',   val: selectedCandidate.scores?.keywordMatch   || 0, color: 'var(--blue)' },
                  { label: 'Experience', val: selectedCandidate.scores?.experienceFit  || 0, color: 'var(--green)' },
                ].map(s => (
                  <div key={s.label} style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text3)', marginBottom: 4 }}>
                      <span>{s.label}</span><span style={{ fontWeight: 600, color: s.color }}>{s.val}%</span>
                    </div>
                    <div style={{ height: 4, background: 'var(--bg4)', borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${s.val}%`, background: s.color, borderRadius: 2, transition: 'width .5s' }} />
                    </div>
                  </div>
                ))}

                {/* Skills */}
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Skills</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {(selectedCandidate.parsedData?.skills || []).slice(0, 8).map(sk => (
                      <span key={sk} style={{
                        background: 'var(--bg4)', border: '1px solid var(--border)',
                        borderRadius: 5, padding: '2px 7px', fontSize: 11, color: 'var(--text2)',
                      }}>{sk}</span>
                    ))}
                  </div>
                </div>

                {/* AI Reasoning */}
                {selectedCandidate.aiAnalysis?.reasoning && (
                  <div style={{
                    marginTop: 12, padding: '10px 12px',
                    background: 'var(--bg3)', borderRadius: 8,
                    fontSize: 12, color: 'var(--text2)', lineHeight: 1.6,
                    borderLeft: '3px solid var(--accent)',
                  }}>
                    {selectedCandidate.aiAnalysis.reasoning}
                  </div>
                )}

                <button
                  onClick={() => send(`Tell me more about ${selectedCandidate.parsedData?.fullName}`)}
                  style={{
                    width: '100%', marginTop: 12, padding: '8px',
                    background: 'rgba(108,71,255,.12)', border: '1px solid rgba(108,71,255,.3)',
                    borderRadius: 8, color: 'var(--accent2)', fontSize: 12.5,
                    cursor: 'pointer', transition: 'all .15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(108,71,255,.2)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(108,71,255,.12)'}
                >
                  Ask AI about this candidate →
                </button>
              </div>
            ) : (
              /* Active job info */
              <div style={{
                background: 'var(--bg2)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', padding: 16,
              }}>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--text3)', marginBottom: 10 }}>
                  Active Job
                </div>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
                  {activeJob?.title || 'No job selected'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 14 }}>
                  {activeJob?.analytics?.totalResumes || 0} resumes · {activeJob?.analytics?.shortlisted || 0} shortlisted
                </div>

                {activeJob?.requirements?.length > 0 && (
                  <>
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Requirements
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {activeJob.requirements.map(r => (
                        <span key={r} style={{
                          background: 'var(--bg4)', border: '1px solid var(--border)',
                          borderRadius: 5, padding: '3px 8px', fontSize: 11, color: 'var(--text2)',
                        }}>{r}</span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Top candidates list */}
            <div style={{
              background: 'var(--bg2)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius)', padding: 16,
            }}>
              <div style={{
                fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.8px', color: 'var(--text3)', marginBottom: 12,
              }}>
                Top Candidates ({candidates.length})
              </div>

              {candidates.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text3)', textAlign: 'center', padding: '16px 0' }}>
                  No candidates yet
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {candidates.slice(0, 6).map((c, i) => (
                    <div key={c._id}
                      onClick={() => setSelectedCandidate(c)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '8px 10px', borderRadius: 8, cursor: 'pointer',
                        transition: 'all .15s',
                        border: selectedCandidate?._id === c._id
                          ? '1px solid rgba(108,71,255,.4)'
                          : '1px solid transparent',
                        background: selectedCandidate?._id === c._id
                          ? 'rgba(108,71,255,.08)'
                          : 'transparent',
                      }}
                      onMouseEnter={e => {
                        if (selectedCandidate?._id !== c._id) {
                          e.currentTarget.style.background = 'var(--bg3)'
                        }
                      }}
                      onMouseLeave={e => {
                        if (selectedCandidate?._id !== c._id) {
                          e.currentTarget.style.background = 'transparent'
                        }
                      }}
                    >
                      <span style={{
                        fontSize: 10, fontWeight: 800, color: 'var(--text3)',
                        width: 16, textAlign: 'center',
                      }}>#{i + 1}</span>
                      <ScoreRing score={c.scores?.overall || 0} size={34} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {c.parsedData?.fullName || 'Unknown'}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text3)' }}>
                          {(c.parsedData?.skills || []).slice(0, 2).join(', ')}
                        </div>
                      </div>
                      <button
                        onClick={e => { e.stopPropagation(); send(`Tell me about ${c.parsedData?.fullName}`) }}
                        style={{
                          background: 'none', border: 'none', cursor: 'pointer',
                          color: 'var(--text3)', fontSize: 14, padding: 2,
                          transition: 'color .15s',
                        }}
                        onMouseEnter={e => e.target.style.color = 'var(--accent2)'}
                        onMouseLeave={e => e.target.style.color = 'var(--text3)'}
                        title="Ask AI about this candidate"
                      >
                        💬
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes typingBounce {
          0%, 60%, 100% { transform: translateY(0); opacity: .4; }
          30% { transform: translateY(-6px); opacity: 1; }
        }
        @keyframes msgSlideIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}