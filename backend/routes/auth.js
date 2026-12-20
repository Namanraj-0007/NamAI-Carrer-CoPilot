const crypto = require('crypto');
const { promisify } = require('util');
const express = require('express');
const db = require('../db');
const { clearSessionCookie, createSession, requireAuth, setSessionCookie } = require('../middleware/auth');

const router = express.Router();
const scrypt = promisify(crypto.scrypt);

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64);
  return `${salt}:${derived.toString('hex')}`;
}

async function verifyPassword(password, storedHash) {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = await scrypt(password, salt, expected.length);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function publicUser(user) {
  return { id: user.id, email: user.email, fullName: user.full_name, aiConsent: Boolean(user.ai_consent) };
}

function isDuplicate(error) {
  return error.code === 'SQLITE_CONSTRAINT_UNIQUE' || error.code === 11000;
}

router.post('/register', async (req, res, next) => {
  try {
    const { email, password, fullName } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedName = typeof fullName === 'string' ? fullName.trim() : '';
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail) || normalizedEmail.length > 254) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (normalizedName.length < 2 || normalizedName.length > 80) return res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
    if (typeof password !== 'string' || password.length < 12 || password.length > 128) return res.status(400).json({ error: 'Password must be between 12 and 128 characters.' });

    const user = { id: crypto.randomUUID(), email: normalizedEmail, full_name: normalizedName, password_hash: await hashPassword(password), created_at: Date.now(), ai_consent: false };
    await db.createUser(user);
    const session = await createSession(user.id);
    setSessionCookie(res, session.token, session.expiresAt);
    res.status(201).json({ user: publicUser(user), expiresAt: session.expiresAt });
  } catch (error) {
    if (isDuplicate(error)) return res.status(409).json({ error: 'An account with that email already exists.' });
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) return res.status(400).json({ error: 'Email and password are required.' });
    const user = await db.findUserByEmail(email.trim().toLowerCase());
    if (password.length > 128 || email.length > 254) return res.status(400).json({ error: 'Invalid credentials format.' });
    const valid = await verifyPassword(password, user?.password_hash || 'unknown:' + '00'.repeat(64));
    if (!user || !valid) return res.status(401).json({ error: 'Email or password is incorrect.' });
    const session = await createSession(user.id);
    setSessionCookie(res, session.token, session.expiresAt);
    res.json({ user: publicUser(user), expiresAt: session.expiresAt });
  } catch (error) { next(error); }
});

router.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));

router.post('/logout', requireAuth, async (req, res, next) => {
  try { await db.deleteSession(req.sessionTokenHash); clearSessionCookie(res); res.json({ success: true }); }
  catch (error) { next(error); }
});

router.put('/ai-consent', requireAuth, async (req, res, next) => {
  try {
    if (typeof req.body?.consented !== 'boolean') return res.status(400).json({ error: 'Consent choice must be true or false.' });
    await db.setAiConsent(req.user.id, req.body.consented);
    req.user.aiConsent = req.body.consented;
    res.json({ user: req.user });
  } catch (error) { next(error); }
});

router.get('/data', requireAuth, async (req, res, next) => {
  try {
    const record = await db.getWorkspace(req.user.id);
    res.json(record || { state: null, updatedAt: null });
  } catch (error) { next(error); }
});

router.put('/data', requireAuth, async (req, res, next) => {
  try {
    const state = req.body?.state;
    if (!state || typeof state !== 'object' || Array.isArray(state)) return res.status(400).json({ error: 'State must be a JSON object.' });
    const serialized = JSON.stringify(state);
    if (Buffer.byteLength(serialized) > 1024 * 1024) return res.status(413).json({ error: 'Saved workspace data exceeds the 1 MB limit.' });
    const updatedAt = await db.saveWorkspace(req.user.id, state);
    res.json({ success: true, updatedAt });
  } catch (error) { next(error); }
});

router.delete('/account', requireAuth, async (req, res, next) => {
  try {
    const password = req.body?.password;
    if (typeof password !== 'string' || !password || password.length > 128) return res.status(400).json({ error: 'Re-enter your password.' });
    const user = await db.findUserByEmail(req.user.email);
    if (!user || !await verifyPassword(password, user.password_hash)) return res.status(403).json({ error: 'Incorrect password.' });
    await db.deleteAccount(req.user.id);
    clearSessionCookie(res);
    res.json({ success: true });
  } catch (error) { next(error); }
});

module.exports = router;
