import groqClient from '../config/groq.js'

// ── Safe Groq caller ──────────────────────────────────────────────────────────
const callGroq = async (messages, maxTokens = 800) => {
  if (!groqClient) return null
  try {
    const response = await groqClient.chat.completions.create({
      model:       'llama-3.3-70b-versatile',  // ✅ yahi hona chahiye
      messages,
      temperature: 0.3,
      max_tokens:  maxTokens,
    })
    let content = response.choices[0]?.message?.content?.trim() || ''
    // Strip markdown code blocks
    content = content
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim()
    return content || null
  } catch (err) {
    console.error('Groq error:', err.message)
    return null
  }
}

// ── 1. Explain score ──────────────────────────────────────────────────────────
export const explainScore = async (parsedData, job, scores) => {
  const result = await callGroq([{
    role: 'user',
    content: `You are an unbiased HR AI. Analyze this candidate for the job.
Return ONLY raw JSON, no markdown, no code blocks.

Job Title: ${job.title}
Required Skills: ${(job.requirements || []).join(', ')}
Min Experience: ${job.minYearsExperience || 0} years

Candidate: ${parsedData.fullName}
Skills: ${(parsedData.skills || []).join(', ')}
Experience: ${parsedData.totalExperienceYears} years
Score: ${scores.overall}%

Return this exact JSON:
{
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "gaps": ["gap 1", "gap 2"],
  "recommendation": "shortlist",
  "reasoning": "2 sentence explanation"
}
recommendation must be: "shortlist", "consider", or "reject"`
  }], 600)

  if (result) {
    try {
      const jsonMatch = result.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        return {
          strengths:      Array.isArray(parsed.strengths) ? parsed.strengths : [],
          gaps:           Array.isArray(parsed.gaps) ? parsed.gaps : [],
          recommendation: ['shortlist','consider','reject'].includes(parsed.recommendation)
                            ? parsed.recommendation
                            : scores.overall >= 75 ? 'shortlist' : scores.overall >= 55 ? 'consider' : 'reject',
          reasoning:      parsed.reasoning || '',
          interviewQuestions: [],
        }
      }
    } catch {}
  }

  return fallbackExplanation(parsedData, job, scores)
}

// ── 2. Generate interview questions ──────────────────────────────────────────
export const generateQuestions = async (parsedData, job, aiAnalysis) => {
  const result = await callGroq([{
    role: 'user',
    content: `Generate 5 interview questions for this candidate.
Return ONLY a raw JSON array, no markdown.

Job: ${job.title}
Skills: ${(parsedData.skills || []).slice(0, 5).join(', ')}
Strengths: ${(aiAnalysis.strengths || []).join(', ')}
Gaps: ${(aiAnalysis.gaps || []).join(', ')}

Return: ["question 1", "question 2", "question 3", "question 4", "question 5"]
2 technical, 2 behavioural, 1 situational.`
  }], 500)

  if (result) {
    try {
      const arrayMatch = result.match(/\[[\s\S]*\]/)
      if (arrayMatch) {
        const questions = JSON.parse(arrayMatch[0])
        if (Array.isArray(questions) && questions.length > 0) return questions
      }
    } catch {}
  }

  return fallbackQuestions(parsedData, job)
}

// ── 3. AI Chat ────────────────────────────────────────────────────────────────
export const chatWithCandidates = async (userQuery, candidates, jobTitle) => {
  if (!candidates || candidates.length === 0) {
    return 'No candidates found for this job yet. Please upload some resumes first! 📄'
  }

  const candidateProfiles = candidates.slice(0, 10).map((c, i) => {
    const p  = c.parsedData || {}
    const s  = c.scores    || {}
    const ai = c.aiAnalysis || {}
    return `Candidate #${i + 1}:
Name: ${p.fullName || 'Unknown'}
Score: ${s.overall || 0}%
Skills: ${(p.skills || []).join(', ') || 'Not listed'}
Experience: ${p.totalExperienceYears || 0} years
Strengths: ${(ai.strengths || []).join(' | ') || 'Not analyzed'}
Gaps: ${(ai.gaps || []).join(' | ') || 'None'}
Recommendation: ${ai.recommendation || 'pending'}
Reasoning: ${ai.reasoning || 'Not available'}`
  }).join('\n---\n')

  const result = await callGroq([
    {
      role: 'system',
      content: `You are an expert HR AI assistant for "${jobTitle}".
Answer based ONLY on the candidate data provided.
Use **bold** for names. Be specific and helpful. Max 200 words.
NEVER say you are having trouble. ALWAYS use the data to answer.`
    },
    {
      role: 'user',
      content: `Candidates:\n${candidateProfiles}\n\nQuestion: "${userQuery}"\n\nAnswer directly using candidate names and data.`
    }
  ], 600)

  if (result && result.length > 20) return result

  // Smart fallback — always works
  return buildFallbackResponse(userQuery, candidates, jobTitle)
}

