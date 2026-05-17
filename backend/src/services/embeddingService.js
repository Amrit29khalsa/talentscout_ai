import openai from '../config/openai.js';

// ─────────────────────────────────────────────────────────────────────────────
// EmbeddingService
// Step 2 of the AI pipeline: text → 1536-dim float vector
// Model: text-embedding-3-small  (cheap, fast, great quality)
// ─────────────────────────────────────────────────────────────────────────────

class EmbeddingService {

  // ── PUBLIC: Generic text → vector ────────────────────────────────────────

  async generateEmbedding(text) {
    if (!text || text.trim().length === 0) {
      console.warn('[EmbeddingService] Empty text — returning zero vector');
      return new Array(1536).fill(0);
    }

    // Embedding model max = 8191 tokens ≈ ~30k chars; truncate to 6000 to be safe
    const input = text.substring(0, 6000).trim();

    try {
      const response = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input,
        encoding_format: 'float',
        dimensions: 1536,
      });

      return response.data[0].embedding; // Array<number> length 1536
    } catch (err) {
      console.error(`[EmbeddingService] API call failed: ${err.message}`);
      return new Array(1536).fill(0);
    }
  }

  // ── PUBLIC: Build resume text and embed ───────────────────────────────────
  // Combines the most semantically rich parts of the parsed resume

  async generateResumeEmbedding(parsedData) {
    const parts = [];

    if (parsedData.fullName)
      parts.push(`Candidate: ${parsedData.fullName}`);

    if (parsedData.skills?.length)
      parts.push(`Skills: ${parsedData.skills.join(', ')}`);

    if (parsedData.experience?.length) {
      const expLines = parsedData.experience
        .map((e) => `${e.title} at ${e.company} (${e.years}y): ${e.description}`)
        .join('. ');
      parts.push(`Experience: ${expLines}`);
    }

    if (parsedData.education?.length) {
      const eduLines = parsedData.education
        .map((e) => `${e.degree} from ${e.institution}`)
        .join(', ');
      parts.push(`Education: ${eduLines}`);
    }

    return this.generateEmbedding(parts.join('\n'));
  }

  // ── PUBLIC: Build job description text and embed ──────────────────────────
  // Combines title + requirements + description for maximum recall

  async generateJobEmbedding(job) {
    const parts = [];

    parts.push(`Job Title: ${job.title}`);

    if (job.department)
      parts.push(`Department: ${job.department}`);

    if (job.requirements?.length)
      parts.push(`Required Skills: ${job.requirements.join(', ')}`);

    if (job.responsibilities?.length)
      parts.push(`Responsibilities: ${job.responsibilities.join('. ')}`);

    if (job.description)
      parts.push(`Description: ${job.description.substring(0, 2000)}`);

    return this.generateEmbedding(parts.join('\n'));
  }
}

export default new EmbeddingService();