const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'namai-qa-'));
process.env.DATABASE_PATH = path.join(tempDirectory, 'test.sqlite');
process.env.GROQ_API_KEY = '';
process.env.NODE_ENV = 'development';
process.env.DATABASE_DRIVER = 'sqlite';
process.env.AI_MODE = 'local';

function makePdf(text) {
  const safeText = text.replace(/[()\\]/g, '\\$&');
  const stream = `BT /F1 12 Tf 72 720 Td (${safeText}) Tj ET`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];
  let document = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object) => {
    offsets.push(Buffer.byteLength(document, 'binary'));
    document += object;
  });
  const xrefOffset = Buffer.byteLength(document, 'binary');
  document += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => { document += `${String(offset).padStart(10, '0')} 00000 n \n`; });
  document += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  const pdf = Buffer.allocUnsafeSlow(Buffer.byteLength(document, 'binary'));
  pdf.write(document, 'binary');
  return pdf;
}

async function run() {
  const app = require('./server');
  const db = require('./db');
  const { extractTextFromPDF } = require('./services/pdfService');
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const email = `qa-${Date.now()}@example.test`;
  const password = 'SafeSyntheticPassword123!';
  const request = (route, { method = 'GET', body, cookie, headers = {} } = {}) => fetch(`${base}${route}`, {
    method,
    headers: { ...(body && !(body instanceof FormData) ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers },
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });
  const sessionCookie = (response) => response.headers.get('set-cookie')?.split(';', 1)[0];

  try {
    const syntheticPdf = makePdf('Synthetic Resume PDF');
    const parserResult = await require('pdf-parse')(new Uint8Array(syntheticPdf), { version: 'v2.0.550' });
    assert(parserResult.text.includes('Synthetic Resume PDF'), 'Raw parser accepts the generated PDF');

    const health = await request('/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual((await health.json()).auth, true);
    assert.strictEqual((await request('/auth/data')).status, 401, 'Workspace data is protected');
    assert.strictEqual((await request('/analyzeResume', { method: 'POST', body: { text: 'synthetic' } })).status, 401, 'Resume analysis is protected');

    const invalidRegistration = await request('/auth/register', { method: 'POST', body: { email: 'bad', fullName: 'Q', password: 'short' } });
    assert.strictEqual(invalidRegistration.status, 400);

    const signup = await request('/auth/register', { method: 'POST', body: { email, fullName: 'Synthetic Candidate', password } });
    assert.strictEqual(signup.status, 201);
    const firstCookie = sessionCookie(signup);
    assert(firstCookie, 'Signup creates an HTTP-only session cookie');
    const signupData = await signup.json();
    assert.strictEqual(signupData.user.email, email);

    const me = await request('/auth/me', { cookie: firstCookie });
    assert.strictEqual(me.status, 200);
    assert.strictEqual((await me.json()).user.fullName, 'Synthetic Candidate');

    const initialData = await request('/auth/data', { cookie: firstCookie });
    assert.strictEqual((await initialData.json()).state, null);
    const savedState = { activeTab: 'overview', analysis: { candidate_name: 'Synthetic Candidate' }, roadmapProgress: { 0: true } };
    assert.strictEqual((await request('/auth/data', { method: 'PUT', cookie: firstCookie, body: { state: savedState } })).status, 200);
    assert.deepStrictEqual((await (await request('/auth/data', { cookie: firstCookie })).json()).state, savedState);
    assert.strictEqual((await request('/auth/data', { method: 'PUT', cookie: firstCookie, body: { state: [] } })).status, 400);

    const conversationResponse = await request('/copilot/conversations', { method: 'POST', cookie: firstCookie, body: {} });
    assert.strictEqual(conversationResponse.status, 201);
    const qaConversation = (await conversationResponse.json()).conversation;

    const secondSignup = await request('/auth/register', { method: 'POST', body: { email: `other-${Date.now()}@example.test`, fullName: 'Second Candidate', password } });
    assert.strictEqual(secondSignup.status, 201);
    const secondCookie = sessionCookie(secondSignup);
    assert.strictEqual((await (await request('/auth/data', { cookie: secondCookie })).json()).state, null, 'Account data is isolated by user');
    assert.deepStrictEqual((await (await request('/copilot/conversations', { cookie: secondCookie })).json()).conversations, [], 'Conversation access is isolated by user');

    assert.strictEqual((await request('/auth/ai-consent', { method: 'PUT', cookie: firstCookie, body: { consented: true } })).status, 200);
    assert.strictEqual((await request('/auth/ai-consent', { method: 'PUT', cookie: firstCookie, body: { consented: 'yes' } })).status, 400);

    const badLogin = await request('/auth/login', { method: 'POST', body: { email, password: 'WrongSyntheticPassword1!' } });
    assert.strictEqual(badLogin.status, 401);
    const login = await request('/auth/login', { method: 'POST', body: { email: email.toUpperCase(), password } });
    assert.strictEqual(login.status, 200);
    const loginCookie = sessionCookie(login);
    assert.deepStrictEqual((await (await request('/auth/data', { cookie: loginCookie })).json()).state, savedState, 'Saved data survives logout and login');

    const localCopilot = await request('/chat', { method: 'POST', cookie: loginCookie, body: { message: 'Hello from local mode.' } });
    assert.strictEqual(localCopilot.status, 503, 'The API does not present a local template as a real AI response');
    assert.strictEqual((await request(`/copilot/conversations/${qaConversation.id}`, { method: 'DELETE', cookie: secondCookie })).status, 404, 'Users cannot delete another account conversation');
    assert.strictEqual((await request(`/copilot/conversations/${qaConversation.id}`, { method: 'DELETE', cookie: loginCookie })).status, 200, 'Conversation deletion is scoped and works');

    const resumeText = 'SYNTHETIC CANDIDATE\nFrontend developer with React and TypeScript skills.\nEDUCATION\nComputer Science';
    const analysisResponse = await request('/analyzeResume', { method: 'POST', cookie: loginCookie, body: { text: resumeText } });
    assert.strictEqual(analysisResponse.status, 200);
    const analysisData = (await analysisResponse.json()).analysis;
    assert.strictEqual(analysisData.analysis_mode, 'local_heuristic');
    assert(Number.isFinite(analysisData.resume_score));
    assert(analysisData.bullet_rewrites.every((item) => resumeText.includes(item.original)), 'Rewrites quote only submitted resume bullets');
    assert.strictEqual((await request('/analyzeResume', { method: 'POST', cookie: loginCookie, body: { text: 42 } })).status, 400);
    assert.strictEqual((await request('/analyzeResume', { method: 'POST', cookie: loginCookie, body: { text: 'x'.repeat(16001) } })).status, 413);

    assert((await extractTextFromPDF(syntheticPdf)).includes('Synthetic Resume PDF'), 'Synthetic PDF fixture is readable by the parser');
    const pdfForm = new FormData();
    pdfForm.append('resume', new Blob([syntheticPdf], { type: 'application/pdf' }), 'synthetic.pdf');
    const pdfResponse = await request('/uploadResume', { method: 'POST', cookie: loginCookie, body: pdfForm });
    const pdfResult = await pdfResponse.json();
    assert.strictEqual(pdfResponse.status, 200, `Text PDF upload and extraction work: ${pdfResult.error || ''}`);
    assert(pdfResult.text.includes('Synthetic Resume PDF'));

    const invalidFileForm = new FormData();
    invalidFileForm.append('resume', new Blob(['not a pdf'], { type: 'text/plain' }), 'not-a-pdf.txt');
    assert.strictEqual((await request('/uploadResume', { method: 'POST', cookie: loginCookie, body: invalidFileForm })).status, 400);

    const jobMatch = await request('/matchJobDescription', { method: 'POST', cookie: loginCookie, body: { resumeSkills: ['React'], jobDescription: 'React developer with TypeScript skills' } });
    assert.strictEqual(jobMatch.status, 200);
    const invalidMatch = await request('/matchJobDescription', { method: 'POST', cookie: loginCookie, body: { resumeSkills: 12, jobDescription: 'React developer' } });
    assert.strictEqual(invalidMatch.status, 400, 'Invalid input types return client errors');

    const logout = await request('/auth/logout', { method: 'POST', cookie: loginCookie });
    assert.strictEqual(logout.status, 200);
    assert.strictEqual((await request('/auth/me', { cookie: loginCookie })).status, 401);

    const deniedOrigin = await request('/health', { headers: { origin: 'https://untrusted.example' } });
    assert.strictEqual(deniedOrigin.headers.get('access-control-allow-origin'), null, 'Unlisted origins receive no CORS permission');

    console.log('✅ Integration QA passed: auth, session, account isolation, persistence, analysis, PDF, job matching, validation, and CORS.');
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    db.close();
    fs.rmSync(tempDirectory, { recursive: true, force: true });
  }
}

run().catch((error) => {
  console.error('❌ Integration QA failed:', error);
  process.exitCode = 1;
});
