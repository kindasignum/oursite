import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.mjs';
import { diffEvents, buildMessage, unesc, createPush, mergeNames } from '../src/push.mjs';

test('unesc: числовые и именованные сущности', () => {
  assert.equal(unesc('мясо &#38; рыба &#34;вкусно&#34; &lt;b&gt;'), 'мясо & рыба "вкусно" <b>');
});

test('diffEvents: список покупок, рецепты, новогодние рецепты', () => {
  assert.deepEqual(diffEvents('shop', null, [{ k: 'молоко' }]), [], 'первая запись раздела не считается');
  assert.deepEqual(diffEvents('shop', [{ k: 'яйца' }], [{ k: 'яйца' }, { k: 'молоко' }, { k: 'хлеб' }, { k: 'молоко' }]), [{ type: 'shop', names: ['молоко', 'хлеб'] }]);
  assert.deepEqual(diffEvents('shop', [{ k: 'яйца' }], [{ k: 'яйца', done: 1 }]), [], 'отметка «куплено» не новость');
  assert.deepEqual(diffEvents('shop', [{ k: 'яйца' }], []), [], 'удаление не новость');
  const old = [{ uid: 'r1', t: 'Борщ' }, { uid: 'rb', t: 'Базовый', b: 1 }, { uid: 'r9', t: 'Салат' }];
  const r = diffEvents('recipes', old, [{ uid: 'r1', t: 'Борщ (правка)' }, { uid: 'rb', t: 'Базовый', b: 1 }, { uid: 'r9', t: 'Салат' },
    { uid: 'r2', t: 'Плов &#38; салат' }, { uid: 'r3', t: 'Базовый2', b: 1 }, { t: 'без uid' }]);
  assert.deepEqual(r, [{ type: 'recipe', names: ['Плов & салат'], uid: 'r2' }], 'правка и базовые рецепты не считаются');
  const ny = diffEvents('recipes', old, [...old, { uid: 'r4', t: 'Оливье', ny: 1 }, { uid: 'r5', t: 'Борщ2' }]);
  assert.deepEqual(ny, [{ type: 'recipe', names: ['Борщ2'], uid: 'r5' }, { type: 'ny', names: ['Оливье'], uid: 'r4' }], 'новый рецепт с флагом ny — это «блюдо на Новый год»');
  const toggled = diffEvents('recipes', old, [{ uid: 'r1', t: 'Борщ', ny: 1 }, { uid: 'rb', t: 'Базовый', b: 1 }, { uid: 'r9', t: 'Салат' }]);
  assert.deepEqual(toggled, [{ type: 'ny', names: ['Борщ'], uid: 'r1' }], 'включили метку у существующего рецепта');
  assert.deepEqual(diffEvents('recipes', [{ uid: 'r1', t: 'Борщ', ny: 1 }], [{ uid: 'r1', t: 'Борщ' }]), [], 'снятие метки не новость');
  assert.deepEqual(diffEvents('recipes', old, [...old, { uid: 'ny-3', t: 'Оливье', ny: 1, mig: 1 }, { uid: 'r1', t: 'Борщ', ny: 1, mig: 1 }]), [], 'перенос из старого раздела не рассылается');
  assert.deepEqual(diffEvents('ny', { items: [] }, { items: [{ id: 1, t: 'x' }] }), [], 'старый список блюд больше не источник уведомлений');
  assert.deepEqual(diffEvents('menu', [], [{}]), []);
});

test('buildMessage: род глагола и сокращение длинных списков', () => {
  assert.deepEqual(buildMessage('shop', ['молоко', 'хлеб'], { name: 'Арина', gender: 'f' }), { title: 'Арина добавила в список покупок', body: 'молоко, хлеб' });
  assert.equal(buildMessage('recipe', ['Борщ'], { name: 'Леша', gender: 'm' }).title, 'Леша добавил новый рецепт');
  assert.equal(buildMessage('recipe', ['А', 'Б'], { name: 'Леша', gender: 'm' }).body, '«А», «Б»');
  assert.equal(buildMessage('ny', ['Оливье'], { name: 'Арина', gender: 'f' }).title, 'Арина добавила блюдо на Новый год');
  assert.match(buildMessage('shop', ['1', '2', '3', '4', '5', '6', '7', '8'], {}).body, /^1, 2, 3, 4, 5, 6 и ещё 2$/);
});

test('mergeNames: склейка только внутри окна', () => {
  const now = 1e12;
  assert.deepEqual(mergeNames({ items: '["а"]', at: now - 30000 }, ['б', 'а'], now), ['а', 'б']);
  assert.deepEqual(mergeNames({ items: '["а"]', at: now - 600000 }, ['б'], now), ['б']);
  assert.deepEqual(mergeNames(null, ['б'], now), ['б']);
});

