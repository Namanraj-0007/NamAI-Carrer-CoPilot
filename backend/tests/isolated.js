const {randomBytes,randomUUID} = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(),'namai-security-'));
const origin = 'http://127.0.0.1:5188';
Object.assign(process.env,{
  NODE_ENV:'test', DATABASE_DRIVER:'sqlite',DATABASE_PATH:path.join(dir,'isolated.sqlite'),
  MONGODB_URI:'', AUTH_PEPPER:randomBytes(32).toString('hex'), GROQ_API_KEY:randomUUID(),
  FRONTEND_URL:origin, AUTH_LIMIT:'100', AUTH_ATTEMPTS:'3', SESSION_MAX:'2',
  SESSION_IDLE_SECONDS:'600',SESSION_SECONDS:'3600',AI_LIMIT:'40', AI_DAILY_LIMIT:'50'
});
const calls = [];
const fake = class {
  chat = {completions:{create:async params=>{
    calls.push(params);
    const content = params.response_format ? JSON.stringify({
      candidate_name:'QA Candidate', domain:'Engineering', skills:['React'],missing_skills:['SQL'],
      sections_detected:{skills:true},roadmap:['Review SQL'],recommended_roles:['Developer'],
      executive_summary:'Built a React dashboard.'
    }) : '<b>Review React projects</b>';
    return {choices:[{message:{content}}]};
  }}};
};
require.cache[require.resolve('openai')] = {loaded:true,exports:fake};
const app = require('../server');
const db = require('../db');
async function run(test) {
  await db.connect();
  const server = app.listen(5188,'127.0.0.1');
  await require('node:events').once(server,'listening');
  try { await test({db,origin,calls}); }
  finally {
    await new Promise(resolve=>server.close(resolve));
    await db.close();
    fs.rmSync(dir,{recursive:true,force:true});
  }
}
module.exports = run;
