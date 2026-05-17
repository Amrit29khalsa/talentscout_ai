import groq from '../config/groq.js';

// ── Generate AI explanation for a score ──────────────────────────────────────
export const explainScore = async (parsedData, job, scores) => {
  const prompt = `You are an unbiased HR AI. Analyze this candidate for the job.
Return ONLY raw JSON, no markdown, no code blocks.

Job Title: ${job.title}
Required Skills: ${(job.requirements || []).join(', ')}
Min Experience Required: ${job.minYearsExperience || 0} years

Candidate Name: ${parsedData.fullName}
Candidate Skills: ${(parsedData.skills || []).join(', ')}
Candidate Experience: ${parsedData.totalExperienceYears} years
Match Score: ${scores.overall}%

Return this exact JSON:
{
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "gaps": ["gap 1", "gap 2"],
  "recommendation": "shortlist",
  "reasoning": "2 sentence explanation of why this score"
}

recommendation must be exactly one of: "shortlist", "consider", "reject"`;

  try {
    const response = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      max_tokens: 600,
    });

    let content = response.choices[0].message.content.trim();
    content = content.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) content = jsonMatch[0];

    const parsed = JSON.parse(content);
    return {
      strengths:      Array.isArray(parsed.strengths) ? parsed.strengths : [],
      gaps:           Array.isArray(parsed.gaps) ? parsed.gaps : [],
      recommendation: ['shortlist','consider','reject'].includes(parsed.recommendation)
                        ? parsed.recommendation
                        : scores.overall >= 75 ? 'shortlist' : scores.overall >= 55 ? 'consider' : 'reject',
      reasoning:      parsed.reasoning || `${parsedData.fullName} scored ${scores.overall}%.`,
    };
  } catch (err) {
    console.error('Groq explainScore error:', err.message);
    // Fallback — generate without AI
    return fallbackExplanation(parsedData, job, scores);
  }
};

// ── Generate interview questions ──────────────────────────────────────────────
export const generateQuestions = async (parsedData, job, aiAnalysis) => {
  const prompt = `Generate 5 interview questions for this candidate.
Return ONLY a raw JSON array, no markdown, no code blocks.

Job: ${job.title}
Candidate Skills: ${(parsedData.skills || []).slice(0, 5).join(', ')}
Candidate Strengths: ${(aiAnalysis.strengths || []).join(', ')}
Candidate Gaps: ${(aiAnalysis.gaps || []).join(', ')}

Return exactly:
["question 1", "question 2", "question 3", "question 4", "question 5"]

Rules: 2 technical, 2 behavioural, 1 situational. Make them specific to the candidate.`;

  try {
    const response = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.4,
      max_tokens: 500,
    });

    let content = response.choices[0].message.content.trim();
    content = content.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
    const arrayMatch = content.match(/\[[\s\S]*\]/);
    if (arrayMatch) content = arrayMatch[0];

    const questions = JSON.parse(content);
    if (Array.isArray(questions) && questions.length > 0) return questions;
    throw new Error('Invalid array');
  } catch (err) {
    console.error('Groq generateQuestions error:', err.message);
    return fallbackQuestions(parsedData, job);
  }
};

// ── AI Chat with candidates context ──────────────────────────────────────────
export const chatWithCandidates = async (userQuery, candidates, jobTitle) => {
  if (!candidates || candidates.length === 0) {
    return 'No candidates found for this job yet. Please upload some resumes first.';
  }

  const candidateList = candidates.slice(0, 10).map((c, i) => {
    const p = c.parsedData || {};
    const s = c.scores    || {};
    return `${i + 1}. ${p.fullName || 'Unknown'} | Skills: ${(p.skills || []).slice(0,4).join(', ')} | Experience: ${p.totalExperienceYears || 0}y | Score: ${s.overall || 0}% | Status: ${c.status}`;
  }).join('\n');

  const prompt = `You are an AI assistant helping HR shortlist candidates for "${jobTitle}".
Be helpful, specific, and always reference candidates by name.
Keep response under 150 words.

Available candidates:
${candidateList}

HR Question: ${userQuery}

Answer based only on the candidates above.`;

  try {
    const response = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
      max_tokens: 400,
    });

    return response.choices[0].message.content.trim();
  } catch (err) {
    console.error('Groq chat error:', err.message);
    return `I found ${candidates.length} candidates. Top scorer: ${candidates[0]?.parsedData?.fullName || 'N/A'} with ${candidates[0]?.scores?.overall || 0}% match. Please check the shortlist board for details.`;
  }
};

// ── Fallbacks (when Groq fails) ───────────────────────────────────────────────
const fallbackExplanation = (parsedData, job, scores) => {
  const rec = scores.overall >= 75 ? 'shortlist' : scores.overall >= 55 ? 'consider' : 'reject';
  const reqSkills   = job.requirements || [];
  const candSkills  = parsedData.skills || [];
  const matchSkills = candSkills.filter(s =>
    reqSkills.some(r => r.toLowerCase().includes(s.toLowerCase()))
  );
  const missingSkills = reqSkills.filter(r =>
    !candSkills.some(s => r.toLowerCase().includes(s.toLowerCase()))
  );

  return {
    strengths: [
      matchSkills.length > 0
        ? `Matches ${matchSkills.length} required skills: ${matchSkills.slice(0,3).join(', ')}`
        : `Has ${candSkills.length} relevant skills`,
      `${parsedData.totalExperienceYears || 0} years of professional experience`,
      parsedData.education?.[0]
        ? `Educated at ${parsedData.education[0].institution}`
        : 'Professional background present',
    ],
    gaps: [
      missingSkills.length > 0
        ? `Missing skills: ${missingSkills.slice(0,2).join(', ')}`
        : 'Skills need deeper verification',
      (parsedData.totalExperienceYears || 0) < (job.minYearsExperience || 0)
        ? `Experience below requirement (${parsedData.totalExperienceYears}y vs ${job.minYearsExperience}y needed)`
        : 'Leadership experience not mentioned',
    ],
    recommendation: rec,
    reasoning: `${parsedData.fullName} scores ${scores.overall}% — ${
      rec === 'shortlist' ? 'strong match, recommend interview' :
      rec === 'consider'  ? 'partial match, consider if pipeline is thin' :
      'below minimum threshold'
    }.`,
  };
};

const fallbackQuestions = (parsedData, job) => [
  `Walk me through your experience with ${(parsedData.skills || ['the core technology'])[0]}.`,
  `Describe the most impactful project you built at ${parsedData.experience?.[0]?.company || 'your last job'}.`,
  `How do you handle conflicting priorities and tight deadlines?`,
  `Tell me about a time you had to learn a new technology quickly.`,
  `Why are you interested in this ${job.title} role?`,
];