// Подключает к созданному Android-проекту (apps/mobile/android) то, чего нет в шаблоне Capacitor:
//  - таймер готовки с уведомлением и прогрессом (папка native/) и сигнал по окончании;
//  - разрешения на уведомления и службу таймера в AndroidManifest.xml;
//  - ключ Firebase (apps/mobile/google-services.json) для пушей от партнёра, если он есть.
// Запускается после `npx cap add android` и `npx cap sync android`. Повторный запуск безопасен.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'capacitor.config.json'), 'utf8'));
const pkg = cfg.appId;
const android = path.join(root, 'android'), app = path.join(android, 'app'), main = path.join(app, 'src', 'main');
if (!fs.existsSync(main)) { console.error('Нет папки android. Сначала выполните: npx cap add android'); process.exit(1); }
const read = (f) => fs.readFileSync(f, 'utf8'), write = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); };

// 1. Java-классы
const javaDir = path.join(main, 'java', ...pkg.split('.'));
const src = path.join(root, 'native', 'java');
for (const f of fs.readdirSync(src)) write(path.join(javaDir, f), read(path.join(src, f)).replaceAll('__PACKAGE__', pkg));
write(path.join(javaDir, 'MainActivity.java'), `package ${pkg};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CookTimerPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
`);
fs.cpSync(path.join(root, 'native', 'res'), path.join(main, 'res'), { recursive: true });

// 2. Манифест: разрешения и компоненты
const mf = path.join(main, 'AndroidManifest.xml');
let m = read(mf);
const perms = ['POST_NOTIFICATIONS', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_SPECIAL_USE', 'USE_EXACT_ALARM', 'VIBRATE', 'WAKE_LOCK']
  .filter((p) => !m.includes(`android.permission.${p}"`)).map((p) => `    <uses-permission android:name="android.permission.${p}" />`);
if (!m.includes('android.permission.SCHEDULE_EXACT_ALARM"')) perms.push('    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" android:maxSdkVersion="32" />');
if (perms.length) m = m.replace(/<application/, `<!-- Наша кухня: уведомления и таймер -->\n${perms.join('\n')}\n\n    <application`);
if (!m.includes('.TimerService')) m = m.replace(/<\/application>/, `    <service android:name=".TimerService" android:exported="false" android:foregroundServiceType="specialUse">
            <property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE" android:value="cooking_timer" />
        </service>
        <receiver android:name=".TimerAlarmReceiver" android:exported="false" />
    </application>`);
write(mf, m);

// 3. Firebase (пуши от партнёра)
const gsSrc = process.env.GOOGLE_SERVICES_JSON_FILE || path.join(root, 'google-services.json');
if (fs.existsSync(gsSrc)) {
  const gs = JSON.parse(read(gsSrc));
  const ok = (gs.client || []).some((c) => c.client_info && c.client_info.android_client_info && c.client_info.android_client_info.package_name === pkg);
  if (!ok) { console.error(`google-services.json не подходит: в нём нет Android-приложения с именем пакета ${pkg}. Добавьте такое приложение в Firebase и скачайте файл заново.`); process.exit(1); }
  fs.copyFileSync(gsSrc, path.join(app, 'google-services.json'));
  // Шаблон Capacitor уже подключает плагин google-services, если файл на месте. Проверяем и добавляем, если нет.
  const gApp = path.join(app, 'build.gradle'), gRoot = path.join(android, 'build.gradle');
  if (!/com\.google\.gms\.google-services/.test(read(gApp))) fs.appendFileSync(gApp, "\napply plugin: 'com.google.gms.google-services'\n");
  if (!/com\.google\.gms:google-services/.test(read(gRoot))) write(gRoot, read(gRoot).replace(/(buildscript\s*\{[\s\S]*?dependencies\s*\{)/, "$1\n        classpath 'com.google.gms:google-services:4.4.2'"));
  console.log('android: Firebase подключён (пуши от партнёра включены)');
} else {
  console.log('android: google-services.json не найден, пуши от партнёра выключены (таймер готовки работает). См. apps/mobile/PUSH.md');
}
console.log('android: таймер и уведомления подключены, пакет ' + pkg);
