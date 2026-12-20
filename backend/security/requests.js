const express = require('express');
const schemas = {
  '/auth/register':'email password fullName', '/auth/login':'email password',
  '/auth/change-password':'currentPassword newPassword','/auth/account':'password',
  '/auth/ai-consent':'consented','/auth/data':'state','/auth/logout':'','/auth/logout-all':'',
  '/copilot/conversations':'messages','/chat':'message conversationId resumeAnalysis jobTitle jobDescription',
  '/analyzeresume':'text','/matchjobdescription':'resumeSkills resumeText jobDescription jobTitle company',
  '/generatecoverletter':'candidateName skills experienceLevel jobTitle company jobDescription tone',
  '/generateinterviewquestion':'role category questionIndex','/evaluateinterviewanswer':'question answer role category',
  '/improvebullet':'bullet targetRole','/generatesummary':'skills experienceLevel domain targetRole'
};
const workspace = new Set('analysis jobMatches activeTab savedJobMatches coverLetters interviewHistory copilotMessages applications roadmapProgress resumeBuilderData savedResumes userProfile'.split(' '));
const invalid = (value,depth=0) => depth>20 || (value && typeof value==='object' &&
  Object.keys(value).some(k=> /[.$\0]/.test(k) || ['__proto__','constructor','prototype'].includes(k) || invalid(value[k],depth+1)));
const small = express.json({limit:'10kb',inflate:false});
const ai = express.json({limit:'128kb',inflate:false});
const data = express.json({limit:'1mb',inflate:false});
module.exports = (req,res,next) => {
  const path = req.path.toLowerCase().replace(/\/$/,'');
  const bad = () => res.status(400).json({error:'Invalid or unexpected request fields.'});
  if (Object.keys(req.query).some(k=>path!=='/jobmatches' || !['domain','skills'].includes(k) || typeof req.query[k]!=='string')) return bad();
  if (['GET','HEAD','OPTIONS'].includes(req.method)) return next();
  if (path==='/uploadresume') {
    if (!req.is('multipart/form-data')) return res.status(415).json({error:'Send a multipart PDF upload.'});
    return next();
  }
  if (!Object.hasOwn(schemas,path) && !path.startsWith('/auth/sessions/') && !path.startsWith('/copilot/conversations/')) return next();
  const hasBody = !!req.headers['transfer-encoding'] || Number(req.get('content-length'))>0;
  if (hasBody && !req.is('application/json')) return res.status(415).json({error:'Use application/json.'});
  const parse = path==='/auth/data' ? data : path.startsWith('/auth/') ? small : ai;
  parse(req,res,error=>{
    if (error) return next(error);
    const body = req.body || {};
    const allowed = (schemas[path] || '').split(' ');
    if (Array.isArray(body) || invalid(body) || Object.keys(body).some(k=>!allowed.includes(k))) return bad();
    if (body.state && Object.keys(body.state).some(k=>!workspace.has(k))) return bad();
    next();
  });
};
