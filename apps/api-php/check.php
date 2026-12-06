<?php
// Диагностика. Откройте https://ваш-домен/api/check.php, а после настройки УДАЛИТЕ этот файл.
header('Content-Type: text/plain; charset=utf-8');
function ok($c) { return $c ? 'OK' : 'ПРОБЛЕМА'; }
echo "Версия PHP: " . PHP_VERSION . ' ' . ok(version_compare(PHP_VERSION, '7.4', '>=')) . " (нужна 7.4 или новее)\n";
echo "Расширение pdo_mysql: " . ok(extension_loaded('pdo_mysql')) . "\n";
echo "Расширение json: " . ok(extension_loaded('json')) . "\n";
echo "Расширение mbstring: " . (extension_loaded('mbstring') ? 'OK' : 'нет (не критично)') . "\n";
$st = __DIR__ . '/storage';
if (!is_dir($st)) @mkdir($st, 0755, true);
echo "Папка api/storage доступна для записи: " . ok(is_dir($st) && is_writable($st)) . "\n";
$cf = __DIR__ . '/config.php';
echo "Файл api/config.php: " . ok(is_file($cf)) . "\n";
if (is_file($cf)) {
    $c = require $cf;
    echo "Значения в config.php заполнены: " . ok(is_array($c) && !empty($c['db_name']) && strpos($c['db_pass'] ?? '', 'ПАРОЛЬ') === false && strpos($c['secret'] ?? '', 'СЛУЧАЙНАЯ') === false && strlen($c['secret'] ?? '') >= 16) . "\n";
    try {
        $pdo = new PDO('mysql:host=' . ($c['db_host'] ?? 'localhost') . ';dbname=' . $c['db_name'] . ';charset=utf8mb4', $c['db_user'], $c['db_pass'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        echo "Подключение к базе данных: OK\n";
    } catch (Throwable $e) {
        echo "Подключение к базе данных: ПРОБЛЕМА — " . $e->getMessage() . "\n";
    }
}
echo "\nДля поля secret можно взять эту строку (она случайная, при каждом обновлении страницы новая):\n" . bin2hex(random_bytes(32)) . "\n";
echo "\nСамое главное: после проверки удалите файл api/check.php.\n";
