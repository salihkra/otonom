// Rent a car ilk tur: demo verisi + demo sayfa üretir, paneldeki adayı günceller ve ilk temas mesajını
// ONAY KUYRUĞUNA koyar. Hiçbir mesaj gönderilmez. Kullanım (panel açıkken):
//   node adaylar/rentacar-hazirla.mjs [adaylar/kktc-rent-a-car-ilk-tur.json]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { slugify } from '../demo-site/generate.mjs';
import { buildRentacarDemo } from '../rentacar-app/build-demo.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const API = process.env.PANEL_URL ?? 'http://localhost:4317/api';
const call = async (path, method = 'GET', body) => {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', 'x-panel': '1' }, body: body && JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(`${path}: ${j.error}`); return j;
};
const PAKET = { rezervasyon: { ad: 'Rezervasyon Sitesi (araç listesi + takvim + yönetici paneli)', kurulum: 900, aylik: 120 }, baslangic: { ad: 'Başlangıç', kurulum: 450, aylik: 60 }, standart: { ad: 'Standart', kurulum: 650, aylik: 100 }, tam: { ad: 'Tam Ön Büro', kurulum: 900, aylik: 150 } };
const TESLIM = [{ tr: 'Teslim yeri', en: 'Pick-up point', ru: 'Место получения' }, { tr: 'Rezervasyonda birlikte belirlenir', en: 'Agreed when you reserve', ru: 'Согласуется при бронировании' }];
const hours = (a) => a.acik7_24
  ? [[{ tr: 'Ofis', en: 'Office', ru: 'Офис' }, { tr: '7/24 açık', en: 'Open 24/7', ru: 'Круглосуточно' }], TESLIM]
  : [[{ tr: 'Rezervasyon', en: 'Reservations', ru: 'Бронирование' }, { tr: 'WhatsApp veya telefon', en: 'WhatsApp or phone', ru: 'WhatsApp или телефон' }], TESLIM];

function mesaj(a) {
  const p = PAKET[a.paket];
  const tr = [
    `Merhaba ${a.name} ekibi,`,
    '',
    `${a.city} bölgesindeki araç kiralama firmalarının Google profillerine bakarken sizinkini fark ettim: ${a.rating} puan ve ${a.reviewCount} yorum. Müşterileriniz sizden çok memnun.`,
    'Ancak sizi Google\'da bulan bir müşterinin araçları görüp rezervasyon isteyebilmesi için birkaç eksik gördüm:',
    ...a.mesajBulgular.map((b) => `• ${b}`),
    '',
    'Sitesi olmayan firmalar bu müşterileri sitesi olan rakiplere ya da komisyonlu platformlara kaptırabiliyor.',
    `Bu yüzden ${a.name} için örnek bir rezervasyon sitesi hazırladım: araçlarınız listeleniyor, müşteri tarih seçince müsait araçları ve toplam fiyatı görüyor, rezervasyon talebi panelinize düşüyor ve isterse size WhatsApp'tan da yazıyor. Türkçe, İngilizce ve Rusça çalışıyor. Sizin için bir yönetim paneli de var: talepleri onaylıyor, doluluk takvimini, araçları ve fiyatları oradan yönetiyorsunuz.`,
    'Bakmak için: {demo_link}',
    '',
    'Uygun görürseniz 15 dakikada nasıl çalıştığını gösterebilirim. İlgilenmezseniz tekrar yazmayacağım.',
    '',
    '{adınız} · {telefonunuz}',
  ];
  const en = a.ingilizceEk ? [
    '',
    '— English —',
    `Hello, I noticed ${a.name} on Google: ${a.rating} stars from ${a.reviewCount} reviews, but no website where visitors can see your cars and request a booking. I've built you a sample booking site: your cars listed, live availability and total price for the chosen dates, booking requests into your own admin panel (and optionally to your WhatsApp), where you also manage the calendar, cars and prices. English, Turkish and Russian: {demo_link}`,
    'Happy to show you how it works in 15 minutes. If you\'re not interested, I won\'t write again.',
    '{adınız} · {telefonunuz}',
  ] : [];
  return [...tr, ...en, '',
    `--- İç not (gönderilmez): önerilen paket ${p.ad} — kurulum ~${p.kurulum} €, bakım ~${p.aylik} €/ay (varsayım fiyat; gerçek sürüm rentacar-app'te hazır: şifreli giriş + sunucu; firma başına barındırma gerekir — sunucu maliyeti için ayrıca onay alınacak). Bulgular: ${a.bulgular.join(' | ')}. Kanal: Google profilindeki işletme telefonu (WhatsApp'ta olduğu doğrulanmalı).`,
  ].join('\n');
}

