require('dotenv').config();
const assert = require('assert');
const crypto = require('crypto');
const dns = require('dns');
const mongoose = require('mongoose');
const { User, Session, Workspace, ResumeAnalysis, Conversation } = require('../models');

dns.setServers((process.env.MONGODB_DNS_SERVERS || '8.8.8.8,1.1.1.1').split(',').map((server) => server.trim()).filter(Boolean));
const base = `http://127.0.0.1:${process.env.PORT || 5001}/api`;
const email = `qa-${crypto.randomUUID()}@example.test`;
const password = `Synthetic-${crypto.randomBytes(8).toString('hex')}!`;

function makePdf(text) {
  const safe = text.replace(/[()\\]/g, '\\$&').replace(/\r?\n/g, ' ');
  // Keep fixture text inside the page. PDF.js skips glyphs beyond the media box.
  const lines = safe.match(/.{1,130}/g) || [''];
  const stream = 'BT /F1 4 Tf 20 770 Td 5 TL ' + lines.map(line => '(' + line + ') Tj T*').join(' ') + ' ET';
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];
  let document = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object) => { offsets.push(Buffer.byteLength(document, 'binary')); document += object; });
  const xref = Buffer.byteLength(document, 'binary');
  document += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => { document += `${String(offset).padStart(10, '0')} 00000 n \n`; });
  document += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const buffer = Buffer.allocUnsafeSlow(Buffer.byteLength(document, 'binary'));
  buffer.write(document, 'binary');
  return buffer;
}

