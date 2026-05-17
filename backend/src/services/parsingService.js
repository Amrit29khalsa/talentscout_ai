import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import groq from '../config/groq.js';

// ── Extract raw text from file buffer ─────────────────────────────────────────
export const extractTextFromBuffer = async (buffer, mimetype, filename) => {
  try {
    if (mimetype === 'application/pdf') {
      const data = await pdfParse(buffer);
      const text = data.text?.trim();
      if (text && text.length > 50) return text;
    }

    if (
      mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      mimetype === 'application/msword' ||
      filename.toLowerCase().endsWith('.docx')
    ) {
      const result = await mammoth.extractRawText({ buffer });
      const text = result.value?.trim();
      if (text && text.length > 50) return text;
    }

    // Image or unreadable — return filename as text hint
    return filename
      .replace(/\.(pdf|docx|doc|png|jpg|jpeg)$/i, '')
      .replace(/[_\-\.]+/g, ' ')
      .trim();
  } catch (err) {
    console.error('Text extraction error:', err.message);
    return filename.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ');
  }
};

// ── Parse resume text using Groq ──────────────────────────────────────────────
export const parseResumeWithGroq = async (rawText) => {
  const prompt = `Extract information from this resume and return ONLY a JSON object.
No markdown, no explanation, no code blocks — raw JSON only.

Required JSON structure:
{
  "fullName": "Full name of candidate",
  "email": "email@example.com",
  "phone": "+91 XXXXXXXXXX",
  "skills": ["skill1", "skill2", "skill3"],
  "experience": [
    {
      "title": "Job Title",
      "company": "Company Name",
      "years": 2,
      "description": "What they did"
    }
  ],
  "education": [
    {
      "degree": "B.Tech Computer Science",
      "institution": "University Name",
      "year": 2020
    }
  ],
  "totalExperienceYears": 3
}

Resume text to parse:
${rawText.substring(0, 4000)}`;

  try {
    const response = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      max_tokens: 1500,
    });

    let content = response.choices[0].message.content.trim();

    // Strip markdown code blocks if Groq adds them
    content = content
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    // Extract JSON if there's extra text
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) content = jsonMatch[0];

    const parsed = JSON.parse(content);

    // Ensure all fields exist
    return {
      fullName:             parsed.fullName             || extractNameFromText(rawText),
      email:                parsed.email                || extractEmailFromText(rawText),
      phone:                parsed.phone                || extractPhoneFromText(rawText),
      skills:               Array.isArray(parsed.skills) ? parsed.skills : [],
      experience:           Array.isArray(parsed.experience) ? parsed.experience : [],
      education:            Array.isArray(parsed.education) ? parsed.education : [],
      totalExperienceYears: parsed.totalExperienceYears || 0,
      rawText:              rawText.substring(0, 2000),
    };
  } catch (err) {
    console.error('Groq parse error:', err.message);
    // Fallback — extract what we can with regex
    return {
      fullName:             extractNameFromText(rawText),
      email:                extractEmailFromText(rawText),
      phone:                extractPhoneFromText(rawText),
      skills:               extractSkillsFromText(rawText),
      experience:           [],
      education:            [],
      totalExperienceYears: 0,
      rawText:              rawText.substring(0, 2000),
    };
  }
};

// ── Regex fallbacks ───────────────────────────────────────────────────────────
const extractNameFromText = (text) => {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  // First non-empty line is usually the name
  const firstLine = lines[0] || '';
  if (firstLine.length < 50 && /^[A-Za-z\s]+$/.test(firstLine)) return firstLine;
  return 'Candidate';
};

const extractEmailFromText = (text) => {
  const match = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
  return match ? match[0] : '';
};

const extractPhoneFromText = (text) => {
  const match = text.match(/(\+91[\s-]?)?[6-9]\d{9}/);
  return match ? match[0] : '';
};

const extractSkillsFromText = (text) => {
  const COMMON_SKILLS = [
    'JavaScript','TypeScript','React','Vue','Angular','Node.js','Express',
    'Python','Django','Flask','FastAPI','Java','Spring','Kotlin',
    'MongoDB','PostgreSQL','MySQL','Redis','AWS','Docker','Kubernetes',
    'Git','REST','GraphQL','HTML','CSS','Tailwind','Next.js','SQL',
    'Machine Learning','TensorFlow','PyTorch','Pandas','NumPy',
    'C++','C#','.NET','PHP','Laravel','Ruby','Rails','Go','Rust',
    'Azure','GCP','Linux','Terraform','Ansible','Jenkins','CI/CD',
  ];
  const lower = text.toLowerCase();
  return COMMON_SKILLS.filter(s => lower.includes(s.toLowerCase())).slice(0, 12);
};