const crypto = require('node:crypto');
const scrypt = require('node:util').promisify(crypto.scrypt);
const pepper = process.env.AUTH_PEPPER;
if ((pepper || process.env.NODE_ENV === 'production') &&
    (!/^[a-f0-9]{64}$/i.test(pepper || '') || new Set(pepper).size < 10 || /^(.{1,32})\1+$/.test(pepper))) {
  throw new Error('AUTH_PEPPER requires a private random 32-byte hex value.');
}
const key = pepper ? Buffer.from(pepper,'hex') : null;
const version = key ? 'v2p' : 'v2';
const options = { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 ** 2 };
const normalize = value => typeof value === 'string' ? value.trim().normalize('NFC').toLowerCase().normalize('NFC') : '';
const denied = new Set(require('./denied.json'));
function policy(password,email,name) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) return 'Use 12 to 128 characters.';
  const simple = password.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const identifiers = [email.split('@')[0],name].map(x => normalize(x).replace(/[^\p{L}\p{N}]/gu,''));
  if (denied.has(simple) || /^(password|qwerty|letmein|welcome|admin)[0-9]*$/.test(simple) ||
      /^(.{1,6})\1+$/su.test(password.trim()) || !password.trim() ||
      identifiers.some(id => id.length >= 5 && simple.startsWith(id) && /^\d*$/.test(simple.slice(id.length)))) {
    return 'Choose a less predictable password unrelated to your name or email.';
  }
}
let busy = false;
const waiting = [];
async function derive(input,salt,format) {
  if (busy && waiting.length >= 4) throw Object.assign(new Error('Busy'),{status:429});
  if (busy) await new Promise(resolve => waiting.push(resolve));
  busy = true;
  try {
    const material = format === 'v2p' ? crypto.createHmac('sha256',key).update(input).digest() : input;
    return await scrypt(material,salt,64,format === 'legacy' ? {...options,N:16384} : options);
  } finally {
    if (waiting.length) waiting.shift()();
    else busy = false;
  }
}
async function hash(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return [version,salt,(await derive(password,salt,version)).toString('hex')].join(':');
}
async function verify(password,stored) {
  const parts = stored?.split(':') || [];
  const format = parts.length === 2 ? 'legacy' : parts.shift();
  if (!['legacy','v2','v2p'].includes(format) || (format === 'v2p' && !key) ||
      parts.length !== 2 || !/^[0-9a-f]{128}$/i.test(parts[1])) {
    await derive(password,'unknown',version);
    return false;
  }
  const actual = await derive(password,parts[0],format);
  const valid = crypto.timingSafeEqual(actual,Buffer.from(parts[1],'hex'));
  if (!valid && format === 'legacy') await derive(password,'unknown',version);
  return valid;
}
module.exports = { hash, verify, normalize, policy, upgrade: value => !value.startsWith(version+':'), key };
