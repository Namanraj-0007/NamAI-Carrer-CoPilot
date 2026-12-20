const express = require('express');
const crypto = require('crypto');
const multer = require('multer');
const uploads = require('../security/uploads');
const { analyzeResume } = require('../services/groqService');
const { getAllRelevantMatches } = require('../services/jobMatcher');
const db = require('../db');

const router = express.Router();
const { requireAuth, aiAccess } = require('../middleware/access');

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf' || (file.mimetype === 'application/octet-stream' && file.originalname.toLowerCase().endsWith('.pdf'))) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  },
  limits: { files: 1, fields: 0, fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// POST /api/uploadResume - Upload and extract text
router.post('/uploadResume', requireAuth, uploads.slot, (req, res) => {
  upload.single('resume')(req, res, async (err) => {
    if (err) {
      const tooLarge = err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE';
      return res.status(tooLarge ? 413 : 400).json({ error: tooLarge ? 'PDF must be 5 MB or smaller.' : 'Upload one PDF using the resume field.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded' });
    }

    try {
      if (!req.file.size) return res.status(422).json({ error: 'The PDF is empty.' });
      if (!req.file.buffer.subarray(0, 5).equals(Buffer.from('%PDF-'))) return res.status(400).json({ error: 'Invalid PDF signature.' });
      req.parsing = true;
      const result = await uploads.parse(req.file.buffer).finally(req.releaseUpload);

      res.json({ 
        success: true, 
        ...result,
        filename: req.file.originalname.replace(/[^a-z0-9_. -]/gi,'_').slice(0,120),
      });
    } catch (error) {
      const status = error.code === 'PDF_EXTRACTION_FAILED' ? 422 : 500;
      res.status(status).json({ error: status === 422 ? error.message : 'Resume processing failed. Please try again.' });
    }
  });
});

// POST /api/analyzeResume - Real AI + smart matching
router.post('/analyzeResume', aiAccess, async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Resume text is required' });
    }
    if (text.length > 16000) return res.status(413).json({ error: 'Resume text exceeds the 16,000 character limit.' });

    const resumeHash = crypto.createHash('sha256').update(`${process.env.GROQ_MODEL || ''}\0${text}`).digest('hex');
    const cached = await db.getCachedAnalysis(req.user.id, resumeHash);
    const analysis = cached || await analyzeResume(text);
    if (analysis.analysis_mode === 'groq') {
      const local = require('../services/mockFallback').analyzeResume(text);
      analysis.email = local.email;
      analysis.phone = local.phone;
      analysis.resume_score = local.resume_score;
      analysis.ats_breakdown = local.ats_breakdown;
    }
    if (!cached && analysis.analysis_mode === 'groq') await db.saveAnalysis(req.user.id, resumeHash, analysis);
    if (analysis.analysis_mode === 'groq') {
      const workspace = (await db.getWorkspace(req.user.id))?.state || {};
      await db.saveWorkspace(req.user.id, { ...workspace, analysis, jobMatches: analysis.jobMatches || workspace.jobMatches || [] });
    }

    res.json({ 
      success: true, 
      analysis: {
        candidate_name: analysis.candidate_name || 'Candidate',
        email: analysis.email || '',
        phone: analysis.phone || '',
        links: analysis.links || [],
        domain: analysis.domain || 'Software Development',
        skills: analysis.skills || [],
        skills_by_category: analysis.skills_by_category || {},
        education: analysis.education || [],
        experience: analysis.experience || [],
        projects: analysis.projects || [],
        experience_level: analysis.experience_level || null,
        resume_score: analysis.resume_score !== null && analysis.resume_score !== undefined && Number.isFinite(Number(analysis.resume_score)) ? Number(analysis.resume_score) : null,
        ats_breakdown: analysis.ats_breakdown || {},
        sections_detected: analysis.sections_detected || {},
        recommended_roles: analysis.recommended_roles || [],
        missing_skills: analysis.missing_skills || [],
        strengths: analysis.strengths || [],
        weaknesses: analysis.weaknesses || [],
        ats_tips: analysis.ats_tips || [],
        bullet_rewrites: analysis.bullet_rewrites || [],
        career_suggestions: analysis.career_suggestions || [],
        jobMatches: analysis.jobMatches || [],
        roadmap: analysis.roadmap || [],
        executive_summary: analysis.executive_summary || analysis.suggestions || '',
        suggestions: analysis.executive_summary || analysis.suggestions || '',
        analysis_mode: analysis.analysis_mode || 'unknown',
        cached: Boolean(cached)
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/resumeAnalyses', requireAuth, async (req, res, next) => {
  try { res.json({ analyses: await db.listAnalyses(req.user.id) }); }
  catch (error) { next(error); }
});

// GET /api/jobMatches
router.get('/jobMatches', requireAuth, (req, res) => {
  try {
    const { skills: raw, domain: name } = req.query;
    if (name !== undefined && (typeof name !== 'string' || !name.trim() || name.length > 160)) return res.status(400).json({ error: 'Invalid domain.' });
    if (raw !== undefined && (typeof raw !== 'string' || raw.split(',').length > 100 || raw.split(',').some(s => s.length > 60))) return res.status(400).json({ error: 'Use up to 100 skills of 60 characters each.' });
    const domain = req.query.domain || 'Frontend Development';
    const skills = req.query.skills 
      ? String(req.query.skills).split(',').map(s => s.trim()) 
      : [];
    const matches = getAllRelevantMatches(skills, domain);
    res.json({ success: true, matches });
  } catch (error) {
    res.status(500).json({ error: 'Could not retrieve matches.' });
  }
});

module.exports = router;
