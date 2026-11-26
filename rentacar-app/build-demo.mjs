// Firma bilgisinden SUNUCUSUZ demo üretir: tek dosyalık müşteri sayfası + tek dosyalık yönetim paneli.
// Tüm CSS/JS sayfaya gömülür; veri tarayıcıda (localStorage) tutulur, böylece statik barındırmada (Cloudflare Pages) çalışır.
//
//   import { buildRentacarDemo, kktcSeed } from './rentacar-app/build-demo.mjs'
//   const { guest, admin } = buildRentacarDemo(firma, { adminHref, siteHref, takedownHtml })
//
// Komut satırı (deneme): node rentacar-app/build-demo.mjs firma.json out-klasoru
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const pub = join(here, 'public');
const read = (p) => readFileSync(join(pub, p), 'utf8');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inlineJs = (code) => `<script>\n${code.replace(/<\/script/gi, '<\\/script')}\n</script>`;
const inlineCss = (code) => `<style>\n${code}\n</style>`;
const safeJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

// ------------------------------------------------------------------ KKTC örnek verisi
const CLS = {
  eco: { category: 'Ekonomi', features: ['Bluetooth', 'Hız Sabitleyici'], minAge: 21, minLic: 1, doors: 5, body: '' },
  compact: { category: 'Kompakt', features: ['Bluetooth', 'Geri Görüş Kamerası', 'Park Sensörü'], minAge: 21, minLic: 1, doors: 4, body: 'sedan' },
  suv: { category: 'SUV', features: ['Bluetooth', 'Geri Görüş Kamerası', 'Geniş Bagaj'], minAge: 23, minLic: 2, doors: 5, body: 'suv' },
  van: { category: '7+ Kişilik', features: ['Kayar Kapı', 'Arka Klima', 'Bluetooth'], minAge: 23, minLic: 2, doors: 5, body: 'van' },
  moto: { category: 'Motosiklet', features: ['Kask (2 adet)', 'Bagaj Kutusu'], minAge: 18, minLic: 1, doors: 0, body: 'moto' },
};
const GEAR = { auto: 'Otomatik', manual: 'Manuel' };
const FUEL = { petrol: 'Benzin', diesel: 'Dizel', hybrid: 'Hibrit', electric: 'Elektrik' };
const COLOR_NAME = { '#c8ced6': 'Gümüş', '#d64545': 'Kırmızı', '#3d6fb6': 'Mavi', '#6b7280': 'Gri', '#1f2937': 'Siyah', '#e5e7eb': 'Beyaz', '#c0392b': 'Kırmızı' };

export const KKTC_FLEET = [
  { id: 'yaris', name: 'Toyota Yaris', cls: 'eco', gear: 'auto', fuel: 'petrol', seats: 5, bags: 1, price: 30, deposit: 150, color: '#c8ced6', year: 2022, engine: '1.5' },
  { id: 'i20', name: 'Hyundai i20', cls: 'eco', gear: 'manual', fuel: 'petrol', seats: 5, bags: 1, price: 27, deposit: 150, color: '#d64545', year: 2021, engine: '1.2' },
  { id: 'note', name: 'Nissan Note', cls: 'eco', gear: 'auto', fuel: 'petrol', seats: 5, bags: 2, price: 32, deposit: 150, color: '#3d6fb6', year: 2020, engine: '1.2 CVT' },
  { id: 'corolla', name: 'Toyota Corolla', cls: 'compact', gear: 'auto', fuel: 'hybrid', seats: 5, bags: 3, price: 42, deposit: 200, color: '#6b7280', year: 2023, engine: '1.8 Hybrid' },
  { id: 'qashqai', name: 'Nissan Qashqai', cls: 'suv', gear: 'auto', fuel: 'petrol', seats: 5, bags: 3, price: 55, deposit: 250, color: '#1f2937', year: 2022, engine: '1.3 DIG-T' },
  { id: 'sienta', name: 'Toyota Sienta', cls: 'van', gear: 'auto', fuel: 'hybrid', seats: 7, bags: 3, price: 60, deposit: 250, color: '#e5e7eb', year: 2021, engine: '1.5 Hybrid' },
];

const DESC = {
  eco: ['Şehir içi ve kısa yollar için ekonomik, park etmesi kolay.', 'Economical and easy to park; ideal for town and short trips.', 'Экономичный и удобный для парковки — для города и коротких поездок.'],
  compact: ['Konforlu ve geniş bagajlı; havalimanı dönüşleri ve uzun yol için iyi bir seçim.', 'Comfortable with a roomy boot; good for airport runs and longer drives.', 'Комфортный, с вместительным багажником — для аэропорта и дальних поездок.'],
  suv: ['Yüksek sürüş pozisyonu, geniş iç hacim; aileler ve dağ yolları için.', 'High driving position and plenty of space; for families and mountain roads.', 'Высокая посадка и много места — для семей и горных дорог.'],
  van: ['7 kişilik; kalabalık aileler ve gruplar için.', 'Seven seats; for large families and groups.', '7 мест — для больших семей и компаний.'],
  moto: ['Kıyı yolları ve şehir içi için pratik scooter; kask dahil.', 'Handy scooter for the coast road and town; helmets included.', 'Удобный скутер для побережья и города; шлемы включены.'],
};

