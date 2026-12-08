<?php
// Источники цен по сетям и доставкам.
//
// Сейчас НИ ОДИН источник не подключён: у этих сетей нет публичного API с ценами и каталогом,
// а закрытые интерфейсы приложений и сайтов запрещены правилами сервисов, защищены от автоматических запросов
// и часто недоступны из-за границы. Поэтому на сайте цены вводятся вручную.
//
// Чтобы подключить автоматический подбор для сети (например, после получения доступа к прайс-фиду по договору),
// замените 'fetch' => null на функцию вида:
//
//   'fetch' => function ($storeId, $lat, $lon, $items) {
//       // $storeId — код магазина из карты (например, "node/123"), $lat/$lon — точка адреса,
//       // $items — список ['k' => 'курица', 'q' => '600 г']
//       // вернуть ['курица' => 349.90, ...] — цену за указанное количество; чего нет в каталоге, не включать
//       return [];
//   },
//
// и поставьте 'enabled' => true. Сайт сам покажет кнопку «Найти цены автоматически».

function price_providers() {
    $none = 'Нет публичного API с ценами. Цены вводятся вручную.';
    $mk = function ($name, $kind) use ($none) { return ['name' => $name, 'kind' => $kind, 'enabled' => false, 'reason' => $none, 'fetch' => null]; };
    return [
        'chizhik' => $mk('Чижик', 'shop'),
        'pyat'    => $mk('Пятёрочка', 'shop'),
        'magnit'  => $mk('Магнит', 'shop'),
        'lenta'   => $mk('Лента', 'shop'),
        'auchan'  => $mk('Ашан', 'shop'),
        'perek'   => $mk('Перекрёсток', 'shop'),
        'ozon'    => $mk('Ozon Fresh', 'delivery'),
        'lavka'   => $mk('Яндекс Лавка', 'delivery'),
        'samokat' => $mk('Самокат', 'delivery'),
    ];
}

function price_providers_public() {
    $o = [];
    foreach (price_providers() as $id => $p) {
        $o[$id] = ['name' => $p['name'], 'kind' => $p['kind'], 'enabled' => !empty($p['enabled']) && is_callable($p['fetch']), 'reason' => $p['reason']];
    }
    return $o;
}

function price_lookup($b) {
    $P = price_providers();
    $id = s($b->chain ?? '', 20);
    if (!isset($P[$id])) throw bad('Неизвестная сеть');
    $p = $P[$id];
    if (empty($p['enabled']) || !is_callable($p['fetch'])) {
        return ['status' => 'unavailable', 'prices' => new stdClass(), 'reason' => $p['reason']];
    }
    $items = [];
    foreach ((is_array($b->items ?? null) ? $b->items : []) as $it) {
        if (count($items) >= 60) break;
        $items[] = ['k' => s($it->k ?? '', 60), 'q' => s($it->q ?? '', 40)];
    }
    $lat = isset($b->lat) && is_numeric($b->lat) ? (float) $b->lat : null;
    $lon = isset($b->lon) && is_numeric($b->lon) ? (float) $b->lon : null;
    $res = call_user_func($p['fetch'], s($b->store ?? '', 40), $lat, $lon, $items);
    $clean = [];
    foreach ((is_array($res) ? $res : []) as $k => $v) {
        if (is_numeric($v) && $v > 0) $clean[(string) $k] = round((float) $v, 2);
    }
    return ['status' => 'ok', 'prices' => (object) $clean];
}
