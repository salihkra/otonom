// Kural testleri: node panel/test.mjs  (geçici veritabanı kullanır)
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const here = dirname(fileURLToPath(import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'panel-test-'));
const PORT = 4399;
const srv = spawn(process.execPath, [join(here, 'server.mjs')], { env: { ...process.env, PORT, PANEL_DB: join(dir, 't.db'), PANEL_REPORTS: join(dir, 'reports') }, stdio: 'pipe' });
await new Promise((r) => srv.stdout.once('data', r));

const call = async (path, method = 'GET', body, headers = { 'x-panel': '1' }) => {
  const r = await fetch(`http://127.0.0.1:${PORT}/api${path}`, { method, headers: { 'content-type': 'application/json', ...headers }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
let pass = 0; const t = async (name, fn) => { await fn(); pass++; console.log('✓', name); };

try {
  await t('başlangıçta gelir sıfır', async () => {
    const s = (await call('/summary')).body;
    assert.equal(s.totals.income, 0); assert.equal(s.sales, 0); assert.equal(s.milestones[0].reached, false);
  });
  await t('x-panel başlığı olmadan yazma reddedilir', async () => {
    assert.equal((await call('/leads', 'POST', { business: 'X' }, {})).status, 403);
  });
  await t('faturasız gelir reddedilir', async () => {
    const r = await call('/transactions', 'POST', { type: 'gelir', amount_try: 1000, date: '2026-11-01', description: 'kurulum' });
    assert.equal(r.status, 400);
  });
  await t('ileri tarihli gelir reddedilir', async () => {
    const r = await call('/transactions', 'POST', { type: 'gelir', amount_try: 1000, date: '2099-01-01', description: 'x', invoice_no: 'A1' });
    assert.equal(r.status, 400);
  });
  let leadId;
  await t('aday eklenir', async () => {
    leadId = (await call('/leads', 'POST', { business: 'Test Klinik', est_value_try: 11500 })).body.id;
    assert.ok(leadId);
  });
  await t('onaysız "gönderildi" yapılamaz', async () => {
    assert.equal((await call(`/leads/${leadId}`, 'PATCH', { status: 'gonderildi' })).status, 400);
  });
  await t('teklif onaylanınca gönderildi yapılabilir; karar sonrası metin değişmez', async () => {
    const a = (await call('/approvals', 'POST', { kind: 'teklif', title: 'T', body: 'b {demo_link}', lead_id: leadId })).body.id;
    assert.equal((await call(`/approvals/${a}`, 'PATCH', { body: 'b https://x' })).status, 200);
    assert.equal((await call(`/approvals/${a}/decide`, 'POST', { decision: 'onaylandi' })).status, 200);
    assert.equal((await call(`/leads/${leadId}`, 'PATCH', { status: 'gonderildi' })).status, 200);
    assert.equal((await call(`/approvals/${a}`, 'PATCH', { body: 'değiştirilmiş' })).status, 400);
  });
  await t('faturalı gelir sayılır ve ilk satış hedefi tamamlanır', async () => {
    await call('/transactions', 'POST', { type: 'gelir', amount_try: 5750, date: new Date().toLocaleDateString('sv-SE'), description: 'kurulum %50', invoice_no: 'GIB2026-1', lead_id: leadId });
    await call(`/leads/${leadId}`, 'PATCH', { status: 'kazanildi' });
    const s = (await call('/summary')).body;
    assert.equal(s.revenue.day, 5750); assert.equal(s.sales, 1); assert.equal(s.conversion, 1); assert.equal(s.milestones[0].reached, true);
  });
  await t('acil durdurma onayları, görevleri ve otomasyonları engeller', async () => {
    await call('/tasks', 'POST', { title: 'bekleyen' });
    await call('/emergency-stop', 'POST', { on: true });
    const a = (await call('/approvals', 'POST', { kind: 'harcama', title: 'alan adı', amount_try: 500 })).body.id;
    assert.equal((await call(`/approvals/${a}/decide`, 'POST', { decision: 'onaylandi' })).status, 423);
    assert.equal((await call('/tasks', 'POST', { title: 'yeni' })).status, 423);
    assert.equal((await call('/automations/rapor/run', 'POST')).status, 423);
    const tasks = (await call('/tasks')).body;
    assert.ok(tasks.every((x) => x.status !== 'kuyrukta'));
    await call('/emergency-stop', 'POST', { on: false });
  });
  await t('tarama isteği: doğrulama, kuyruk, eleme ve panele ekleme', async () => {
    assert.equal((await call('/scans', 'POST', { sector: '', cities: 'Girne' })).status, 400);
    assert.equal((await call('/scans', 'POST', { sector: 'oto galeri', cities: ' , ' })).status, 400);
    const id = (await call('/scans', 'POST', { sector: 'oto galeri', cities: 'Girne, Lefkoşa', min_reviews: '10' })).body.id;
    const file = join(dir, 'sonuc.json');
    const { writeFileSync } = await import('node:fs');
    writeFileSync(file, JSON.stringify({ istek: id, ham_kayit: 6, kayitlar: [
      { isim: 'A Galeri', sehir: 'Girne', puan: 4.8, yorum: 40, telefon: '+90 533 111 11 11', web: '' },
      { isim: 'A Galeri', sehir: 'Girne', puan: 4.8, yorum: 40, telefon: '+90 533 111 11 11', web: '' },
      { isim: 'B Galeri', sehir: 'Lefkoşa', puan: '4,5', yorum: 12, telefon: '+90 392 222 22 22', web: 'https://facebook.com/b' },
      { isim: 'C Galeri', sehir: 'Girne', puan: 4.9, yorum: 80, telefon: '+90 533 3', web: 'https://c-galeri.com' },
      { isim: 'D Galeri', sehir: 'Girne', puan: 4.9, yorum: 9, telefon: '+90 533 4', web: '' },
      { isim: 'E Galeri', sehir: 'Girne', puan: 3.6, yorum: 50, telefon: '+90 533 5', web: '' },
    ] }));
    const { execFileSync } = await import('node:child_process');
    const out = execFileSync(process.execPath, [join(here, '..', 'adaylar', 'tarama.mjs'), 'yukle', file], { env: { ...process.env, PANEL_URL: `http://127.0.0.1:${PORT}/api` }, encoding: 'utf8' });
    assert.match(out, /Panele eklendi: 2/);
    const s = (await call('/scans')).body.find((x) => x.id === id);
    assert.equal(s.status, 'tamamlandi'); assert.equal(s.added, 2);
    const leads = (await call('/leads')).body.filter((l) => l.category === 'oto galeri');
    assert.deepEqual(leads.map((l) => l.business).sort(), ['A Galeri', 'B Galeri']);
    assert.ok(leads.every((l) => l.status === 'aday'));
    assert.equal((await call('/approvals')).body.filter((a) => a.status === 'bekliyor' && a.kind === 'mesaj').length, 0, 'mesaj oluşturulmamalı');
  });
  await t('rapor otomasyonu çalışır', async () => {
    const r = await call('/automations/rapor/run', 'POST');
    assert.equal(r.status, 200); assert.match(r.body.message, /Rapor yazıldı/);
  });
  console.log(`\n${pass} test geçti`);
} catch (e) {
  console.error('✗ HATA:', e.message); process.exitCode = 1;
} finally {
  srv.kill(); await new Promise((r) => setTimeout(r, 200)); rmSync(dir, { recursive: true, force: true });
}
