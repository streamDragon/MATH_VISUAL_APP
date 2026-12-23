'use strict';
/* One endpoint for the three things that need a server: questions to the teacher,
 * the book bank, and class mode. No accounts, no e-mail addresses, no real names. */
const crypto = require('node:crypto');
const { run, one, hash, ready } = require('./_lib/store');
const DAY = 86400, sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const same = (a, b) => { const x = Buffer.from(sha(a)), y = Buffer.from(sha(b)); return crypto.timingSafeEqual(x, y); };
const fail = (code, status = 400) => { throw Object.assign(Error(code), { status }); };
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);
const rid = n => crypto.randomBytes(n).toString('hex');
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const code6 = () => Array.from(crypto.randomBytes(6), b => LETTERS[b % LETTERS.length]).join('');
const lessonIds = v => (Array.isArray(v) ? v : []).map(x => str(x, 24)).filter(x => /^(9|11)-[a-z]+$/.test(x)).slice(0, 80);

async function limit(name, max, secs) { const k = 'rl:' + name; const n = await one('INCR', k); if (n === 1) await one('EXPIRE', k, secs); if (n > max) fail('too_many', 429); }
async function device(b) {
  const id = str(b.device, 32), key = str(b.key, 64); if (!/^[a-f0-9]{16}$/.test(id) || key.length < 32) fail('bad_device', 401);
  await run(['SET', 'd:' + id, sha(key), 'NX']); if (await one('GET', 'd:' + id) !== sha(key)) fail('bad_device', 401); return id;
}
async function admin(b, ip) { await limit('adm:' + ip, 40, 600); const k = process.env.VIZY_ADMIN_KEY; if (!k) fail('not_ready', 503); if (!same(b.admin || '', k)) fail('bad_key', 403); }
async function teacher(b, ip) {
  await limit('tch:' + ip, 300, 600); const code = str(b.code, 6).toUpperCase(), c = await one('GET', 'c:' + code); if (!c) fail('no_class', 404);
  const cls = JSON.parse(c); if (sha(b.teacherKey || '') !== cls.t) fail('bad_key', 403); return [code, cls];
}
const YEAR = 400 * DAY;
async function mail(q) {
  const k = process.env.RESEND_API_KEY, to = process.env.VIZY_TEACHER_EMAIL; if (!k || !to) return;
  await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + k, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.VIZY_MAIL_FROM || 'Vizy <onboarding@resend.dev>', to: [to], subject: 'שאלה חדשה בוויזי', text: [q.book && `${q.book}, עמוד ${q.page}, שאלה ${q.num}`, 'כיתה ' + q.grade, q.text, q.image && '(מצורף צילום בתיבת המורה)'].filter(Boolean).join('\n') }) }).catch(() => { });
}

