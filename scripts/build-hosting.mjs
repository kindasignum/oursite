// Готовит папку dist-hosting/ для загрузки на обычный хостинг (PHP + MySQL): сайт + PHP-сервер.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'dist-hosting');
execFileSync(process.execPath, [path.join(root, 'apps/web/scripts/build.mjs')], { stdio: 'inherit', env: { ...process.env, API_BASE_URL: '', APP_MODE: 'online' } });
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'apps/web/dist'), out, { recursive: true });
const php = path.join(root, 'apps/api-php'), api = path.join(out, 'api');
fs.mkdirSync(path.join(api, 'storage'), { recursive: true });
for (const f of ['index.php', 'check.php', 'config.sample.php', 'prices.php', 'push.php']) fs.copyFileSync(path.join(php, f), path.join(api, f));
fs.copyFileSync(path.join(php, 'htaccess.txt'), path.join(out, '.htaccess'));
fs.writeFileSync(path.join(api, 'storage', 'README.txt'), 'Служебная папка: здесь лежат загруженные картинки. Не удаляйте.\n');
console.log('hosting: готово, содержимое папки dist-hosting загрузите в папку сайта на хостинге');
