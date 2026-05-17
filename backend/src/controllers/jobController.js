import Job from '../models/Job.js';
import Resume from '../models/Resume.js';

// POST /api/v1/jobs
export const createJob = async (req, res, next) => {
  try {
    const { title, department, description, requirements, responsibilities, minYearsExperience } = req.body;

    if (!title || !description) {
      res.status(400);
      throw new Error('Title and description are required');
    }

    const job = await Job.create({
      companyId: req.company._id,
      title: title.trim(),
      department: department?.trim() || '',
      description: description.trim(),
      requirements: requirements || [],
      responsibilities: responsibilities || [],
      minYearsExperience: minYearsExperience || 0,
      status: 'open',
    });

    res.status(201).json({ success: true, data: job });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/jobs
export const getJobs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const { status, search } = req.query;

    const filter = { companyId: req.company._id };
    if (status && status !== 'all') filter.status = status;
    if (search) filter.title = { $regex: search, $options: 'i' };

    const [jobs, total] = await Promise.all([
      Job.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Job.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: jobs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/jobs/:id
export const getJob = async (req, res, next) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, companyId: req.company._id });
    if (!job) {
      res.status(404);
      throw new Error('Job not found');
    }
    res.json({ success: true, data: job });
  } catch (error) {
    next(error);
  }
};

// PUT /api/v1/jobs/:id
export const updateJob = async (req, res, next) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, companyId: req.company._id });
    if (!job) {
      res.status(404);
      throw new Error('Job not found');
    }

    const allowed = ['title', 'department', 'description', 'requirements', 'responsibilities', 'minYearsExperience', 'status'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) job[field] = req.body[field];
    });

    // Clear embedding if JD changed — will regenerate in Phase 3
    if (req.body.description || req.body.requirements) {
      job.embedding = [];
    }

    await job.save();
    res.json({ success: true, data: job });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/v1/jobs/:id  (soft delete)
export const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, companyId: req.company._id });
    if (!job) {
      res.status(404);
      throw new Error('Job not found');
    }

    job.status = 'closed';
    await job.save();

    res.json({ success: true, message: 'Job closed successfully' });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/jobs/:id/duplicate
export const duplicateJob = async (req, res, next) => {
  try {
    const original = await Job.findOne({ _id: req.params.id, companyId: req.company._id });
    if (!original) {
      res.status(404);
      throw new Error('Job not found');
    }

    const duplicate = await Job.create({
      companyId: req.company._id,
      title: `${original.title} (Copy)`,
      department: original.department,
      description: original.description,
      requirements: original.requirements,
      responsibilities: original.responsibilities,
      minYearsExperience: original.minYearsExperience,
      status: 'draft',
      embedding: [],
    });

    res.status(201).json({ success: true, data: duplicate });
  } catch (error) {
    next(error);
  }
};