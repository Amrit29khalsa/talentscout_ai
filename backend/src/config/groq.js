// backend/src/config/groq.js
import Groq from 'groq-sdk'

if (!process.env.GROQ_API_KEY) {
  console.warn('⚠️  GROQ_API_KEY missing in .env')
}

const groq = process.env.GROQ_API_KEY
  ? new Groq({ apiKey: process.env.GROQ_API_KEY })
  : null

export default groq