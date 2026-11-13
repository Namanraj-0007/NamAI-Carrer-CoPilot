const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { extractTextFromPDF } = require('../services/pdfService');
const { analyzeResume } = require('../services/groqService');
const { getAllRelevantMatches } = require('../services/jobMatcher');

const router = express.Router();

// Multer config for PDF upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `resume-${Date.now()}-${Math.round(Math.random() * 1e9)}.pdf`);
  }
});

const upload = multer({
  storage,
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
      console.error('❌ Multer upload error:', err.message);
      return res.status(400).json({ error: err.message || 'File upload failed' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded' });
    }

    console.log('📄 Resume upload received:', req.file.filename);

    try {
      const text = await extractTextFromPDF(req.file.path);
      console.log('📖 PDF text extracted, character length:', text.length);

      res.json({ 
        success: true, 
        text: text.substring(0, 16000),
        filename: req.file.filename 
      });
    } catch (error) {
      console.error('❌ PDF extraction error:', error.message);
      res.status(500).json({ error: 'Failed to process PDF: ' + error.message });
    } finally {
      if (req.file && fs.existsSync(req.file.path)) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (unlinkErr) {
          console.warn('⚠️ Could not remove temp file:', unlinkErr.message);
        }
      }
    }
  });
});

// POST /api/analyzeResume - Real AI + smart matching
router.post('/analyzeResume', async (req, res) => {
  console.log('🤖 Sending resume to AI, text length:', req.body.text?.length);
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Resume text is required' });
    }

    const analysis = await analyzeResume(text);
    console.log('✅ AI analysis complete:', analysis.domain, analysis.resume_score);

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
        experience_level: analysis.experience_level || 'Mid',
        resume_score: Number(analysis.resume_score) || 70,
        ats_breakdown: analysis.ats_breakdown || {
          keyword_score: Math.min(100, (analysis.skills?.length || 5) * 10),
          impact_score: 65,
          formatting_score: 85,
          action_verbs_score: 75
        },
        sections_detected: analysis.sections_detected || {
          contact_info: true,
          experience: true,
          skills: true,
          education: true,
          projects: false,
          summary: false
        },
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
        suggestions: analysis.executive_summary || analysis.suggestions || (Array.isArray(analysis.career_suggestions) ? analysis.career_suggestions.join('\n') : 'Great resume! Consider expanding advanced skills.')
      }
    });
  } catch (error) {
    console.error('❌ Analysis failed:', error.message);
    res.status(500).json({ error: 'Analysis failed: ' + error.message });
  }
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
