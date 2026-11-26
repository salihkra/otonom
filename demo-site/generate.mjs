// Kullanım: node demo-site/generate.mjs <isletme.json> [<isletme2.json> ...]
// Aday işletmenin JSON verisinden çok dilli (TR/EN/RU) demo sayfa üretir -> demo-site/out/<slug>.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RAC_UI, RAC_FLEET, RAC_EXTRAS, RAC_LOCATIONS } from './rentacar.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeJson = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
export const slugify = (s) => s.replace(/İ/g, 'I').replace(/['’]/g, '').toLowerCase()
  .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]))
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const UI = {
  tr: { demoFlag: 'Bu sayfa {name} için hazırlanmış bir örnek tasarımdır; işletme tarafından yayımlanmamıştır.', book: 'Randevu al', bookOnline: 'Online randevu', call: 'Ara:', reviews: 'değerlendirme', services: 'Tedaviler', hoursTitle: 'Çalışma saatleri', directions: 'Yol tarifi al →', formTitle: 'Randevu talebi', fName: 'Ad soyad', fPhone: 'Telefon (WhatsApp)', fService: 'Tedavi', fDay: 'Tercih edilen gün', consent: 'Bilgilerimin randevu için kullanılmasını kabul ediyorum.', send: 'Talep gönder', ok: 'Talebiniz alındı (demo — gerçekte gönderilmez).', privacy: 'Formdaki ad ve telefon yalnızca randevu oluşturmak için kullanılır.' },
  en: { demoFlag: 'This is a sample design prepared for {name}; it has not been published by the business.', book: 'Book now', bookOnline: 'Book online', call: 'Call:', reviews: 'reviews', services: 'Treatments', hoursTitle: 'Opening hours', directions: 'Get directions →', formTitle: 'Appointment request', fName: 'Full name', fPhone: 'Phone (WhatsApp)', fService: 'Treatment', fDay: 'Preferred day', consent: 'I agree that my details are used to arrange my appointment.', send: 'Send request', ok: 'Request received (demo — nothing is actually sent).', privacy: 'Your name and phone number are only used to arrange your appointment.' },
  ru: { demoFlag: 'Это пример дизайна, подготовленный для {name}; страница не опубликована клиникой.', book: 'Записаться', bookOnline: 'Онлайн-запись', call: 'Звонок:', reviews: 'отзывов', services: 'Лечение', hoursTitle: 'Часы работы', directions: 'Как добраться →', formTitle: 'Заявка на приём', fName: 'Имя и фамилия', fPhone: 'Телефон (WhatsApp)', fService: 'Услуга', fDay: 'Желаемый день', consent: 'Я согласен(на) на использование моих данных для записи.', send: 'Отправить', ok: 'Заявка получена (демо — ничего не отправляется).', privacy: 'Имя и телефон используются только для записи на приём.' },
};

