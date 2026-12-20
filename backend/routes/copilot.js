const express = require('express');
const db = require('../db');
const {
  matchJobDescription,
  generateCoverLetter,
  generateInterviewQuestion,
  evaluateInterviewAnswer,
  improveBullet,
  generateSummary,
} = require('../services/groqService');

const router = express.Router();
const { requireAuth, aiAccess } = require('../middleware/access');
const optionalText = (value, max = 4000) => value === undefined || value === null || (typeof value === 'string' && value.length <= max);
const stringList = (value, maxItems = 100) => value === undefined || value === null || (Array.isArray(value) && value.length <= maxItems && value.every((item) => typeof item === 'string' && item.length <= 100));

router.post('/matchJobDescription', aiAccess, async (req, res, next) => {
  try {
    const { resumeSkills, resumeText, jobDescription, jobTitle, company } = req.body || {};
    if (typeof jobDescription !== 'string' || !jobDescription.trim() || jobDescription.length > 30000) {
      return res.status(400).json({ error: 'Job description must contain between 1 and 30,000 characters.' });
    }
    if (!stringList(resumeSkills) || !optionalText(resumeText, 16000) || !optionalText(jobTitle, 160) || !optionalText(company, 160)) {
      return res.status(400).json({ error: 'Resume skills and job details have an invalid format.' });
    }
    const result = await matchJobDescription(resumeSkills || [], resumeText || '', jobDescription, jobTitle || 'Target Role', company || 'Target Company');
    res.json({ success: true, match: result });
  } catch (error) {
    return next(error);
  }
});

router.post('/generateCoverLetter', aiAccess, async (req, res, next) => {
  try {
    const { candidateName, skills, experienceLevel, jobTitle, company, jobDescription, tone } = req.body || {};
    if (![candidateName, experienceLevel, jobTitle, company, jobDescription, tone].every((value) => optionalText(value, 12000)) || !stringList(skills, 80)) {
      return res.status(400).json({ error: 'Cover letter details have an invalid format.' });
    }
    const workspace = await db.getWorkspace(req.user.id);
    const analysis = workspace?.state?.analysis || {};
    const evidence = [
      ...(Array.isArray(analysis.experience) ? analysis.experience : []),
      ...(Array.isArray(analysis.projects) ? analysis.projects : []),
      ...(Array.isArray(analysis.education) ? analysis.education : []),
      analysis.executive_summary,
      ...(Array.isArray(analysis.strengths) ? analysis.strengths : []),
    ].filter(Boolean).map((item) => typeof item === 'string' ? item : JSON.stringify(item)).join('\n').slice(0, 3500);
    const coverLetter = await generateCoverLetter({ candidateName: analysis.candidate_name || candidateName || req.user.fullName, skills: skills?.length ? skills : (analysis.skills || []), experienceLevel: experienceLevel || analysis.experience_level, resumeText: evidence, jobTitle, company, jobDescription, tone });
    res.json({ success: true, coverLetter });
  } catch (error) {
    return next(error);
  }
});

router.post('/generateInterviewQuestion', aiAccess, async (req, res, next) => {
  try {
    const { role, category, questionIndex } = req.body || {};
    if (!optionalText(role, 160) || !optionalText(category, 60) || (questionIndex !== undefined && (!Number.isInteger(questionIndex) || questionIndex < 0 || questionIndex > 1000))) {
      return res.status(400).json({ error: 'Interview question parameters have an invalid format.' });
    }
    const question = await generateInterviewQuestion({ role, category, questionIndex });
    res.json({ success: true, question });
  } catch (error) {
    return next(error);
  }
});

router.post('/evaluateInterviewAnswer', aiAccess, async (req, res, next) => {
  try {
    const { question, answer, role, category } = req.body || {};
    if (typeof answer !== 'string' || !answer.trim() || answer.length > 10000 || !optionalText(question, 4000) || !optionalText(role, 160) || !optionalText(category, 60)) {
      return res.status(400).json({ error: 'Candidate answer and interview details have an invalid format.' });
    }
    const evaluation = await evaluateInterviewAnswer({ question, answer, role, category });
    res.json({ success: true, evaluation });
  } catch (error) {
    return next(error);
  }
});

router.post('/improveBullet', aiAccess, async (req, res, next) => {
  try {
    const { bullet, targetRole } = req.body || {};
    if (typeof bullet !== 'string' || !bullet.trim() || bullet.length > 2000 || !optionalText(targetRole, 160)) {
      return res.status(400).json({ error: 'Bullet text and target role have an invalid format.' });
    }
    const result = await improveBullet({ bullet, targetRole });
    res.json({ success: true, result });
  } catch (error) {
    return next(error);
  }
});

router.post('/generateSummary', aiAccess, async (req, res, next) => {
  try {
    const { skills, experienceLevel, domain, targetRole } = req.body || {};
    if (!stringList(skills, 80) || ![experienceLevel, domain, targetRole].every((value) => optionalText(value, 160))) {
      return res.status(400).json({ error: 'Summary parameters have an invalid format.' });
    }
    const summary = await generateSummary({ skills, experienceLevel, domain, targetRole });
    res.json({ success: true, summary });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
