const crypto = require('crypto');
const db = require('../db');

const SESSION_COOKIE = 'namai_session';

function getCookieValue(req, name) {
  const cookieHeader = req.headers.cookie || '';
  const pair = cookieHeader.split(';').map((value) => value.trim()).find((value) => value.startsWith(`${name}=`));
  return pair ? decodeURIComponent(pair.slice(name.length + 1)) : null;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
  return db.createSession({ tokenHash: hashToken(token), userId, expiresAt }).then(() => ({ token, expiresAt }));
}

function setSessionCookie(res, token, expiresAt) {
  const maxAge = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
  const secure = process.env.NODE_ENV === 'production' || process.env.COOKIE_SECURE === 'true';
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAge * 1000,
  });
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' || process.env.COOKIE_SECURE === 'true';
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, secure, sameSite: 'lax', path: '/' });
}

async function requireAuth(req, res, next) {
  try {
    const token = getCookieValue(req, SESSION_COOKIE);
    if (!token) return res.status(401).json({ error: 'Authentication required.' });

    const now = Date.now();
    const session = await db.findSession(hashToken(token), now);

    if (!session) {
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }

    req.user = { id: session.id, email: session.email, fullName: session.full_name, aiConsent: Boolean(session.ai_consent) };
    req.sessionTokenHash = hashToken(token);
    next();
  } catch (error) {
    next(error);
  }
}

function requireAiConsent(req, res, next) {
  if (!req.user?.aiConsent) return res.status(403).json({ error: 'Enable AI processing consent in Settings before using external AI features.' });
  next();
}

module.exports = { SESSION_COOKIE, clearSessionCookie, createSession, hashToken, requireAiConsent, requireAuth, setSessionCookie };
