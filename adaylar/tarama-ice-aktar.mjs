// Tarama sonuçlarını puanlar ve panele "aday" olarak ekler. Mesaj OLUŞTURMAZ, hiçbir şey göndermez.
//   node adaylar/tarama-ice-aktar.mjs            → yalnızca puan tablosunu yazdırır
//   node adaylar/tarama-ice-aktar.mjs --ekle     → panelde olmayanları ekler (panel açık olmalı)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(here, 'tarama-2026-11-26.json'), 'utf8'));
const API = process.env.PANEL_URL ?? 'http://localhost:4317/api';

// Puan (0–100): sitesi yok 30 / yalnız sosyal medya 20 · yorum hacmi ≤30 (aktif işletme) ·
// puan ≤20 (itibar var, dönüştürecek sayfa yok) · WhatsApp'lı cep hattı 10 · sektör uyumu (diş 10, rent a car 8)
export function puan([kat, , , rating, reviews, phone, web]) {
  const p = (web ? 20 : 30)
    + Math.min(30, Math.round(15 * Math.log10(reviews + 1)))
    + Math.max(0, Math.min(20, Math.round((rating - 4) * 20)))
    + (/^\+90 5/.test(phone) ? 10 : 0)
    + (kat === 'dental' ? 10 : 8);
  return Math.min(100, p);
}
const PAKET = (kat, reviews) => (kat === 'rentacar' ? (reviews >= 30 ? 'tam' : 'standart') : reviews >= 40 ? 'standart' : 'baslangic');

const rows = data.nitelikli.map((r) => ({ r, skor: puan(r) })).sort((a, b) => b.skor - a.skor);
for (const { r, skor } of rows) console.log(String(skor).padStart(3), r[0].padEnd(8), r[1].padEnd(42), r[2].padEnd(11), `${r[3]}★ ${r[4]}`, r[6] || '-');

if (process.argv.includes('--ekle')) {
  const call = async (p, m = 'GET', b) => (await fetch(API + p, { method: m, headers: { 'content-type': 'application/json', 'x-panel': '1' }, body: b && JSON.stringify(b) })).json();
  const norm = (s) => s.toLocaleLowerCase('tr').replace(/[^a-z0-9çğıöşü]/g, '');
  const existing = (await call('/leads')).map((l) => norm(l.business));
  const known = (n) => existing.some((e) => e.includes(norm(n).slice(0, 12)) || norm(n).includes(e.slice(0, 12)));
  let added = 0, skipped = 0;
  for (const { r: [kat, name, city, rating, reviews, phone, web, addr], skor } of rows) {
    if (known(name)) { skipped++; continue; }
    await call('/leads', 'POST', {
      business: name, category: kat === 'dental' ? 'diş kliniği' : 'rent a car', city, district: city,
      contact_channel: `Google profilindeki işletme telefonu ${phone}`,
      source_url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + ' ' + city)}`,
      findings: [web ? `Web sitesi yok; profilde yalnızca ${web} bağlantısı` : 'Google profilinde web sitesi yok', `${String(rating).replace('.', ',')} puan, ${reviews} yorum`].join(' · '),
      needs: kat === 'rentacar' ? 'Çok dilli rezervasyon sayfası + WhatsApp + havalimanı teslim bilgisi' : 'Çok dilli tanıtım + randevu sayfası',
      package: PAKET(kat, reviews), status: 'aday',
      notes: `Tarama 2026-11-26 · öncelik puanı ${skor}/100 · ${addr || 'adres profilde yok'}`,
    });
    added++;
  }
  console.log(`\nPanele eklendi: ${added} · zaten vardı: ${skipped}`);
}