const PRESETS = {
  dental: {
    headline: { tr: '{district} bölgesinde planlı, ağrısız diş tedavisi', en: 'Planned, comfortable dental care in {district}', ru: 'Комфортное лечение зубов в {district}' },
    tagline: {
      tr: 'Muayeneden tedaviye her adımı ve fiyatı önceden bilirsiniz. WhatsApp ile randevu, Türkçe · English · Русский.',
      en: 'Know every step and the price before treatment starts. Book on WhatsApp — English, Türkçe, Русский spoken.',
      ru: 'Все этапы и стоимость известны заранее. Запись через WhatsApp — говорим по-русски, по-английски и по-турецки.',
    },
    services: [
      { name: { tr: 'Muayene ve röntgen', en: 'Check-up & X-ray', ru: 'Осмотр и рентген' }, desc: { tr: 'İlk değerlendirme ve tedavi planı.', en: 'First assessment and a written treatment plan.', ru: 'Первичный осмотр и план лечения.' } },
      { name: { tr: 'İmplant', en: 'Dental implants', ru: 'Имплантация' }, desc: { tr: 'Süre ve plan muayenede netleşir.', en: 'Timeline confirmed at your consultation.', ru: 'Сроки уточняются на консультации.' } },
      { name: { tr: 'Zirkonyum / kaplama', en: 'Zirconia crowns', ru: 'Циркониевые коронки' }, desc: { tr: 'Doğal görünümlü estetik kaplamalar.', en: 'Natural-looking aesthetic crowns.', ru: 'Эстетичные коронки естественного вида.' } },
      { name: { tr: 'Temizlik ve beyazlatma', en: 'Cleaning & whitening', ru: 'Чистка и отбеливание' }, desc: { tr: 'Profesyonel temizlik, klinikte beyazlatma.', en: 'Professional cleaning and in-clinic whitening.', ru: 'Профессиональная чистка и отбеливание.' } },
    ],
    hours: [
      [{ tr: 'Pazartesi–Cuma', en: 'Monday–Friday', ru: 'Пн–Пт' }, '09:00 – 19:00'],
      [{ tr: 'Cumartesi', en: 'Saturday', ru: 'Суббота' }, '10:00 – 15:00'],
      [{ tr: 'Pazar', en: 'Sunday', ru: 'Воскресенье' }, { tr: 'Kapalı', en: 'Closed', ru: 'Выходной' }],
    ],
  },
  rentacar: {
    template: 'template-rentacar.html', fleet: RAC_FLEET, extras: RAC_EXTRAS, locations: RAC_LOCATIONS, currency: '€',
    uiBase: RAC_UI,
    ui: {
      tr: { book: 'Rezervasyon', bookOnline: 'Araç ayırt', services: 'Araç sınıfları', hoursTitle: 'Teslim noktaları ve saatler', formTitle: 'Rezervasyon talebi', fService: 'Araç sınıfı', fDay: 'Teslim alma tarihi', consent: 'Bilgilerimin rezervasyon için kullanılmasını kabul ediyorum.', privacy: 'Formdaki ad ve telefon yalnızca rezervasyon için kullanılır.' },
      en: { book: 'Reserve', bookOnline: 'Reserve a car', services: 'Our cars', hoursTitle: 'Delivery points & hours', formTitle: 'Reservation request', fService: 'Car class', fDay: 'Pick-up date', consent: 'I agree that my details are used to arrange my rental.', privacy: 'Your name and phone number are only used for your reservation.' },
      ru: { book: 'Бронь', bookOnline: 'Забронировать авто', services: 'Наши автомобили', hoursTitle: 'Точки выдачи и часы', formTitle: 'Заявка на бронирование', fService: 'Класс авто', fDay: 'Дата получения', consent: 'Я согласен(на) на использование моих данных для бронирования.', privacy: 'Имя и телефон используются только для бронирования.' },
    },
    headline: { tr: '{district} bölgesinde kolay araç kiralama', en: 'Easy car hire in {district}', ru: 'Удобная аренда авто в {district}' },
    tagline: {
      tr: 'Aracınızı seçin, müsaitliği ve toplam fiyatı anında görün, WhatsApp ile ayırtın.',
      en: 'Choose your car, see availability and the total price instantly, and book on WhatsApp.',
      ru: 'Выберите авто, сразу узнайте наличие и итоговую цену и забронируйте через WhatsApp.',
    },
    services: [
      { name: { tr: 'Ekonomik', en: 'Economy', ru: 'Эконом' }, desc: { tr: 'Şehir içi ve kısa yollar için yakıt cimrisi.', en: 'Fuel-efficient for town and short trips.', ru: 'Экономичный расход для города.' } },
      { name: { tr: 'Orta sınıf / otomatik', en: 'Compact automatic', ru: 'Компакт, автомат' }, desc: { tr: 'Otomatik vites, klima, geniş bagaj.', en: 'Automatic, air-con, room for luggage.', ru: 'Автомат, кондиционер, вместительный багажник.' } },
      { name: { tr: 'SUV / aile', en: 'SUV / family', ru: 'SUV / семейный' }, desc: { tr: 'Çocuk koltuğu isteğe bağlı.', en: 'Child seats on request.', ru: 'Детское кресло по запросу.' } },
      { name: { tr: 'Havalimanı teslim', en: 'Airport delivery', ru: 'Доставка в аэропорт' }, desc: { tr: 'Ercan teslim ve iade, rezervasyonla.', en: 'Ercan airport pick-up and return, by reservation.', ru: 'Выдача и возврат в аэропорту Эрджан по брони.' } },
    ],
    hours: [
      [{ tr: 'Ercan Havalimanı', en: 'Ercan Airport', ru: 'Аэропорт Эрджан' }, { tr: 'Uçuş saatinize göre', en: 'Matched to your flight', ru: 'По времени рейса' }],
      [{ tr: 'Ofis', en: 'Office', ru: 'Офис' }, '08:00 – 20:00'],
      [{ tr: 'Otel / adrese teslim', en: 'Hotel / address delivery', ru: 'Доставка к отелю' }, { tr: 'Rezervasyonla', en: 'By reservation', ru: 'По брони' }],
    ],
  },
};

