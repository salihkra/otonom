// Uçtan uca yayın akışı testi: sahte iletişim bilgisi + geçici panel ile
// build → check → --mesajlari-guncelle. Gerçek panele ve config.json'a dokunmaz.
//   node site/test-yayin.mjs
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const dir = mkdtempSync(join(tmpdir(), 'yayin-test-'));
const PORT = 4398, API = `http://127.0.0.1:${PORT}/api`;
const cfg = { ...JSON.parse(readFileSync(join(here, 'config.json'), 'utf8').replace(/^﻿/, '')), ownerName: 'Test Kişi', phone: '+90 548 000 00 00', whatsapp: '905480000000', email: 'test@example.com' };
const cfgFile = join(dir, 'config.json');
writeFileSync(cfgFile, '﻿' + JSON.stringify(cfg)); // BOM'lu: Not Defteri senaryosu
const env = { ...process.env, SITE_CONFIG: cfgFile, PANEL_URL: API };

const srv = spawn(process.execPath, [join(root, 'panel', 'server.mjs')], { env: { ...process.env, PORT, PANEL_DB: join(dir, 't.db'), PANEL_REPORTS: join(dir, 'r') }, stdio: 'pipe' });
await new Promise((r) => srv.stdout.once('data', r));
const call = async (p, m = 'GET', b) => (await fetch(API + p, { method: m, headers: { 'content-type': 'application/json', 'x-panel': '1' }, body: b && JSON.stringify(b) })).json();
const node = (args) => execFileSync(process.execPath, args, { env, cwd: root, encoding: 'utf8' });

try {
  const demo = await call('/leads', 'POST', { business: 'Oran Dental Diş Kliniği', needs: 'Demo: /demo/oran-dental-dis-klinigi.html' });
  const k2 = await call('/leads', 'POST', { business: 'Test Emlak' });
  const a1 = await call('/approvals', 'POST', { kind: 'mesaj', title: 'demo', lead_id: demo.id, body: 'Bak: {demo_link}\n{adınız} · {telefonunuz}' });
  const a2 = await call('/approvals', 'POST', { kind: 'mesaj', title: 'k2', lead_id: k2.id, body: 'Sorular\n{adınız} · {telefonunuz}' });

  node([join(here, 'build.mjs'), '--mesajlari-guncelle']);
  const out = node([join(here, 'check.mjs')]);
  assert.match(out, /Yayına hazır\./);
  assert.doesNotMatch(out, /\[HATA\]/);
  console.log('✓ check: Yayına hazır (BOM\'lu config ile)');

  const ap = await call('/approvals');
  const b1 = ap.find((x) => x.id === a1.id).body, b2 = ap.find((x) => x.id === a2.id).body;
  assert.match(b1, /https:\/\/adaonburo\.com\/ornek\/oran-dental-dis-klinigi-[0-9a-f]{8}\//);
  assert.match(b1, /Test Kişi · \+90 548 000 00 00/);
  assert.doesNotMatch(b1 + b2, /\{(demo_link|adınız|telefonunuz)\}/);
  console.log('✓ demo mesajında bağlantı + imza dolduruldu');
  console.log('✓ demo bağlantısız (K2) mesajda imza dolduruldu');
  console.log('\nYayın akışı testi geçti.');
} catch (e) { console.error('✗', e.message); process.exitCode = 1; }
finally { srv.kill(); await new Promise((r) => setTimeout(r, 300)); rmSync(dir, { recursive: true, force: true });
  // dist'i gerçek config.json ile yeniden derle (sahte bilgiler kalmasın)
  const { SITE_CONFIG, PANEL_URL, ...cleanEnv } = env;
  execFileSync(process.execPath, [join(here, 'build.mjs')], { env: cleanEnv, cwd: root, stdio: 'ignore' }); }
