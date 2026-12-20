const crypto = require('node:crypto');
const mongoose = require('mongoose');
const { User, Session } = require('../models');
const db = require('../db');
const { setting, cleanup: cleanAttempts } = require('./throttle');
const idle = setting('SESSION_IDLE_SECONDS',86400,2592000)*1000;
const absolute = setting('SESSION_SECONDS',604800,7776000)*1000;
const cap = setting('SESSION_MAX',5,50);
const touch = Math.min(60000,idle/4);

async function revoke(user_id, sid) {
  if (db.useSqlite) {
    const sql = db.openSqlite();
    return (sid ? sql.prepare('DELETE FROM sessions WHERE user_id=? AND sid=?').run(user_id,sid)
      : sql.prepare('DELETE FROM sessions WHERE user_id=?').run(user_id)).changes;
  }
  return (await Session.deleteMany(sid ? {user_id,sid} : {user_id})).deletedCount;
}

async function issue(user, tokenHash, previous, agent, replacement) {
  const now = Date.now();
  const device = /Mobile|Android/i.test(agent) ? 'Mobile' : 'Desktop or other';
  const browser = /Edg\//.test(agent) ? 'Edge' : /Firefox/.test(agent) ? 'Firefox' :
    /Chrome/.test(agent) ? 'Chrome' : /Safari/.test(agent) ? 'Safari' : 'Other';
  const row = {user_id:user.id,sid:crypto.randomUUID(),created:now,seen:now,
    expires_at:now+absolute,device:device+' · '+browser};
  const stale = () => Object.assign(new Error('Sign in again'),{status:401});
  if (db.useSqlite) {
    const sql = db.openSqlite();
    sql.transaction(() => {
      if (!sql.prepare('SELECT 1 FROM users WHERE id=? AND password_hash=?').get(user.id,user.password_hash)) throw stale();
      if (replacement) {
        sql.prepare('UPDATE users SET password_hash=? WHERE id=?').run(replacement,user.id);
        sql.prepare('DELETE FROM sessions WHERE user_id=?').run(user.id);
      }
      if (previous) sql.prepare('DELETE FROM sessions WHERE token_hash=?').run(previous);
      sql.prepare('INSERT INTO sessions(token_hash,user_id,sid,created,seen,expires_at,device) VALUES (@tokenHash,@user_id,@sid,@created,@seen,@expires_at,@device)').run({...row,tokenHash});
      sql.prepare('DELETE FROM sessions WHERE rowid IN (SELECT rowid FROM sessions WHERE user_id=? ORDER BY created DESC,rowid DESC LIMIT -1 OFFSET ?)').run(user.id,cap);
    }).immediate();
  } else {
    await mongoose.connection.transaction(async session => {
      const update = {$inc:{session_revision:1}};
      if (replacement) update.$set = {password_hash:replacement};
      const result = await User.updateOne({_id:user.id,password_hash:user.password_hash},update,{session});
      if (!result.matchedCount) throw stale();
      if (previous) await Session.deleteOne({_id:previous},{session});
      if (replacement) await Session.deleteMany({user_id:user.id},{session});
      const extra = await Session.find({user_id:user.id}).sort({created:-1}).skip(cap-1).session(session).select('_id').lean();
      if (extra.length) await Session.deleteMany({_id:{$in:extra.map(x=>x._id)}},{session});
      await Session.create([{_id:tokenHash,...row}],{session});
    });
  }
  return row.expires_at;
}
async function find(hash,now) {
  const sql = db.useSqlite && db.openSqlite();
  const row = sql ? sql.prepare('SELECT * FROM sessions WHERE token_hash=?').get(hash)
    : await Session.findById(hash).lean();
  if (!row?.sid || row.seen <= now-idle || row.expires_at <= now) return null;
  if (row.seen <= now-touch) {
    if (sql) sql.prepare('UPDATE sessions SET seen=? WHERE token_hash=? AND seen<?').run(now,hash,now);
    else await Session.updateOne({_id:hash},{$max:{seen:now}});
  }
  const user = await db.findUserById(row.user_id);
  return user && {...user,sid:row.sid};
}
async function list(user_id,current) {
  const now = Date.now();
  const rows = db.useSqlite ? db.openSqlite().prepare('SELECT sid,device,created,seen,expires_at FROM sessions WHERE user_id=? AND seen>? AND expires_at>? ORDER BY seen DESC').all(user_id,now-idle,now)
    : await Session.find({user_id,seen:{$gt:now-idle},expires_at:{$gt:now}}).sort({seen:-1}).lean();
  return rows.map(({sid,device,created,seen,expires_at})=>({id:sid,device,created,seen,expiresAt:expires_at,current:sid===current}));
}
async function cleanup() {
  const now = Date.now();
  if (db.useSqlite) db.openSqlite().prepare('DELETE FROM sessions WHERE expires_at<=? OR seen<=?').run(now,now-idle);
  else await Session.deleteMany({$or:[{expires_at:{$lte:now}},{seen:{$lte:now-idle}}]});
  await cleanAttempts();
}
module.exports = { issue, find, list, revoke, cleanup };