// ── Fallbacks ─────────────────────────────────────────────────────────────────
const buildFallbackResponse = (query, candidates, jobTitle) => {
  const sorted = [...candidates].sort((a, b) => (b.scores?.overall || 0) - (a.scores?.overall || 0))
  const top    = sorted[0]
  const second = sorted[1]
  const q      = query.toLowerCase()

  const name   = (c) => `**${c?.parsedData?.fullName || 'Unknown'}**`
  const score  = (c) => `${c?.scores?.overall || 0}%`
  const skills = (c) => (c?.parsedData?.skills || []).slice(0, 3).join(', ')
  const exp    = (c) => `${c?.parsedData?.totalExperienceYears || 0} years`
  const rec    = (c) => c?.aiAnalysis?.recommendation || 'consider'

  if (q.includes('interview') && q.includes('question')) {
    const qs = top?.aiAnalysis?.interviewQuestions || []
    if (qs.length > 0) {
      return `Interview questions for ${name(top)} (${score(top)} match):\n\n` +
        qs.map((q, i) => `${i + 1}. ${q}`).join('\n')
    }
    return `For ${name(top)} — ${jobTitle} role:\n\n` +
      `1. Walk me through your experience with ${(top?.parsedData?.skills || ['the tech stack'])[0]}.\n` +
      `2. Describe your most complex project and your role in it.\n` +
      `3. How do you handle tight deadlines and pressure?\n` +
      `4. Tell me about a technical problem you solved independently.\n` +
      `5. Where do you see yourself in 3 years?`
  }

  if (q.includes('missing') || q.includes('gap') || q.includes('lack')) {
    return `Skill gaps analysis for **${jobTitle}**:\n\n` +
      sorted.slice(0, 3).map((c, i) =>
        `${i + 1}. ${name(c)} (${score(c)}) — Gaps: ${(c.aiAnalysis?.gaps || ['Not analyzed']).join(', ')}`
      ).join('\n') +
      `\n\nConsider these gaps when planning interviews.`
  }

  if (q.includes('interview first') || q.includes('who should') || q.includes('best') || q.includes('first')) {
    let r = `🎯 Interview ${name(top)} first — highest match at **${score(top)}**.\n\n`
    r += `**Why:** ${top?.aiAnalysis?.reasoning || `Strong in ${skills(top)}, ${exp(top)} experience.`}\n\n`
    if (second) r += `2nd priority: ${name(second)} at **${score(second)}** — ${second?.aiAnalysis?.reasoning || `Good fit with ${skills(second)}.`}`
    return r
  }

  if (q.includes('compare') || q.includes('vs') || q.includes('differ')) {
    if (!second) return `Only one candidate: ${name(top)} with ${score(top)} match.`
    return `**${name(top)} vs ${name(second)}**\n\n` +
      `• ${name(top)}: ${score(top)} | ${skills(top)} | ${exp(top)} | ${rec(top).toUpperCase()}\n` +
      `• ${name(second)}: ${score(second)} | ${skills(second)} | ${exp(second)} | ${rec(second).toUpperCase()}\n\n` +
      `✅ Recommend ${name(top)} for ${jobTitle}.`
  }

  if (q.includes('skill') || q.includes('tech') || q.includes('stack')) {
    return `Skills breakdown for **${jobTitle}**:\n\n` +
      sorted.slice(0, 4).map((c, i) =>
        `${i + 1}. ${name(c)} — ${skills(c)} (${exp(c)} exp, ${score(c)} match)`
      ).join('\n')
  }

  if (q.length < 10) {
    return `👋 Hi! I'm analyzing **${candidates.length} candidate(s)** for **${jobTitle}**.\n\n` +
      `Top candidate: ${name(top)} at **${score(top)}** match.\n\n` +
      `Ask me:\n• Who to interview first?\n• Interview questions\n• Skill comparisons\n• Candidate gaps`
  }

  // Default summary
  return `**${candidates.length} candidates** for **${jobTitle}**:\n\n` +
    sorted.slice(0, 5).map((c, i) =>
      `${i + 1}. ${name(c)} — **${score(c)}** | ${skills(c)} | ${exp(c)} | ${rec(c).toUpperCase()}`
    ).join('\n') +
    `\n\nAsk me about interview questions, comparisons, or who to hire!`
}

const fallbackExplanation = (parsedData, job, scores) => {
  const rec = scores.overall >= 75 ? 'shortlist' : scores.overall >= 55 ? 'consider' : 'reject'
  const reqSkills  = job.requirements || []
  const candSkills = parsedData.skills || []
  const matched    = candSkills.filter(s => reqSkills.some(r => r.toLowerCase().includes(s.toLowerCase())))
  const missing    = reqSkills.filter(r => !candSkills.some(s => r.toLowerCase().includes(s.toLowerCase())))

  return {
    strengths: [
      matched.length > 0 ? `Matches ${matched.length} required skills: ${matched.slice(0,3).join(', ')}` : `Has ${candSkills.length} relevant skills`,
      `${parsedData.totalExperienceYears || 0} years of experience`,
      parsedData.education?.[0] ? `Studied at ${parsedData.education[0].institution}` : 'Professional background present',
    ],
    gaps: [
      missing.length > 0 ? `Missing: ${missing.slice(0,2).join(', ')}` : 'Skills need verification',
      (parsedData.totalExperienceYears || 0) < (job.minYearsExperience || 0)
        ? `Experience below requirement` : 'Leadership experience unclear',
    ],
    recommendation: rec,
    reasoning: `${parsedData.fullName} scores ${scores.overall}% — ${
      rec === 'shortlist' ? 'strong match, recommend interview.' :
      rec === 'consider'  ? 'partial match, consider if pipeline is thin.' :
      'below minimum threshold.'
    }`,
    interviewQuestions: fallbackQuestions(parsedData, job),
  }
}

const fallbackQuestions = (parsedData, job) => [
  `Walk me through your experience with ${(parsedData.skills || ['the core technology'])[0]}.`,
  `Describe the most complex project you built at ${parsedData.experience?.[0]?.company || 'your last job'}.`,
  `How do you handle conflicting priorities and tight deadlines?`,
  `Tell me about a time you had to learn something new quickly.`,
  `Why are you interested in this ${job.title} role specifically?`,
]