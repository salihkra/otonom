// Paneldeki bir aday için yazdırılabilir teklif belgesi üretir (tarayıcıda açıp "PDF olarak kaydet").
//   node satis/teklif.mjs <aday_no> [baslangic|standart|tam]
// Panel açıksa teklifi ONAY KUYRUĞUNA da ekler. Hiçbir şey gönderilmez.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from '../panel/db.mjs';
import { slugify } from '../demo-site/generate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(readFileSync(join(here, '..', 'site', 'config.json'), 'utf8').replace(/^﻿/, ''));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const PAKETLER = {
  baslangic: { ad: 'Başlangıç', kurulum: 450, aylik: 60, degisiklik: 1,
    icerik: ['Türkçe, İngilizce ve Rusça tek sayfa web sitesi (mobil uyumlu)', 'Alan adı ve SSL kurulumu', 'Google İşletme Profili düzenleme (saatler, kategoriler, fotoğraflar, web bağlantısı)', 'WhatsApp düğmesi ve tıklayınca arama', 'Gizlilik/aydınlatma metni şablonu'] },
  standart: { ad: 'Standart', kurulum: 650, aylik: 100, degisiklik: 3,
    icerik: ['Başlangıç paketindeki her şey', 'Online randevu formu → kliniğe anlık bildirim', 'Google yorumlarına yanıt taslakları (ayda 30\'a kadar, klinik onayıyla yayınlanır)', 'Yorum toplama bağlantısı ve QR kart tasarımı', 'Aylık performans raporu'] },
  tam: { ad: 'Tam Ön Büro', kurulum: 900, aylik: 150, degisiklik: 6,
    icerik: ['Standart paketindeki her şey', 'WhatsApp randevu hatırlatmaları (randevudan 24 saat önce)', 'Sınırsız yorum yanıt taslağı', 'Öncelikli destek'] },
};

const eksik = ['ownerName', 'phone', 'email'].filter((k) => /^\{.*\}$/.test(String(cfg[k] ?? '{}')));
if (eksik.length) console.warn('UYARI: site/config.json içinde eksik:', eksik.join(', '), '— teklifte yer tutucu görünecek.');

const [idArg, paketArg] = process.argv.slice(2);
const lead = db.prepare('SELECT * FROM leads WHERE id=?').get(Number(idArg));
if (!lead) { console.error('Kullanım: node satis/teklif.mjs <aday_no> [paket]  — aday bulunamadı'); process.exit(1); }
const key = paketArg ?? lead.package ?? 'standart';
const p = PAKETLER[key];
if (!p) { console.error('Paket: baslangic | standart | tam'); process.exit(1); }

const now = new Date();
const tarih = now.toLocaleDateString('tr-TR');
const gecerlilik = new Date(now.getTime() + 15 * 864e5).toLocaleDateString('tr-TR');
const no = `TKL-${now.toLocaleDateString('sv-SE').replaceAll('-', '')}-${lead.id}`;
const ilk3 = p.kurulum + 3 * p.aylik;
const bulgular = (lead.findings ?? '').split(' · ').filter(Boolean);
const eur = (n) => `${n.toLocaleString('tr-TR')} €`;