test('FCM: подпись JWT, тело сообщения, признак устаревшего токена', async () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const sa = { client_email: 'svc@proj.iam.gserviceaccount.com', project_id: 'proj-1', token_uri: 'https://oauth2.test/token',
    private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    if (url === sa.token_uri) return { ok: true, json: async () => ({ access_token: 'AT', expires_in: 3600 }) };
    const tok = JSON.parse(init.body).message.token;
    if (tok === 'dead-token') return { ok: false, status: 404, json: async () => ({ error: { status: 'NOT_FOUND', details: [{ errorCode: 'UNREGISTERED' }] } }) };
    return { ok: true, status: 200, json: async () => ({ name: 'x' }) };
  };
  const push = createPush({ serviceAccount: sa, fetchImpl });
  assert.equal(push.enabled, true);
  assert.deepEqual(await push.send('good-token', { title: 'T', body: 'B', tag: 'shop', data: { type: 'shop', n: 5 } }), { ok: true });
  const auth = calls[0], jwt = new URLSearchParams(auth.init.body).get('assertion').split('.');
  assert.ok(crypto.verify('RSA-SHA256', Buffer.from(jwt[0] + '.' + jwt[1]), publicKey, Buffer.from(jwt[2], 'base64url')), 'подпись JWT верна');
  const claim = JSON.parse(Buffer.from(jwt[1], 'base64url').toString());
  assert.equal(claim.iss, sa.client_email); assert.equal(claim.scope, 'https://www.googleapis.com/auth/firebase.messaging'); assert.equal(claim.aud, sa.token_uri);
  const send = calls[1], m = JSON.parse(send.init.body).message;
  assert.equal(send.url, 'https://fcm.googleapis.com/v1/projects/proj-1/messages:send');
  assert.equal(send.init.headers.Authorization, 'Bearer AT');
  assert.deepEqual(m.notification, { title: 'T', body: 'B' }); assert.deepEqual(m.data, { type: 'shop', n: '5' });
  assert.equal(m.android.notification.channel_id, 'partner'); assert.equal(m.android.notification.tag, 'shop'); assert.equal(m.android.priority, 'HIGH');
  await push.send('good-token', { title: 'T', body: 'B', tag: 'shop' });
  assert.equal(calls.filter((c) => c.url === sa.token_uri).length, 1, 'токен доступа кешируется');
  assert.deepEqual(await push.send('dead-token', { title: 'T', body: 'B', tag: 'shop' }), { ok: false, dead: true, status: 404 });
  assert.equal(createPush({}).enabled, false);
});

/* ───── через настоящий сервер с подставным отправителем ───── */
let app, base, tmp; const sent = []; let deadTokens = new Set();
before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kitchen-push-'));
  const push = { enabled: true, send: async (token, m) => { if (deadTokens.has(token)) return { ok: false, dead: true }; sent.push({ token, ...m }); return { ok: true }; } };
  app = createApp({ dataDir: path.join(tmp, 'data'), secret: 'test-secret-test-secret', push });
  await new Promise((ok) => app.server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => { await app.pushIdle(); await app.close(); fs.rmSync(tmp, { recursive: true, force: true }); });
