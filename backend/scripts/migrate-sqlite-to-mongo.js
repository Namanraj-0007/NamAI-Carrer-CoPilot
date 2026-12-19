require('dotenv').config();
const path = require('path');
const dns = require('dns');
const Database = require('better-sqlite3');
const mongoose = require('mongoose');
const { User, Session, Workspace, ResumeAnalysis, Conversation } = require('../models');

function readOptionalRows(sqlite, table, query) {
  try { return sqlite.prepare(query).all(); }
  catch (error) { if (error.code === 'SQLITE_ERROR' && error.message.includes(`no such table: ${table}`)) return []; throw error; }
}

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');
  const databasePath = process.env.DATABASE_PATH
    ? (path.isAbsolute(process.env.DATABASE_PATH) ? process.env.DATABASE_PATH : path.resolve(__dirname, '..', process.env.DATABASE_PATH))
    : path.join(__dirname, '..', 'data', 'namai.sqlite');
  const sqlite = new Database(databasePath, { readonly: true, fileMustExist: true });
  try {
    const users = sqlite.prepare('SELECT id,email,full_name,password_hash,ai_consent,created_at FROM users').all();
    const sessions = sqlite.prepare('SELECT token_hash,user_id,expires_at FROM sessions').all();
    const workspaces = sqlite.prepare('SELECT user_id,state_json,updated_at FROM user_data').all();
    const analyses = readOptionalRows(sqlite, 'resume_analyses', 'SELECT user_id,resume_hash,analysis_json,created_at FROM resume_analyses');
    const conversations = readOptionalRows(sqlite, 'conversations', 'SELECT id,user_id,title,messages_json,created_at,updated_at FROM conversations');
    dns.setServers((process.env.MONGODB_DNS_SERVERS || '8.8.8.8,1.1.1.1').split(',').map((server) => server.trim()).filter(Boolean));
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 12000, connectTimeoutMS: 12000, maxPoolSize: 10 });
    const bulk = async (model, operations) => operations.length ? model.bulkWrite(operations, { ordered: false }) : null;
    await bulk(User, users.map((row) => ({ updateOne: { filter: { _id: row.id }, update: { $set: { email: row.email.toLowerCase(), full_name: row.full_name, password_hash: row.password_hash, ai_consent: Boolean(row.ai_consent), created_at: row.created_at } }, upsert: true } })));
    await bulk(Session, sessions.map((row) => ({ updateOne: { filter: { _id: row.token_hash }, update: { $set: { user_id: row.user_id, expires_at: row.expires_at } }, upsert: true } })));
    await bulk(Workspace, workspaces.map((row) => ({ updateOne: { filter: { _id: row.user_id }, update: { $set: { state_json: JSON.parse(row.state_json), updated_at: row.updated_at } }, upsert: true } })));
    await bulk(ResumeAnalysis, analyses.map((row) => ({ updateOne: { filter: { user_id: row.user_id, resume_hash: row.resume_hash }, update: { $set: { analysis: JSON.parse(row.analysis_json), created_at: row.created_at } }, upsert: true } })));
    await bulk(Conversation, conversations.map((row) => ({ updateOne: { filter: { _id: row.id }, update: { $set: { user_id: row.user_id, title: row.title, messages: JSON.parse(row.messages_json), created_at: row.created_at, updated_at: row.updated_at } }, upsert: true } })));
    console.log(`SQLite migration completed: ${users.length} accounts, ${sessions.length} sessions, ${workspaces.length} workspaces, ${analyses.length} analyses, ${conversations.length} conversations copied. The original SQLite file was preserved.`);
  } finally {
    sqlite.close();
    await mongoose.disconnect().catch(() => {});
  }
}

main().catch((error) => {
  console.error(`SQLite migration failed: ${error.code || error.name || 'migration_error'}. Details were withheld to protect credentials.`);
  process.exitCode = 1;
});