const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Teklif ${no} — ${esc(lead.business)}</title>
<style>
  @page { size: A4; margin: 18mm; }
  body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color:#1d2430; line-height:1.5; max-width:800px; margin:24px auto; padding:0 16px; font-size:14px; }
  header { display:flex; justify-content:space-between; align-items:flex-start; border-bottom:3px solid ${cfg.accent}; padding-bottom:14px; }
  .brand { font-size:22px; font-weight:800; color:${cfg.accent}; }
  .meta { text-align:right; color:#5b6575; font-size:12.5px; }
  h1 { font-size:20px; margin:24px 0 4px; } h2 { font-size:15px; margin:22px 0 8px; color:${cfg.accent}; }
  table { width:100%; border-collapse:collapse; } td, th { padding:8px; border-bottom:1px solid #e3e7eb; text-align:left; }
  td.n { text-align:right; white-space:nowrap; } tr.total td { font-weight:800; border-top:2px solid #1d2430; }
  ul { margin:6px 0; padding-left:20px; } .muted { color:#5b6575; font-size:12.5px; }
  .sign { display:grid; grid-template-columns:1fr 1fr; gap:40px; margin-top:40px; } .sign div { border-top:1px solid #1d2430; padding-top:6px; font-size:12.5px; }
  .noprint { background:#fff4d6; padding:10px; border-radius:8px; margin-bottom:16px; font-size:13px; }
  @media print { .noprint { display:none; } body { margin:0; } }
</style></head><body>
<div class="noprint">Taslak. Göndermeden önce panelde onaylayın. PDF için: Ctrl+P → "PDF olarak kaydet".</div>
<header><div><div class="brand">${esc(cfg.brand)}</div><div class="muted">${esc(cfg.ownerName)} · ${esc(cfg.phone)} · ${esc(cfg.email)}<br>${esc(cfg.domain)}</div></div>
<div class="meta">Teklif no: <b>${no}</b><br>Tarih: ${tarih}<br>Geçerlilik: ${gecerlilik}</div></header>

<h1>${esc(lead.business)} için Dijital Ön Büro teklifi</h1>
<p class="muted">${esc([lead.district, lead.city].filter(Boolean).join(', '))}</p>

${bulgular.length ? `<h2>Tespitlerimiz</h2><ul>${bulgular.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}

<h2>Önerilen paket: ${esc(p.ad)}</h2>
<ul>${p.icerik.map((i) => `<li>${esc(i)}</li>`).join('')}<li>Ayda ${p.degisiklik} içerik değişikliği</li></ul>

<h2>Fiyat</h2>
<table>
  <tr><td>Kurulum (tek sefer)</td><td class="n">${eur(p.kurulum)}</td></tr>
  <tr><td>Aylık bakım</td><td class="n">${eur(p.aylik)} / ay</td></tr>
  <tr class="total"><td>İlk 3 ay toplamı (kurulum + 3 ay bakım)</td><td class="n">${eur(ilk3)}</td></tr>
</table>
<p class="muted">Alan adı (yıllık ~11 $) ve varsa WhatsApp mesaj ücretleri maliyetinden ayrıca yansıtılır. ${esc(cfg.vatNote ?? 'Vergi durumu faturada belirtilir.')}</p>

<h2>Ödeme ve teslim</h2>
<ul>
  <li>Kurulum ücretinin %50'si (${eur(p.kurulum / 2)}) onayda, %50'si sayfa yayına girdiğinde.</li>
  <li>Teslim: gerekli bilgiler tarafımıza ulaştıktan sonra <b>7 iş günü</b>.</li>
  <li>Aylık bakım yayın tarihinden itibaren başlar; en az 3 ay, sonrasında 30 gün önceden bildirimle sonlandırılabilir.</li>
</ul>

<h2>Sizden istediklerimiz</h2>
<ul><li>Google İşletme Profili'ne yönetici erişimi (davet)</li><li>Logo ve 5–10 fotoğraf (klinik, ekip, ekipman)</li><li>Tedavi listesi ve çalışma saatleri</li><li>Randevu bildirimlerinin gideceği WhatsApp numarası</li></ul>

<h2>Koşullar</h2>
<ul class="muted">
  <li>Sayfada yer alacak tüm tedavi bilgileri ve metinler klinik tarafından onaylanmadan yayınlanmaz.</li>
  <li>Yorum yanıtları taslak olarak hazırlanır; klinik onayı olmadan yayınlanmaz.</li>
  <li>Hasta sayısı veya gelir artışı garanti edilmez.</li>
  <li>Hizmet sona erdiğinde alan adı ve içerik kliniğe devredilir.</li>
</ul>

<div class="sign"><div>${esc(cfg.brand)} — ${esc(cfg.ownerName)}</div><div>${esc(lead.business)} — Ad, imza, tarih</div></div>
</body></html>`;

mkdirSync(join(here, 'out'), { recursive: true });
const out = join(here, 'out', `teklif-${slugify(lead.business)}-${key}.html`);
writeFileSync(out, html);
console.log('Teklif oluşturuldu:', out);

try {
  const r = await fetch(`${process.env.PANEL_URL ?? 'http://localhost:4317/api'}/approvals`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-panel': '1' },
    body: JSON.stringify({ kind: 'teklif', title: `Teklif ${no} — ${lead.business} (${p.ad})`, lead_id: lead.id, amount_try: null, actor: 'ai',
      body: `Paket: ${p.ad}\nKurulum: ${eur(p.kurulum)} · Bakım: ${eur(p.aylik)}/ay · İlk 3 ay: ${eur(ilk3)}\nGeçerlilik: ${gecerlilik}\nBelge: ${out}` }) });
  console.log(r.ok ? 'Onay kuyruğuna eklendi.' : 'Onay kuyruğuna eklenemedi: ' + (await r.json()).error);
} catch { console.log('Panel kapalı — teklif onay kuyruğuna eklenmedi.'); }
