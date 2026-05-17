import Groq from 'groq-sdk';

if (!process.env.GROQ_API_KEY) {
  console.warn('⚠️  GROQ_API_KEY missing in .env');
}

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export default groq;