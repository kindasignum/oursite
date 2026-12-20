<?php
// Пуш-уведомления партнёру через Firebase Cloud Messaging (HTTP v1). Зеркало apps/api/src/push.mjs.
// Если ключ сервисного аккаунта не задан (см. config.sample.php), push выключен, остальное работает как раньше.

const PUSH_CATS = ['shop', 'recipe', 'ny'];
const PUSH_MERGE_MS = 120000; // уведомления одного вида за 2 минуты склеиваем в одно

function push_unesc($t) { return html_entity_decode((string) $t, ENT_QUOTES | ENT_HTML5, 'UTF-8'); }
function push_cut($s, $n) { return function_exists('mb_substr') ? mb_substr($s, 0, $n, 'UTF-8') : substr($s, 0, $n); }

/* ───── что изменилось в данных пары ───── */
// Возвращает список событий [['type'=>..., 'names'=>[...], 'uid'=>...], ...] (пустой, если новостей нет).
// Первая запись раздела ($old === null) не считается. Новогоднее блюдо — обычный рецепт с флагом ny:
// «новое» значит появился рецепт с ny или у существующего рецепта включили ny. Перенесённые (mig) и базовые (b) не считаются.
function push_diff_events($key, $old, $new) {
    if ($old === null || $new === null) return [];
    if ($key === 'shop') {
        $had = [];
        foreach (is_array($old) ? $old : [] as $x) if (is_array($x) && isset($x['k']) && is_string($x['k'])) $had[$x['k']] = 1;
        $names = [];
        foreach (is_array($new) ? $new : [] as $x) {
            if (!is_array($x) || !isset($x['k']) || !is_string($x['k']) || isset($had[$x['k']])) continue;
            $n = push_unesc($x['k']);
            if ($n !== '' && !in_array($n, $names, true)) $names[] = $n;
        }
        return $names ? [['type' => 'shop', 'names' => $names]] : [];
    }
    if ($key === 'recipes') {
        $byUid = []; $hadT = [];
        foreach (is_array($old) ? $old : [] as $r) {
            if (!is_array($r)) continue;
            if (!empty($r['uid'])) $byUid[$r['uid']] = $r;
            if (!empty($r['t']) && is_string($r['t'])) $hadT[$r['t']] = 1;
        }
        $plain = []; $ny = [];
        foreach (is_array($new) ? $new : [] as $r) {
            if (!is_array($r) || !empty($r['b']) || !empty($r['mig']) || empty($r['uid']) || !isset($r['t']) || !is_string($r['t'])) continue;
            if (isset($byUid[$r['uid']])) $fresh = !empty($r['ny']) && empty($byUid[$r['uid']]['ny']);
            else $fresh = !isset($hadT[$r['t']]);
            if ($fresh) { if (!empty($r['ny'])) $ny[] = $r; else $plain[] = $r; }
        }
        $ev = [];
        $names = function ($list) { return array_map(function ($r) { return push_unesc($r['t']); }, $list); };
        if ($plain) $ev[] = ['type' => 'recipe', 'names' => $names($plain), 'uid' => $plain[0]['uid']];
        if ($ny) $ev[] = ['type' => 'ny', 'names' => $names($ny), 'uid' => $ny[0]['uid']];
        return $ev;
    }
    return [];
}

/* ───── текст уведомления ───── */
function push_short($names, $max) {
    $s = count($names) > $max ? implode(', ', array_slice($names, 0, $max)) . ' и ещё ' . (count($names) - $max) : implode(', ', $names);
    return push_cut($s, 180);
}
function push_message($type, $names, $who) {
    $v = (($who['gender'] ?? 'm') === 'f') ? 'добавила' : 'добавил';
    $n = ($who['name'] ?? '') !== '' ? $who['name'] : 'Партнёр';
    $many = count($names) > 1;
    $q = function ($x) { return '«' . $x . '»'; };
    if ($type === 'shop') return ['title' => "$n $v в список покупок", 'body' => push_short($names, 6)];
    if ($type === 'recipe') return ['title' => "$n $v " . ($many ? 'новые рецепты' : 'новый рецепт'), 'body' => push_short(array_map($q, $names), 4)];
    if ($type === 'ny') return ['title' => "$n $v " . ($many ? 'блюда' : 'блюдо') . ' на Новый год', 'body' => push_short(array_map($q, $names), 4)];
    return null;
}

