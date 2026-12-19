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
const optionalText = (value, max = 4000) => value === undefined || value === null || (typeof value === 'string' && value.length <= max);
const stringList = (value, maxItems = 100) => value === undefined || value === null || (Array.isArray(value) && value.length <= maxItems && value.every((item) => typeof item === 'string' && item.length <= 100));

router.post('/matchJobDescription', async (req, res) => {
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
    if (error.status) return res.status(error.status).json({ error: error.message, code: error.code });
    console.error('Job match error:', error.code || error.name || 'match_error');
    res.status(500).json({ error: 'Failed to match job description. Please try again.' });
  }
});

router.post('/generateCoverLetter', async (req, res) => {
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
    if (error.status) return res.status(error.status).json({ error: error.message, code: error.code });
    console.error('Cover letter generation error:', error.code || error.name || 'cover_letter_error');
    res.status(500).json({ error: 'Failed to generate cover letter. Please try again.' });
  }
});

router.post('/generateInterviewQuestion', async (req, res) => {
  try {
    const { role, category, questionIndex } = req.body || {};
    if (!optionalText(role, 160) || !optionalText(category, 60) || (questionIndex !== undefined && (!Number.isInteger(questionIndex) || questionIndex < 0 || questionIndex > 1000))) {
      return res.status(400).json({ error: 'Interview question parameters have an invalid format.' });
    }
    const question = await generateInterviewQuestion({ role, category, questionIndex });
    res.json({ success: true, question });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message, code: error.code });
    console.error('Interview question error:', error.code || error.name || 'interview_question_error');
    res.status(500).json({ error: 'Failed to generate question. Please try again.' });
  }
});

router.post('/evaluateInterviewAnswer', async (req, res) => {
  try {
    const { question, answer, role, category } = req.body || {};
    if (typeof answer !== 'string' || !answer.trim() || answer.length > 10000 || !optionalText(question, 4000) || !optionalText(role, 160) || !optionalText(category, 60)) {
      return res.status(400).json({ error: 'Candidate answer and interview details have an invalid format.' });
    }
    const evaluation = await evaluateInterviewAnswer({ question, answer, role, category });
    res.json({ success: true, evaluation });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message, code: error.code });
    console.error('Interview evaluation error:', error.code || error.name || 'interview_evaluation_error');
    res.status(500).json({ error: 'Failed to evaluate answer. Please try again.' });
  }
});

router.post('/improveBullet', async (req, res) => {
  try {
    const { bullet, targetRole } = req.body || {};
    if (typeof bullet !== 'string' || !bullet.trim() || bullet.length > 2000 || !optionalText(targetRole, 160)) {
      return res.status(400).json({ error: 'Bullet text and target role have an invalid format.' });
    }
    const result = await improveBullet({ bullet, targetRole });
    res.json({ success: true, result });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message, code: error.code });
    console.error('Bullet improvement error:', error.code || error.name || 'bullet_improvement_error');
    res.status(500).json({ error: 'Failed to improve bullet. Please try again.' });
  }
});

router.post('/generateSummary', async (req, res) => {
  try {
    const { skills, experienceLevel, domain, targetRole } = req.body || {};
    if (!stringList(skills, 80) || ![experienceLevel, domain, targetRole].every((value) => optionalText(value, 160))) {
      return res.status(400).json({ error: 'Summary parameters have an invalid format.' });
    }
    const summary = await generateSummary({ skills, experienceLevel, domain, targetRole });
    res.json({ success: true, summary });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message, code: error.code });
    console.error('Summary generation error:', error.code || error.name || 'summary_error');
    res.status(500).json({ error: 'Failed to generate summary. Please try again.' });
  }
});

module.exports = router;
