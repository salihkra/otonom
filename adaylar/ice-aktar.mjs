// Aday listesini panele aktarır, her aday için demo sayfa üretir ve kişisel mesajı ONAY KUYRUĞUNA koyar.
// Hiçbir mesaj gönderilmez. Kullanım: (panel çalışırken) node adaylar/ice-aktar.mjs adaylar/kktc-dis-klinikleri.json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, slugify } from '../demo-site/generate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const API = process.env.PANEL_URL ?? 'http://localhost:4317/api';
const call = async (path, method = 'GET', body) => {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', 'x-panel': '1' }, body: body && JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(`${path}: ${j.error}`); return j;
};

// Fiyatlar € (varsayım — 03-kibris-pazar-arastirmasi.md §4)
const PAKET = {
  baslangic: { ad: 'Başlangıç', kurulum: 450, aylik: 60 },
  standart: { ad: 'Standart', kurulum: 650, aylik: 100 },
  tam: { ad: 'Tam Ön Büro', kurulum: 900, aylik: 150 },
};
const HOURS_UNKNOWN = [[{ tr: 'Randevu', en: 'Appointments', ru: 'Запись' }, { tr: 'WhatsApp veya telefon', en: 'WhatsApp or phone', ru: 'WhatsApp или телефон' }]];

function mesaj(a) {
  const p = PAKET[a.paket];
  const yabanci = (a.langs ?? []).includes('en');
  const giris = a.mesajGiris ?? `${a.district} bölgesindeki diş kliniklerinin Google profillerine bakarken sizinkini fark ettim: ${a.rating} puan ve ${a.reviewCount} yorum — hastalarınız sizden çok memnun.`;
  return [
    `Merhaba ${a.name} ekibi,`,
    '',
    giris,
    'Ancak yeni hastaların sizi bulup randevu alması için birkaç eksik gördüm:',
    ...a.mesajBulgular.map((b) => `• ${b}`),
    '',
    yabanci
      ? `Bu yüzden ${a.name} için Türkçe, İngilizce ve Rusça çalışan, WhatsApp'tan randevu alınabilen örnek bir sayfa hazırladım: {demo_link}`
      : `Bu yüzden ${a.name} için WhatsApp'tan randevu alınabilen örnek bir sayfa hazırladım (İngilizce/Rusça da var): {demo_link}`,
    '',
    'Uygun görürseniz 15 dakikada nasıl çalıştığını gösterebilirim. İlgilenmezseniz tekrar yazmayacağım.',
    '',
    '{adınız} · {telefonunuz}',
    '',
    `--- İç not (gönderilmez): önerilen paket ${p.ad} — kurulum ~${p.kurulum} €, bakım ~${p.aylik} €/ay (varsayım fiyat). Kanal: Google profilindeki işletme telefonu (WhatsApp'ta olduğu doğrulanmalı).`,
  ].join('\n');
}

const file = process.argv[2] ?? join(here, 'kktc-dis-klinikleri.json');
const { adaylar, dusuk_oncelik = [] } = JSON.parse(readFileSync(file, 'utf8'));
const existing = new Set((await call('/leads')).map((l) => l.business));
mkdirSync(join(here, '..', 'demo-site', 'out'), { recursive: true });
mkdirSync(join(here, 'demo-veri'), { recursive: true });

const takip = new Date(); takip.setDate(takip.getDate() + 4);
for (const a of adaylar) {
  if (existing.has(a.name)) { console.log('Atlandı (zaten var):', a.name); continue; }
  const demo = { preset: 'dental', langs: a.langs ?? ['tr', 'en', 'ru'], name: a.name, city: a.city, district: a.district,
    phone: a.phone, rating: a.rating, reviewCount: a.reviewCount, address: a.address, mapsUrl: a.mapsUrl, hours: HOURS_UNKNOWN };
  const slug = slugify(a.name);
  writeFileSync(join(here, 'demo-veri', `${slug}.json`), JSON.stringify(demo, null, 2));
  writeFileSync(join(here, '..', 'demo-site', 'out', `${slug}.html`), render(demo));

  const p = PAKET[a.paket];
  const { id } = await call('/leads', 'POST', {
    business: a.name, category: 'diş kliniği', city: a.city, district: a.district,
    contact_channel: `Google profilindeki işletme telefonu ${a.phone}`, source_url: a.mapsUrl,
    findings: a.bulgular.join(' · '), needs: `Öncelik ${a.oncelik}. Demo: /demo/${slug}.html${a.not ? ' · ' + a.not : ''}`,
    package: a.paket, notes: `Tahmini değer: ${p.kurulum} € kurulum + ${p.aylik} €/ay (varsayım; TL karşılığı kur girilince hesaplanmalı)`,
    status: 'teklif_taslak',
  });
  await call('/approvals', 'POST', { kind: 'mesaj', title: `İlk temas mesajı — ${a.name}`, body: mesaj(a), lead_id: id, actor: 'ai' });
  await call(`/leads/${id}`, 'PATCH', { next_followup: takip.toLocaleDateString('sv-SE') });
  console.log(`Eklendi #${id}: ${a.name} → demo /demo/${slug}.html, mesaj onay kuyruğunda`);
}
for (const a of dusuk_oncelik) {
  if (existing.has(a.name)) continue;
  await call('/leads', 'POST', { business: a.name, category: 'diş kliniği', contact_channel: a.phone ? `Google profilindeki işletme telefonu ${a.phone}` : null,
    findings: `Web sitesi yok · ${a.rating} puan, ${a.reviewCount} yorum`, needs: `Düşük öncelik: ${a.not}`, status: 'aday' });
  console.log('Düşük öncelikli aday eklendi:', a.name);
}
await call('/tasks', 'POST', { title: "Sahip: onay kuyruğundaki 7 mesajı incele; demo sayfaların nasıl paylaşılacağına karar ver (ekran görüntüsü / PDF / kendi alan adı)", source: 'ai' });
