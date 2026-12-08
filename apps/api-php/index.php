<?php
// «Наша кухня»: сервер для обычного хостинга (PHP + MySQL).
// Адреса и ответы те же, что у Node-версии (apps/api), поэтому сайт и приложение работают с любой из них.

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET,POST,PUT,PATCH,OPTIONS');
header('Access-Control-Allow-Headers: Authorization,Content-Type,X-Auth-Token');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }

class HttpError extends Exception {
    public $status;
    public function __construct($status, $msg) { parent::__construct($msg); $this->status = $status; }
}
function jenc($v) { return json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION); }
function out($code, $raw) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo $raw;
    exit;
}
function bad($m) { return new HttpError(400, $m); }
function now_ms() { return (int) round(microtime(true) * 1000); }
function s($v, $max) {
    if (!is_string($v)) return '';
    $v = trim($v);
    return function_exists('mb_substr') ? mb_substr($v, 0, $max, 'UTF-8') : substr($v, 0, $max);
}

require_once __DIR__ . '/prices.php';
require_once __DIR__ . '/push.php';

$CFG = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : null;

/* ───── база данных ───── */
function db() {
    global $CFG;
    static $pdo = null;
    if ($pdo) return $pdo;
    $pdo = new PDO(
        'mysql:host=' . ($CFG['db_host'] ?? 'localhost') . ';dbname=' . $CFG['db_name'] . ';charset=utf8mb4',
        $CFG['db_user'], $CFG['db_pass'],
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
    );
    migrate($pdo);
    return $pdo;
}
function migrate($pdo) {
    $dir = __DIR__ . '/storage';
    if (!is_dir($dir)) @mkdir($dir, 0755, true);
    $flag = $dir . '/.migrated-1';
    $t = ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';
    if (!is_file($flag)) {
    $pdo->exec('CREATE TABLE IF NOT EXISTS households(id CHAR(36) NOT NULL PRIMARY KEY, code VARCHAR(20) NOT NULL UNIQUE, created_at BIGINT NOT NULL)' . $t);
    $pdo->exec('CREATE TABLE IF NOT EXISTS users(id CHAR(36) NOT NULL PRIMARY KEY, email VARCHAR(190) NOT NULL UNIQUE, name VARCHAR(60) NOT NULL, gender CHAR(1) NOT NULL DEFAULT \'m\', pass VARCHAR(255) NOT NULL, household_id CHAR(36) NOT NULL, created_at BIGINT NOT NULL, KEY users_household (household_id))' . $t);
    $pdo->exec('CREATE TABLE IF NOT EXISTS hstate(household_id CHAR(36) NOT NULL, k VARCHAR(40) NOT NULL, value LONGTEXT NOT NULL, version INT NOT NULL, updated_at BIGINT NOT NULL, updated_by CHAR(36) NULL, PRIMARY KEY(household_id, k))' . $t);
    $pdo->exec('CREATE TABLE IF NOT EXISTS ustate(user_id CHAR(36) NOT NULL, k VARCHAR(40) NOT NULL, value LONGTEXT NOT NULL, version INT NOT NULL, updated_at BIGINT NOT NULL, PRIMARY KEY(user_id, k))' . $t);
    $pdo->exec('CREATE TABLE IF NOT EXISTS media(id CHAR(32) NOT NULL PRIMARY KEY, household_id CHAR(36) NOT NULL, ext VARCHAR(5) NOT NULL, created_at BIGINT NOT NULL)' . $t);
    $pdo->exec('CREATE TABLE IF NOT EXISTS rate(ip VARCHAR(64) NOT NULL PRIMARY KEY, n INT NOT NULL, reset_at BIGINT NOT NULL)' . $t);
    @file_put_contents($flag, '1');
    }
    $flag2 = $dir . '/.migrated-2'; // устройства для пуш-уведомлений
    if (!is_file($flag2)) {
        $pdo->exec('CREATE TABLE IF NOT EXISTS push_tokens(h CHAR(40) NOT NULL PRIMARY KEY, token VARCHAR(512) NOT NULL, user_id CHAR(36) NOT NULL, platform VARCHAR(12) NOT NULL DEFAULT \'android\', cats VARCHAR(40) NOT NULL, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL, KEY push_tokens_user(user_id))' . $t);
        $pdo->exec('CREATE TABLE IF NOT EXISTS push_recent(user_id CHAR(36) NOT NULL, type VARCHAR(10) NOT NULL, items TEXT NOT NULL, at BIGINT NOT NULL, PRIMARY KEY(user_id, type))' . $t);
        @file_put_contents($flag2, '1');
    }
}
function q($sql, $a = []) { $st = db()->prepare($sql); $st->execute($a); return $st; }
function one($sql, $a = []) { $r = q($sql, $a)->fetch(); return $r ? $r : null; }
function rows($sql, $a = []) { return q($sql, $a)->fetchAll(); }

