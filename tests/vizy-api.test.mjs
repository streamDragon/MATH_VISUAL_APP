import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
process.env.VIZY_MEMORY = '1'; process.env.VIZY_ADMIN_KEY = 'secret-for-tests';
const handler = createRequire(import.meta.url)('../api/vizy.js');
let ip = 0;
async function call(action, data = {}, from) {
  let status = 0, body; const res = { setHeader() { }, status(s) { status = s; return this; }, json(b) { body = b; return this; }, end() { } };
  await handler({ method: 'POST', headers: { 'x-forwarded-for': from || '10.0.0.' + (++ip) }, body: { action, ...data } }, res); return { status, ...body };
}
const dev = n => ({ device: String(n).repeat(16).slice(0, 16), key: String(n).repeat(32).slice(0, 32) });
const A = dev('a'), B = dev('b');

test('a question reaches the teacher, and only its sender sees the answer', async () => {
  const q = await call('ask', { ...A, grade: 11, text: 'לא הבנתי משיק', book: 'בני גורן', page: '122', num: '5' }); assert.equal(q.status, 200);
  assert.equal((await call('inbox', { admin: 'wrong' })).status, 403);
  const box = await call('inbox', { admin: 'secret-for-tests' }); assert.equal(box.items.length, 1); assert.equal('device' in box.items[0], false);
  await call('answer', { admin: 'secret-for-tests', id: q.id, note: 'ציירו משיק', lessons: ['11-slope', 'bad id'] });
  assert.deepEqual((await call('mine', A)).items[0].lessons, ['11-slope']); assert.equal((await call('mine', B)).items.length, 0);
  assert.equal((await call('mine', { ...A, key: 'f'.repeat(32) })).status, 401);
});
test('empty questions and foreign images are refused', async () => {
  assert.equal((await call('ask', { ...A, text: ' ' })).error, 'empty'); assert.equal((await call('ask', { ...A, image: 'data:text/html;base64,AAAA' })).error, 'too_big');
});
test('the book bank grows from answers', async () => {
  assert.equal((await call('bankSave', { book: 'x', page: '1', lessons: ['9-area'] })).status, 403);
  await call('bankSave', { admin: 'secret-for-tests', book: 'בני גורן', page: '122', num: '5', hint: 'רמז', lessons: ['11-slope'] });
  assert.equal((await call('bank')).items[0].page, '122');
});
test('class: join, progress, open lessons, remove', async () => {
  const c = await call('classCreate', { name: 'י״א 3', grade: 11 }); assert.match(c.code, /^[A-Z2-9]{6}$/);
  assert.equal((await call('classJoin', { ...A, code: 'ZZZZZZ', nick: 'נ' })).error, 'no_class');
  assert.equal((await call('classJoin', { ...A, code: c.code.toLowerCase(), nick: 'נועה' })).name, 'י״א 3');
  await call('classOpen', { ...c, open: ['11-slope'] }); assert.deepEqual((await call('classSync', { ...A, code: c.code, done: { '11-slope': { s: 6, n: 6, f: 5 }, '<x>': {} } })).open, ['11-slope']);
  const v = await call('classView', c); assert.deepEqual(v.students[0].done, { '11-slope': { s: 6, n: 6, f: 5 } });
  assert.equal((await call('classView', { code: c.code, teacherKey: 'nope' })).status, 403); assert.equal((await call('classSync', { ...B, code: c.code, done: {} })).error, 'no_class');
  await call('classRemove', { ...c, student: A.device }); assert.equal((await call('classView', c)).students.length, 0);
});
test('forget removes everything a device sent', async () => {
  await call('forget', A); assert.equal((await call('inbox', { admin: 'secret-for-tests' })).items.length, 0);
});
test('a device cannot flood the inbox', async () => { let last; for (let i = 0; i < 14; i++) last = await call('ask', { ...B, text: 'שאלה' }); assert.equal(last.status, 429); });
