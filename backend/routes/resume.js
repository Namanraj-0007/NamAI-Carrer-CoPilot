const express = require('express');
const crypto = require('crypto');
const multer = require('multer');
const { extractTextFromPDF } = require('../services/pdfService');
const { analyzeResume } = require('../services/groqService');
const { getAllRelevantMatches } = require('../services/jobMatcher');
const db = require('../db');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// POST /api/uploadResume - Upload and extract text
router.post('/uploadResume', (req, res) => {
  upload.single('resume')(req, res, async (err) => {
    if (err) {
      const tooLarge = err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE';
      return res.status(tooLarge ? 413 : 400).json({ error: tooLarge ? 'PDF must be 5 MB or smaller.' : 'Only PDF files are allowed.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded' });
    }

    try {
      const text = await extractTextFromPDF(req.file.buffer);

      res.json({ 
        success: true, 
        text: text.substring(0, 16000),
        filename: req.file.originalname.slice(0, 120),
      });
    } catch (error) {
      const status = error.code === 'PDF_EXTRACTION_FAILED' ? 422 : 500;
      res.status(status).json({ error: status === 422 ? error.message : 'Resume processing failed. Please try again.' });
    }
  });
});

// POST /api/analyzeResume - Real AI + smart matching
router.post('/analyzeResume', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Resume text is required' });
    }
    if (text.length > 16000) return res.status(413).json({ error: 'Resume text exceeds the 16,000 character limit.' });

    const resumeHash = crypto.createHash('sha256').update(`${process.env.GROQ_MODEL || ''}\0${text}`).digest('hex');
    const cached = await db.getCachedAnalysis(req.user.id, resumeHash);
    const analysis = cached || await analyzeResume(text);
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
    if (error.status) return res.status(error.status).json({ error: error.message, code: error.code });
    console.error('Resume analysis failed:', error.code || error.name || 'analysis_error');
    res.status(500).json({ error: 'Analysis failed. Please try again.' });
  }
});

router.get('/resumeAnalyses', async (req, res, next) => {
  try { res.json({ analyses: await db.listAnalyses(req.user.id) }); }
  catch (error) { next(error); }
});

// GET /api/jobMatches
router.get('/jobMatches', (req, res) => {
  try {
    const domain = req.query.domain || 'Frontend Development';
    const skills = req.query.skills 
      ? String(req.query.skills).split(',').map(s => s.trim()) 
      : [];
    const matches = getAllRelevantMatches(skills, domain);
    res.json({ success: true, matches });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve job matches: ' + error.message });
  }
});

module.exports = router;
