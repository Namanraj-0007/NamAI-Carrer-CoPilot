const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const dns = require('dns');
const { User, Session, Workspace, ResumeAnalysis, Conversation } = require('./models');

const useSqlite = process.env.DATABASE_DRIVER === 'sqlite';
let sqlite;

function openSqlite() {
  if (sqlite) return sqlite;
  let Database;
  try { Database = require('better-sqlite3'); }
  catch { throw new Error('SQLite mode requires the optional better-sqlite3 package.'); }
  const dataDirectory = path.join(__dirname, 'data');
  fs.mkdirSync(dataDirectory, { recursive: true });
  const configuredPath = process.env.DATABASE_PATH;
  const databasePath = configuredPath
    ? (path.isAbsolute(configuredPath) ? configuredPath : path.resolve(__dirname, configuredPath))
    : path.join(dataDirectory, 'namai.sqlite');
  sqlite = new Database(databasePath);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, full_name TEXT NOT NULL, password_hash TEXT NOT NULL, ai_consent INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);
    CREATE TABLE IF NOT EXISTS user_data (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, state_json TEXT NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS resume_analyses (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, resume_hash TEXT NOT NULL, analysis_json TEXT NOT NULL, created_at INTEGER NOT NULL, UNIQUE(user_id, resume_hash));
    CREATE TABLE IF NOT EXISTS conversations (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL, messages_json TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
  `);
  return sqlite;
}

function normalizeUser(user) {
  if (!user) return null;
  if (typeof user.toObject === 'function') user = user.toObject();
  return { id: user._id || user.id, email: user.email, full_name: user.full_name, password_hash: user.password_hash, ai_consent: Boolean(user.ai_consent), created_at: user.created_at };
}

async function connect() {
  if (useSqlite) { openSqlite(); return { mode: 'sqlite' }; }
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not configured.');
  if (mongoose.connection.readyState === 1) return { mode: 'mongodb' };
  const options = { serverSelectionTimeoutMS: 12000, connectTimeoutMS: 12000, maxPoolSize: 10, autoIndex: true };
  try {
    await mongoose.connect(uri, options);
  } catch (error) {
    if (!uri.startsWith('mongodb+srv://') || !['ECONNREFUSED', 'ETIMEOUT', 'ENOTFOUND'].includes(error.code)) throw error;
    const servers = (process.env.MONGODB_DNS_SERVERS || '8.8.8.8,1.1.1.1').split(',').map((server) => server.trim()).filter(Boolean);
    dns.setServers(servers);
    await mongoose.connect(uri, options);
  }
  return { mode: 'mongodb' };
}

async function close() {
  if (useSqlite) { if (sqlite) sqlite.close(); sqlite = null; return; }
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}

async function createUser(user) {
  if (useSqlite) {
    openSqlite().prepare('INSERT INTO users (id,email,full_name,password_hash,created_at) VALUES (@id,@email,@full_name,@password_hash,@created_at)').run(user);
    return user;
  }
  const saved = await User.create({ _id: user.id, email: user.email, full_name: user.full_name, password_hash: user.password_hash, created_at: user.created_at, ai_consent: false });
  return normalizeUser(saved);
}

async function findUserByEmail(email) {
  if (useSqlite) return openSqlite().prepare('SELECT * FROM users WHERE email = ?').get(email) || null;
  return normalizeUser(await User.findOne({ email }).select('+password_hash').lean());
}

async function findUserById(id) {
  if (useSqlite) return openSqlite().prepare('SELECT id,email,full_name,ai_consent,created_at FROM users WHERE id = ?').get(id) || null;
  return normalizeUser(await User.findById(id).lean());
}

async function createSession(session) {
  if (useSqlite) openSqlite().prepare('INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)').run(session.tokenHash, session.userId, session.expiresAt);
  else await Session.create({ _id: session.tokenHash, user_id: session.userId, expires_at: session.expiresAt });
}

async function findSession(tokenHash, now) {
  if (useSqlite) {
    const row = openSqlite().prepare('SELECT users.id,users.email,users.full_name,users.ai_consent,sessions.expires_at FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.token_hash=? AND sessions.expires_at>?').get(tokenHash, now);
    openSqlite().prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
    return row || null;
  }
  await Session.deleteMany({ expires_at: { $lte: now } });
  const session = await Session.findOne({ _id: tokenHash, expires_at: { $gt: now } }).lean();
  if (!session) return null;
  const user = await User.findById(session.user_id).lean();
  return user ? { id: user._id, email: user.email, full_name: user.full_name, ai_consent: user.ai_consent, expires_at: session.expires_at } : null;
}

async function deleteSession(tokenHash) {
  if (useSqlite) openSqlite().prepare('DELETE FROM sessions WHERE token_hash=?').run(tokenHash);
  else await Session.deleteOne({ _id: tokenHash });
}

async function setAiConsent(id, consented) {
  if (useSqlite) openSqlite().prepare('UPDATE users SET ai_consent=? WHERE id=?').run(consented ? 1 : 0, id);
  else await User.updateOne({ _id: id }, { $set: { ai_consent: consented } });
}

async function getWorkspace(userId) {
  if (useSqlite) {
    const row = openSqlite().prepare('SELECT state_json,updated_at FROM user_data WHERE user_id=?').get(userId);
    return row ? { state: JSON.parse(row.state_json), updatedAt: row.updated_at } : null;
  }
  const record = await Workspace.findById(userId).lean();
  return record ? { state: record.state_json, updatedAt: record.updated_at } : null;
}

async function saveWorkspace(userId, state, updatedAt = Date.now()) {
  if (useSqlite) openSqlite().prepare(`INSERT INTO user_data (user_id,state_json,updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET state_json=excluded.state_json,updated_at=excluded.updated_at`).run(userId, JSON.stringify(state), updatedAt);
  else await Workspace.updateOne({ _id: userId }, { $set: { state_json: state, updated_at: updatedAt } }, { upsert: true });
  return updatedAt;
}

async function getCachedAnalysis(userId, resumeHash) {
  if (useSqlite) {
    const row = openSqlite().prepare('SELECT analysis_json FROM resume_analyses WHERE user_id=? AND resume_hash=?').get(userId, resumeHash);
    return row ? JSON.parse(row.analysis_json) : null;
  }
  const row = await ResumeAnalysis.findOne({ user_id: userId, resume_hash: resumeHash }).lean();
  return row?.analysis || null;
}

async function saveAnalysis(userId, resumeHash, analysis) {
  const createdAt = Date.now();
  if (useSqlite) {
    openSqlite().prepare(`INSERT INTO resume_analyses (id,user_id,resume_hash,analysis_json,created_at) VALUES (?,?,?,?,?) ON CONFLICT(user_id,resume_hash) DO UPDATE SET analysis_json=excluded.analysis_json,created_at=excluded.created_at`).run(require('crypto').randomUUID(), userId, resumeHash, JSON.stringify(analysis), createdAt);
  } else await ResumeAnalysis.updateOne({ user_id: userId, resume_hash: resumeHash }, { $set: { analysis, created_at: createdAt } }, { upsert: true });
}

async function listAnalyses(userId, limit = 20) {
  if (useSqlite) return openSqlite().prepare('SELECT id,analysis_json,created_at FROM resume_analyses WHERE user_id=? ORDER BY created_at DESC LIMIT ?').all(userId, limit).map((row) => ({ id: row.id, analysis: JSON.parse(row.analysis_json), createdAt: row.created_at }));
  return ResumeAnalysis.find({ user_id: userId }).sort({ created_at: -1 }).limit(limit).lean().then((rows) => rows.map((row) => ({ id: String(row._id), analysis: row.analysis, createdAt: row.created_at })));
}

async function createConversation(userId, messages = []) {
  const now = Date.now();
  if (useSqlite) {
    const row = { id: require('crypto').randomUUID(), user_id: userId, title: 'New conversation', messages_json: JSON.stringify(messages), created_at: now, updated_at: now };
    openSqlite().prepare('INSERT INTO conversations VALUES (@id,@user_id,@title,@messages_json,@created_at,@updated_at)').run(row);
    return { id: row.id, title: row.title, messages, createdAt: now, updatedAt: now };
  }
  const row = await Conversation.create({ user_id: userId, title: 'New conversation', messages, created_at: now, updated_at: now });
  return { id: String(row._id), title: row.title, messages: row.messages, createdAt: row.created_at, updatedAt: row.updated_at };
}

function normalizeConversation(row) {
  if (!row) return null;
  return { id: String(row._id || row.id), title: row.title, messages: row.messages || (row.messages_json ? JSON.parse(row.messages_json) : []), createdAt: row.created_at, updatedAt: row.updated_at };
}

async function listConversations(userId) {
  if (useSqlite) return openSqlite().prepare('SELECT * FROM conversations WHERE user_id=? ORDER BY updated_at DESC LIMIT 100').all(userId).map(normalizeConversation);
  return Conversation.find({ user_id: userId }).sort({ updated_at: -1 }).limit(100).lean().then((rows) => rows.map(normalizeConversation));
}

async function getConversation(userId, id) {
  if (useSqlite) return normalizeConversation(openSqlite().prepare('SELECT * FROM conversations WHERE user_id=? AND id=?').get(userId, id));
  return normalizeConversation(await Conversation.findOne({ user_id: userId, _id: id }).lean());
}

async function appendConversationMessages(userId, id, messages) {
  const now = Date.now();
  const title = String(messages.find((message) => message.role === 'user')?.content || 'New conversation').slice(0, 80);
  if (useSqlite) {
    const existing = await getConversation(userId, id);
    if (!existing) return null;
    const merged = [...existing.messages, ...messages].slice(-300);
    openSqlite().prepare('UPDATE conversations SET title=CASE WHEN title=? THEN ? ELSE title END,messages_json=?,updated_at=? WHERE user_id=? AND id=?').run('New conversation', title, JSON.stringify(merged), now, userId, id);
    return getConversation(userId, id);
  }
  const current = await Conversation.findOne({ user_id: userId, _id: id });
  if (!current) return null;
  current.messages.push(...messages);
  current.messages = current.messages.slice(-300);
  if (current.title === 'New conversation') current.title = title;
  current.updated_at = now;
  await current.save();
  return normalizeConversation(current);
}

async function deleteConversation(userId, id) {
  if (useSqlite) return openSqlite().prepare('DELETE FROM conversations WHERE user_id=? AND id=?').run(userId, id).changes > 0;
  return (await Conversation.deleteOne({ user_id: userId, _id: id })).deletedCount > 0;
}

async function deleteAccount(id) {
  if (useSqlite) {
    const db = openSqlite();
    return db.transaction(() => {
      db.prepare('DELETE FROM resume_analyses WHERE user_id = ?').run(id);
      db.prepare('DELETE FROM conversations WHERE user_id = ?').run(id);
      db.prepare('DELETE FROM users WHERE id = ?').run(id);
    })();
  }
  await mongoose.connection.transaction(async session => {
    for (const model of [Session, ResumeAnalysis, Conversation]) await model.deleteMany({ user_id: id }, { session });
    await Workspace.deleteOne({ _id: id }, { session });
    await User.deleteOne({ _id: id }, { session });
  });
}

async function ready() {
  try {
    if (useSqlite) return !!sqlite?.open && sqlite.prepare('SELECT 1').pluck().get() === 1;
    if (mongoose.connection.readyState !== 1) return false;
    await mongoose.connection.db.admin().ping({ timeoutMS: 2500 });
    return true;
  } catch { return false; }
}

module.exports = { deleteAccount, ready, connect, close, createUser, findUserByEmail, findUserById, createSession, findSession, deleteSession, setAiConsent, getWorkspace, saveWorkspace, getCachedAnalysis, saveAnalysis, listAnalyses, createConversation, listConversations, getConversation, appendConversationMessages, deleteConversation, useSqlite };
