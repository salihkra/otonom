// Uçtan uca test: sunucuyu geçici veriyle başlatır, misafir + yönetici API'sini ve demo derleyicisini dener.
//   node rentacar-app/test.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { buildRentacarDemo, kktcSeed } from './build-demo.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const core = createRequire(import.meta.url)('./public/rac-core.js');
const dataDir = mkdtempSync(join(tmpdir(), 'rac-test-'));
const PORT = 4390 + Math.floor(Math.random() * 50);
const B = `http://localhost:${PORT}/api`;
const srv = spawn(process.execPath, [join(here, 'server.js')], { env: { ...process.env, PORT, DATA_DIR: dataDir }, stdio: 'pipe' });
let passed = 0;
const test = async (name, fn) => { await fn(); passed++; console.log('✓', name); };
const day = (n, h = 10) => { const d = new Date(); d.setHours(h, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString(); };
let cookie = '';
const call = async (path, method = 'GET', body) => {
  const r = await fetch(B + path, { method, headers: { 'Content-Type': 'application/json', cookie }, body: body && JSON.stringify(body) });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  return { status: r.status, data: await r.json() };
};

try {
  for (let i = 0; i < 100; i++) { try { await fetch(B + '/meta'); break; } catch { await new Promise((r) => setTimeout(r, 50)); } }

  await test('fiyat: indirim + şube ücreti + tek seferlik ek hizmet', () => {
    const db = core.normalizeDb(kktcSeed({ name: 'X', city: 'Girne', phone: '+90 533 000 00 00' }));
    const car = db.cars.find((c) => c.id === 'i20'); // 27 €/gün
    const q = core.priceFor(db, car, day(1), day(6), ['south', 'baby-seat'], 'ercan', 'ofis');
    // 5×27=135, %10 = 14 (yuvarlama), koltuk 5×4=20, geçiş 25 tek sefer, Ercan 15 + ofis 0
    assert.deepEqual([q.days, q.discount, q.fees, q.total], [5, 14, 15, 135 - 14 + 20 + 25 + 15]);
  });

  await test('misafir: liste, rezervasyon talebi, çakışma 409', async () => {
    const meta = await call('/meta'); assert.equal(meta.status, 200);
    const body = { carId: 'c2', start: day(3), end: day(6), pickupBranch: 'saw', customer: { name: 'Test Kişi', phone: '+90 533 000 00 00', age: 30, licenseYears: 5 } };
    const r = await call('/reservations', 'POST', body); assert.equal(r.status, 201, JSON.stringify(r.data));
    assert.equal((await call('/reservations', 'POST', body)).status, 409);
    const free = await call(`/cars?start=${encodeURIComponent(day(4))}&end=${encodeURIComponent(day(5))}`);
    assert.ok(!free.data.some((c) => c.id === 'c2'), 'dolu araç listede olmamalı');
    assert.ok(!('plate' in free.data[0]), 'plaka misafire gitmemeli');
  });

  await test('yönetici: oturumsuz 401, kurulum, veri, ayarlar, onay', async () => {
    assert.equal((await call('/admin/data')).status, 401);
    assert.equal((await call('/admin/setup', 'POST', { password: 'kisa' })).status, 400);
    assert.equal((await call('/admin/setup', 'POST', { password: 'testsifre123' })).status, 200);
    const d = await call('/admin/data'); assert.equal(d.status, 200);
    const s = await call('/admin/settings', 'PUT', { company: { name: 'Test', currency: 'EUR', whatsapp: '+90 533 111 22 33', discounts: [{ minDays: 4, percent: 10 }] }, branches: [{ name: 'Ofis' }, { name: 'Ercan Havalimanı', fee: 15 }] });
    assert.equal(s.data.company.currency, 'EUR'); assert.equal(s.data.company.whatsapp, '905331112233'); assert.equal(s.data.branches[1].fee, 15);
    const pending = d.data.reservations.find((r) => r.status === 'pending' && r.source === 'web');
    const p = await call('/admin/reservations/' + pending.id, 'PATCH', { status: 'confirmed' });
    assert.equal(p.data.status, 'confirmed');
  });

  await test('demo derleyici: tek dosya sayfa + panel, yerel bağlantı yok', () => {
    const { guest, admin } = buildRentacarDemo({ name: 'Deneme Rent a Car', city: 'Girne', phone: '+90 533 000 00 00', langs: ['en', 'tr', 'ru'], fleetAdd: [{ id: 'pcx', name: 'Honda PCX 125', cls: 'moto', gear: 'auto', fuel: 'petrol', seats: 2, bags: 0, price: 18, deposit: 100, color: '#d64545' }] }, { takedownHtml: ' · <a>Kaldırılmasını isteyin</a>' });
    for (const h of [guest, admin]) { assert.match(h, /örnek tasarımdır/); assert.match(h, /Kaldırılmasını isteyin/); assert.doesNotMatch(h, /(src|href)="\/[^/]/); }
    assert.match(guest, /noindex/); assert.match(guest, /"model":"PCX 125"/);
  });

  console.log(`\n${passed} test geçti`);
} finally {
  srv.kill();
  rmSync(dataDir, { recursive: true, force: true });
}
