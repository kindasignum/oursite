// Пуш-уведомления партнёру через Firebase Cloud Messaging (HTTP v1). Без npm-зависимостей: JWT подписываем встроенным crypto.
// Если ключ сервисного аккаунта не задан, push просто выключен (enabled=false), остальное работает как раньше.
import crypto from 'node:crypto';
import fs from 'node:fs';

export const CATS = ['shop', 'recipe', 'ny'];
const MERGE_MS = 120000; // уведомления одного вида за 2 минуты склеиваем в одно

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
// Сайт хранит названия в экранированном виде (&#38; и т. п.), в уведомлении нужен обычный текст.
export const unesc = (t) => String(t ?? '').replace(/&(?:#(\d+)|(amp|lt|gt|quot|apos));/g, (_, n, w) => (n ? String.fromCharCode(+n) : ENT[w]));
const uniq = (a) => [...new Set(a)];

/* ───── что изменилось в данных пары ───── */
// Возвращает список событий [{ type, names, uid? }] (пустой, если новостей нет). Первая запись раздела (oldV == null) не считается.
// Новогоднее блюдо — обычный рецепт с флагом ny: «новое» значит появился рецепт с ny или у существующего рецепта включили ny.
// Рецепты, перенесённые из старого раздела (флаг mig), и базовые рецепты не считаются.
export function diffEvents(key, oldV, newV) {
  if (oldV == null || newV == null) return [];
  if (key === 'shop') {
    const had = new Set((Array.isArray(oldV) ? oldV : []).map((x) => x && x.k));
    const names = uniq((Array.isArray(newV) ? newV : []).filter((x) => x && typeof x.k === 'string' && !had.has(x.k)).map((x) => unesc(x.k)).filter(Boolean));
    return names.length ? [{ type: 'shop', names }] : [];
  }
  if (key === 'recipes') {
    const o = Array.isArray(oldV) ? oldV : [];
    const byUid = new Map(o.filter((r) => r && r.uid).map((r) => [r.uid, r])), hadT = new Set(o.map((r) => r && r.t).filter(Boolean));
    const plain = [], ny = [];
    for (const r of Array.isArray(newV) ? newV : []) {
      if (!r || r.b || r.mig || !r.uid || typeof r.t !== 'string') continue;
      const was = byUid.get(r.uid);
      const fresh = was ? !!r.ny && !was.ny : !hadT.has(r.t);
      if (fresh) (r.ny ? ny : plain).push(r);
    }
    const ev = [];
    if (plain.length) ev.push({ type: 'recipe', names: plain.map((r) => unesc(r.t)), uid: plain[0].uid });
    if (ny.length) ev.push({ type: 'ny', names: ny.map((r) => unesc(r.t)), uid: ny[0].uid });
    return ev;
  }
  return [];
}

/* ───── текст уведомления ───── */
const short = (names, max = 6) => (names.length > max ? names.slice(0, max).join(', ') + ' и ещё ' + (names.length - max) : names.join(', ')).slice(0, 180);
export function buildMessage(type, names, who = {}) {
  const v = who.gender === 'f' ? 'добавила' : 'добавил', n = who.name || 'Партнёр', many = names.length > 1;
  if (type === 'shop') return { title: `${n} ${v} в список покупок`, body: short(names) };
  if (type === 'recipe') return { title: `${n} ${v} ${many ? 'новые рецепты' : 'новый рецепт'}`, body: short(names.map((x) => `«${x}»`), 4) };
  if (type === 'ny') return { title: `${n} ${v} ${many ? 'блюда' : 'блюдо'} на Новый год`, body: short(names.map((x) => `«${x}»`), 4) };
  return null;
}

/* ───── отправка через FCM ───── */
export function loadServiceAccount(env = process.env) {
  try {
    const f = env.FCM_SERVICE_ACCOUNT_FILE;
    const raw = env.FCM_SERVICE_ACCOUNT_JSON || (f && fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
    if (!raw) return null;
    const j = JSON.parse(raw);
    return j.client_email && j.private_key && j.project_id ? j : null;
  } catch (e) { console.error('FCM: не удалось прочитать ключ сервисного аккаунта:', e.message); return null; }
}
const b64u = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');

export function createPush({ serviceAccount = null, fetchImpl = globalThis.fetch } = {}) {
  const sa = serviceAccount;
  let cache = null;
  async function accessToken() {
    if (cache && cache.exp > Date.now() + 60000) return cache.tok;
    const now = Math.floor(Date.now() / 1000), aud = sa.token_uri || 'https://oauth2.googleapis.com/token';
    const unsigned = b64u({ alg: 'RS256', typ: 'JWT' }) + '.' + b64u({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud, iat: now, exp: now + 3600 });
    const sig = crypto.sign('RSA-SHA256', Buffer.from(unsigned), sa.private_key).toString('base64url');
    const r = await fetchImpl(aud, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: unsigned + '.' + sig }).toString() });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw new Error('FCM: не удалось получить доступ (' + (j.error_description || r.status) + ')');
    cache = { tok: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
    return cache.tok;
  }
  return {
    enabled: !!sa,
    // m: { title, body, tag, data }. Возвращает { ok } или { ok:false, dead } (dead: токен устарел, его нужно удалить)
    async send(token, m) {
      if (!sa) return { ok: false };
      const body = { message: { token, notification: { title: m.title, body: m.body },
        data: Object.fromEntries(Object.entries(m.data || {}).map(([k, v]) => [k, String(v)])),
        android: { priority: 'HIGH', ttl: '86400s', collapse_key: m.tag,
          notification: { channel_id: 'partner', tag: m.tag, icon: 'ic_stat_kitchen', color: '#2F6B47' } } } };
      const r = await fetchImpl(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, { method: 'POST',
        headers: { Authorization: 'Bearer ' + (await accessToken()), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (r.ok) return { ok: true };
      const j = await r.json().catch(() => null), e = j && j.error, code = e && Array.isArray(e.details) && (e.details.find((d) => d.errorCode) || {}).errorCode;
      const dead = r.status === 404 || code === 'UNREGISTERED' || (e && e.status === 'INVALID_ARGUMENT' && /registration token/i.test(e.message || ''));
      return { ok: false, dead, status: r.status };
    },
  };
}

/* ───── склейка близких по времени событий (хранится в БД, поэтому работает и после перезапуска) ───── */
export function mergeNames(prev, names, now) {
  const old = prev && now - prev.at < MERGE_MS ? JSON.parse(prev.items) : [];
  return uniq([...old, ...names]).slice(-30);
}
