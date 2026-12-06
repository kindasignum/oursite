// Консистентная копия базы без остановки сервера. Хранит последние 14 копий.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const dir = process.env.DATA_DIR || './data', out = path.join(dir, 'backups');
fs.mkdirSync(out, { recursive: true });
const d = new Date(), p = (n) => String(n).padStart(2, '0');
const file = path.join(out, `kitchen-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.db`);
const db = new DatabaseSync(path.join(dir, 'kitchen.db'));
db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
db.close();
const old = fs.readdirSync(out).filter((f) => f.endsWith('.db')).sort().slice(0, -14);
for (const f of old) fs.unlinkSync(path.join(out, f));
console.log('Резервная копия:', file);