async function main() {
  const request = (route, { method = 'GET', body, cookie, headers = {} } = {}) => fetch(`${base}${route}`, {
    method,
    headers: { origin: process.env.FRONTEND_URL || 'http://localhost:5173', ...(body && !(body instanceof FormData) ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers },
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });
  const getCookie = (response) => response.headers.get('set-cookie')?.split(';', 1)[0];
  let userId;
  let step = globalThis.qaStep = 'connect';
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 12000, connectTimeoutMS: 12000 });
    step = globalThis.qaStep = 'health';
    const health = await request('/health');
    assert.strictEqual(health.status, 200);
    const healthData = await health.json();
    assert.strictEqual(healthData.mode, 'groq');
    assert.strictEqual(healthData.aiConfigured, true);

    step = globalThis.qaStep = 'signup';
    const signup = await request('/auth/register', { method: 'POST', body: { fullName: 'QA Candidate', email, password } });
    assert.strictEqual(signup.status, 201);
    let cookie = getCookie(signup);
    let account = (await signup.json()).user;
    userId = account.id;

    step = globalThis.qaStep = 'consent';
    assert.strictEqual((await request('/auth/ai-consent', { method: 'PUT', cookie, body: { consented: true } })).status, 200);
    const resume = [
      'QA Candidate',
      'Frontend engineer with React, TypeScript, JavaScript, Node.js, REST APIs, accessibility, and testing experience.',
      'EXPERIENCE',
      'Built a synthetic issue tracking dashboard using React and TypeScript. Added keyboard navigation and component tests.',
      'PROJECTS',
      'Portfolio dashboard: React, TypeScript, Node.js, MongoDB. Implemented account access and resume analysis workflow.',
      'EDUCATION',
      'Bachelor of Science in Computer Science, Example University, 2024.',
    ].join('\n');
    step = globalThis.qaStep = 'pdf upload';
    const pdfForm = new FormData();
    pdfForm.append('resume', new Blob([makePdf(resume)], { type: 'application/pdf' }), 'synthetic-resume.pdf');
    const uploaded = await request('/uploadResume', { method: 'POST', cookie, body: pdfForm });
    const extracted = await uploaded.json();
    assert.strictEqual(uploaded.status, 200);
    assert(extracted.text.includes('QA Candidate'));

    step = globalThis.qaStep = 'Groq resume analysis';
    const analyzed = await request('/analyzeResume', { method: 'POST', cookie, body: { text: extracted.text } });
    const analysisPayload = await analyzed.json();
    if (analyzed.status !== 200) { const failure = new Error('AI resume analysis failed'); failure.code = `HTTP_${analyzed.status}_${analysisPayload.code || 'UNKNOWN'}`; throw failure; }
    const analysis = analysisPayload.analysis;
    assert.strictEqual(analyzed.status, 200);
    assert.strictEqual(analysis.analysis_mode, 'groq');
    assert(Array.isArray(analysis.skills) && analysis.skills.length > 0);

    step = globalThis.qaStep = 'Groq job match';
    const jobDescription = 'Frontend Engineer. Required: React, TypeScript, accessibility, component testing, REST APIs. Nice to have: Next.js and GraphQL.';
    const matched = await request('/matchJobDescription', { method: 'POST', cookie, body: { resumeSkills: analysis.skills, resumeText: extracted.text, jobDescription, jobTitle: 'Frontend Engineer', company: 'Synthetic Co' } });
    const matchData = await matched.json();
    if (matched.status !== 200) { const failure = new Error('Groq job matching failed'); failure.code = `HTTP_${matched.status}_${matchData.code || 'UNKNOWN'}`; throw failure; }
    assert(Number.isFinite(Number(matchData.match?.matchPercentage)), 'Job match response did not include a numeric estimate');

    step = globalThis.qaStep = 'Groq cover letter';
    const coverLetter = await request('/generateCoverLetter', { method: 'POST', cookie, body: { candidateName: 'QA Candidate', skills: analysis.skills, experienceLevel: analysis.experience_level, jobTitle: 'Frontend Engineer', company: 'Synthetic Co', jobDescription, tone: 'Professional' } });
    const letterResult = await coverLetter.json();
    assert.strictEqual(coverLetter.status, 200);
    assert(typeof letterResult.coverLetter === 'string' && letterResult.coverLetter.length > 80);

    step = globalThis.qaStep = 'Groq interview practice';
    const interview = await request('/generateInterviewQuestion', { method: 'POST', cookie, body: { role: 'Frontend Engineer', category: 'technical', questionIndex: 0 } });
    const interviewResult = await interview.json();
    if (interview.status !== 200) { const failure = new Error('Groq interview question failed'); failure.code = `HTTP_${interview.status}_${interviewResult.code || 'UNKNOWN'}`; throw failure; }
    assert(typeof interviewResult.question?.question === 'string' && interviewResult.question.question.length > 20, 'Interview question response did not contain question text');
    step = globalThis.qaStep = 'Groq interview evaluation';
    const evaluation = await request('/evaluateInterviewAnswer', { method: 'POST', cookie, body: { role: 'Frontend Engineer', category: 'technical', question: interviewResult.question.question, answer: 'In my synthetic dashboard project I used React and TypeScript, added keyboard navigation, and covered the interface with component tests.' } });
    const evaluationResult = await evaluation.json();
    if (evaluation.status !== 200) { const failure = new Error('Groq interview evaluation failed'); failure.code = `HTTP_${evaluation.status}_${evaluationResult.code || 'UNKNOWN'}`; throw failure; }
    assert(Number.isFinite(Number(evaluationResult.evaluation?.overallScore)));

    step = globalThis.qaStep = 'Groq resume tools';
    const bullet = await request('/improveBullet', { method: 'POST', cookie, body: { targetRole: 'Frontend Engineer', bullet: 'Built a dashboard in React and TypeScript with keyboard navigation and component tests.' } });
    const bulletResult = await bullet.json();
    assert.strictEqual(bullet.status, 200);
    assert(typeof bulletResult.result?.improved === 'string' && bulletResult.result.improved.length > 20);
    assert(!/\b\d+(?:\.\d+)?%/.test(bulletResult.result.improved), 'Bullet rewrite must not invent a percentage');
    const summary = await request('/generateSummary', { method: 'POST', cookie, body: { targetRole: 'Frontend Engineer', experienceLevel: analysis.experience_level, domain: analysis.domain, skills: analysis.skills } });
    const summaryResult = await summary.json();
    assert.strictEqual(summary.status, 200);
    assert(typeof summaryResult.summary === 'string' && summaryResult.summary.length > 30);

    step = globalThis.qaStep = 'create conversation';
    const conversationResponse = await request('/copilot/conversations', { method: 'POST', cookie, body: {} });
    assert.strictEqual(conversationResponse.status, 201);
    const conversationId = (await conversationResponse.json()).conversation.id;
    const ask = async (message) => request('/chat', { method: 'POST', cookie, body: { message, conversationId, jobTitle: 'Frontend Engineer', jobDescription } });
    step = globalThis.qaStep = 'Copilot first turn';
    const firstAnswer = await ask('Which part of my project experience best fits this role, and what evidence should I add?');
    const first = await firstAnswer.json();
    assert.strictEqual(firstAnswer.status, 200);
    assert.strictEqual(first.source, 'groq');
    assert(first.content.length > 40);
    step = globalThis.qaStep = 'Copilot follow-up';
    const followUp = await ask('Give me a two-week plan to improve the weakest relevant area.');
    const follow = await followUp.json();
    assert.strictEqual(followUp.status, 200);
    assert.strictEqual(follow.source, 'groq');

    step = globalThis.qaStep = 'Mongo persistence';
    const persistedWorkspace = await (await request('/auth/data', { cookie })).json();
    assert(persistedWorkspace.state.analysis?.analysis_mode === 'groq');
    const savedAnalyses = await (await request('/resumeAnalyses', { cookie })).json();
    assert(savedAnalyses.analyses.length >= 1);
    let savedConversations = await (await request('/copilot/conversations', { cookie })).json();
    const saved = savedConversations.conversations.find((item) => item.id === conversationId);
    assert.strictEqual(saved.messages.length, 4, 'Both user/assistant turns are stored in MongoDB');

    step = globalThis.qaStep = 'invalid input';
    assert.strictEqual((await request('/chat', { method: 'POST', cookie, body: { message: '' } })).status, 400);
    assert.strictEqual((await request('/analyzeResume', { method: 'POST', cookie, body: { text: 42 } })).status, 400);
    step = globalThis.qaStep = 'logout';
    assert.strictEqual((await request('/auth/logout', { method: 'POST', cookie })).status, 200);

    step = globalThis.qaStep = 'login';
    const login = await request('/auth/login', { method: 'POST', body: { email, password } });
    assert.strictEqual(login.status, 200);
    cookie = getCookie(login);
    account = (await login.json()).user;
    assert.strictEqual(account.id, userId);
    step = globalThis.qaStep = 'post-login persistence';
    const afterLogin = await (await request('/auth/data', { cookie })).json();
    assert(afterLogin.state.analysis?.analysis_mode === 'groq', 'Workspace survives logout and login');
    savedConversations = await (await request('/copilot/conversations', { cookie })).json();
    assert(savedConversations.conversations.some((item) => item.id === conversationId && item.messages.length === 4), 'Conversation survives logout and login');
    assert.strictEqual((await request('/auth/logout', { method: 'POST', cookie })).status, 200);

    console.log('Real service E2E passed: signup/login, synthetic PDF extraction, Groq resume analysis, job match, cover letter, interview question/evaluation, bullet rewrite, summary, two resume-aware Copilot turns, Mongo persistence, invalid-input checks, reload-equivalent read, logout, and login restore.');
  } finally {
    if (userId) {
      await Promise.all([
        Session.deleteMany({ user_id: userId }),
        Workspace.deleteOne({ _id: userId }),
        ResumeAnalysis.deleteMany({ user_id: userId }),
        Conversation.deleteMany({ user_id: userId }),
        User.deleteOne({ _id: userId }),
      ]);
    }
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(`Real service E2E failed at ${globalThis.qaStep || 'unknown step'}: ${error.code || error.name || 'assertion_failed'}. Sensitive response details were withheld.`);
  process.exitCode = 1;
});
