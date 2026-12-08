// Источники цен по сетям и доставкам (то же, что api-php/prices.php).
// Сейчас ни один источник не подключён: у этих сетей нет публичного API с ценами и каталогом, поэтому цены вводятся вручную.
// Чтобы подключить сеть, задайте для неё fetch: async (storeId, lat, lon, items) => ({ 'курица': 349.9 }) и enabled: true.
const none = 'Нет публичного API с ценами. Цены вводятся вручную.';
const mk = (name, kind) => ({ name, kind, enabled: false, reason: none, fetch: null });
export const providers = {
  chizhik: mk('Чижик', 'shop'), pyat: mk('Пятёрочка', 'shop'), magnit: mk('Магнит', 'shop'), lenta: mk('Лента', 'shop'),
  auchan: mk('Ашан', 'shop'), perek: mk('Перекрёсток', 'shop'),
  ozon: mk('Ozon Fresh', 'delivery'), lavka: mk('Яндекс Лавка', 'delivery'), samokat: mk('Самокат', 'delivery'),
};
export const publicProviders = () => Object.fromEntries(Object.entries(providers).map(([id, p]) => [id, { name: p.name, kind: p.kind, enabled: !!(p.enabled && typeof p.fetch === 'function'), reason: p.reason }]));
export async function lookup(b) {
  const id = typeof b.chain === 'string' ? b.chain.slice(0, 20) : '', p = providers[id];
  if (!p) return { error: 'Неизвестная сеть' };
  if (!p.enabled || typeof p.fetch !== 'function') return { status: 'unavailable', prices: {}, reason: p.reason };
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 60).map((i) => ({ k: String((i && i.k) || '').slice(0, 60), q: String((i && i.q) || '').slice(0, 40) }));
  const num = (x) => (typeof x === 'number' && isFinite(x) ? x : null);
  const res = await p.fetch(String(b.store || '').slice(0, 40), num(b.lat), num(b.lon), items);
  const prices = {};
  for (const [k, v] of Object.entries(res || {})) if (typeof v === 'number' && v > 0) prices[k] = Math.round(v * 100) / 100;
  return { status: 'ok', prices };
}