function toCar(f, i) {
  const c = CLS[f.cls] ?? CLS.eco;
  const [brand, ...rest] = f.name.split(' ');
  const d = DESC[f.cls] ?? DESC.eco;
  return {
    id: f.id, brand, model: rest.join(' ') || f.name, year: f.year ?? 2021, category: c.category,
    plate: `DEMO ${String(i + 1).padStart(2, '0')}`, transmission: GEAR[f.gear] ?? 'Otomatik', fuel: FUEL[f.fuel] ?? 'Benzin',
    engine: f.engine ?? (f.cls === 'moto' ? '125 cc' : ''), seats: f.seats, doors: c.doors, luggage: f.bags,
    color: f.color, colorName: COLOR_NAME[f.color] ?? '', dailyPrice: f.price, deposit: f.deposit, mileageLimit: 0,
    minAge: c.minAge, minLicenseYears: c.minLic, airConditioning: f.cls !== 'moto', features: c.features,
    description: d[0], description_en: d[1], description_ru: d[2], images: [], bodyType: c.body, active: true,
  };
}

// Tarihler demo her açıldığında "bugün"e göre kurulur (startIn: kaç gün sonra, days: süre)
const SAMPLE_BOOKINGS = [
  { car: 0, startIn: 1, days: 4, status: 'confirmed', name: 'Anna Petrova', phone: '+7 916 000 00 00', lang: 'ru' },
  { car: 3, startIn: 0, days: 3, status: 'confirmed', name: 'James Walker', phone: '+44 7700 900000', lang: 'en', flight: 'TK 968' },
  { car: 4, startIn: 6, days: 3, status: 'confirmed', name: 'Mehmet Yılmaz', phone: '+90 532 000 00 00', lang: 'tr' },
  { car: 5, startIn: 8, days: 7, status: 'confirmed', name: 'Olga Ivanova', phone: '+7 925 000 00 00', lang: 'ru' },
  { car: 1, startIn: 5, days: 3, status: 'pending', name: 'Sarah Collins', phone: '+44 7700 900111', lang: 'en', flight: 'PC 1951', note: 'Ercan\'dan alış, akşam uçuşu.' },
  { car: 2, startIn: 2, days: 2, status: 'pending', name: 'Ayşe Demir', phone: '+90 533 000 00 00', lang: 'tr' },
  { car: 0, startIn: -6, days: 4, status: 'completed', name: 'Peter Smith', phone: '+44 7700 900222', lang: 'en' },
];

export function kktcSeed(firm) {
  const fleet = [...KKTC_FLEET.filter((f) => !(firm.fleetRemove ?? []).includes(f.id)), ...(firm.fleetAdd ?? [])];
  const cars = fleet.map(toCar);
  const wa = String(firm.whatsapp ?? firm.phone ?? '').replace(/\D/g, '');
  return {
    company: {
      name: firm.name, phone: firm.phone ?? '', whatsapp: wa, email: firm.email ?? '', address: firm.address ?? '', city: firm.city ?? '',
      currency: 'EUR', open247: !!(firm.open247 ?? firm.acik7_24), defaultLang: (firm.langs ?? ['tr'])[0], faq: true,
      discounts: [{ minDays: 4, percent: 10 }, { minDays: 8, percent: 20 }],
    },
    branches: [
      { id: 'ofis', name: `Ofis (${firm.district ?? firm.city ?? ''})`.replace(' ()', () => ''), fee: 0 },
      { id: 'ercan', name: 'Ercan Havalimanı', fee: 15 },
      { id: 'otel', name: 'Otelinize teslim', fee: 10 },
    ],
    extras: [
      { id: 'baby-seat', name: 'Bebek Koltuğu', pricePerDay: 4 },
      { id: 'extra-driver', name: 'Ek Sürücü', pricePerDay: 3 },
      { id: 'full-insurance', name: 'Tam Kasko (Muafiyetsiz)', pricePerDay: 8 },
      { id: 'south', name: 'Güney\'e Geçiş Sigortası', pricePerDay: 25, perRental: true },
    ],
    cars,
    reservations: [],
    blocks: [],
    // demo-api bunları açılış anına göre gerçek kayda çevirir
    _sample: {
      bookings: SAMPLE_BOOKINGS.filter((b) => cars[b.car] && !(cars[b.car].bodyType === 'moto' && b.days > 5)).map((b, i) => ({ ...b, carId: cars[b.car].id, id: 'R' + (1001 + i) })),
      blocks: cars[2] ? [{ carId: cars[2].id, startIn: 10, days: 2, reason: 'Periyodik bakım' }] : [],
    },
  };
}

