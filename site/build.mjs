// Yayınlanacak statik siteyi site/dist/ klasörüne derler.
//   node site/build.mjs                       -> yalnızca derler
//   node site/build.mjs --mesajlari-guncelle  -> ayrıca onay kuyruğundaki mesajlarda {demo_link}, {adınız}, {telefonunuz}
//                                                alanlarını doldurur (site yayına alındıktan sonra; panel açık olmalı)
// Yayından önce: node site/check.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { render, slugify } from '../demo-site/generate.mjs';
import { buildRentacarDemo } from '../rentacar-app/build-demo.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const dist = join(here, 'dist');
const cfg = JSON.parse(readFileSync(process.env.SITE_CONFIG ?? join(here, 'config.json'), 'utf8').replace(/^\uFEFF/, '')); // Not Defteri BOM'u
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const placeholder = (v) => /^\{.*\}$/.test(String(v ?? ''));
const missing = ['domain', 'ownerName', 'phone', 'whatsapp', 'email'].filter((k) => placeholder(cfg[k]) || !cfg[k]);
if (missing.length) console.warn('UYARI: config.json içinde doldurulmamış alanlar:', missing.join(', '), '— yayınlamadan önce doldurun.');

const site = `https://${cfg.domain}`;
const accent = /^#[0-9a-f]{6}$/i.test(cfg.accent) ? cfg.accent : '#0e7c86';
const today = new Date().toLocaleDateString('sv-SE');

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
const write = (rel, content) => { const p = join(dist, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, content); };