const A = {
  async ask(b, ip) {
    const id = await device(b); await limit('ask:' + id, 12, DAY); await limit('askip:' + ip, 120, DAY);
    const image = b.image ? String(b.image) : ''; if (image && (image.length > 560000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image))) fail('too_big');
    const q = { id: rid(8), device: id, grade: Number(b.grade) === 11 ? 11 : 9, text: str(b.text, 1500), book: str(b.book, 80), page: str(b.page, 8), num: str(b.num, 12), image, at: Date.now(), status: 'new' };
    if (!q.text && !q.image && !(q.book && q.page)) fail('empty');
    await run(['SET', 'q:' + q.id, JSON.stringify(q), 'EX', 180 * DAY], ['LPUSH', 'inbox', q.id], ['LPUSH', 'dq:' + id, q.id], ['EXPIRE', 'dq:' + id, 180 * DAY]); await mail(q); return { id: q.id };
  },
  async mine(b) {
    const id = await device(b), ids = await one('LRANGE', 'dq:' + id, 0, 29); if (!ids.length) return { items: [] };
    const rows = await run(...ids.map(i => ['GET', 'q:' + i])); return { items: rows.filter(Boolean).map(r => { const { device: _, image, ...q } = JSON.parse(r); return { ...q, photo: !!image }; }) };
  },
  async bank() { return { items: Object.values(hash(await one('HGETALL', 'bank'))).map(x => JSON.parse(x)) }; },
  async classCreate(b, ip) {
    await limit('cc:' + ip, 12, DAY); const name = str(b.name, 40); if (!name) fail('empty');
    for (let i = 0; i < 6; i++) { const code = code6(), teacherKey = rid(12); if (await one('SET', 'c:' + code, JSON.stringify({ name, grade: Number(b.grade) === 11 ? 11 : 9, t: sha(teacherKey), open: null, at: Date.now() }), 'NX', 'EX', YEAR)) return { code, teacherKey, name }; } fail('server', 500);
  },
  async classJoin(b, ip) {
    const id = await device(b); await limit('cj:' + ip, 200, 3600); const code = str(b.code, 6).toUpperCase(), c = await one('GET', 'c:' + code); if (!c) fail('no_class', 404);
    const nick = str(b.nick, 20); if (!nick) fail('empty'); if (await one('HLEN', 'cs:' + code) >= 80) fail('full');
    const old = await one('HGET', 'cs:' + code, id), row = { ...(old ? JSON.parse(old) : { done: {} }), nick, at: Date.now() };
    await run(['HSET', 'cs:' + code, id, JSON.stringify(row)], ['EXPIRE', 'cs:' + code, YEAR]); const k = JSON.parse(c); return { code, name: k.name, grade: k.grade, open: k.open };
  },
  async classSync(b) {
    const id = await device(b), code = str(b.code, 6).toUpperCase(), [c, r] = await run(['GET', 'c:' + code], ['HGET', 'cs:' + code, id]); if (!c || !r) fail('no_class', 404);
    const done = {}; for (const k of lessonIds(Object.keys(b.done || {}))) { const v = b.done[k] || {}; done[k] = { s: Math.max(0, Math.min(9, Number(v.s) || 0)), n: Math.max(0, Math.min(9, Number(v.n) || 0)), f: Math.max(0, Math.min(9, Number(v.f) || 0)) }; }
    await run(['HSET', 'cs:' + code, id, JSON.stringify({ ...JSON.parse(r), done, at: Date.now() })]); const k = JSON.parse(c); return { name: k.name, open: k.open };
  },
  async classLeave(b) { const id = await device(b); await run(['HDEL', 'cs:' + str(b.code, 6).toUpperCase(), id]); return {}; },
  async classView(b, ip) { const [code, c] = await teacher(b, ip); return { code, name: c.name, grade: c.grade, open: c.open, students: Object.entries(hash(await one('HGETALL', 'cs:' + code))).map(([id, v]) => ({ id, ...JSON.parse(v) })) }; },
  async classOpen(b, ip) { const [code, c] = await teacher(b, ip); c.open = b.open === null ? null : lessonIds(b.open); await run(['SET', 'c:' + code, JSON.stringify(c), 'EX', YEAR]); return { open: c.open }; },
  async classRemove(b, ip) { const [code] = await teacher(b, ip); await run(['HDEL', 'cs:' + code, str(b.student, 32)]); return {}; },
  async classDelete(b, ip) { const [code] = await teacher(b, ip); await run(['DEL', 'c:' + code, 'cs:' + code]); return {}; },
  async inbox(b, ip) { await admin(b, ip); const ids = await one('LRANGE', 'inbox', 0, 59); if (!ids.length) return { items: [] }; return { items: (await run(...ids.map(i => ['GET', 'q:' + i]))).filter(Boolean).map(r => { const { device: _, image, ...q } = JSON.parse(r); return { ...q, photo: !!image }; }) }; },
  async photo(b, ip) { await admin(b, ip); const r = await one('GET', 'q:' + str(b.id, 32)); if (!r) fail('server', 404); return { image: JSON.parse(r).image }; },
  async answer(b, ip) { await admin(b, ip); const k = 'q:' + str(b.id, 32), r = await one('GET', k); if (!r) fail('server', 404); await run(['SET', k, JSON.stringify({ ...JSON.parse(r), status: 'answered', note: str(b.note, 1500), lessons: lessonIds(b.lessons) }), 'EX', 180 * DAY]); return {}; },
  async questionDelete(b, ip) { await admin(b, ip); const id = str(b.id, 32); await run(['DEL', 'q:' + id], ['LREM', 'inbox', 0, id]); return {}; },
  async bankSave(b, ip) {
    await admin(b, ip); const e = { book: str(b.book, 80), page: str(b.page, 8), num: str(b.num, 12), hint: str(b.hint, 400), lessons: lessonIds(b.lessons) }; if (!e.book || !e.page || !e.lessons.length) fail('empty');
    await run(['HSET', 'bank', [e.book, e.page, e.num].join('|'), JSON.stringify(e)]); return e;
  },
  async bankDelete(b, ip) { await admin(b, ip); await run(['HDEL', 'bank', [str(b.book, 80), str(b.page, 8), str(b.num, 12)].join('|')]); return {}; },
  async forget(b) {
    const id = await device(b), ids = await one('LRANGE', 'dq:' + id, 0, 199); const cmds = ids.flatMap(i => [['DEL', 'q:' + i], ['LREM', 'inbox', 0, i]]);
    if (b.code) cmds.push(['HDEL', 'cs:' + str(b.code, 6).toUpperCase(), id]); await run(...cmds, ['DEL', 'dq:' + id, 'd:' + id]); return {};
  }
};

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS'); res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  try {
    if (!ready()) fail('not_ready', 503);
    const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}, act = Object.hasOwn(A, b.action) ? A[b.action] : null; if (!act) fail('action');
    const ip = sha(String(req.headers['x-forwarded-for'] || '').split(',')[0]).slice(0, 16);
    return res.status(200).json(await act(b, ip));
  } catch (e) { if (!e.status) console.error('[vizy]', e.message); return res.status(e.status || 500).json({ error: e.status ? e.message : 'server' }); }
};
