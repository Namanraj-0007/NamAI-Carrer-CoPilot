// Local production verification using the configured MongoDB and Groq services.
const assert = require('node:assert/strict');
process.env.NODE_ENV = 'production';
// Use only with the deployment pepper configured, never generate a replacement here.
process.env.PORT = '5089';
process.env.FRONTEND_URL = 'http://localhost:5089';
const app = require('../server');
const db = require('../db');
const { execFile } = require('node:child_process');
const run = require('node:util').promisify(execFile);

async function smoke() {
  await db.connect();
  const server = app.listen(5089, '127.0.0.1');
  try {
    for (const [route, status, type] of [
      ['/',200,'text/html'], ['/dashboard',200,'text/html'], ['/api/health',200,'application/json'],
      ['/api/unknown',404,'application/json'], ['/assets/missing.js',404,'text/plain']
    ]) {
      const response = await fetch(process.env.FRONTEND_URL + route);
      assert.equal(response.status, status);
      assert(response.headers.get('content-type').startsWith(type));
      if (status === 200 && type === 'text/html') assert((await response.text()).includes('id="root"'));
      console.log(route, status, type);
    }
    if (process.argv.includes('--live')) {
      const result = await run(process.execPath, [require.resolve('./real-e2e')]);
      console.log(result.stdout);
    }
    if (process.argv.includes('--browser')) await require('./browser-check')();
  } finally {
    server.close();
    await db.close();
  }
}
smoke().catch(error => {
  console.error('Smoke failed', error.name, error.code, error.stderr?.match(/Real service E2E failed at [^.]+/)?.[0]);
  process.exitCode = 1;
});
