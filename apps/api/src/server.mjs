import { createApp } from './app.mjs';
import { createPush, loadServiceAccount } from './push.mjs';

const prod = process.env.NODE_ENV === 'production';
const secret = process.env.JWT_SECRET || (prod ? '' : 'dev-secret-change-me-please');
if (secret.length < 16) { console.error('Задайте JWT_SECRET (минимум 16 символов) в файле .env'); process.exit(1); }

const app = createApp({
  dataDir: process.env.DATA_DIR || './data',
  secret,
  webDir: process.env.WEB_DIR || '',
  publicUrl: (process.env.PUBLIC_URL || '').replace(/\/+$/, ''),
  push: createPush({ serviceAccount: loadServiceAccount() }),
});
const port = +process.env.PORT || 3000;
console.log(app.push && app.push.enabled ? 'Пуш-уведомления: включены (Firebase)' : 'Пуш-уведомления: выключены (не задан ключ Firebase, см. README)');
app.server.listen(port, process.env.HOST || '0.0.0.0', () => console.log(`Наша кухня: сервер запущен на порту ${port}`));
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => app.close().then(() => process.exit(0)));
