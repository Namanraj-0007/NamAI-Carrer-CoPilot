require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const resumeRoutes = require('./routes/resume');
const chatRoutes = require('./routes/chat');

const app = express();
const PORT = process.env.PORT || 5000;

const hasGroqKey = Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'your_groq_key_here');

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1') || origin === process.env.FRONTEND_URL) {
      return callback(null, true);
    }
    return callback(null, true);
  },
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api/', limiter);

app.use('/api', resumeRoutes);
app.use('/api', chatRoutes);

app.get('/health', (req, res) => res.json({ 
  status: 'OK', 
  ai: hasGroqKey ? 'Groq Llama 3.3' : 'Smart Heuristic Engine',
  hasApiKey: hasGroqKey
}));

app.listen(PORT, () => {
  console.log(`🚀 Backend running at http://localhost:${PORT}`);
  console.log(hasGroqKey ? '🤖 Groq AI analysis enabled' : '⚡ Smart heuristic analysis active (No GROQ_API_KEY set)');
});