/* ───── отправка через FCM ───── */
function fcm_account() {
    global $CFG;
    static $sa = false;
    if ($sa !== false) return $sa;
    $sa = null;
    $raw = $CFG['fcm_service_account_json'] ?? null;
    $f = $CFG['fcm_service_account'] ?? null;
    if (!$raw && $f && is_file($f)) $raw = @file_get_contents($f);
    if ($raw) {
        $j = json_decode($raw, true);
        if (is_array($j) && !empty($j['client_email']) && !empty($j['private_key']) && !empty($j['project_id'])) $sa = $j;
    }
    return $sa;
}
function push_enabled() { return fcm_account() !== null && function_exists('openssl_sign'); }

function fcm_http($url, $headers, $body) {
    if (function_exists('curl_init')) {
        $c = curl_init($url);
        curl_setopt_array($c, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body, CURLOPT_HTTPHEADER => $headers, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8, CURLOPT_CONNECTTIMEOUT => 5]);
        $res = curl_exec($c);
        $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE);
        curl_close($c);
        return [$code, $res === false ? '' : (string) $res];
    }
    $ctx = stream_context_create(['http' => ['method' => 'POST', 'header' => implode("\r\n", $headers), 'content' => $body, 'timeout' => 8, 'ignore_errors' => true]]);
    $res = @file_get_contents($url, false, $ctx);
    $code = 0;
    if (!empty($http_response_header[0]) && preg_match('#\s(\d{3})\s#', $http_response_header[0], $m)) $code = (int) $m[1];
    return [$code, $res === false ? '' : (string) $res];
}
function fcm_access_token() {
    $sa = fcm_account();
    $cache = __DIR__ . '/storage/fcm-token.json';
    $c = is_file($cache) ? json_decode((string) @file_get_contents($cache), true) : null;
    if (is_array($c) && ($c['exp'] ?? 0) > time() + 60 && !empty($c['tok'])) return $c['tok'];
    $aud = $sa['token_uri'] ?? 'https://oauth2.googleapis.com/token';
    $now = time();
    $unsigned = b64u('{"alg":"RS256","typ":"JWT"}') . '.' . b64u(jenc(['iss' => $sa['client_email'], 'scope' => 'https://www.googleapis.com/auth/firebase.messaging', 'aud' => $aud, 'iat' => $now, 'exp' => $now + 3600]));
    $sig = '';
    if (!openssl_sign($unsigned, $sig, $sa['private_key'], OPENSSL_ALGO_SHA256)) throw new Exception('FCM: не удалось подписать запрос');
    list($code, $res) = fcm_http($aud, ['Content-Type: application/x-www-form-urlencoded'],
        http_build_query(['grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion' => $unsigned . '.' . b64u($sig)]));
    $j = json_decode($res, true);
    if ($code !== 200 || empty($j['access_token'])) throw new Exception('FCM: не удалось получить доступ (' . $code . ')');
    @file_put_contents($cache, jenc(['tok' => $j['access_token'], 'exp' => $now + (int) ($j['expires_in'] ?? 3600)]));
    return $j['access_token'];
}
// $m: ['title','body','tag','data'] → ['ok'=>bool,'dead'=>bool]  (dead: токен устарел, его нужно удалить)
function fcm_send($token, $m) {
    $sa = fcm_account();
    $data = [];
    foreach (($m['data'] ?? []) as $k => $v) $data[(string) $k] = (string) $v;
    $msg = ['message' => ['token' => $token, 'notification' => ['title' => $m['title'], 'body' => $m['body']],
        'android' => ['priority' => 'HIGH', 'ttl' => '86400s', 'collapse_key' => $m['tag'],
            'notification' => ['channel_id' => 'partner', 'tag' => $m['tag'], 'icon' => 'ic_stat_kitchen', 'color' => '#2F6B47']]]];
    if ($data) $msg['message']['data'] = $data;
    list($code, $res) = fcm_http('https://fcm.googleapis.com/v1/projects/' . $sa['project_id'] . '/messages:send',
        ['Authorization: Bearer ' . fcm_access_token(), 'Content-Type: application/json'], jenc($msg));
    if ($code === 200) return ['ok' => true, 'dead' => false];
    $j = json_decode($res, true);
    $e = $j['error'] ?? [];
    $dead = $code === 404 || (isset($e['status']) && $e['status'] === 'INVALID_ARGUMENT' && stripos($e['message'] ?? '', 'registration token') !== false);
    foreach (($e['details'] ?? []) as $d) if (($d['errorCode'] ?? '') === 'UNREGISTERED') $dead = true;
    return ['ok' => false, 'dead' => $dead];
}

