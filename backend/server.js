const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const { limit, observe, checkOrigin, configured } = require('./middleware/access');
const helmet = require('helmet');
const db = require('./db');
const authRoutes = require('./routes/auth');

const resumeRoutes = require('./routes/resume');
const chatRoutes = require('./routes/chat');
const copilotRoutes = require('./routes/copilot');

const app = express();
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
  let origin;
  try { origin = new URL(process.env.FRONTEND_URL); } catch { /* fail below without logging input */ }
  const local = origin?.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname);
  if (!origin || origin.origin !== process.env.FRONTEND_URL || (!local && origin.protocol !== 'https:')) {
    throw new Error('FRONTEND_URL must be an exact HTTPS origin (HTTP allowed on loopback only).');
  }
  if (db.useSqlite || !/^mongodb(?:\+srv)?:\/\//.test(process.env.MONGODB_URI || '') || /placeholder|<|your_password|username:password|example\.com/i.test(process.env.MONGODB_URI) || !process.env.FRONTEND_URL) throw new Error('Production requires MONGODB_URI and FRONTEND_URL.');
}
app.use(observe);
const secureOrigin = process.env.NODE_ENV === 'production' && process.env.FRONTEND_URL.startsWith('https://');
app.use(helmet({
  strictTransportSecurity: secureOrigin ? { maxAge: 31536000, includeSubDomains:false } : false,
  frameguard: {action:'deny'},
  contentSecurityPolicy: {directives:{
    'upgrade-insecure-requests': secureOrigin ? [] : null,
    'frame-ancestors':["'none'"], 'object-src':["'none'"], 'base-uri':["'none'"],
    'style-src':["'self'","'unsafe-inline'",'https://fonts.googleapis.com'],
    'font-src':["'self'",'https://fonts.gstatic.com'], 'connect-src':["'self'"]
  }}
}));
if (secureOrigin) app.use((req,res,next) => req.secure || req.path === '/api/health'
  ? next() : res.status(403).json({error:'HTTPS required.'}));
const PORT = Number(process.env.PORT || 5001);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error('Invalid PORT.');

const hasGroqKey = configured();

const allowedOrigins = new Set([process.env.FRONTEND_URL].filter(Boolean));
if (process.env.NODE_ENV !== 'production') {
  ['http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174']
    .forEach((origin) => allowedOrigins.add(origin));
}

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true
}));

app.use('/api', (req, res, next) => {
  res.set('Cache-Control','no-store');
  const json = res.json.bind(res);
  res.json = body => json(res.statusCode >= 500 && body?.error ? { ...body, requestId: req.id } : body);
  next();
});
const generalLimit = limit(process.env.API_LIMIT || 1200);
app.use('/api', checkOrigin(allowedOrigins), (req, res, next) =>
  req.method === 'GET' && req.path === '/health' ? next() : generalLimit(req, res, next));
app.use('/api',require('./security/requests'));

const authLimiter = limit(process.env.AUTH_LIMIT || 20);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/account', authLimiter);
app.use('/api/auth/change-password', authLimiter);
app.get('/api/health', async (req, res) => {
  const ready = await db.ready();
  res.status(ready ? 200 : 503).set('Cache-Control', 'no-store').json({
    status: ready ? 'OK' : 'UNAVAILABLE',
    mode: hasGroqKey ? 'groq' : (process.env.AI_MODE === 'local' ? 'local' : 'unavailable'),
    aiConfigured: hasGroqKey,
  });
});
app.use('/api/auth', authRoutes);

app.use('/api', resumeRoutes);
app.use('/api', chatRoutes);
app.use('/api', copilotRoutes);

app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }));

const dist = path.resolve(__dirname, '../frontend/dist');
app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }));
app.use(express.static(dist, { index: false, maxAge: 0 }));
app.get('*', (req, res) => {
  if (req.path.split('/').some(segment => segment.startsWith('.')) || req.path.startsWith('/assets/') || path.extname(req.path) || !req.accepts('html')) return res.sendStatus(404);
  res.set('Cache-Control', 'no-store').sendFile(path.join(dist, 'index.html'));
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const ai = error.name === 'AIServiceError';
  const status = error.name === 'ValidationError' ? 400 : error.status || error.statusCode || 500;
  if (status === 429) res.set('Retry-After', '60');
  res.status(status).json({
    error: ai ? error.message : status === 413 ? 'Request too large.' : status < 500 ? 'Invalid request.' : 'An unexpected server error occurred.',
    ...(ai && { code: error.code }), ...(status >= 500 && { requestId: req.id })
  });
});

function start() {
  let server;
  const clean = require('./security/sessions').cleanup;
  let timer;
  db.connect().then(clean).then(() => {
    if (closing) return db.close();
    timer = setInterval(() => clean().catch(() => console.error('Cleanup failed')),3600000);
    timer.unref();
    server = app.listen(PORT, '0.0.0.0', () => {
      console.log('Backend listening on port', PORT);
    });
    server.once('error', () => {
      console.error('HTTP listener failed.');
      process.exitCode = 1;
      shutdown();
    });
  }).catch((error) => {
    console.error('Backend startup failed:', error.name || 'DatabaseConnectionError');
    process.exitCode = 1;
    shutdown();
  });
  let closing = false;
  function shutdown() {
    if (closing) return;
    closing = true;
    clearInterval(timer);
    const deadline = setTimeout(() => process.exit(1), 25000);
    deadline.unref();
    const disconnect = () => db.close().catch(() => { process.exitCode = 1; });
    if (server) server.close(disconnect);
    else disconnect();
  }
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

app.start = start;
if (require.main === module) start();
module.exports = app;
