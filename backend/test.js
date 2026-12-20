process.env.GROQ_API_KEY = '';
process.env.AI_MODE = 'local';
const assert = require('assert');
const { calculateRoleMatch, getAllRelevantMatches } = require('./services/jobMatcher');
const { analyzeResume } = require('./services/mockFallback');
assert.strictEqual(analyzeResume('Skills: React TypeScript').domain, 'Frontend Development');
assert(Number.isFinite(analyzeResume('Education: Computer Science').resume_score));
const { 
  chatResponse,
  matchJobDescription,
  generateCoverLetter,
  generateInterviewQuestion,
  evaluateInterviewAnswer,
  improveBullet,
  generateSummary,
  normalizeAIError
} = require('./services/groqService');

console.log('🧪 Running backend test suite...');

// Test 1: Job matcher returns matches with correct structure
{
  const skills = ['react', 'javascript', 'html', 'css', 'tailwind', 'responsive'];
  const matches = getAllRelevantMatches(skills, 'Frontend Development');
  assert(Array.isArray(matches), 'Matches should be an array');
  assert(matches.length > 0, 'Should find at least one match for frontend skills');
  assert(matches[0].name, 'Match must contain name');
  assert(matches[0].role, 'Match must contain role');
  assert(typeof matches[0].match === 'number', 'Match must contain numeric score');
  assert(matches[0].match >= 50, `Match score should be >= 50, got ${matches[0].match}`);
  console.log('✅ Test 1 Passed: Job matcher calculates overlap and attaches role/name');
}

// Test 2: Resume analysis fallback returns all required fields
{
  const resumeText = 'Experienced Frontend Engineer with 4 years building responsive web apps using React, JavaScript, CSS, and Node.js.';
  const analysis = analyzeResume(resumeText);
  assert.strictEqual(analysis.domain, 'Frontend Development', 'Domain should be Frontend Development');
  assert(Array.isArray(analysis.skills) && analysis.skills.length > 0, 'Should extract skills');
  assert(typeof analysis.resume_score === 'number', 'Should have a resume score');
  assert(['Entry', 'Mid', 'Senior'].includes(analysis.experience_level), 'Should have valid experience level');
  assert(Array.isArray(analysis.recommended_roles) && analysis.recommended_roles.length > 0, 'Should have recommended roles');
  assert(Array.isArray(analysis.strengths) && analysis.strengths.length > 0, 'Should have strengths');
  assert(Array.isArray(analysis.weaknesses) && analysis.weaknesses.length > 0, 'Should have weaknesses');
  assert(Array.isArray(analysis.missing_skills) && analysis.missing_skills.length > 0, 'Should have missing skills');
  assert(Array.isArray(analysis.ats_tips) && analysis.ats_tips.length > 0, 'Should have ats_tips');
  assert(Array.isArray(analysis.bullet_rewrites), 'Should have bullet_rewrites array');
  assert(Array.isArray(analysis.career_suggestions) && analysis.career_suggestions.length > 0, 'Should have career_suggestions');
  assert(Array.isArray(analysis.roadmap) && analysis.roadmap.length > 0, 'Should have roadmap');
  assert.strictEqual(analysis.analysis_mode, 'local_heuristic', 'Fallback analysis must be identified as local heuristic output');
  assert(analysis.bullet_rewrites.every((item) => resumeText.includes(item.original)), 'Rewrites must quote only bullets present in the resume');
  assert(Array.isArray(analysis.jobMatches) && analysis.jobMatches.length > 0, 'Should have jobMatches');
  assert(analysis.ats_breakdown && typeof analysis.ats_breakdown.keyword_score === 'number', 'Should have ats_breakdown');
  assert(analysis.sections_detected && typeof analysis.sections_detected.experience === 'boolean', 'Should have sections_detected');
  assert(analysis.candidate_name, 'Should have candidate_name');
  assert(analysis.executive_summary, 'Should have executive_summary');
  console.log('✅ Test 2 Passed: Resume analysis returns complete schema with all required fields');
}