// 0) Ortak: favicon
write('favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${accent}"/><text x="32" y="44" font-family="system-ui,Segoe UI,Arial" font-size="36" font-weight="800" fill="#fff" text-anchor="middle">${esc(cfg.brand[0])}</text></svg>`);
const headExtra = ({ title, desc, url, robots }) => [
  robots ? `<meta name="robots" content="${robots}">` : '',
  '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
  `<meta name="theme-color" content="${accent}">`,
  `<meta property="og:type" content="website">`,
  `<meta property="og:title" content="${esc(title)}">`,
  `<meta property="og:description" content="${esc(desc)}">`,
  url ? `<meta property="og:url" content="${esc(url)}">` : '',
  url && !robots ? `<link rel="canonical" href="${esc(url)}">` : '',
  `<meta property="og:site_name" content="${esc(cfg.brand)}">`,
].filter(Boolean).join('\n');
const injectHead = (html, opts) => html.replace('<head>', `<head>\n${headExtra(opts)}`);

// 1) Ajans tanıtım sayfası
const words = cfg.brand.split(' ');
const brandHtml = words.length > 1 ? `${esc(words[0])} <span>${esc(words.slice(1).join(' '))}</span>` : esc(cfg.brand);
const vals = { ...Object.fromEntries(Object.entries(cfg).map(([k, v]) => [k, esc(v)])), brandHtml,
  whatsapp: esc(String(cfg.whatsapp).replace(/\D/g, '')), phoneRaw: esc(String(cfg.phone).replace(/[^\d+]/g, '')), accent };
const landing = readFileSync(join(here, 'landing.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => vals[k] ?? '');
write('index.html', injectHead(landing, {
  title: `${cfg.brand} — Klinikler için çok dilli web sayfası ve WhatsApp randevu`,
  desc: "Kuzey Kıbrıs'taki klinikler için Türkçe, İngilizce ve Rusça sayfa, Google profil düzenleme, yorum yönetimi ve WhatsApp randevu. Sabit fiyat, 7 iş günü.",
  url: `${site}/`,
}));

// 2) Gizlilik sayfası
write('gizlilik/index.html', injectHead(`<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Gizlilik / Privacy — ${esc(cfg.brand)}</title>
<style>body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1d2430;background:#fff;line-height:1.65}.w{max-width:760px;margin:0 auto;padding:40px 20px}h1{font-size:1.6rem}h2{font-size:1.15rem;margin-top:28px}a{color:${accent}}hr{border:0;border-top:1px solid #e3e7eb;margin:36px 0}</style>
</head><body><div class="w">
<p><a href="/">← ${esc(cfg.brand)}</a></p>
<h1>Gizlilik bildirimi</h1>
<p>Son güncelleme: ${today}</p>
<h2>Bu site hangi verileri topluyor?</h2>
<p>Hiçbirini. Bu sitede çerez, analiz aracı, reklam takibi veya form gönderimi yoktur. Bize WhatsApp, telefon veya e-posta ile ulaştığınızda paylaştığınız bilgiler yalnızca size yanıt vermek ve teklif hazırlamak için kullanılır, üçüncü kişilere satılmaz veya devredilmez.</p>
<h2>Örnek (demo) sayfalar</h2>
<p>Bazı işletmeler için, Google üzerinde herkese açık işletme bilgilerinden (ad, adres, işletme telefonu, puan) örnek tasarımlar hazırlıyoruz. Bu sayfalar arama motorlarına kapalıdır, yalnızca ilgili işletmeye gönderilen bağlantıyla açılır ve işletme tarafından yayımlanmadıkları açıkça belirtilir. Sayfalardaki randevu formu hiçbir veri göndermez. İlgili işletme yanıt vermezse veya ilgilenmezse sayfa silinir.</p>
<h2>Kaldırma ve iletişim</h2>
<p>Bir örnek sayfanın kaldırılmasını veya hakkınızda tuttuğumuz bilgilerin silinmesini istemek için: <a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a>. Talepleri en geç 3 iş günü içinde yerine getiririz.</p>
<p>${esc(cfg.ownerName)} · ${esc(cfg.brand)} · Kuzey Kıbrıs</p>
<hr>
<h1>Privacy notice</h1>
<p>This site collects no data: no cookies, analytics, ad tracking or form submissions. Information you share with us by WhatsApp, phone or e-mail is used only to reply to you and prepare a quote, and is never sold or passed on.</p>
<p>We prepare sample pages for some businesses using their public Google business information (name, address, business phone, rating). These pages are hidden from search engines, reachable only through the link sent to that business, and clearly marked as not published by the business. Their booking forms send nothing. Pages are deleted if the business is not interested.</p>
<p>To request removal of a sample page or deletion of your data: <a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a>. We act within 3 working days.</p>
</div></body></html>`, { title: `Gizlilik — ${cfg.brand}`, desc: 'Gizlilik bildirimi / Privacy notice', url: `${site}/gizlilik/` }));

// 3) Herkese açık vitrin: KURGUSAL örnek klinik (/ornek-klinik/), tanıtım sayfasına gömülür
{
  const sample = JSON.parse(readFileSync(join(root, 'demo-site', 'ornek-isletme.json'), 'utf8'));
  const html = render(sample)
    .replace(/href="(tel:|https:\/\/wa\.me\/)[^"]*"/g, 'href="#randevu"') // kurgusal numaraları aramayı engelle
    .replace('<!--TAKEDOWN-->', '');
  write('ornek-klinik/index.html', injectHead(html, { title: `Örnek klinik sayfası — ${cfg.brand}`, desc: 'Kurgusal bir klinik için hazırlanmış örnek sayfa: üç dil, WhatsApp, randevu formu.', url: `${site}/ornek-klinik/` }));
}

// 4) Gerçek adaylara özel demolar: tahmin edilemez adres + noindex + kaldırma bağlantısı + WhatsApp önizleme etiketleri
const tokenFile = join(here, 'demo-tokens.json');
const tokens = existsSync(tokenFile) ? JSON.parse(readFileSync(tokenFile, 'utf8')) : {};
const veriDir = join(root, 'adaylar', 'demo-veri');
const sources = existsSync(veriDir) ? readdirSync(veriDir).filter((f) => f.endsWith('.json')).map((f) => join(veriDir, f)) : [];
const links = {};
const takedown = (name) => ` · <a href="mailto:${esc(cfg.email)}?subject=${encodeURIComponent('Kaldırma talebi: ' + name)}" style="color:inherit">Kaldırılmasını isteyin / Request removal</a>`;
for (const src of sources) {
  const biz = JSON.parse(readFileSync(src, 'utf8'));
  const slug = slugify(biz.name);
  tokens[slug] ??= randomBytes(4).toString('hex');
  const path = `/ornek/${slug}-${tokens[slug]}/`;
  // Rent a car: araç listesi + müsaitlik + rezervasyon talebi + yönetim paneli (tarayıcıda çalışan demo)
  if (biz.preset === 'rentacar') {
    const { guest, admin } = buildRentacarDemo({ ...biz, slug }, { adminHref: 'yonetim/', siteHref: '../', takedownHtml: takedown(biz.name) });
    write(`${path.slice(1)}index.html`, injectHead(guest, {
      title: `${biz.name} — örnek rezervasyon sitesi`,
      desc: `${cfg.brand} tarafından ${biz.name} için hazırlanan örnek rezervasyon sitesi: araçlar, müsaitlik takvimi, toplam fiyat ve yönetim paneli. Türkçe, İngilizce, Rusça.`,
      url: `${site}${path}`, robots: 'noindex, nofollow, noarchive',
    }));
    write(`${path.slice(1)}yonetim/index.html`, injectHead(admin, { title: `${biz.name} — yönetim paneli örneği`, desc: 'Örnek yönetim paneli', url: `${site}${path}yonetim/`, robots: 'noindex, nofollow, noarchive' }));
    links[slug] = `${site}${path}`;
    continue;
  }
  const html = injectHead(render(biz).replace('<!--TAKEDOWN-->', takedown(biz.name)), {
    title: `${biz.name} — örnek web sayfası`,
    desc: `${cfg.brand} tarafından ${biz.name} için hazırlanan örnek tasarım: Türkçe, İngilizce, Rusça ve WhatsApp ${biz.preset === 'rentacar' ? 'rezervasyon' : 'randevu'}.`,
    url: `${site}${path}`, robots: 'noindex, nofollow, noarchive',
  });
  write(`${path.slice(1)}index.html`, html);
  links[slug] = `${site}${path}`;
}
writeFileSync(tokenFile, JSON.stringify(tokens, null, 2));

// 5) Arama motorları, güvenlik başlıkları, 404
write('robots.txt', `User-agent: *\nDisallow: /ornek/\n\nSitemap: ${site}/sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/ornek-klinik/', '/gizlilik/'].map((p) => `  <url><loc>${site}${p}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('_headers', [
  '/*',
  '  X-Content-Type-Options: nosniff',
  '  X-Frame-Options: SAMEORIGIN',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()',
  '/ornek/*',
  '  X-Robots-Tag: noindex, nofollow, noarchive',
  '  Referrer-Policy: no-referrer', // gizli demo adresi dış sitelere sızmasın
  '',
].join('\n'));
write('404.html', `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><title>404 — ${esc(cfg.brand)}</title>
<style>body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1d2430;background:#f6f8f9;display:grid;place-items:center;min-height:100vh;text-align:center}a{display:inline-block;margin-top:16px;background:${accent};color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600}p{color:#5b6575}</style></head>
<body><div><h1>Sayfa bulunamadı</h1><p>Page not found · Страница не найдена</p><p>Bu bir örnek sayfaysa, kaldırılmış olabilir.<br>If this was a sample page, it may have been removed.</p><a href="/">${esc(cfg.brand)}</a></div></body></html>`);

writeFileSync(join(root, 'adaylar', 'demo-linkler.json'), JSON.stringify(links, null, 2));
console.log(`Derlendi: site/dist (${Object.keys(links).length} gizli demo + tanıtım, örnek klinik, gizlilik, 404)`);
for (const [s, u] of Object.entries(links)) console.log(' ', s, '→', u);

// 6) İsteğe bağlı: onay kuyruğundaki mesajlara gerçek bağlantıyı ve imzayı yaz
if (process.argv.includes('--mesajlari-guncelle')) {
  if (missing.length) throw new Error('Önce config.json alanlarını doldurun: ' + missing.join(', '));
  const API = process.env.PANEL_URL ?? 'http://localhost:4317/api';
  const h = { 'content-type': 'application/json', 'x-panel': '1' };
  const [leads, approvals] = await Promise.all([fetch(API + '/leads').then((r) => r.json()), fetch(API + '/approvals').then((r) => r.json())]);
  let n = 0;
  for (const a of approvals) {
    if (a.status !== 'bekliyor' || !/\{(demo_link|adınız|telefonunuz)\}/.test(a.body ?? '')) continue;
    const lead = leads.find((l) => l.id === a.lead_id);
    const slug = lead?.needs?.match(/\/demo\/([a-z0-9-]+)\.html/)?.[1];
    const needsLink = a.body.includes('{demo_link}');
    if (needsLink && (!slug || !links[slug])) { console.warn('Bağlantı bulunamadı:', a.title); continue; }
    const body = (needsLink ? a.body.replaceAll('{demo_link}', links[slug]) : a.body).replaceAll('{adınız}', cfg.ownerName).replaceAll('{telefonunuz}', cfg.phone);
    const r = await fetch(`${API}/approvals/${a.id}`, { method: 'PATCH', headers: h, body: JSON.stringify({ body, actor: 'ai' }) });
    if (r.ok) n++; else console.warn('Güncellenemedi:', a.title, (await r.json()).error);
  }
  console.log(`${n} mesaj güncellendi (bağlantı + imza).`);
}