/* ───── очередь: уведомления уходят после ответа клиенту, чтобы не задерживать сохранение ───── */
$PUSH_Q = [];
function push_after_put($u, $key, $old, $new) {
    global $PUSH_Q;
    if (!push_enabled()) return;
    foreach (push_diff_events($key, $old, $new) as $ev) $PUSH_Q[] = [$u, $ev];
    if (!$PUSH_Q) return;
    static $reg = false;
    if (!$reg) { $reg = true; register_shutdown_function('push_flush'); }
}
function push_flush() {
    global $PUSH_Q;
    if (function_exists('fastcgi_finish_request')) @fastcgi_finish_request();
    try {
        foreach ($PUSH_Q as $item) {
            $u = $item[0];
            $ev = $item[1];
            foreach (members($u['household_id']) as $m) {
                if ($m['id'] === $u['id']) continue;
                $toks = array_values(array_filter(rows('SELECT h,token,cats FROM push_tokens WHERE user_id=?', [$m['id']]),
                    function ($t) use ($ev) { return in_array($ev['type'], explode(',', $t['cats']), true); }));
                if (!$toks) continue;
                $t = now_ms();
                $prev = one('SELECT items,at FROM push_recent WHERE user_id=? AND type=?', [$m['id'], $ev['type']]);
                $names = $ev['names'];
                if ($prev && $t - (int) $prev['at'] < PUSH_MERGE_MS) {
                    $old = json_decode($prev['items'], true);
                    $names = array_values(array_unique(array_merge(is_array($old) ? $old : [], $names)));
                }
                $names = array_slice($names, -30);
                q('REPLACE INTO push_recent(user_id,type,items,at) VALUES(?,?,?,?)', [$m['id'], $ev['type'], jenc($names), $t]);
                $msg = push_message($ev['type'], $names, ['name' => $u['name'], 'gender' => $u['gender']]);
                foreach ($toks as $tk) {
                    $r = fcm_send($tk['token'], $msg + ['tag' => $ev['type'], 'data' => ['type' => $ev['type']] + (isset($ev['uid']) ? ['uid' => $ev['uid']] : [])]);
                    if (!empty($r['dead'])) q('DELETE FROM push_tokens WHERE h=?', [$tk['h']]);
                }
            }
        }
    } catch (Throwable $e) { error_log('push: ' . $e->getMessage()); }
}

/* ───── устройства ───── */
function push_register($u, $b) {
    $token = s($b->token ?? '', 512);
    if (strlen($token) < 20 || preg_match('/\s/', $token)) throw bad('Некорректный токен устройства');
    $cats = [];
    foreach ((is_array($b->cats ?? null) ? $b->cats : PUSH_CATS) as $c) if (is_string($c) && in_array($c, PUSH_CATS, true) && !in_array($c, $cats, true)) $cats[] = $c;
    $t = now_ms();
    q('INSERT INTO push_tokens(h,token,user_id,platform,cats,created_at,updated_at) VALUES(?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE user_id=VALUES(user_id), platform=VALUES(platform), cats=VALUES(cats), updated_at=VALUES(updated_at)',
        [sha1($token), $token, $u['id'], s($b->platform ?? '', 12) ?: 'android', implode(',', $cats), $t, $t]);
    $keep = array_column(rows('SELECT h FROM push_tokens WHERE user_id=? ORDER BY updated_at DESC LIMIT 5', [$u['id']]), 'h');
    if ($keep) q('DELETE FROM push_tokens WHERE user_id=? AND h NOT IN (' . implode(',', array_fill(0, count($keep), '?')) . ')', array_merge([$u['id']], $keep));
    return ['ok' => true, 'enabled' => push_enabled()];
}