// Test 3: Chat response produces valid message
async function runAllTests() {
  const response = await chatResponse('How can I improve my resume?');
  assert(response && response.role === 'assistant', 'Response must have role assistant');
  assert(response.content && response.content.length > 20, 'Response must have non-empty content');
  console.log('✅ Test 3 Passed: Chat service generates assistant response');

  // Test 4: Job Description Matcher
  const jdMatch = await matchJobDescription(
    ['react', 'typescript', 'tailwind'],
    'Frontend developer with React and TypeScript',
    'We need a Senior React Developer proficient in React, TypeScript, and Docker',
    'Senior React Developer',
    'Acme Corp'
  );
  assert(typeof jdMatch.matchPercentage === 'number', 'Match percentage must be a number');
  assert(Array.isArray(jdMatch.matchingSkills), 'Matching skills must be array');
  assert(Array.isArray(jdMatch.missingSkills), 'Missing skills must be array');
  console.log('✅ Test 4 Passed: Job Description Matcher calculates skill overlap and gaps');

  // Test 5: Cover letter generation
  const coverLetter = await generateCoverLetter({
    candidateName: 'Jane Doe',
    skills: ['React', 'Node.js', 'PostgreSQL'],
    jobTitle: 'Full Stack Engineer',
    company: 'Stripe'
  });
  assert(typeof coverLetter === 'string' && coverLetter.includes('Stripe'), 'Cover letter must mention company');
  assert(coverLetter.includes('[Add a relevant project') && !coverLetter.includes('track record of building reliable'), 'Fallback cover letter must use evidence placeholders instead of invented claims');
  console.log('✅ Test 5 Passed: AI Cover Letter generated successfully');

  // Test 6: Interview simulator question & evaluation
  const question = await generateInterviewQuestion({
    role: 'Frontend Developer',
    category: 'technical',
    questionIndex: 0
  });
  assert(question && question.question, 'Must generate interview question');
  
  const evalResult = await evaluateInterviewAnswer({
    question: question.question,
    answer: 'In React, the virtual DOM compares previous and new state tree differences using the diffing algorithm with keys to prevent re-renders.',
    role: 'Frontend Developer',
    category: 'technical'
  });
  assert(evalResult && typeof evalResult.overallScore === 'number', 'Evaluation must have numeric overallScore');
  assert(evalResult.metrics && evalResult.metrics.technicalCorrectness, 'Evaluation must have metric breakdown');
  console.log('✅ Test 6 Passed: Interview Question & Answer evaluation operational');

  // Test 7: Bullet point improvement
  const bulletResult = await improveBullet({
    bullet: 'built frontend features for the website',
    targetRole: 'Frontend Developer'
  });
  assert(bulletResult && bulletResult.improved, 'Must return improved bullet');
  console.log('✅ Test 7 Passed: Bullet point improvement returned STAR format suggestion');

  // Test 8: Summary generator
  const summaryResult = await generateSummary({
    skills: ['React', 'TypeScript', 'Node.js'],
    experienceLevel: 'Senior',
    targetRole: 'Senior Full Stack Engineer'
  });
  assert(typeof summaryResult === 'string' && summaryResult.length > 20, 'Summary must be non-empty string');
  console.log('✅ Test 8 Passed: Resume summary generated');

  const authError = normalizeAIError({ status: 401, message: 'unauthorized' });
  assert.strictEqual(authError.status, 503, 'Invalid Groq credentials are surfaced as a configuration error');
  const rateLimitError = normalizeAIError({ status: 429, message: 'limited' });
  assert.strictEqual(rateLimitError.status, 429, 'Rate limiting remains retryable');
  const timeoutError = normalizeAIError({ name: 'TimeoutError', message: 'request timeout' });
  assert.strictEqual(timeoutError.status, 504, 'Timeouts are exposed clearly');
  console.log('✅ Test 9 Passed: Groq auth, rate-limit, and timeout error mapping');
  console.log('\n🎉 All 9 backend tests passed successfully!');
}

runAllTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
