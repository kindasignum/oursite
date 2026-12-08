// Собирает сайт и кладёт его в apps/mobile/www с адресом вашего сервера. Затем это упаковывается в APK.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const here = import.meta.dirname, www = path.join(here, '..', 'www'), webDir = path.join(here, '..', '..', 'web');
const envFile = path.join(here, '..', '.env');
if (fs.existsSync(envFile))
  for (const l of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) { const m = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(l); if (m && !l.trim().startsWith('#') && !process.env[m[1]]) process.env[m[1]] = m[2]; }
const api = (process.env.API_BASE_URL || '').trim().replace(/\/+$/, '');
if (!/^https:\/\/[^/\s]+/.test(api)) {
  console.error('Не задан адрес сервера. Создайте файл apps/mobile/.env со строкой API_BASE_URL=https://ваш-домен');
  process.exit(1);
}
// Пуши от партнёра включаем, только если подключён Firebase (иначе плагин при запуске упал бы)
const push = fs.existsSync(path.join(here, '..', 'google-services.json')) || !!process.env.GOOGLE_SERVICES_JSON_FILE;
execFileSync(process.execPath, [path.join(webDir, 'scripts', 'build.mjs')], { stdio: 'inherit', env: { ...process.env, API_BASE_URL: api, PUSH_ENABLED: push ? '1' : '0' } });
fs.rmSync(www, { recursive: true, force: true });
fs.cpSync(path.join(webDir, 'dist'), www, { recursive: true });
console.log(`mobile: сайт скопирован в ${www}, сервер: ${api}`);
