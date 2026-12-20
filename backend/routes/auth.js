const crypto = require('crypto');
const { hash: hashPassword, normalize, policy } = require('../security/password');
const { authenticate } = require('../security/throttle');
const express = require('express');
const db = require('../db');
const { clearSessionCookie, createSession, requireAuth, setSessionCookie } = require('../middleware/auth');

const sessions = require('../security/sessions');
const router = express.Router();
function publicUser(user) {
  return { id: user.id, email: user.email, fullName: user.full_name, aiConsent: Boolean(user.ai_consent) };
}

function isDuplicate(error) {
  return error.code === 'SQLITE_CONSTRAINT_UNIQUE' || error.code === 11000;
}

router.post('/register', async (req, res, next) => {
  try {
    const { email, password, fullName } = req.body || {};
    const normalizedEmail = normalize(email);
    const normalizedName = typeof fullName === 'string' ? fullName.trim() : '';
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail) || normalizedEmail.length > 254) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (normalizedName.length < 2 || normalizedName.length > 80) return res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
    const reason = policy(password,normalizedEmail,normalizedName);
    if (reason) return res.status(400).json({error:reason});

    const user = { id: crypto.randomUUID(), email: normalizedEmail, full_name: normalizedName, password_hash: await hashPassword(password), created_at: Date.now(), ai_consent: false };
    await db.createUser(user);
    req.auditUser = user.id;
    const session = await createSession(user,req);
    setSessionCookie(res, session.token, session.expiresAt);
    res.status(201).json({ user: publicUser(user), expiresAt: session.expiresAt });
  } catch (error) {
    if (isDuplicate(error)) return res.status(409).json({ error: 'Unable to register with these details.' });
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) return res.status(400).json({ error: 'Email and password are required.' });
    const normalized = normalize(email);
    if (password.length > 128 || normalized.length > 254) return res.status(400).json({ error: 'Invalid credentials format.' });
    const user = await authenticate(req,res,normalized,password,true);
    if (!user) return;
    const session = await createSession(user,req);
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

router.get('/activity',requireAuth,async (req,res,next)=>{
  try { res.json({activity:await require('../security/events').recent(req.user.id)}); }
  catch(error){next(error);}
});
router.get('/sessions',requireAuth,async (req,res,next) => {
  try { res.json({sessions:await sessions.list(req.user.id,req.sid)}); } catch(error){next(error);}
});
router.delete('/sessions/:id',requireAuth,async (req,res,next) => {
  try {
    if (!/^[a-f0-9-]{36}$/.test(req.params.id) || !await sessions.revoke(req.user.id,req.params.id)) return res.status(404).json({error:'Session not found.'});
    if (req.sid===req.params.id) clearSessionCookie(res);
    res.json({success:true});
  } catch(error){next(error);}
});
router.post('/logout-all',requireAuth,async (req,res,next) => {
  try {
    await sessions.revoke(req.user.id);
    clearSessionCookie(res);
    res.json({success:true});
  } catch(error){next(error);}
});
router.post('/change-password',requireAuth,async (req,res,next) => {
  try {
    const {currentPassword,newPassword} = req.body;
    if (typeof currentPassword !== 'string' || !currentPassword || currentPassword.length>128) return res.status(400).json({error:'Enter your current password.'});
    const reason = policy(newPassword,req.user.email,req.user.fullName);
    if (reason || currentPassword===newPassword) return res.status(400).json({error:reason || 'Choose a different password.'});
    const user = await authenticate(req,res,req.user.email,currentPassword);
    if (!user) return;
    const session = await createSession(user,req,await hashPassword(newPassword));
    setSessionCookie(res,session.token,session.expiresAt);
    res.json({success:true});
  } catch(error){next(error);}
});

router.delete('/account', requireAuth, async (req, res, next) => {
  try {
    const password = req.body?.password;
    if (typeof password !== 'string' || !password || password.length > 128) return res.status(400).json({ error: 'Re-enter your password.' });
    const user = await authenticate(req,res,req.user.email,password);
    if (!user) return;
    await db.deleteAccount(req.user.id,user.password_hash);
    clearSessionCookie(res);
    res.json({ success: true });
  } catch (error) { next(error); }
});

module.exports = router;
