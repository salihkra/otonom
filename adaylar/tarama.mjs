// Paneldeki "Tarama istekleri" kuyruğunu işler. Mesaj OLUŞTURMAZ, hiçbir şey göndermez.
// Tarama Claude tarafından tarayıcıda (oturumsuz, herkese açık Google Haritalar listeleri) elle yapılır;
// bu betik yalnızca kuyruğu okur ve sonuç dosyasını eleyip panele aday olarak ekler. Ayrıntı: adaylar/TARAMA.md
//
//   node adaylar/tarama.mjs sira                     → bekleyen istekleri listeler
//   node adaylar/tarama.mjs basla <id>               → isteği "calisiyor" yapar
//   node adaylar/tarama.mjs yukle <dosya.json>       → eler, panele ekler, isteği "tamamlandi" yapar
//   node adaylar/tarama.mjs yukle <dosya.json> --dene → yalnızca sonucu gösterir, panele yazmaz
//   node adaylar/tarama.mjs hata <id> "neden"        → isteği "hata" yapar (ör. robot doğrulaması çıktı)
import { readFileSync } from 'node:fs';

const API = process.env.PANEL_URL ?? 'http://localhost:4317/api';
const call = async (p, m = 'GET', b) => {
  const r = await fetch(API + p, { method: m, headers: { 'content-type': 'application/json', 'x-panel': '1' }, body: b && JSON.stringify(b) });
  const j = await r.json();
  if (!r.ok) throw new Error(`${m} ${p}: ${j.error}`);
  return j;
};

const SOSYAL = /facebook|instagram|fb\.com|instagr\.am|linktr\.ee|wa\.me|whatsapp/i;
export const webTuru = (web) => (!web ? 'yok' : SOSYAL.test(web) ? 'sosyal' : 'var');
const sayi = (v) => Number(String(v ?? '').replace(',', '.')) || 0;

// Öncelik puanı (0–100): sitesi yok 30 / yalnız sosyal medya 20 · yorum hacmi ≤30 · puan ≤20 · cep hattı (WhatsApp) 10 · 8 taban
export function puan(k) {
  const rating = sayi(k.puan), reviews = sayi(k.yorum);
  return Math.min(100, (webTuru(k.web) === 'yok' ? 30 : 20)
    + Math.min(30, Math.round(15 * Math.log10(reviews + 1)))
    + Math.max(0, Math.min(20, Math.round((rating - 4) * 20)))
    + (/^\+90 ?5/.test(k.telefon || '') ? 10 : 0) + 8);
}

// Uygun aday: web sitesi yok veya yalnız sosyal medya + telefon var + yorum ve puan eşiği
export function ele(kayitlar, { min_reviews = 8, min_rating = 4 } = {}) {
  const neden = { site_var: 0, telefon_yok: 0, az_yorum: 0, dusuk_puan: 0, tekrar: 0 };
  const gorulen = new Set(), uygun = [];
  for (const k of kayitlar) {
    const anahtar = norm(k.isim) + '|' + norm(k.sehir);
    if (gorulen.has(anahtar)) { neden.tekrar++; continue; }
    gorulen.add(anahtar);
    if (webTuru(k.web) === 'var') { neden.site_var++; continue; }
    if (!String(k.telefon || '').trim()) { neden.telefon_yok++; continue; }
    if (sayi(k.yorum) < min_reviews) { neden.az_yorum++; continue; }
    if (sayi(k.puan) < min_rating) { neden.dusuk_puan++; continue; }
    uygun.push({ ...k, skor: puan(k) });
  }
  return { uygun: uygun.sort((a, b) => b.skor - a.skor), neden };
}
export const norm = (s) => String(s ?? '').toLocaleLowerCase('tr').replace(/[^a-z0-9çğıöşü]/g, '');

const [cmd, arg, arg2] = process.argv.slice(2);

