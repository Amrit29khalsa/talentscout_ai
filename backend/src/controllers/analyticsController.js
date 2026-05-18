import Resume from '../models/Resume.js';
import Job from '../models/Job.js';

// GET /api/v1/analytics/export-csv/:jobId
export const exportCSV = async (req, res, next) => {
  try {
    const job = await Job.findOne({ _id: req.params.jobId, companyId: req.company._id });
    if (!job) { res.status(404); throw new Error('Job not found'); }

    // Export ALL resumes (not just shortlisted) — filter by query param
    const statusFilter = req.query.status || 'shortlisted';
    const filter = { jobId: req.params.jobId, companyId: req.company._id };
    if (statusFilter !== 'all') filter.status = statusFilter;

    const resumes = await Resume.find(filter).sort({ 'scores.overall': -1 });

    if (!resumes.length) {
      return res.status(404).json({ success: false, message: `No ${statusFilter} resumes found for this job` });
    }

    // Build CSV
    const headers = [
      'Rank', 'Name', 'Email', 'Phone',
      'Skills', 'Experience (years)',
      'Overall Score', 'Semantic Match', 'Keyword Match', 'Experience Fit',
      'Status', 'AI Recommendation', 'Strengths', 'Gaps',
      'Education', 'Applied Date'
    ];

    const rows = resumes.map((r, i) => {
      const p  = r.parsedData   || {};
      const s  = r.scores       || {};
      const ai = r.aiAnalysis   || {};
      const edu = (p.education  || []).map(e => `${e.degree} - ${e.institution}`).join(' | ');

      return [
        i + 1,
        p.fullName               || '',
        p.email                  || '',
        p.phone                  || '',
        (p.skills || []).join('; '),
        p.totalExperienceYears   || 0,
        s.overall                || 0,
        s.semanticMatch          || 0,
        s.keywordMatch           || 0,
        s.experienceFit          || 0,
        r.status                 || '',
        ai.recommendation        || '',
        (ai.strengths || []).join(' | '),
        (ai.gaps      || []).join(' | '),
        edu,
        new Date(r.createdAt).toLocaleDateString('en-IN'),
      ];
    });

    const escape = (val) => `"${String(val).replace(/"/g, '""')}"`;
    const csv = [
      headers.map(escape).join(','),
      ...rows.map(row => row.map(escape).join(','))
    ].join('\n');

    const filename = `${job.title.replace(/\s+/g, '_')}_${statusFilter}_${Date.now()}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send('\uFEFF' + csv); // BOM for Excel UTF-8
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/analytics/shortlist-metrics/:companyId
export const getShortlistMetrics = async (req, res, next) => {
  try {
    const jobs = await Job.find({ companyId: req.company._id });

    const metrics = await Promise.all(jobs.map(async (job) => {
      const resumes     = await Resume.find({ jobId: job._id });
      const shortlisted = resumes.filter(r => r.status === 'shortlisted').length;
      const avgScore    = resumes.length
        ? Math.round(resumes.reduce((s, r) => s + (r.scores?.overall || 0), 0) / resumes.length)
        : 0;
      return {
        jobId:      job._id,
        jobTitle:   job.title,
        department: job.department,
        status:     job.status,
        total:      resumes.length,
        shortlisted,
        rejected:   resumes.filter(r => r.status === 'rejected').length,
        pending:    resumes.filter(r => r.status === 'pending').length,
        avgScore,
        shortlistRate: resumes.length ? Math.round((shortlisted / resumes.length) * 100) : 0,
      };
    }));

    const summary = {
      totalJobs:      jobs.length,
      totalResumes:   metrics.reduce((s, m) => s + m.total, 0),
      totalShortlisted: metrics.reduce((s, m) => s + m.shortlisted, 0),
      avgScore:       metrics.length ? Math.round(metrics.reduce((s, m) => s + m.avgScore, 0) / metrics.length) : 0,
    };

    res.json({ success: true, summary, data: metrics });
  } catch (error) {
    next(error);
  }
};