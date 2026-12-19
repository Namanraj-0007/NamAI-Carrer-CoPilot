require('dotenv').config();
const crypto = require('crypto');
const db = require('../db');
const { Workspace } = require('../models');
const { verifyGroqConnectivity } = require('../services/groqService');

async function main() {
  const testId = `connection-check-${crypto.randomUUID()}`;
  try {
    await db.connect();
    await db.saveWorkspace(testId, { qa: 'synthetic-connection-check' });
    const stored = await db.getWorkspace(testId);
    if (stored?.state?.qa !== 'synthetic-connection-check') throw new Error('MongoDB read/write verification failed.');
    console.log('MongoDB Atlas: connected; synthetic write/read succeeded.');

    const groq = await verifyGroqConnectivity();
    console.log(`Groq API: connected; ${groq.modelCount} models listed; both configured models returned responses.`);
    for (const result of groq.verified) console.log(`Groq model verified: ${result.model}`);
  } finally {
    if (process.env.DATABASE_DRIVER !== 'sqlite') await Workspace.deleteOne({ _id: testId }).catch(() => {});
    await db.close();
  }
}

main().catch((error) => {
  const code = error.code || error.name || 'connection_error';
  const status = error.status ? ` (${error.status})` : '';
  console.error(`Connection verification failed: ${code}${status}. Details were withheld to protect credentials.`);
  process.exitCode = 1;
});
