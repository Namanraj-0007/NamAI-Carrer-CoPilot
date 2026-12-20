const crypto = require('crypto');
const sessions = require('../security/sessions');

const production = process.env.NODE_ENV === 'production';
const SESSION_COOKIE = production ? '__Host-namai_session' : 'namai_session';
const options = {httpOnly:true,secure:production || process.env.COOKIE_SECURE === 'true',sameSite:'lax',path:'/'};

function getCookieValue(req, name) {
  const cookieHeader = req.headers.cookie || '';
  const pair = cookieHeader.split(';').map((value) => value.trim()).find((value) => value.startsWith(`${name}=`));
  return pair ? pair.slice(name.length + 1) : null;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function createSession(user,req,replacement) {
  const token = crypto.randomBytes(32).toString('base64url');
  const old = getCookieValue(req,SESSION_COOKIE);
  const expiresAt = await sessions.issue(user,hashToken(token),old && hashToken(old),req.get('user-agent') || '',replacement);
  return {token,expiresAt};
}
function setSessionCookie(res,token,expiresAt) {
  res.cookie(SESSION_COOKIE,token,{...options,maxAge:Math.max(0,expiresAt-Date.now())});
}
function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE,options);
}

async function requireAuth(req, res, next) {
  try {
    const token = getCookieValue(req, SESSION_COOKIE);
    if (!token) return res.status(401).json({ error: 'Authentication required.' });

    const now = Date.now();
    const session = await sessions.find(hashToken(token), now);

    if (!session) {
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }

    req.user = { id: session.id, email: session.email, fullName: session.full_name, aiConsent: Boolean(session.ai_consent) };
    req.sid = session.sid;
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
