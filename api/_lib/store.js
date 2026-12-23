'use strict';
/* Upstash Redis over REST. Works with either variable naming used by Vercel. */
const url = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const mem = new Map();
/* Local tests only: a tiny in-memory stand-in for the commands used here. */
function memory([cmd, k, ...a]) {
  const obj = () => { if (!mem.has(k)) mem.set(k, {}); return mem.get(k); };
  switch (cmd) {
    case 'GET': return mem.get(k) ?? null;
    case 'SET': if (a.includes('NX') && mem.has(k)) return null; mem.set(k, a[0]); return 'OK';
    case 'DEL': return [k, ...a].filter(x => mem.delete(x)).length;
    case 'INCR': mem.set(k, (Number(mem.get(k)) || 0) + 1); return mem.get(k);
    case 'EXPIRE': return 1;
    case 'HSET': for (let i = 0; i < a.length; i += 2) obj()[a[i]] = a[i + 1]; return 1;
    case 'HGET': return mem.get(k)?.[a[0]] ?? null;
    case 'HDEL': if (mem.get(k)) delete mem.get(k)[a[0]]; return 1;
    case 'HLEN': return Object.keys(mem.get(k) || {}).length;
    case 'HGETALL': return Object.entries(mem.get(k) || {}).flat();
    case 'LPUSH': if (!mem.has(k)) mem.set(k, []); mem.get(k).unshift(a[0]); return 1;
    case 'LREM': mem.set(k, (mem.get(k) || []).filter(x => x !== a[1])); return 1;
    case 'LRANGE': return (mem.get(k) || []).slice(Number(a[0]), Number(a[1]) + 1);
    default: throw Error('memory: ' + cmd);
  }
}
const ready = () => !!(url() && token()) || process.env.VIZY_MEMORY === '1';
async function run(...cmds) {
  if (!url() && process.env.VIZY_MEMORY === '1') return cmds.map(c => memory(c.map((x, i) => i > 1 && typeof x === 'number' ? String(x) : x)));
  const r = await fetch(url() + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) });
  if (!r.ok) throw Error('store_' + r.status);
  return (await r.json()).map(x => { if (x.error) throw Error(x.error); return x.result; });
}
const one = async (...c) => (await run(c))[0];
const hash = arr => { const o = {}; for (let i = 0; i < (arr || []).length; i += 2) o[arr[i]] = arr[i + 1]; return o; };
module.exports = { run, one, hash, ready };