const fill = (v, vars) => {
  if (Array.isArray(v)) return v.map((x) => fill(x, vars));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, vars)]));
  return typeof v === 'string' ? v.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : v;
};

export function render(input) {
  const preset = PRESETS[input.preset] ?? {};
  const biz = { ...preset, ...input };
  const langs = (biz.langs ?? ['tr']).filter((l) => UI[l]);
  const vars = { name: biz.name, district: biz.district ?? biz.city ?? '' };
  const i18n = Object.fromEntries(langs.map((l) => {
    const pick = (v) => (v && typeof v === 'object' ? (v[l] ?? v[langs[0]] ?? '') : (v ?? ''));
    const flag = biz.demoFlagText ? { demoFlag: pick(fill(biz.demoFlagText, vars)) } : {};
    return [l, { ...fill(UI[l], vars), ...fill(biz.uiBase?.[l] ?? {}, vars), ...fill(biz.ui?.[l] ?? {}, vars), ...flag, headline: pick(fill(biz.headline, vars)), tagline: pick(fill(biz.tagline, vars)) }];
  }));
  const data = { defaultLang: langs[0], rating: biz.rating ?? null, reviewCount: biz.reviewCount ?? 0, services: [...(biz.services ?? []), ...(biz.extraServices ?? [])], hours: biz.hours ?? [] };
  if (biz.fleet) Object.assign(data, {
    slug: slugify(biz.name), name: biz.name, open247: !!biz.open247, currency: biz.currency ?? '€',
    fleet: [...biz.fleet.filter((c) => !(biz.fleetRemove ?? []).includes(c.id)), ...(biz.fleetAdd ?? [])],
    extras: biz.extras ?? [], locations: biz.locations ?? [],
  });
  const tpl = readFileSync(join(here, biz.template ?? 'template.html'), 'utf8');
  const vals = {
    defaultLang: langs[0], name: esc(biz.name), city: esc(biz.city), address: esc(biz.address), phone: esc(biz.phone),
    phoneRaw: esc(String(biz.phone ?? '').replace(/[^\d+]/g, '')),
    whatsapp: esc(String(biz.whatsapp ?? biz.phone ?? '').replace(/\D/g, '')),
    mapsUrl: esc(biz.mapsUrl ?? '#'),
    accent: /^#[0-9a-f]{6}$/i.test(biz.accent ?? '') ? biz.accent : '#0e7c86',
    i18nJson: safeJson(i18n), dataJson: safeJson(data),
  };
  return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => vals[k] ?? '');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const files = process.argv.slice(2);
  if (!files.length) { console.error('Kullanım: node generate.mjs <isletme.json> ...'); process.exit(1); }
  mkdirSync(join(here, 'out'), { recursive: true });
  for (const file of files) {
    const biz = JSON.parse(readFileSync(file, 'utf8'));
    const out = join(here, 'out', `${slugify(biz.name)}.html`);
    writeFileSync(out, render(biz));
    console.log('Oluşturuldu:', out);
  }
}
