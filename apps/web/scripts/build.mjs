// Сборка без зависимостей: склеивает css/js-модули по номерам и пишет папку dist/.
// Порядок файлов важен (01-, 02-, ...): это обычные скрипты с общей областью видимости.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
const src = path.join(root, 'src'), pub = path.join(root, 'public'), out = path.join(root, 'dist');
const cat = (dir, ext) => fs.readdirSync(path.join(src, dir)).filter((f) => f.endsWith(ext)).sort()
  .map((f) => fs.readFileSync(path.join(src, dir, f), 'utf8')).join('');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const css = cat('css', '.css'), js = cat('js', '.js');
const v = crypto.createHash('sha1').update(css + js).digest('hex').slice(0, 8);

fs.writeFileSync(path.join(out, 'app.css'), css);
fs.writeFileSync(path.join(out, 'app.js'), js);
fs.writeFileSync(path.join(out, 'index.html'), fs.readFileSync(path.join(src, 'index.template.html'), 'utf8').replaceAll('__V__', v));
// Адрес сервера. Для сайта на том же домене, что и сервер, оставляем пустым.
// PUSH: в APK включается, когда подключён Firebase (apps/mobile/google-services.json), см. apps/mobile/PUSH.md
const cfg = { API_BASE_URL: process.env.API_BASE_URL || '', MODE: process.env.APP_MODE || 'online', PUSH: process.env.PUSH_ENABLED === '1' };
fs.writeFileSync(path.join(out, 'config.js'), `window.APP_CONFIG=${JSON.stringify(cfg)};\n`);
for (const f of fs.readdirSync(pub)) fs.copyFileSync(path.join(pub, f), path.join(out, f));
console.log(`web: собрано в ${out} (версия ${v}, режим ${cfg.MODE}, API «${cfg.API_BASE_URL || 'тот же домен'}», push ${cfg.PUSH ? 'вкл' : 'выкл'})`);
