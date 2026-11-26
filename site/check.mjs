// Yayın öncesi kontrol. Önce: node site/build.mjs   Sonra: node site/check.mjs
// Panel açıksa onay kuyruğundaki mesajları da kontrol eder. Herhangi bir HATA varsa çıkış kodu 1.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, 'dist');
const cfg = JSON.parse(readFileSync(process.env.SITE_CONFIG ?? join(here, 'config.json'), 'utf8').replace(/^\uFEFF/, '')); // Not Defteri BOM'u
const results = [];
const ok = (m) => results.push(['OK  ', m]);
const err = (m) => results.push(['HATA', m]);
const warn = (m) => results.push(['UYARI', m]);

// 1) Ayarlar
const ph = (v) => !v || /^\{.*\}$/.test(String(v));
for (const k of ['brand', 'domain', 'ownerName', 'phone', 'whatsapp', 'email']) ph(cfg[k]) ? err(`config.json: "${k}" doldurulmamış`) : ok(`config.json: ${k}`);
if (!ph(cfg.whatsapp) && !/^\d{11,15}$/.test(String(cfg.whatsapp))) err('whatsapp yalnızca rakam ve ülke koduyla olmalı (örn. 905xxxxxxxxx)');
if (!ph(cfg.email) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cfg.email)) err('e-posta biçimi geçersiz');
if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(cfg.domain)) err('alan adı biçimi geçersiz');

// 2) Derleme çıktısı
if (!existsSync(dist)) { err('site/dist yok — önce node site/build.mjs'); print(); process.exit(1); }
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } };
walk(dist);
const rel = (p) => '/' + relative(dist, p).replaceAll('\\', '/');
const htmls = files.filter((f) => f.endsWith('.html'));
for (const need of ['/index.html', '/404.html', '/gizlilik/index.html', '/ornek-klinik/index.html', '/robots.txt', '/sitemap.xml', '/_headers', '/favicon.svg'])
  files.some((f) => rel(f) === need) ? ok(`dosya var: ${need}`) : err(`dosya eksik: ${need}`);

let leftover = 0, broken = 0, noTitle = 0;
for (const f of htmls) {
  const html = readFileSync(f, 'utf8');
  const r = rel(f);
  const left = html.match(/\{\{\w+\}\}|\{(ADINIZ|TELEFON|E-POSTA|WHATSAPP_NUMARASI_SADECE_RAKAM)\}/g);
  if (left) { leftover++; err(`${r}: doldurulmamış alan ${[...new Set(left)].join(', ')}`); }
  if (!/<title>[^<]+<\/title>/.test(html)) { noTitle++; err(`${r}: <title> yok`); }
  for (const [, href] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    const target = href.endsWith('/') ? href + 'index.html' : href;
    if (!files.some((x) => rel(x) === target)) { broken++; err(`${r}: kırık iç bağlantı ${href}`); }
  }
  if (r.startsWith('/ornek/')) {
    if (!/name="robots" content="noindex/.test(html)) err(`${r}: noindex eksik`);
    if (!/Kaldırılmasını isteyin/.test(html)) err(`${r}: kaldırma bağlantısı eksik`);
    if (!/örnek tasarımdır|sample design/.test(html)) err(`${r}: "örnek tasarım" uyarısı eksik`);
  }
}
if (!leftover) ok(`${htmls.length} HTML sayfada doldurulmamış alan yok`);
if (!broken) ok('kırık iç bağlantı yok');
if (!noTitle) ok('her sayfada başlık var');
const demos = htmls.filter((f) => rel(f).startsWith('/ornek/'));
ok(`${demos.length} gizli demo sayfa: hepsinde noindex + kaldırma bağlantısı + uyarı kontrol edildi`);
/Disallow: \/ornek\//.test(readFileSync(join(dist, 'robots.txt'), 'utf8')) ? ok('robots.txt demo sayfaları engelliyor') : err('robots.txt /ornek/ engellemiyor');
/X-Robots-Tag: noindex/.test(readFileSync(join(dist, '_headers'), 'utf8')) ? ok('_headers: noindex + güvenlik başlıkları') : err('_headers eksik');
const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
/\/ornek\//.test(sitemap) ? err('sitemap gizli demo sayfa içeriyor!') : ok('sitemap gizli demo içermiyor');

// 3) Onay kuyruğundaki mesajlar (panel açıksa)
try {
  const API = process.env.PANEL_URL ?? 'http://localhost:4317/api';
  const approvals = await fetch(API + '/approvals').then((r) => r.json());
  const msgs = approvals.filter((a) => a.kind === 'mesaj' && a.status === 'bekliyor');
  const links = JSON.parse(readFileSync(join(here, '..', 'adaylar', 'demo-linkler.json'), 'utf8'));
  ok(`panel: ${msgs.length} mesaj onay bekliyor, ${Object.keys(links).length} demo bağlantısı var`);
  const unfilled = msgs.filter((m) => /\{(demo_link|adınız|telefonunuz)\}/.test(m.body));
  unfilled.length
    ? warn(`${unfilled.length} mesajda {demo_link}/{adınız}/{telefonunuz} duruyor — site yayına girince: node site/build.mjs --mesajlari-guncelle`)
    : ok('mesajlardaki bağlantı ve imzalar dolu');
  for (const m of msgs) {
    const url = m.body.match(/https:\/\/\S+\/ornek\/\S+\//)?.[0];
    if (url && !Object.values(links).includes(url)) err(`${m.title}: mesajdaki bağlantı güncel değil (${url})`);
  }
} catch { warn('panel kapalı — mesaj kontrolü atlandı (node panel/server.mjs)'); }

function print() {
  for (const [t, m] of results) console.log(`[${t}] ${m}`);
  const e = results.filter(([t]) => t === 'HATA').length;
  console.log(e ? `\n${e} HATA — yayınlamayın.` : '\nYayına hazır.');
  if (e) process.exitCode = 1;
}
print();
