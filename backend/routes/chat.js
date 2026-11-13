const express = require('express');
const { chatResponse } = require('../services/groqService');

const router = express.Router();

router.post('/chat', async (req, res) => {
  try {
    const { message, resumeAnalysis, conversation } = req.body;
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ 
        role: 'assistant', 
        content: 'Please enter a valid message.' 
      });
    }

    const response = await chatResponse(message.trim(), resumeAnalysis, conversation || []);
    res.json(response);
  } catch (error) {
    console.error('Chat error:', error.message);
    res.status(500).json({ 
      role: 'assistant', 
      content: 'I encountered an issue processing your request. Please try again in a moment.' 
    });
  }
});

module.exports = router;
