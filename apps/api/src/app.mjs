import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { openDb } from './db.mjs';
import { hashPassword, checkPassword, signToken, verifyToken } from './auth.mjs';
import { CATS, diffEvents, buildMessage, mergeNames } from './push.mjs';
import { publicProviders, lookup as priceLookup } from './prices.mjs';

const H_KEYS = new Set(['recipes', 'menu', 'pantry', 'shop', 'ny', 'nutdata']);
const U_KEYS = new Set(['prefs', 'nut']);
const TOKEN_TTL = 60 * 60 * 24 * 60; // 60 дней
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };
const IMG = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
const IMG_MIME = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const bad = (m) => new HttpError(400, m);
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function createApp({ dataDir, secret, webDir = '', publicUrl = '', push = null }) {
  const db = openDb(dataDir);
  const mediaDir = path.join(dataDir, 'media');
  fs.mkdirSync(mediaDir, { recursive: true });
  const one = (sql, ...a) => db.prepare(sql).get(...a);
  const all = (sql, ...a) => db.prepare(sql).all(...a);
  const run = (sql, ...a) => db.prepare(sql).run(...a);
  const now = () => Date.now();

  /* ───── пары ───── */
  const genCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += A[crypto.randomInt(A.length)]; return 'KITCHEN-' + s; };
  function newHousehold() {
    for (;;) {
      const id = crypto.randomUUID(), code = genCode();
      try { run('INSERT INTO households(id,code,created_at) VALUES(?,?,?)', id, code, now()); return { id, code }; }
      catch (e) { if (!/UNIQUE/.test(String(e.message))) throw e; }
    }
  }
  const members = (hid) => all('SELECT id,name,gender FROM users WHERE household_id=? ORDER BY created_at', hid).map((m) => ({ ...m }));
  function profile(u) {
    const hh = one('SELECT id,code FROM households WHERE id=?', u.household_id);
    return { user: { id: u.id, email: u.email, name: u.name, gender: u.gender }, household: { id: hh.id, code: hh.code, members: members(hh.id) } };
  }
  function dropIfEmpty(hid) {
    if (one('SELECT 1 FROM users WHERE household_id=?', hid)) return;
    run('DELETE FROM hstate WHERE household_id=?', hid);
    for (const m of all('SELECT id,ext FROM media WHERE household_id=?', hid)) { try { fs.unlinkSync(path.join(mediaDir, `${m.id}.${m.ext}`)); } catch {} }
    run('DELETE FROM media WHERE household_id=?', hid);
    run('DELETE FROM households WHERE id=?', hid);
  }

  /* ───── авторизация ───── */
  const hits = new Map();
  setInterval(() => { const t = now(); for (const [k, v] of hits) if (v.r < t) hits.delete(k); }, 60000).unref();
  function limit(ip) {
    const t = now(), e = hits.get(ip);
    if (!e || e.r < t) { hits.set(ip, { n: 1, r: t + 600000 }); return; }
    if (++e.n > 30) throw new HttpError(429, 'Слишком много попыток. Подождите несколько минут.');
  }
  const token = (id) => signToken({ sub: id }, secret, TOKEN_TTL);
  function auth(req) {
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
    const p = m && verifyToken(m[1], secret);
    const u = p && one('SELECT * FROM users WHERE id=?', p.sub);
    if (!u) throw new HttpError(401, 'Войдите в аккаунт заново');
    return u;
  }
  function register(b) {
    const email = str(b.email, 120).toLowerCase(), name = str(b.name, 30), pw = typeof b.password === 'string' ? b.password : '';
    const gender = b.gender === 'f' ? 'f' : 'm';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw bad('Укажите корректную почту');
    if (pw.length < 8 || pw.length > 200) throw bad('Пароль: минимум 8 символов');
    if (!name) throw bad('Укажите имя');
    if (one('SELECT 1 FROM users WHERE email=?', email)) throw new HttpError(409, 'Эта почта уже зарегистрирована');
    let hid;
    const code = str(b.inviteCode, 40).toUpperCase();
    if (code) {
      const hh = one('SELECT id FROM households WHERE code=?', code);
      if (!hh) throw bad('Код приглашения не найден');
      if (members(hh.id).length >= 2) throw bad('В этой паре уже два участника');
      hid = hh.id;
    } else hid = newHousehold().id;
    const id = crypto.randomUUID();
    run('INSERT INTO users(id,email,name,gender,pass,household_id,created_at) VALUES(?,?,?,?,?,?,?)', id, email, name, gender, hashPassword(pw), hid, now());
    return { token: token(id), ...profile(one('SELECT * FROM users WHERE id=?', id)) };
  }
  function login(b) {
    const u = one('SELECT * FROM users WHERE email=?', str(b.email, 120).toLowerCase());
    if (!u || !checkPassword(typeof b.password === 'string' ? b.password : '', u.pass)) throw new HttpError(401, 'Неверная почта или пароль');
    return { token: token(u.id), ...profile(u) };
  }
  function join(u, b) {
    const code = str(b.code, 40).toUpperCase();
    const hh = one('SELECT id FROM households WHERE code=?', code);
    if (!hh) throw bad('Код приглашения не найден');
    if (hh.id === u.household_id) throw bad('Вы уже в этой паре');
    if (members(u.household_id).length > 1) throw bad('Сначала отвяжитесь от текущей пары');
    if (members(hh.id).length >= 2) throw bad('В этой паре уже два участника');
    const old = u.household_id;
    run('UPDATE users SET household_id=? WHERE id=?', hh.id, u.id);
    dropIfEmpty(old);
    return profile(one('SELECT * FROM users WHERE id=?', u.id));
  }
  function leave(u) {
    if (members(u.household_id).length > 1) {
      const h = newHousehold();
      run('UPDATE users SET household_id=? WHERE id=?', h.id, u.id);
    }
    return profile(one('SELECT * FROM users WHERE id=?', u.id));
  }

  /* ───── данные ───── */
  function sync(u, url) {
    const known = {};
    for (const p of (url.searchParams.get('known') || '').split(',')) { const [k, v] = p.split(':'); if (k) known[k] = +v; }
    const out = { ...profile(u), h: {}, u: {}, partner: null };
    for (const r of all('SELECT key,value,version FROM hstate WHERE household_id=?', u.household_id))
      out.h[r.key] = known['h.' + r.key] === r.version ? { version: r.version } : { version: r.version, value: JSON.parse(r.value) };
    for (const r of all('SELECT key,value,version FROM ustate WHERE user_id=?', u.id))
      out.u[r.key] = known['u.' + r.key] === r.version ? { version: r.version } : { version: r.version, value: JSON.parse(r.value) };
    const p = members(u.household_id).find((m) => m.id !== u.id);
    if (p) {
      out.partner = { id: p.id, name: p.name, gender: p.gender, u: {} };
      for (const r of all("SELECT key,value,version FROM ustate WHERE user_id=? AND key IN ('prefs','nut')", p.id))
        out.partner.u[r.key] = { version: r.version, value: JSON.parse(r.value) };
    }
    return out;
  }
  function putState(u, scope, key, body) {
    if (!(scope === 'h' ? H_KEYS : U_KEYS).has(key)) throw bad('Неизвестный раздел данных');
    if (typeof body.value !== 'object' || body.value === null) throw bad('Нужно поле value (объект или массив)');
    const base = Number.isInteger(body.baseVersion) ? body.baseVersion : 0;
    const text = JSON.stringify(body.value);
    if (Buffer.byteLength(text) > 5 * 1024 * 1024) throw new HttpError(413, 'Слишком большой объём данных');
    const t = scope === 'h' ? 'hstate' : 'ustate', col = scope === 'h' ? 'household_id' : 'user_id', id = scope === 'h' ? u.household_id : u.id;
    db.exec('BEGIN IMMEDIATE');
    try {
      const cur = one(`SELECT value,version FROM ${t} WHERE ${col}=? AND key=?`, id, key), v = cur ? cur.version : 0;
      if (v !== base) { db.exec('ROLLBACK'); return { status: 409, body: { error: 'Данные уже изменил другой участник', version: v, value: cur ? JSON.parse(cur.value) : null } }; }
      if (scope === 'h') run('INSERT OR REPLACE INTO hstate(household_id,key,value,version,updated_at,updated_by) VALUES(?,?,?,?,?,?)', id, key, text, v + 1, now(), u.id);
      else run('INSERT OR REPLACE INTO ustate(user_id,key,value,version,updated_at) VALUES(?,?,?,?,?)', id, key, text, v + 1, now());
      db.exec('COMMIT');
      if (scope === 'h') afterPut(u, key, cur ? JSON.parse(cur.value) : null, body.value);
      return { status: 200, body: { version: v + 1 } };
    } catch (e) { try { db.exec('ROLLBACK'); } catch {} throw e; }
  }
  /* ───── пуш-уведомления партнёру ───── */
  const pending = new Set();
  const track = (p) => { pending.add(p); p.finally(() => pending.delete(p)); };
  function afterPut(u, key, oldValue, newValue) {
    if (!push || !push.enabled) return;
    let evs = []; try { evs = diffEvents(key, oldValue, newValue); } catch { return; }
    for (const ev of evs) track(sendToPartner(u, ev).catch((e) => console.error('push:', e.message)));
  }
  async function sendToPartner(u, ev) {
    for (const m of members(u.household_id)) {
      if (m.id === u.id) continue;
      const toks = all('SELECT token,cats FROM push_tokens WHERE user_id=?', m.id).filter((t) => t.cats.split(',').includes(ev.type));
      if (!toks.length) continue;
      const t = now(), names = mergeNames(one('SELECT items,at FROM push_recent WHERE user_id=? AND type=?', m.id, ev.type), ev.names, t);
      run('INSERT OR REPLACE INTO push_recent(user_id,type,items,at) VALUES(?,?,?,?)', m.id, ev.type, JSON.stringify(names), t);
      const msg = buildMessage(ev.type, names, { name: u.name, gender: u.gender });
      for (const tk of toks) {
        const r = await push.send(tk.token, { ...msg, tag: ev.type, data: { type: ev.type, ...(ev.uid ? { uid: ev.uid } : {}) } });
        if (r.dead) run('DELETE FROM push_tokens WHERE token=?', tk.token);
      }
    }
  }
  function pushRegister(u, b) {
    const token = str(b.token, 512);
    if (token.length < 20 || /\s/.test(token)) throw bad('Некорректный токен устройства');
    const cats = (Array.isArray(b.cats) ? b.cats : CATS).filter((c) => CATS.includes(c)), t = now();
    run('INSERT INTO push_tokens(token,user_id,platform,cats,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(token) DO UPDATE SET user_id=excluded.user_id, platform=excluded.platform, cats=excluded.cats, updated_at=excluded.updated_at',
      token, u.id, str(b.platform, 12) || 'android', cats.join(','), t, t);
    run('DELETE FROM push_tokens WHERE user_id=? AND token NOT IN (SELECT token FROM push_tokens WHERE user_id=? ORDER BY updated_at DESC LIMIT 5)', u.id, u.id);
    return { ok: true, enabled: !!(push && push.enabled) };
  }
  function saveMedia(u, req, b) {
    const m = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/.exec(b.dataUrl || '');
    if (!m) throw bad('Нужна картинка PNG, JPEG, WebP или GIF');
    const buf = Buffer.from(m[2], 'base64');
    if (!buf.length || buf.length > 8 * 1024 * 1024) throw bad('Картинка пустая или больше 8 МБ');
    const id = crypto.randomBytes(16).toString('hex'), ext = IMG[m[1]];
    fs.writeFileSync(path.join(mediaDir, `${id}.${ext}`), buf);
    run('INSERT INTO media(id,household_id,ext,created_at) VALUES(?,?,?,?)', id, u.household_id, ext, now());
    const base = publicUrl || `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}`;
    return { url: `${base}/api/v1/media/${id}.${ext}` };
  }

  /* ───── HTTP ───── */
  function readJson(req, limitBytes = 1e6) {
    return new Promise((ok, fail) => {
      let n = 0, dead = false; const ch = [];
      req.on('data', (c) => { n += c.length; if (n > limitBytes) { if (!dead) { dead = true; fail(new HttpError(413, 'Слишком большой запрос')); } return; } ch.push(c); });
      req.on('end', () => { if (dead) return; if (!n) return ok({}); try { ok(JSON.parse(Buffer.concat(ch).toString('utf8'))); } catch { fail(bad('Некорректный JSON')); } });
      req.on('error', fail);
    });
  }
  const json = (res, code, obj) => { const b = JSON.stringify(obj); res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(b); };

  async function api(req, res, url) {
    const p = url.pathname, m = req.method;
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    if (p === '/api/v1/auth/register' && m === 'POST') { limit(ip); return json(res, 201, register(await readJson(req))); }
    if (p === '/api/v1/auth/login' && m === 'POST') { limit(ip); return json(res, 200, login(await readJson(req))); }
    const u = auth(req);
    if (p === '/api/v1/me' && m === 'GET') return json(res, 200, profile(u));
    if (p === '/api/v1/me' && m === 'PATCH') {
      const b = await readJson(req), name = str(b.name, 30) || u.name, gender = b.gender === 'f' ? 'f' : b.gender === 'm' ? 'm' : u.gender;
      run('UPDATE users SET name=?, gender=? WHERE id=?', name, gender, u.id);
      return json(res, 200, profile(one('SELECT * FROM users WHERE id=?', u.id)));
    }
    if (p === '/api/v1/sync' && m === 'GET') return json(res, 200, sync(u, url));
    if (p === '/api/v1/household/join' && m === 'POST') return json(res, 200, join(u, await readJson(req)));
    if (p === '/api/v1/household/leave' && m === 'POST') return json(res, 200, leave(u));
    if (p === '/api/v1/media' && m === 'POST') return json(res, 201, saveMedia(u, req, await readJson(req, 12e6)));
    if (p === '/api/v1/push/config' && m === 'GET') return json(res, 200, { enabled: !!(push && push.enabled) });
    if (p === '/api/v1/push/register' && m === 'POST') return json(res, 200, pushRegister(u, await readJson(req)));
    if (p === '/api/v1/push/unregister' && m === 'POST') { const b = await readJson(req); run('DELETE FROM push_tokens WHERE token=? AND user_id=?', str(b.token, 512), u.id); return json(res, 200, { ok: true }); }
    if (p === '/api/v1/prices/providers' && m === 'GET') return json(res, 200, { providers: publicProviders() });
    if (p === '/api/v1/prices/lookup' && m === 'POST') { const r = await priceLookup(await readJson(req, 1e5)); if (r.error) throw bad(r.error); return json(res, 200, r); }
    const mm = /^\/api\/v1\/state\/(h|u)\/([a-z]+)$/.exec(p);
    if (mm && m === 'PUT') { const r = putState(u, mm[1], mm[2], await readJson(req, 6e6)); return json(res, r.status, r.body); }
    throw new HttpError(404, 'Не найдено');
  }
  function serveMedia(res, file) {
    const m = /^([0-9a-f]{32})\.(png|jpg|webp|gif)$/.exec(file);
    const f = m && path.join(mediaDir, file);
    if (!f || !fs.existsSync(f)) return json(res, 404, { error: 'Не найдено' });
    res.writeHead(200, { 'Content-Type': IMG_MIME[m[2]], 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
    fs.createReadStream(f).pipe(res);
  }
  function serveStatic(req, res, pathname) {
    if (!webDir || (req.method !== 'GET' && req.method !== 'HEAD')) return json(res, 404, { error: 'Не найдено' });
    const root = path.resolve(webDir);
    let rel; try { rel = decodeURIComponent(pathname); } catch { return json(res, 400, { error: 'Плохой адрес' }); }
    let f = path.resolve(root, '.' + rel);
    if (f !== root && !f.startsWith(root + path.sep)) return json(res, 404, { error: 'Не найдено' });
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { if (path.extname(rel)) return json(res, 404, { error: 'Не найдено' }); f = path.join(root, 'index.html'); }
    const ext = path.extname(f);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': ext === '.html' || f.endsWith('config.js') || ext === '.webmanifest' ? 'no-cache' : 'public, max-age=86400' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(f).pipe(res);
  }
  async function handle(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type,X-Auth-Token');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    const url = new URL(req.url, 'http://x'), p = url.pathname;
    try {
      if (p === '/healthz' || p === '/api/v1/health') return json(res, 200, { ok: true });
      if (req.method === 'GET' && p.startsWith('/api/v1/media/')) return serveMedia(res, p.slice(14));
      if (p.startsWith('/api/')) return await api(req, res, url);
      return serveStatic(req, res, p);
    } catch (e) {
      if (e instanceof HttpError) return json(res, e.status, { error: e.message });
      if (/UNIQUE/.test(String(e && e.message))) return json(res, 409, { error: 'Такая запись уже есть' });
      console.error(e); return json(res, 500, { error: 'Внутренняя ошибка сервера' });
    }
  }
  const server = http.createServer((req, res) => { handle(req, res); });
  return { server, db, push, pushIdle: () => Promise.all([...pending]), close: () => new Promise((ok) => { server.close(() => { try { db.close(); } catch {} ok(); }); server.closeAllConnections?.(); }) };
}