// Panel önizlemesi: /demo/<slug>.html (müşteri sayfası) + /demo/<slug>-yonetim.html (yönetim paneli)
function writeDemo(demo, slug) {
  const { guest, admin } = buildRentacarDemo({ ...demo, slug }, { adminHref: `${slug}-yonetim.html`, siteHref: `${slug}.html` });
  writeFileSync(join(here, '..', 'demo-site', 'out', `${slug}.html`), guest);
  writeFileSync(join(here, '..', 'demo-site', 'out', `${slug}-yonetim.html`), admin);
}

const file = process.argv[2] ?? join(here, 'kktc-rent-a-car-ilk-tur.json');
const { adaylar } = JSON.parse(readFileSync(file, 'utf8'));
const norm = (s) => s.toLocaleLowerCase('tr').replace(/[^a-z0-9çğıöşü]/g, '');
const leads = await call('/leads');
const approvals = await call('/approvals');
mkdirSync(join(here, '..', 'demo-site', 'out'), { recursive: true });
mkdirSync(join(here, 'demo-veri'), { recursive: true });
const takip = new Date(); takip.setDate(takip.getDate() + 4);

for (const a of adaylar) {
  const slug = slugify(a.name);
  const demo = { preset: 'rentacar', langs: a.langs, name: a.name, city: a.city, district: a.district, phone: a.phone,
    rating: a.rating, reviewCount: a.reviewCount, address: a.address, mapsUrl: a.mapsUrl, hours: hours(a), accent: '#1f5fa8', open247: !!a.acik7_24,
    ...(a.fleetAdd ? { fleetAdd: a.fleetAdd } : {}) };
  writeFileSync(join(here, 'demo-veri', `${slug}.json`), JSON.stringify(demo, null, 2));
  writeDemo(demo, slug);

  const p = PAKET[a.paket];
  const fields = { category: 'rent a car', city: a.city, district: a.district, source_url: a.mapsUrl,
    contact_channel: `Google profilindeki işletme telefonu ${a.phone}`, findings: a.bulgular.join(' · '),
    needs: `Rent a car ilk tur. Demo: /demo/${slug}.html · Yönetim paneli: /demo/${slug}-yonetim.html`, package: a.paket, status: 'teklif_taslak',
    notes: `Tahmini değer: ${p.kurulum} € kurulum + ${p.aylik} €/ay (varsayım)`, next_followup: takip.toLocaleDateString('sv-SE') };
  let lead = leads.find((l) => norm(l.business).startsWith(norm(a.name)));
  if (lead) await call(`/leads/${lead.id}`, 'PATCH', fields);
  else lead = await call('/leads', 'POST', { business: a.name, ...fields });
  const title = `İlk temas mesajı — ${a.name}`;
  const old = approvals.find((x) => x.title === title && x.status === 'bekliyor');
  if (old) { await call(`/approvals/${old.id}`, 'PATCH', { body: mesaj(a) }); console.log(`#${lead.id} ${a.name} → mesaj güncellendi`); continue; }
  await call('/approvals', 'POST', { kind: 'mesaj', title, body: mesaj(a), lead_id: lead.id, actor: 'ai' });
  console.log(`#${lead.id} ${a.name} → /demo/${slug}.html, mesaj onay kuyruğunda`);
}

// Kurgusal vitrin örneği (gerçek firma değil)
const ornek = JSON.parse(readFileSync(join(here, '..', 'demo-site', 'ornek-rentacar.json'), 'utf8'));
writeDemo({ ...ornek, open247: true, whatsapp: '' }, slugify(ornek.name));
console.log(`Kurgusal örnek → /demo/${slugify(ornek.name)}.html`);