// ------------------------------------------------------------------ Sayfa üretimi
export function buildRentacarDemo(firm, { adminHref = 'yonetim/', siteHref = '../', takedownHtml = '', seed, version } = {}) {
  const db = seed ?? kktcSeed(firm);
  const key = String(firm.slug ?? firm.name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const demoCfg = `window.RAC_SITE_HREF = ${safeJson(siteHref)}; window.RAC_DEMO = { key: ${safeJson(key)}, version: ${safeJson(version ?? new Date().toISOString().slice(0, 10))}, seed: ${safeJson(db)} };`;
  const coreScripts = [read('rac-core.js'), demoCfg, read('demo-api.js')].map(inlineJs).join('\n');

  const bar = (html) => `<div class="demo-bar" style="position:fixed;left:0;right:0;bottom:0;z-index:999;background:#fff7d6;color:#5c4400;font:13.5px/1.5 system-ui,sans-serif;padding:9px 16px;text-align:center;box-shadow:0 -4px 16px rgba(0,0,0,.08)">${html}</div>`;

  let guest = read('index.html')
    .replace('<link rel="stylesheet" href="/styles.css">', () => inlineCss(read('styles.css')))
    .replace('<script src="/car-art.js"></script>', () => inlineJs(read('car-art.js')))
    .replace('<script src="/rac-core.js"></script>', () => '')
    .replace('<script src="/i18n.js"></script>', () => inlineJs(read('i18n.js')))
    .replace('<!--DEMO-API-->', () => coreScripts)
    .replace('<script src="/app.js"></script>', () => inlineJs(read('app.js')))
    .replace('<title>Araç Kiralama</title>', () => `<title>${esc(firm.name)} — Araç Kiralama</title>\n  <meta name="robots" content="noindex, nofollow, noarchive">`)
    .replace('<!--TAKEDOWN-->', () => takedownHtml)
    .replace('<!--DEMO-BAR-->', () => bar(`<strong>Bu sayfa ${esc(firm.name)} için hazırlanmış bir örnek tasarımdır</strong> (sample design). Araçlar, fiyatlar ve rezervasyonlar örnektir. `
      + `<a href="${esc(adminHref)}" style="color:inherit;font-weight:700">Yönetim panelini açın →</a>`));

  let admin = read('admin/index.html')
    .replace('<link rel="stylesheet" href="/admin/admin.css">', () => inlineCss(read('admin/admin.css')))
    .replace('<script src="/car-art.js"></script>', () => inlineJs(read('car-art.js')))
    .replace('<script src="/rac-core.js"></script>', () => coreScripts)
    .replace('<script src="/admin/admin.js"></script>', () => inlineJs(read('admin/admin.js')))
    .replace('<title>Yönetim Paneli</title>', () => `<title>${esc(firm.name)} — Yönetim Paneli (örnek)</title>`)
    .replace('<body>', () => `<body style="padding-bottom:48px">\n` + bar(`<strong>Yönetim paneli — örnek tasarımdır</strong> (sample design). Demoda şifre yok, değişiklikler yalnızca bu tarayıcıda saklanır. `
      + `<a href="${esc(siteHref)}" style="color:inherit;font-weight:700">← Müşteri sayfasına dön</a> · `
      + `<a href="#" onclick="if(confirm('Demo verisi ilk haline dönsün mü?')){RacDemo.reset();location.reload()}return false" style="color:inherit">Demoyu sıfırla</a>${takedownHtml}`));

  for (const [n, h] of [['guest', guest], ['admin', admin]]) {
    const left = h.match(/(src|href)="\/(?!\/)[^"]*"/g);
    if (left) throw new Error(`${n}: gömülmemiş yerel bağlantı kaldı: ${left.join(', ')}`);
  }
  return { guest, admin, seed: db };
}

// Komut satırı denemesi
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [file, out = join(here, 'demo-out')] = process.argv.slice(2);
  if (!file) { console.error('Kullanım: node rentacar-app/build-demo.mjs firma.json [cikti-klasoru]'); process.exit(1); }
  const firm = JSON.parse(readFileSync(file, 'utf8'));
  const { guest, admin } = buildRentacarDemo(firm);
  mkdirSync(join(out, 'yonetim'), { recursive: true });
  writeFileSync(join(out, 'index.html'), guest);
  writeFileSync(join(out, 'yonetim', 'index.html'), admin);
  console.log('Yazıldı:', join(out, 'index.html'), '+ yonetim/index.html');
}
