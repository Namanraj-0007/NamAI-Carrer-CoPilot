const {User} = require('../models');
const db = require('../db');
const {keyed} = require('./throttle');
const names = {
  '/register':'Registration','/login':'Login','/logout':'Logout','/logout-all':'Logout everywhere',
  '/sessions/:id':'Session revocation','/account':'Account deletion','/change-password':'Password change',
  '/ai-consent':'AI consent change'
};
async function record(req,res) {
  const userId = req.user?.id || req.auditUser;
  const status = res.statusCode;
  const event = req.locked ? 'Lockout' : status===429 ? 'Rate limit' : names[req.route?.path] ||
    ([401,403,404].includes(status) ? 'Access denied' : null);
  if (!event) return;
  const item = {time:Date.now(),event,success:status<400};
  console.info(JSON.stringify({...item,userId,requestId:req.id,ipHash:keyed('ip:'+req.ip).slice(0,24)}));
  if (!userId || (event==='Account deletion' && item.success)) return;
  if (db.useSqlite) {
    const sql = db.openSqlite();
    sql.transaction(()=>{
      const row = sql.prepare('SELECT activity FROM users WHERE id=?').get(userId);
      if (row) sql.prepare('UPDATE users SET activity=? WHERE id=?').run(JSON.stringify([item,...JSON.parse(row.activity)].slice(0,50)),userId);
    }).immediate();
  } else await User.updateOne({_id:userId},{$push:{activity:{$each:[item],$position:0,$slice:50}}});
}
async function recent(id) {
  if (db.useSqlite) return JSON.parse(db.openSqlite().prepare('SELECT activity FROM users WHERE id=?').get(id)?.activity || '[]');
  return (await User.findById(id).select('activity').lean())?.activity || [];
}
module.exports = {record,recent};
