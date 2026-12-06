import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.mjs';

let app, base, tmp;
before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kitchen-'));
  fs.mkdirSync(path.join(tmp, 'web')); fs.writeFileSync(path.join(tmp, 'web', 'index.html'), '<h1>hi</h1>');
  app = createApp({ dataDir: path.join(tmp, 'data'), secret: 'test-secret-test-secret', webDir: path.join(tmp, 'web') });
  await new Promise((ok) => app.server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => { await app.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

const call = async (method, p, body, tok) => {
  const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => null), res: r };
};

test('регистрация, пара по коду, вход', async () => {
  const a = await call('POST', '/api/v1/auth/register', { email: 'a@x.ru', password: 'password1', name: 'Леша', gender: 'm' });
  assert.equal(a.status, 201); assert.match(a.body.household.code, /^KITCHEN-[A-Z0-9]{6}$/);
  const dup = await call('POST', '/api/v1/auth/register', { email: 'A@x.ru', password: 'password1', name: 'X' });
  assert.equal(dup.status, 409);
  const weak = await call('POST', '/api/v1/auth/register', { email: 'w@x.ru', password: '123', name: 'X' });
  assert.equal(weak.status, 400);
  const b = await call('POST', '/api/v1/auth/register', { email: 'b@x.ru', password: 'password2', name: 'Арина', gender: 'f', inviteCode: a.body.household.code });
  assert.equal(b.status, 201); assert.equal(b.body.household.members.length, 2);
  const c = await call('POST', '/api/v1/auth/register', { email: 'c@x.ru', password: 'password3', name: 'Третий', inviteCode: a.body.household.code });
  assert.equal(c.status, 400);
  assert.equal((await call('POST', '/api/v1/auth/login', { email: 'a@x.ru', password: 'wrong-pass' })).status, 401);
  const l = await call('POST', '/api/v1/auth/login', { email: 'a@x.ru', password: 'password1' });
  assert.equal(l.status, 200); assert.ok(l.body.token);
});

test('состояние: версии, конфликт 409, личные данные видны партнёру', async () => {
  const a = (await call('POST', '/api/v1/auth/login', { email: 'a@x.ru', password: 'password1' })).body.token;
  const b = (await call('POST', '/api/v1/auth/login', { email: 'b@x.ru', password: 'password2' })).body.token;
  assert.equal((await call('GET', '/api/v1/sync')).status, 401);
  const p1 = await call('PUT', '/api/v1/state/h/pantry', { value: [{ k: 'яйца', q: '6 шт' }], baseVersion: 0 }, a);
  assert.deepEqual(p1.body, { version: 1 });
  const s = await call('GET', '/api/v1/sync', null, b);
  assert.equal(s.body.h.pantry.value[0].k, 'яйца');
  const s2 = await call('GET', '/api/v1/sync?known=h.pantry:1', null, b);
  assert.equal(s2.body.h.pantry.value, undefined); assert.equal(s2.body.h.pantry.version, 1);
  const stale = await call('PUT', '/api/v1/state/h/pantry', { value: [], baseVersion: 0 }, b);
  assert.equal(stale.status, 409); assert.equal(stale.body.version, 1); assert.equal(stale.body.value[0].k, 'яйца');
  assert.equal((await call('PUT', '/api/v1/state/h/hack', { value: [] }, a)).status, 400);
  await call('PUT', '/api/v1/state/u/prefs', { value: { fav: { r1: 1 }, rt: { r1: 5 } }, baseVersion: 0 }, a);
  const sb = await call('GET', '/api/v1/sync', null, b);
  assert.equal(sb.body.partner.name, 'Леша'); assert.equal(sb.body.partner.u.prefs.value.rt.r1, 5);
  assert.equal(sb.body.u.prefs, undefined);
});

test('картинки и статика', async () => {
  const a = (await call('POST', '/api/v1/auth/login', { email: 'a@x.ru', password: 'password1' })).body.token;
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';
  assert.equal((await call('POST', '/api/v1/media', { dataUrl: 'data:text/html;base64,PGI+' }, a)).status, 400);
  const m = await call('POST', '/api/v1/media', { dataUrl: png }, a);
  assert.equal(m.status, 201);
  const img = await fetch(m.body.url); assert.equal(img.status, 200); assert.equal(img.headers.get('content-type'), 'image/png');
  const idx = await fetch(base + '/'); assert.equal(await idx.text(), '<h1>hi</h1>');
  assert.equal((await fetch(base + '/..%2f..%2fetc/passwd')).status < 500, true);
  assert.equal((await fetch(base + '/missing.js')).status, 404);
});

test('отвязка и привязка пары', async () => {
  const b = (await call('POST', '/api/v1/auth/login', { email: 'b@x.ru', password: 'password2' })).body;
  const left = await call('POST', '/api/v1/household/leave', null, b.token);
  assert.equal(left.body.household.members.length, 1);
  const a = (await call('POST', '/api/v1/auth/login', { email: 'a@x.ru', password: 'password1' })).body;
  const back = await call('POST', '/api/v1/household/join', { code: a.household.code }, b.token);
  assert.equal(back.status, 200); assert.equal(back.body.household.members.length, 2);
});
