const crypto = require('node:crypto');
const mongoose = require('mongoose');
const db = require('../db');
const passwords = require('./password');
const secret = passwords.key || 'local-development';
const keyed = value => crypto.createHmac('sha256',secret).update(value).digest('hex');
function setting(name, fallback, max) {
  const n = Number(process.env[name] || fallback);
  if (!Number.isSafeInteger(n) || n < 1 || n > max) throw new Error('Invalid '+name);
  return n;
}
const attempts = setting('AUTH_ATTEMPTS',6,100);
const windowMs = setting('AUTH_LOCK_SECONDS',900,86400)*1000;
const store = () => mongoose.connection.collection('auth_attempts');
async function reserve(key) {
  const now = Date.now();
  const until = now + windowMs;
  if (db.useSqlite) return db.openSqlite().prepare(`
    INSERT INTO auth_attempts(id,n,until) VALUES (?,1,?)
    ON CONFLICT(id) DO UPDATE SET n=CASE WHEN until<=? THEN 1 ELSE min(n+1,1000) END,
    until=CASE WHEN until<=? THEN excluded.until ELSE until END RETURNING n,until
  `).get(key,until,now,now);
  const expired = { $lte: [{ $ifNull: ['$until',0] },now] };
  const result = await store().findOneAndUpdate({_id:key},[{$set:{
    n:{$cond:[expired,1,{$min:[1000,{$add:['$n',1]}]}]},
    until:{$cond:[expired,until,'$until']}
  }}],{upsert:true,returnDocument:'after',includeResultMetadata:false});
  return result;
}
async function cleanup() {
  if (db.useSqlite) db.openSqlite().prepare('DELETE FROM auth_attempts WHERE until<=?').run(Date.now());
  else await store().deleteMany({until:{$lte:Date.now()}});
}
async function authenticate(req,res,email,password,upgrade=false) {
  // Fixed bucket space bounds unknown-account storage. Blocked requests never extend a window.
  const id = keyed('account:'+email).slice(0,5);
  const record = await reserve(id);
  if (record.n > attempts) {
    req.locked = true;
    res.set('Retry-After',String(Math.max(1,Math.ceil((record.until-Date.now())/1000))));
    res.status(429).json({error:'Too many attempts. Try again later.'});
    return;
  }
  let user = await db.findUserByEmail(email);
  const legacy = req.body.email?.trim().toLowerCase();
  if (!user && legacy && legacy !== email) user = await db.findUserByEmail(legacy);
  req.auditUser = user?.id;
  const valid = await passwords.verify(password,user?.password_hash);
  if (!valid || !user || (req.user && user.id !== req.user.id)) {
    res.status(req.user ? 403 : 401).json({error:'Email or password is incorrect.'});
    return;
  }
  if (upgrade && passwords.upgrade(user.password_hash)) {
    const replacement = await passwords.hash(password);
    await db.replaceHash(user,replacement);
    user.password_hash = replacement;
  }
  if (db.useSqlite) db.openSqlite().prepare('DELETE FROM auth_attempts WHERE id=? AND until=? AND n<=?').run(id,record.until,record.n);
  else await store().deleteOne({_id:id,until:record.until,n:{$lte:record.n}});
  return user;
}
module.exports = { authenticate, cleanup, keyed, setting };