const call = async (method, p, body, tok) => {
  const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const TA = 'tokenA'.padEnd(40, 'a'), TB = 'tokenB'.padEnd(40, 'b');

test('push: регистрация устройств и проверка входных данных', async () => {
  const a = (await call('POST', '/api/v1/auth/register', { email: 'a@x.ru', password: 'password1', name: 'Леша', gender: 'm' })).body;
  const b = (await call('POST', '/api/v1/auth/register', { email: 'b@x.ru', password: 'password2', name: 'Арина', gender: 'f', inviteCode: a.household.code })).body;
  globalThis.__a = a.token; globalThis.__b = b.token;
  assert.equal((await call('POST', '/api/v1/push/register', { token: TA })).status, 401);
  assert.equal((await call('POST', '/api/v1/push/register', { token: 'short' }, a.token)).status, 400);
  assert.deepEqual((await call('GET', '/api/v1/push/config', null, a.token)).body, { enabled: true });
  assert.equal((await call('POST', '/api/v1/push/register', { token: TA, platform: 'android' }, a.token)).status, 200);
  assert.equal((await call('POST', '/api/v1/push/register', { token: TB, platform: 'android', cats: ['shop', 'recipe', 'bogus'] }, b.token)).status, 200);
  assert.equal(app.db.prepare('SELECT cats FROM push_tokens WHERE token=?').get(TB).cats, 'shop,recipe');
});

test('push: партнёр получает уведомление о новых продуктах, автор нет, добавления подряд склеиваются', async () => {
  const [a, b] = [globalThis.__a, globalThis.__b]; sent.length = 0;
  await call('PUT', '/api/v1/state/h/shop', { value: [{ k: 'яйца', q: '6', done: 0 }], baseVersion: 0 }, a);
  await app.pushIdle(); assert.equal(sent.length, 0, 'первая запись не уведомляет');
  await call('PUT', '/api/v1/state/h/shop', { value: [{ k: 'яйца', q: '6', done: 0 }, { k: 'молоко', q: '1 л', done: 0 }], baseVersion: 1 }, a);
  await app.pushIdle();
  assert.equal(sent.length, 1); assert.equal(sent[0].token, TB);
  assert.deepEqual([sent[0].title, sent[0].body, sent[0].tag, sent[0].data], ['Леша добавил в список покупок', 'молоко', 'shop', { type: 'shop' }]);
  await call('PUT', '/api/v1/state/h/shop', { value: [{ k: 'яйца', q: '6', done: 0 }, { k: 'молоко', q: '1 л', done: 0 }, { k: 'хлеб', q: '1', done: 0 }], baseVersion: 2 }, a);
  await app.pushIdle();
  assert.equal(sent.length, 2); assert.equal(sent[1].body, 'молоко, хлеб', 'второе добавление дополняет первое (тот же tag заменит его на устройстве)');
  assert.equal(sent.filter((x) => x.token === TA).length, 0, 'автору ничего не приходит');
  await call('PUT', '/api/v1/state/h/shop', { value: [{ k: 'яйца', q: '6', done: 1 }], baseVersion: 3 }, a);
  await app.pushIdle(); assert.equal(sent.length, 2, 'отметка и удаление не уведомляют');
  void b;
});

test('push: Арина добавляет рецепт и новогоднее блюдо; категория «ny» у Арины выключена, у Леши включена', async () => {
  const [a, b] = [globalThis.__a, globalThis.__b]; sent.length = 0;
  await call('PUT', '/api/v1/state/h/recipes', { value: [{ uid: 'r1', t: 'Борщ' }], baseVersion: 0 }, b);
  await call('PUT', '/api/v1/state/h/recipes', { value: [{ uid: 'r1', t: 'Борщ' }, { uid: 'r2', t: 'Плов' }], baseVersion: 1 }, b);
  await app.pushIdle();
  assert.equal(sent.length, 1); assert.equal(sent[0].token, TA); assert.equal(sent[0].title, 'Арина добавила новый рецепт'); assert.equal(sent[0].body, '«Плов»'); assert.deepEqual(sent[0].data, { type: 'recipe', uid: 'r2' });
  await call('PUT', '/api/v1/state/h/recipes', { value: [{ uid: 'r1', t: 'Борщ' }, { uid: 'r2', t: 'Плов' }, { uid: 'r3', t: 'Оливье', ny: 1 }], baseVersion: 2 }, b);
  await app.pushIdle();
  assert.equal(sent.length, 2); assert.equal(sent[1].token, TA); assert.equal(sent[1].title, 'Арина добавила блюдо на Новый год'); assert.equal(sent[1].body, '«Оливье»'); assert.equal(sent[1].data.type, 'ny');
  // Арина отключила «ny», Леша добавляет новогоднее блюдо: ей не приходит
  await call('PUT', '/api/v1/state/h/recipes', { value: [{ uid: 'r1', t: 'Борщ' }, { uid: 'r2', t: 'Плов' }, { uid: 'r3', t: 'Оливье', ny: 1 }, { uid: 'r4', t: 'Мандарины', ny: 1 }], baseVersion: 3 }, a);
  await app.pushIdle(); assert.equal(sent.length, 2);
  void a;
});

test('push: устаревший токен удаляется, выход из аккаунта снимает устройство', async () => {
  const [a, b] = [globalThis.__a, globalThis.__b]; sent.length = 0; deadTokens = new Set([TB]);
  await call('PUT', '/api/v1/state/h/shop', { value: [{ k: 'яйца', q: '6', done: 1 }, { k: 'сыр', q: '1', done: 0 }], baseVersion: 4 }, a);
  await app.pushIdle();
  assert.equal(app.db.prepare('SELECT COUNT(*) n FROM push_tokens WHERE token=?').get(TB).n, 0, 'мёртвый токен удалён');
  assert.equal((await call('POST', '/api/v1/push/unregister', { token: TA }, a)).status, 200);
  assert.equal(app.db.prepare('SELECT COUNT(*) n FROM push_tokens WHERE token=?').get(TA).n, 0);
  void b;
});

test('цены: реестр источников и поиск (пока без подключённых источников)', async () => {
  const a = globalThis.__a;
  const p = await call('GET', '/api/v1/prices/providers', null, a);
  assert.equal(Object.keys(p.body.providers).length, 9); assert.ok(Object.values(p.body.providers).every((x) => x.enabled === false));
  const l = await call('POST', '/api/v1/prices/lookup', { chain: 'pyat', items: [{ k: 'сыр', q: '50 г' }] }, a);
  assert.equal(l.body.status, 'unavailable');
  assert.equal((await call('POST', '/api/v1/prices/lookup', { chain: 'nope' }, a)).status, 400);
});