if (cmd === 'sira') {
  const bekleyen = (await call('/scans')).filter((s) => ['kuyrukta', 'calisiyor'].includes(s.status));
  if (!bekleyen.length) console.log('Bekleyen tarama isteği yok.');
  for (const s of bekleyen) console.log(`#${s.id} [${s.status}] ${s.sector} — ${s.cities}${s.queries ? ' · ek: ' + s.queries : ''} · ≥${s.min_reviews} yorum ≥${s.min_rating}★${s.note ? ' · not: ' + s.note : ''}`);
} else if (cmd === 'basla') {
  await call('/scans/' + Number(arg), 'PATCH', { status: 'calisiyor', actor: 'ai' });
  console.log(`#${arg} çalışıyor olarak işaretlendi.`);
} else if (cmd === 'hata') {
  await call('/scans/' + Number(arg), 'PATCH', { status: 'hata', result: arg2 || 'Tarama yarıda kaldı', actor: 'ai' });
  console.log(`#${arg} hata olarak işaretlendi.`);
} else if (cmd === 'yukle') {
  const dosya = JSON.parse(readFileSync(arg, 'utf8'));
  const dene = process.argv.includes('--dene');
  const istek = dosya.istek ? (await call('/scans')).find((s) => s.id === Number(dosya.istek)) : null;
  if (dosya.istek && !istek) throw new Error(`#${dosya.istek} numaralı istek panelde yok`);
  const sektor = istek?.sector ?? dosya.sektor;
  if (!sektor) throw new Error('Dosyada "istek" veya "sektor" olmalı');
  const { uygun, neden } = ele(dosya.kayitlar ?? [], istek ?? dosya.olcut ?? {});
  for (const k of uygun) console.log(String(k.skor).padStart(3), String(k.isim).padEnd(42), String(k.sehir).padEnd(11), `${k.puan}★ ${k.yorum}`, k.web || '-');

  const mevcut = (await call('/leads')).map((l) => norm(l.business));
  const bilinen = (n) => mevcut.some((e) => e.includes(norm(n).slice(0, 12)) || norm(n).includes(e.slice(0, 12)));
  const yeni = uygun.filter((k) => !bilinen(k.isim));
  const ozet = `${dosya.ham_kayit ?? (dosya.kayitlar ?? []).length} kayıt tarandı · uygun ${uygun.length} · panelde zaten vardı ${uygun.length - yeni.length} · elenen: site var ${neden.site_var}, telefon yok ${neden.telefon_yok}, az yorum ${neden.az_yorum}, düşük puan ${neden.dusuk_puan}, tekrar ${neden.tekrar}`;
  console.log('\n' + ozet);
  if (dene) { console.log('(--dene: panele yazılmadı)'); process.exit(0); }

  const tarih = dosya.tarih ?? new Date().toLocaleDateString('sv-SE');
  for (const k of yeni) {
    const wt = webTuru(k.web);
    await call('/leads', 'POST', {
      business: k.isim, category: sektor, city: k.sehir, district: k.ilce || k.sehir,
      contact_channel: `Google profilindeki işletme telefonu ${k.telefon}`,
      source_url: k.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(k.isim + ' ' + k.sehir)}`,
      findings: [wt === 'yok' ? 'Google profilinde web sitesi yok' : `Web sitesi yok; profilde yalnızca ${k.web} bağlantısı`, `${String(k.puan).replace('.', ',')} puan, ${k.yorum} yorum`].join(' · '),
      needs: 'Çok dilli tanıtım sayfası + WhatsApp iletişim + Google profil düzeni',
      status: 'aday',
      notes: `Tarama ${tarih}${istek ? ' · istek #' + istek.id : ''} · öncelik puanı ${k.skor}/100 · ${k.adres || 'adres profilde yok'}`,
    });
  }
  if (istek) await call('/scans/' + istek.id, 'PATCH', { status: 'tamamlandi', result: ozet, found: uygun.length, added: yeni.length, actor: 'ai' });
  console.log(`Panele eklendi: ${yeni.length}`);
} else {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(0, 10).join('\n'));
}
