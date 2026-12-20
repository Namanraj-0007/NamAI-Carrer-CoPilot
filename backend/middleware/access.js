const rateLimit = require('express-rate-limit');
const { requireAuth, requireAiConsent } = require('./auth');
const { randomUUID } = require('node:crypto');

function limit(max, perUser = false, windowMs = 900000) {
  if (!Number.isSafeInteger(Number(max)) || Number(max) < 1) throw new Error('Limits must be positive integers.');
  return rateLimit({
    windowMs, max: Number(max), standardHeaders: true, legacyHeaders: false,
    ...(perUser ? { keyGenerator: req => req.user?.id || req.ip } : {}),
    message: { error: 'Request limit reached. Please wait before retrying.' }
  });
}
const configured = () => !!process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'your_groq_key_here';
const aiAccess = [
  requireAuth,
  (req, res, next) => configured() ? requireAiConsent(req, res, next) : next(),
  limit(process.env.AI_LIMIT || 40, true),
  limit(process.env.AI_DAILY_LIMIT || 300, true, 86400000),
  require('../security/ai').admit,
];

function observe(req, res, next) {
  req.id = randomUUID();
  res.set('X-Request-Id', req.id);
  const start = Date.now();
  res.on('finish', () => {
    require('../security/events').record(req,res).catch(()=>console.error('Activity update failed.'));
    const path = req.route?.path || (req.originalUrl.startsWith('/api/') ? 'api' : 'static');
    console.info(JSON.stringify({ id: req.id, method: req.method, path, status: res.statusCode, ms: Date.now() - start }));
  });
  next();
}

function checkOrigin(origins) {
  return (req, res, next) => {
    if (['GET','HEAD','OPTIONS'].includes(req.method)) return next();
    const source = req.get('Origin') || req.get('Referer');
    if (!source) return res.status(403).json({error:'Origin or Referer required.'});
    try {
      if (origins.has(req.get('Origin') || new URL(source).origin)) return next();
    } catch { /* Reject malformed origins. */ }
    res.status(403).json({ error: 'Request origin is not allowed.' });
  };
}
module.exports = { requireAuth, aiAccess, limit, observe, checkOrigin, configured };
