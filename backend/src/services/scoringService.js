// Pure math — no AI needed, always works

export const computeScores = (parsedData, job) => {
  const resumeText = [
    parsedData.rawText || '',
    (parsedData.skills || []).join(' '),
    (parsedData.experience || []).map(e => `${e.title} ${e.description}`).join(' '),
  ].join(' ').toLowerCase();

  const resumeWords = new Set(resumeText.split(/\W+/).filter(w => w.length > 2));

  // Keyword match
  const requirements = job.requirements || [];
  let matched = 0;
  requirements.forEach(req => {
    const reqWords = req.toLowerCase().split(/\W+/);
    if (reqWords.some(w => w.length > 2 && resumeWords.has(w))) matched++;
  });
  const keywordMatch = requirements.length
    ? Math.round((matched / requirements.length) * 100)
    : 50;

  // Experience fit
  const expYears      = parsedData.totalExperienceYears || 0;
  const requiredYears = job.minYearsExperience || 1;
  const experienceFit = Math.min(100, Math.round((expYears / requiredYears) * 100));

  // Skill overlap
  const jobSkills      = requirements.map(r => r.toLowerCase());
  const candidateSkills = (parsedData.skills || []).map(s => s.toLowerCase());
  const skillOverlap    = candidateSkills.filter(s =>
    jobSkills.some(js => js.includes(s) || s.includes(js))
  ).length;
  const skillScore = candidateSkills.length
    ? Math.round((skillOverlap / Math.max(jobSkills.length, 1)) * 100)
    : keywordMatch;

  // Semantic score (weighted combination)
  const semanticMatch = Math.round(skillScore * 0.6 + keywordMatch * 0.4);

  // Final weighted score
  const overall = Math.round(
    semanticMatch  * 0.50 +
    keywordMatch   * 0.25 +
    experienceFit  * 0.25
  );

  return {
    overall:       clamp(overall, 20, 97),
    semanticMatch: clamp(semanticMatch, 15, 97),
    keywordMatch:  clamp(keywordMatch, 10, 97),
    experienceFit: clamp(experienceFit, 10, 100),
    educationFit:  75,
  };
};

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));