/* ───── пары ───── */
function uuid() {
    $d = random_bytes(16);
    $d[6] = chr((ord($d[6]) & 0x0f) | 0x40);
    $d[8] = chr((ord($d[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($d), 4));
}
function gen_code() {
    $A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $c = '';
    for ($i = 0; $i < 6; $i++) $c .= $A[random_int(0, strlen($A) - 1)];
    return 'KITCHEN-' . $c;
}
function new_household() {
    for ($i = 0; $i < 20; $i++) {
        $id = uuid();
        try { q('INSERT INTO households(id,code,created_at) VALUES(?,?,?)', [$id, gen_code(), now_ms()]); return $id; }
        catch (PDOException $e) { if ($e->getCode() !== '23000') throw $e; }
    }
    throw new HttpError(500, 'Не удалось создать пару');
}
function members($hid) { return rows('SELECT id,name,gender FROM users WHERE household_id=? ORDER BY created_at', [$hid]); }
function profile($u) {
    $hh = one('SELECT id,code FROM households WHERE id=?', [$u['household_id']]);
    return [
        'user' => ['id' => $u['id'], 'email' => $u['email'], 'name' => $u['name'], 'gender' => $u['gender']],
        'household' => ['id' => $hh['id'], 'code' => $hh['code'], 'members' => members($hh['id'])],
    ];
}
function drop_if_empty($hid) {
    if (one('SELECT 1 AS x FROM users WHERE household_id=?', [$hid])) return;
    q('DELETE FROM hstate WHERE household_id=?', [$hid]);
    foreach (rows('SELECT id,ext FROM media WHERE household_id=?', [$hid]) as $m) @unlink(__DIR__ . '/storage/media/' . $m['id'] . '.' . $m['ext']);
    q('DELETE FROM media WHERE household_id=?', [$hid]);
    q('DELETE FROM households WHERE id=?', [$hid]);
}

/* ───── авторизация ───── */
function b64u($x) { return rtrim(strtr(base64_encode($x), '+/', '-_'), '='); }
function b64d($x) { return base64_decode(strtr($x, '-_', '+/')); }
function sign_token($id) {
    global $CFG;
    $h = b64u('{"alg":"HS256","typ":"JWT"}');
    $p = b64u(jenc(['sub' => $id, 'exp' => time() + 5184000]));
    return $h . '.' . $p . '.' . b64u(hash_hmac('sha256', $h . '.' . $p, $CFG['secret'], true));
}
function verify_token($t) {
    global $CFG;
    $x = explode('.', $t);
    if (count($x) !== 3) return null;
    if (!hash_equals(b64u(hash_hmac('sha256', $x[0] . '.' . $x[1], $CFG['secret'], true)), $x[2])) return null;
    $p = json_decode(b64d($x[1]), true);
    return ($p && ($p['exp'] ?? 0) > time()) ? $p : null;
}
function bearer() {
    if (!empty($_SERVER['HTTP_X_AUTH_TOKEN'])) return trim($_SERVER['HTTP_X_AUTH_TOKEN']);
    foreach (['HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION'] as $k)
        if (!empty($_SERVER[$k]) && preg_match('/^Bearer (.+)$/', $_SERVER[$k], $m)) return $m[1];
    if (function_exists('getallheaders'))
        foreach (getallheaders() as $n => $v) {
            if (strcasecmp($n, 'X-Auth-Token') === 0) return trim($v);
            if (strcasecmp($n, 'Authorization') === 0 && preg_match('/^Bearer (.+)$/', $v, $m)) return $m[1];
        }
    return '';
}
function auth() {
    $p = verify_token(bearer());
    $u = $p ? one('SELECT * FROM users WHERE id=?', [$p['sub']]) : null;
    if (!$u) throw new HttpError(401, 'Войдите в аккаунт заново');
    return $u;
}
function limit() {
    $xf = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '';
    $ip = substr(trim(explode(',', $xf !== '' ? $xf : ($_SERVER['REMOTE_ADDR'] ?? '?'))[0]), 0, 64);
    $t = time();
    q('DELETE FROM rate WHERE reset_at<?', [$t]);
    q('INSERT INTO rate(ip,n,reset_at) VALUES(?,1,?) ON DUPLICATE KEY UPDATE n=n+1', [$ip, $t + 600]);
    $r = one('SELECT n FROM rate WHERE ip=?', [$ip]);
    if ($r && (int) $r['n'] > 60) throw new HttpError(429, 'Слишком много попыток. Подождите несколько минут.');
}
function body($limit = 1000000) {
    $raw = file_get_contents('php://input');
    if (strlen($raw) > $limit) throw new HttpError(413, 'Слишком большой запрос');
    if ($raw === '') return new stdClass();
    $j = json_decode($raw); // объекты остаются объектами: {} не превращается в []
    if (!is_object($j)) throw bad('Некорректный JSON');
    return $j;
}
function register($b) {
    $email = strtolower(s($b->email ?? '', 120));
    $name = s($b->name ?? '', 30);
    $pw = is_string($b->password ?? null) ? $b->password : '';
    $gender = ($b->gender ?? '') === 'f' ? 'f' : 'm';
    if (!preg_match('/^[^@\s]+@[^@\s]+\.[^@\s]+$/', $email)) throw bad('Укажите корректную почту');
    if (strlen($pw) < 8 || strlen($pw) > 72) throw bad('Пароль: от 8 до 72 символов');
    if ($name === '') throw bad('Укажите имя');
    if (one('SELECT 1 AS x FROM users WHERE email=?', [$email])) throw new HttpError(409, 'Эта почта уже зарегистрирована');
    $code = strtoupper(s($b->inviteCode ?? '', 40));
    if ($code !== '') {
        $hh = one('SELECT id FROM households WHERE code=?', [$code]);
        if (!$hh) throw bad('Код приглашения не найден');
        if (count(members($hh['id'])) >= 2) throw bad('В этой паре уже два участника');
        $hid = $hh['id'];
    } else $hid = new_household();
    $id = uuid();
    q('INSERT INTO users(id,email,name,gender,pass,household_id,created_at) VALUES(?,?,?,?,?,?,?)', [$id, $email, $name, $gender, password_hash($pw, PASSWORD_DEFAULT), $hid, now_ms()]);
    return array_merge(['token' => sign_token($id)], profile(one('SELECT * FROM users WHERE id=?', [$id])));
}
function login($b) {
    $u = one('SELECT * FROM users WHERE email=?', [strtolower(s($b->email ?? '', 120))]);
    $pw = is_string($b->password ?? null) ? $b->password : '';
    if (!$u || !password_verify($pw, $u['pass'])) throw new HttpError(401, 'Неверная почта или пароль');
    return array_merge(['token' => sign_token($u['id'])], profile($u));
}
function join_pair($u, $b) {
    $hh = one('SELECT id FROM households WHERE code=?', [strtoupper(s($b->code ?? '', 40))]);
    if (!$hh) throw bad('Код приглашения не найден');
    if ($hh['id'] === $u['household_id']) throw bad('Вы уже в этой паре');
    if (count(members($u['household_id'])) > 1) throw bad('Сначала отвяжитесь от текущей пары');
    if (count(members($hh['id'])) >= 2) throw bad('В этой паре уже два участника');
    $old = $u['household_id'];
    q('UPDATE users SET household_id=? WHERE id=?', [$hh['id'], $u['id']]);
    drop_if_empty($old);
    return profile(one('SELECT * FROM users WHERE id=?', [$u['id']]));
}
function leave_pair($u) {
    if (count(members($u['household_id'])) > 1) q('UPDATE users SET household_id=? WHERE id=?', [new_household(), $u['id']]);
    return profile(one('SELECT * FROM users WHERE id=?', [$u['id']]));
}

/* ───── данные ───── */
function sync_state($u) {
    $known = [];
    foreach (explode(',', (string) ($_GET['known'] ?? '')) as $p) { $kv = explode(':', $p); if (count($kv) === 2) $known[$kv[0]] = (int) $kv[1]; }
    $prof = profile($u);
    $item = function ($scope, $r) use ($known) {
        $v = (int) $r['version'];
        $same = (($known[$scope . '.' . $r['k']] ?? -1) === $v);
        return jenc($r['k']) . ':{"version":' . $v . ($same ? '}' : ',"value":' . $r['value'] . '}');
    };
    $h = [];
    foreach (rows('SELECT k,value,version FROM hstate WHERE household_id=?', [$u['household_id']]) as $r) $h[] = $item('h', $r);
    $mine = [];
    foreach (rows('SELECT k,value,version FROM ustate WHERE user_id=?', [$u['id']]) as $r) $mine[] = $item('u', $r);
    $partner = 'null';
    foreach ($prof['household']['members'] as $m) {
        if ($m['id'] === $u['id']) continue;
        $pu = [];
        foreach (rows("SELECT k,value,version FROM ustate WHERE user_id=? AND k IN ('prefs','nut')", [$m['id']]) as $r)
            $pu[] = jenc($r['k']) . ':{"version":' . (int) $r['version'] . ',"value":' . $r['value'] . '}';
        $partner = '{"id":' . jenc($m['id']) . ',"name":' . jenc($m['name']) . ',"gender":' . jenc($m['gender']) . ',"u":{' . implode(',', $pu) . '}}';
        break;
    }
    return '{"user":' . jenc($prof['user']) . ',"household":' . jenc($prof['household']) . ',"h":{' . implode(',', $h) . '},"u":{' . implode(',', $mine) . '},"partner":' . $partner . '}';
}
function put_state($u, $scope, $key, $b) {
    $okH = ['recipes', 'menu', 'pantry', 'shop', 'ny', 'nutdata'];
    $okU = ['prefs', 'nut'];
    if (!in_array($key, $scope === 'h' ? $okH : $okU, true)) throw bad('Неизвестный раздел данных');
    $val = $b->value ?? null;
    if (!is_object($val) && !is_array($val)) throw bad('Нужно поле value (объект или массив)');
    $base = (isset($b->baseVersion) && is_int($b->baseVersion)) ? $b->baseVersion : 0;
    $text = jenc($val);
    if (strlen($text) > 5 * 1024 * 1024) throw new HttpError(413, 'Слишком большой объём данных');
    $h = $scope === 'h';
    $tbl = $h ? 'hstate' : 'ustate';
    $col = $h ? 'household_id' : 'user_id';
    $id = $h ? $u['household_id'] : $u['id'];
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $st = $pdo->prepare("SELECT value,version FROM $tbl WHERE $col=? AND k=? FOR UPDATE");
        $st->execute([$id, $key]);
        $cur = $st->fetch();
        $v = $cur ? (int) $cur['version'] : 0;
        if ($v !== $base) {
            $pdo->rollBack();
            return [409, '{"error":"Данные уже изменил другой участник","version":' . $v . ',"value":' . ($cur ? $cur['value'] : 'null') . '}'];
        }
        $t = now_ms();
        if ($cur) {
            if ($h) $pdo->prepare('UPDATE hstate SET value=?,version=?,updated_at=?,updated_by=? WHERE household_id=? AND k=?')->execute([$text, $v + 1, $t, $u['id'], $id, $key]);
            else $pdo->prepare('UPDATE ustate SET value=?,version=?,updated_at=? WHERE user_id=? AND k=?')->execute([$text, $v + 1, $t, $id, $key]);
        } else {
            if ($h) $pdo->prepare('INSERT INTO hstate(household_id,k,value,version,updated_at,updated_by) VALUES(?,?,?,?,?,?)')->execute([$id, $key, $text, 1, $t, $u['id']]);
            else $pdo->prepare('INSERT INTO ustate(user_id,k,value,version,updated_at) VALUES(?,?,?,?,?)')->execute([$id, $key, $text, 1, $t]);
        }
        $pdo->commit();
        if ($h) push_after_put($u, $key, $cur ? json_decode($cur['value'], true) : null, json_decode($text, true));
        return [200, '{"version":' . ($v + 1) . '}'];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}

/* ───── картинки ───── */
function public_url() {
    global $CFG;
    $u = rtrim($CFG['public_url'] ?? '', '/');
    if ($u !== '') return $u;
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    return ($https ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');
}
function save_media($u, $b) {
    $d = $b->dataUrl ?? '';
    if (!is_string($d) || !preg_match('#^data:(image/(?:png|jpeg|webp|gif));base64,#', substr($d, 0, 60), $m)) throw bad('Нужна картинка PNG, JPEG, WebP или GIF');
    $bin = base64_decode(substr($d, strlen($m[0])), true);
    if ($bin === false || $bin === '' || strlen($bin) > 8 * 1024 * 1024) throw bad('Картинка пустая или больше 8 МБ');
    $ext = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp', 'image/gif' => 'gif'][$m[1]];
    $dir = __DIR__ . '/storage/media';
    if (!is_dir($dir) && !@mkdir($dir, 0755, true)) throw new HttpError(500, 'Нет прав на запись в папку api/storage');
    $id = bin2hex(random_bytes(16));
    if (file_put_contents($dir . '/' . $id . '.' . $ext, $bin) === false) throw new HttpError(500, 'Не удалось сохранить картинку');
    q('INSERT INTO media(id,household_id,ext,created_at) VALUES(?,?,?,?)', [$id, $u['household_id'], $ext, now_ms()]);
    return ['url' => public_url() . '/api/v1/media/' . $id . '.' . $ext];
}
function serve_media($id, $ext) {
    $f = __DIR__ . '/storage/media/' . $id . '.' . $ext;
    if (!is_file($f)) out(404, '{"error":"Не найдено"}');
    $mt = ['png' => 'image/png', 'jpg' => 'image/jpeg', 'webp' => 'image/webp', 'gif' => 'image/gif'][$ext];
    header('Content-Type: ' . $mt);
    header('Cache-Control: public, max-age=31536000, immutable');
    header('X-Content-Type-Options: nosniff');
    header('Content-Length: ' . filesize($f));
    readfile($f);
    exit;
}

/* ───── маршруты ───── */
function run() {
    global $CFG;
    if (!is_array($CFG)) throw new HttpError(500, 'Не найден файл api/config.php: переименуйте config.sample.php в config.php и заполните его');
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    $pos = strpos((string) $path, '/api/v1');
    $r = $pos === false ? '/' : (string) substr($path, $pos + 7);
    if ($r === '') $r = '/';
    if ($r === '/health') out(200, '{"ok":true}');
    if ($method === 'GET' && preg_match('#^/media/([0-9a-f]{32})\.(png|jpg|webp|gif)$#', $r, $m)) serve_media($m[1], $m[2]);
    if ($r === '/auth/register' && $method === 'POST') { limit(); out(201, jenc(register(body()))); }
    if ($r === '/auth/login' && $method === 'POST') { limit(); out(200, jenc(login(body()))); }
    $u = auth();
    if ($r === '/me' && $method === 'GET') out(200, jenc(profile($u)));
    if ($r === '/me' && $method === 'PATCH') {
        $b = body();
        $name = s($b->name ?? '', 30);
        if ($name === '') $name = $u['name'];
        $g = $b->gender ?? '';
        $gender = $g === 'f' ? 'f' : ($g === 'm' ? 'm' : $u['gender']);
        q('UPDATE users SET name=?, gender=? WHERE id=?', [$name, $gender, $u['id']]);
        out(200, jenc(profile(one('SELECT * FROM users WHERE id=?', [$u['id']]))));
    }
    if ($r === '/sync' && $method === 'GET') out(200, sync_state($u));
    if ($r === '/household/join' && $method === 'POST') out(200, jenc(join_pair($u, body())));
    if ($r === '/household/leave' && $method === 'POST') out(200, jenc(leave_pair($u)));
    if ($r === '/media' && $method === 'POST') out(201, jenc(save_media($u, body(12000000))));
    if ($r === '/push/config' && $method === 'GET') out(200, jenc(['enabled' => push_enabled()]));
    if ($r === '/push/register' && $method === 'POST') out(200, jenc(push_register($u, body())));
    if ($r === '/push/unregister' && $method === 'POST') { $b = body(); q('DELETE FROM push_tokens WHERE h=? AND user_id=?', [sha1(s($b->token ?? '', 512)), $u['id']]); out(200, '{"ok":true}'); }
    if ($r === '/prices/providers' && $method === 'GET') out(200, jenc(['providers' => price_providers_public()]));
    if ($r === '/prices/lookup' && $method === 'POST') out(200, jenc(price_lookup(body(100000))));
    if ($method === 'PUT' && preg_match('#^/state/(h|u)/([a-z]+)$#', $r, $m)) {
        $res = put_state($u, $m[1], $m[2], body(6000000));
        out($res[0], $res[1]);
    }
    throw new HttpError(404, 'Не найдено');
}

try {
    run();
} catch (HttpError $e) {
    out($e->status, jenc(['error' => $e->getMessage()]));
} catch (PDOException $e) {
    if ($e->getCode() === '23000') out(409, '{"error":"Такая запись уже есть"}');
    error_log('kitchen: ' . $e->getMessage());
    out(500, '{"error":"Ошибка базы данных. Откройте /api/check.php и проверьте настройки"}');
} catch (Throwable $e) {
    error_log('kitchen: ' . $e->getMessage());
    out(500, '{"error":"Внутренняя ошибка сервера"}');
}
