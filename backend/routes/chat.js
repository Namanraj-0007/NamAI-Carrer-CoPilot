const express = require('express');
const crypto = require('crypto');
const { chatResponse } = require('../services/groqService');
const db = require('../db');

const router = express.Router();
const validId = id => /^(?:[a-f0-9]{24}|[a-f0-9-]{36})$/i.test(id);
const { requireAuth, aiAccess } = require('../middleware/access');

router.get('/copilot/conversations', requireAuth, async (req, res, next) => {
  try { res.json({ conversations: await db.listConversations(req.user.id) }); }
  catch (error) { next(error); }
});

router.post('/copilot/conversations', requireAuth, async (req, res, next) => {
  try {
    const messages = req.body?.messages ?? [];
    if (!Array.isArray(messages) || messages.length > 100 || messages.some((item) => !item || !['user', 'assistant'].includes(item.role) || typeof item.content !== 'string' || item.content.length > 6000 ||
        ['source','timestamp','id'].some(key=>item[key]!=null && (typeof item[key]!=='string'||item[key].length>(key==='id'?128:40))))) return res.status(400).json({ error: 'Conversation messages have an invalid format.' });
    const conversation = await db.createConversation(req.user.id, messages.map((item) => ({ id: String(item.id || crypto.randomUUID()), role: item.role, content: item.content, source: item.source, timestamp: item.timestamp || new Date().toISOString() })));
    res.status(201).json({ conversation });
  }
  catch (error) { next(error); }
});

router.delete('/copilot/conversations/:id', requireAuth, async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid conversation id.' });
    const removed = await db.deleteConversation(req.user.id, req.params.id);
    return removed ? res.json({ success: true }) : res.status(404).json({ error: 'Conversation not found.' });
  } catch (error) { next(error); }
});

router.post('/chat', aiAccess, async (req, res, next) => {
  try {
    const { message, conversationId, resumeAnalysis, jobTitle, jobDescription } = req.body || {};
    if (typeof message !== 'string' || !message.trim() || message.length > 4000) return res.status(400).json({ error: 'Enter a message of 1 to 4,000 characters.' });
    if (conversationId !== undefined && (typeof conversationId !== 'string' || !validId(conversationId))) return res.status(400).json({ error: 'Conversation id is invalid.' });
    if (resumeAnalysis !== undefined && (!resumeAnalysis || typeof resumeAnalysis !== 'object' || Array.isArray(resumeAnalysis))) return res.status(400).json({ error: 'Resume context has an invalid format.' });
    if (resumeAnalysis && ['skills','education','experience','projects','missing_skills','roadmap'].some(key => resumeAnalysis[key] != null && !Array.isArray(resumeAnalysis[key]))) return res.status(400).json({ error: 'Invalid resume context lists.' });
    if (jobTitle !== undefined && (typeof jobTitle !== 'string' || jobTitle.length > 160)) return res.status(400).json({ error: 'Target role is invalid.' });
    if (jobDescription !== undefined && (typeof jobDescription !== 'string' || jobDescription.length > 30000)) return res.status(400).json({ error: 'Job description is invalid.' });

    const workspace = await db.getWorkspace(req.user.id);
    const context = resumeAnalysis || workspace?.state?.analysis || null;
    let conversation = [];
    let conversationRecord = null;
    if (conversationId) {
      conversationRecord = await db.getConversation(req.user.id, conversationId);
      if (!conversationRecord) return res.status(404).json({ error: 'Conversation not found.' });
      conversation = conversationRecord.messages.slice(-12).map(({ role, content }) => ({ role, content }));
    }

    const requestId = crypto.randomUUID();
    const answer = await chatResponse(message.trim(), context, conversation, { jobTitle, jobDescription });
    if (!answer.content || answer.source !== 'groq') return res.status(503).json({ error: 'The AI service did not return a verified response.' });
    if (conversationRecord) {
      await db.appendConversationMessages(req.user.id, conversationId, [
        { id: requestId, role: 'user', content: message.trim(), timestamp: new Date().toISOString() },
        { id: `${requestId}-assistant`, role: 'assistant', content: answer.content, source: answer.source, timestamp: new Date().toISOString() },
      ]);
    }
    res.json({ ...answer, requestId, conversationId: conversationRecord?.id || null });
  } catch (error) { next(error); }
});

module.exports = router;
