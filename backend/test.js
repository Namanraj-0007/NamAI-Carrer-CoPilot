const assert = require('assert');
const { calculateRoleMatch, getAllRelevantMatches } = require('./services/jobMatcher');
const { analyzeResume } = require('./services/mockFallback');
const { chatResponse } = require('./services/groqService');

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
  assert(Array.isArray(analysis.bullet_rewrites) && analysis.bullet_rewrites.length > 0, 'Should have bullet_rewrites');
  assert(Array.isArray(analysis.career_suggestions) && analysis.career_suggestions.length > 0, 'Should have career_suggestions');
  assert(Array.isArray(analysis.roadmap) && analysis.roadmap.length > 0, 'Should have roadmap');
  assert(Array.isArray(analysis.jobMatches) && analysis.jobMatches.length > 0, 'Should have jobMatches');
  assert(analysis.ats_breakdown && typeof analysis.ats_breakdown.keyword_score === 'number', 'Should have ats_breakdown');
  assert(analysis.sections_detected && typeof analysis.sections_detected.experience === 'boolean', 'Should have sections_detected');
  assert(analysis.candidate_name, 'Should have candidate_name');
  assert(analysis.executive_summary, 'Should have executive_summary');
  console.log('✅ Test 2 Passed: Resume analysis returns complete schema with all required fields');
}

// Test 3: Chat response produces valid message
async function testChat() {
  const response = await chatResponse('How can I improve my resume?');
  assert(response && response.role === 'assistant', 'Response must have role assistant');
  assert(response.content && response.content.length > 20, 'Response must have non-empty content');
  console.log('✅ Test 3 Passed: Chat service generates assistant response');
  console.log('\n🎉 All backend tests passed successfully!');
}

testChat().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
