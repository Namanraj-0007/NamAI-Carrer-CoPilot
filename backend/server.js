require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const db = require('./db');
const authRoutes = require('./routes/auth');
const { requireAiConsent, requireAuth } = require('./middleware/auth');
const resumeRoutes = require('./routes/resume');
const chatRoutes = require('./routes/chat');
const copilotRoutes = require('./routes/copilot');

const app = express();
const PORT = Number(process.env.PORT || 5001);

const hasGroqKey = Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'your_groq_key_here');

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

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api/', limiter);

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/login', authLimiter);
app.get('/api/health', (req, res) => res.json({
  status: 'OK',
  ai: hasGroqKey ? 'Groq' : (process.env.AI_MODE === 'local' ? 'Explicit local mode' : 'Unavailable'),
  hasApiKey: hasGroqKey,
  models: { analysis: process.env.GROQ_MODEL || null, chat: process.env.GROQ_CHAT_MODEL || null },
  database: db.useSqlite ? 'sqlite-test' : 'mongodb',
  auth: true,
}));
app.use('/api/auth', authRoutes);
app.use('/api', requireAuth);
if (hasGroqKey) {
  ['/api/analyzeResume', '/api/chat', '/api/matchJobDescription', '/api/generateCoverLetter', '/api/generateInterviewQuestion', '/api/evaluateInterviewAnswer', '/api/improveBullet', '/api/generateSummary']
    .forEach((route) => app.use(route, requireAiConsent));
}
app.use('/api', resumeRoutes);
app.use('/api', chatRoutes);
app.use('/api', copilotRoutes);

app.get('/health', (req, res) => res.json({ 
  status: 'OK', 
  ai: hasGroqKey ? 'Groq Llama 3.3' : 'Smart Heuristic Engine',
  hasApiKey: hasGroqKey
}));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status || error.statusCode || 500;
  if (status >= 500) console.error('Request failed:', error.code || error.name || 'internal_error');
  res.status(status).json({ error: status < 500 || error.name === 'AIServiceError' ? error.message : 'An unexpected server error occurred.' });
});

if (require.main === module) {
  db.connect().then(() => app.listen(PORT, () => {
    console.log(`Backend running at http://localhost:${PORT}`);
    console.log(db.useSqlite ? 'SQLite test store connected.' : 'MongoDB Atlas connected.');
    console.log(hasGroqKey ? 'Groq inference is configured.' : `AI mode: ${process.env.AI_MODE || 'unconfigured'}.`);
  })).catch((error) => {
    console.error('Backend startup failed:', error.name || 'DatabaseConnectionError');
    process.exitCode = 1;
  });
}

module.exports = app;
