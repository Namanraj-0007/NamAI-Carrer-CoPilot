const {createHash} = require('node:crypto');
const pending = new Set();
function admit(req,res,next) {
  const key = createHash('sha256').update(JSON.stringify([req.user.id,req.path,req.body])).digest('hex');
  if (pending.has(key) || pending.size>=4) return res.set('Retry-After','5').status(429).json({error:'A request is already running. Please retry shortly.'});
  pending.add(key);
  const timer = setTimeout(()=>pending.delete(key),90000);
  timer.unref();
  res.once('finish',()=>{clearTimeout(timer);pending.delete(key);});
  next();
}
function redact(text) {
  let clean = String(text);
  for (const value of [process.env.GROQ_API_KEY,process.env.MONGODB_URI,process.env.AUTH_PEPPER]) {
    if (value) clean = clean.replaceAll(value,'[private]');
  }
  return clean.replace(/(?:mongodb(?:\+srv)?:\/\/|bearer\s+|gsk_|(?:__Host-)?namai_session=)[^\s"']+/gi,'[private]')
    .replace(/[A-Za-z0-9_-]{43,}/g,'[private]')
    .replace(/[\w.+-]{1,128}@[\w.-]+\.[a-z]+/gi,'[email]')
    .replace(/(?:\+?\d[ .()-]?){10,15}/g,'[phone]');
}
function valid(value,depth=0) {
  if (depth>6) return false;
  if (typeof value==='string') return value.length<=6000;
  if (!value || typeof value!=='object') return true;
  return Object.keys(value).length<=150 && Object.keys(value).every(k=>
    !['__proto__','prototype','constructor'].includes(k) && !/[.$]/.test(k) && valid(value[k],depth+1));
}
function shape(obj,keys) {
  if (!valid(obj)) return false;
  const strings = xs => Array.isArray(xs) && xs.every(v=>typeof v==='string');
  const score = n => Number.isFinite(n) && n>=0 && n<=100;
  const record = x => x && typeof x==='object' && !Array.isArray(x);
  if (keys.includes('domain')) {
    if (!record(obj.sections_detected) || typeof obj.domain!=='string' || !Array.isArray(obj.roadmap)) return false;
    if (!obj.roadmap.every(x=>typeof x==='string'||(record(x)&&typeof x.title==='string'&&(!x.objective||typeof x.objective==='string')))) return false;
    for (const k of ['candidate_name','email','phone','experience_level','executive_summary']) if (obj[k]!=null && typeof obj[k]!=='string') return false;
    for (const k of ['skills','missing_skills','recommended_roles','education','experience','projects','links','weaknesses','strengths','ats_tips','career_suggestions']) {
      if ((keys.includes(k)||obj[k]!=null) && !strings(obj[k])) return false;
    }
    if (obj.skills_by_category && (!record(obj.skills_by_category)||!Object.values(obj.skills_by_category).every(strings))) return false;
    return true;
  }
  if (keys.includes('matchPercentage')) return score(obj.matchPercentage) &&
    ['matchingSkills','missingSkills','suggestedModifications'].every(k=>strings(obj[k])) &&
    ['company','jobTitle'].every(k=>!obj[k]||typeof obj[k]==='string');
  if (keys.includes('overallScore')) return score(obj.overallScore) && record(obj.metrics) &&
    Object.values(obj.metrics).every(score) && strings(obj.strengths) && strings(obj.improvements) && typeof obj.modelAnswer==='string';
  return keys.every(k=>typeof obj[k]==='string');
}
function rewrite(source,result) {
  const numbers = text=>text.match(/\d+(?:[.,]\d+)*%?/g)||[];
  if (numbers(result.improved).some(n=>!numbers(source).includes(n))) {
    return {original:source, improved:source+' — [add a verified outcome]',critique:'Fill in only real results you can verify.'};
  }
  return {original:source,improved:result.improved,critique:result.critique};
}
module.exports = {admit,redact,shape,rewrite};
