// Yönetim paneli sunucusu — bağımlılık yok (Node 22.5+ / node:sqlite).
// Yalnızca 127.0.0.1'e bağlanır; dışarıdan erişilemez.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, setSetting, isStopped, audit } from './db.mjs';
import { summary } from './metrics.mjs';
import { runAutomation, startScheduler } from './automations.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 4317);

class HttpError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const bad = (msg) => { throw new HttpError(400, msg); };

const LEAD_FIELDS = ['business', 'category', 'city', 'district', 'contact_channel', 'source_url', 'findings', 'needs', 'package', 'est_value_try', 'status', 'next_followup', 'notes'];
const pick = (obj, fields) => Object.fromEntries(fields.filter((f) => obj[f] !== undefined).map((f) => [f, obj[f] === '' ? null : obj[f]]));
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

function guardStop(what) { if (isStopped()) throw new HttpError(423, `Acil durdurma aktif — ${what} engellendi`); }

const routes = {
  'GET /api/summary': () => summary(),

  // --- Müşteri adayları (CRM) ---
  'GET /api/leads': () => db.prepare(`SELECT * FROM leads ORDER BY updated_at DESC`).all(),
  'POST /api/leads': (b) => {
    const f = pick(b, LEAD_FIELDS);
    if (!f.business) bad('İşletme adı zorunlu');
    if (f.status && !['aday', 'teklif_taslak'].includes(f.status)) bad('Yeni aday yalnızca "aday" veya "teklif_taslak" durumunda eklenebilir');
    const cols = Object.keys(f);
    const r = db.prepare(`INSERT INTO leads (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).run(...Object.values(f));
    audit('sahip', 'aday_ekle', { id: Number(r.lastInsertRowid), business: f.business });
    return { id: Number(r.lastInsertRowid) };
  },
  'PATCH /api/leads/:id': (b, id) => {
    const f = pick(b, LEAD_FIELDS);
    // "gonderildi" durumuna yalnızca onaylanmış bir mesaj/teklif ile geçilebilir.
    if (f.status === 'gonderildi') {
      const ok = db.prepare(`SELECT 1 FROM approvals WHERE lead_id=? AND kind IN ('mesaj','teklif') AND status='onaylandi'`).get(id);
      if (!ok) bad('Önce bu aday için bir mesaj/teklif onaylanmalı');
    }
    if (!Object.keys(f).length) bad('Güncellenecek alan yok');
    const sets = Object.keys(f).map((k) => `${k}=?`).join(',');
    db.prepare(`UPDATE leads SET ${sets}, updated_at=datetime('now','localtime') WHERE id=?`).run(...Object.values(f), id);
    audit('sahip', 'aday_guncelle', { id, ...f });
    return { ok: true };
  },
  'DELETE /api/leads/:id': (_, id) => { db.prepare(`DELETE FROM leads WHERE id=?`).run(id); audit('sahip', 'aday_sil', { id }); return { ok: true }; },

  // --- Gelir/gider: yalnızca gerçek işlemler ---
  'GET /api/transactions': () => db.prepare(`SELECT t.*, l.business FROM transactions t LEFT JOIN leads l ON l.id=t.lead_id ORDER BY date DESC, id DESC`).all(),
  'POST /api/transactions': (b) => {
    const amount = Number(b.amount_try);
    if (!['gelir', 'gider'].includes(b.type)) bad('Tür gelir veya gider olmalı');
    if (!(amount > 0)) bad('Tutar pozitif olmalı');
    if (!isDate(b.date)) bad('Tarih YYYY-AA-GG olmalı');
    if (b.date > new Date().toLocaleDateString('sv-SE')) bad('Gelecek tarihli işlem girilemez (gerçekleşmemiş gelir/gider)');
    if (!b.description) bad('Açıklama zorunlu');
    if (b.type === 'gelir' && !String(b.invoice_no ?? '').trim()) bad('Gelir için fatura no zorunlu — tahsil edilmemiş gelir kaydedilmez');
    const r = db.prepare(`INSERT INTO transactions (type, amount_try, date, description, category, lead_id, invoice_no) VALUES (?,?,?,?,?,?,?)`)
      .run(b.type, amount, b.date, b.description, b.category || null, b.lead_id ? Number(b.lead_id) : null, b.invoice_no || null);
    audit('sahip', 'islem_ekle', { id: Number(r.lastInsertRowid), type: b.type, amount });
    return { id: Number(r.lastInsertRowid) };
  },
  'DELETE /api/transactions/:id': (_, id) => { db.prepare(`DELETE FROM transactions WHERE id=?`).run(id); audit('sahip', 'islem_sil', { id }); return { ok: true }; },

  // --- Onay kuyruğu ---
  'GET /api/approvals': () => db.prepare(`SELECT a.*, l.business FROM approvals a LEFT JOIN leads l ON l.id=a.lead_id ORDER BY (a.status='bekliyor') DESC, a.created_at DESC`).all(),
  'POST /api/approvals': (b) => {
    if (!b.title || !b.kind) bad('Başlık ve tür zorunlu');
    const r = db.prepare(`INSERT INTO approvals (kind, title, body, lead_id, amount_try) VALUES (?,?,?,?,?)`)
      .run(b.kind, b.title, b.body ?? null, b.lead_id ? Number(b.lead_id) : null, b.amount_try ? Number(b.amount_try) : null);
    if (b.lead_id && ['mesaj', 'teklif'].includes(b.kind)) db.prepare(`UPDATE leads SET status='onay_bekliyor', updated_at=datetime('now','localtime') WHERE id=? AND status IN ('aday','teklif_taslak')`).run(Number(b.lead_id));
    audit(b.actor ?? 'ai', 'onay_iste', { id: Number(r.lastInsertRowid), kind: b.kind });
    return { id: Number(r.lastInsertRowid) };
  },
  // Yalnızca bekleyen bir talebin metni düzenlenebilir (karar verilmişse değişmez).
  'PATCH /api/approvals/:id': (b, id) => {
    if (typeof b.body !== 'string' || !b.body.trim()) bad('Metin zorunlu');
    const r = db.prepare(`UPDATE approvals SET body=? WHERE id=? AND status='bekliyor'`).run(b.body, id);
    if (!r.changes) bad('Yalnızca bekleyen talepler düzenlenebilir');
    audit(b.actor ?? 'sahip', 'onay_metni_duzenle', { id });
    return { ok: true };
  },
  'POST /api/approvals/:id/decide': (b, id) => {
    const decision = b.decision === 'onaylandi' ? 'onaylandi' : b.decision === 'reddedildi' ? 'reddedildi' : bad('Geçersiz karar');
    if (decision === 'onaylandi') guardStop('onay');
    const a = db.prepare(`SELECT * FROM approvals WHERE id=?`).get(id);
    if (!a) throw new HttpError(404, 'Bulunamadı');
    if (a.status !== 'bekliyor') bad('Bu talep zaten karara bağlanmış');
    db.prepare(`UPDATE approvals SET status=?, decision_note=?, decided_at=datetime('now','localtime') WHERE id=?`).run(decision, b.note ?? null, id);
    if (a.lead_id && decision === 'reddedildi' && ['mesaj', 'teklif'].includes(a.kind))
      db.prepare(`UPDATE leads SET status='teklif_taslak', updated_at=datetime('now','localtime') WHERE id=? AND status='onay_bekliyor'`).run(a.lead_id);
    audit('sahip', 'onay_karar', { id, decision });
    return { ok: true };
  },

  // --- Görevler ---
  'GET /api/tasks': () => db.prepare(`SELECT * FROM tasks ORDER BY (status IN ('kuyrukta','calisiyor')) DESC, id DESC LIMIT 200`).all(),
  'POST /api/tasks': (b) => {
    guardStop('yeni görev');
    if (!b.title) bad('Başlık zorunlu');
    const r = db.prepare(`INSERT INTO tasks (title, source) VALUES (?, ?)`).run(b.title, b.source ?? 'manuel');
    return { id: Number(r.lastInsertRowid) };
  },
  'PATCH /api/tasks/:id': (b, id) => {
    const allowed = ['kuyrukta', 'calisiyor', 'tamamlandi', 'hata', 'iptal'];
    if (!allowed.includes(b.status)) bad('Geçersiz durum');
    const fin = ['tamamlandi', 'hata', 'iptal'].includes(b.status);
    db.prepare(`UPDATE tasks SET status=?, result=COALESCE(?, result), finished_at=${fin ? "datetime('now','localtime')" : 'NULL'} WHERE id=?`).run(b.status, b.result ?? null, id);
    return { ok: true };
  },

  // --- Tarama istekleri (sahip yazar, Claude işler) ---
  'GET /api/scans': () => db.prepare(`SELECT * FROM scan_requests ORDER BY (status IN ('kuyrukta','calisiyor')) DESC, id DESC LIMIT 100`).all(),
  'POST /api/scans': (b) => {
    guardStop('yeni tarama');
    const sector = String(b.sector ?? '').trim(), cities = String(b.cities ?? '').split(',').map((c) => c.trim()).filter(Boolean);
    if (!sector) bad('Sektör zorunlu');
    if (!cities.length) bad('En az bir şehir yazın');
    if (sector.length > 80 || cities.length > 10) bad('Sektör en fazla 80 karakter, şehir en fazla 10 olabilir');
    const minR = b.min_reviews === undefined || b.min_reviews === '' ? 8 : Number(b.min_reviews);
    const minS = b.min_rating === undefined || b.min_rating === '' ? 4 : Number(String(b.min_rating).replace(',', '.'));
    if (!(minR >= 0) || !(minS >= 0 && minS <= 5)) bad('Yorum sayısı ≥ 0, puan 0–5 olmalı');
    const r = db.prepare(`INSERT INTO scan_requests (sector, cities, queries, min_reviews, min_rating, note) VALUES (?,?,?,?,?,?)`)
      .run(sector, cities.join(', '), String(b.queries ?? '').trim() || null, Math.round(minR), minS, String(b.note ?? '').trim() || null);
    audit('sahip', 'tarama_iste', { id: Number(r.lastInsertRowid), sector, cities });
    return { id: Number(r.lastInsertRowid) };
  },
  'PATCH /api/scans/:id': (b, id) => {
    const allowed = ['kuyrukta', 'calisiyor', 'tamamlandi', 'hata', 'iptal'];
    if (!allowed.includes(b.status)) bad('Geçersiz durum');
    if (b.status === 'calisiyor') guardStop('tarama');
    const fin = ['tamamlandi', 'hata', 'iptal'].includes(b.status);
    db.prepare(`UPDATE scan_requests SET status=?, result=COALESCE(?, result), found=COALESCE(?, found), added=COALESCE(?, added), finished_at=${fin ? "datetime('now','localtime')" : 'NULL'} WHERE id=?`)
      .run(b.status, b.result ?? null, b.found ?? null, b.added ?? null, id);
    audit(b.actor ?? 'sahip', 'tarama_durum', { id, status: b.status });
    return { ok: true };
  },

  // --- Fırsatlar, otomasyonlar, maliyetler ---
  'GET /api/opportunities': () => db.prepare(`SELECT * FROM opportunities ORDER BY status='aktif' DESC, score DESC`).all(),
  'GET /api/automations': () => db.prepare(`SELECT * FROM automations ORDER BY id`).all(),
  'PATCH /api/automations/:id': (b, id) => { db.prepare(`UPDATE automations SET enabled=? WHERE id=?`).run(b.enabled ? 1 : 0, id); audit('sahip', 'otomasyon_ac_kapa', { id, enabled: !!b.enabled }); return { ok: true }; },
  'POST /api/automations/:id/run': (_, id) => { guardStop('otomasyon'); return { message: runAutomation(id, 'sahip') }; },
  'GET /api/costs': () => db.prepare(`SELECT * FROM ai_costs ORDER BY date DESC, id DESC LIMIT 200`).all(),
  'POST /api/costs': (b) => {
    if (!isDate(b.date) || !b.provider || !(Number(b.usd) >= 0)) bad('Tarih, sağlayıcı ve USD tutarı zorunlu');
    db.prepare(`INSERT INTO ai_costs (date, provider, description, usd) VALUES (?,?,?,?)`).run(b.date, b.provider, b.description ?? null, Number(b.usd));
    return { ok: true };
  },
  'POST /api/settings/usd_try': (b) => { const v = Number(b.value); if (!(v > 0)) bad('Kur pozitif olmalı'); setSetting('usd_try', v); audit('sahip', 'kur', { v }); return { ok: true }; },

  // --- Acil durdurma ---
  'POST /api/emergency-stop': (b) => {
    const on = !!b.on;
    setSetting('emergency_stop', on ? '1' : '0');
    if (on) {
      db.prepare(`UPDATE tasks SET status='iptal', result='Acil durdurma', finished_at=datetime('now','localtime') WHERE status IN ('kuyrukta','calisiyor')`).run();
      db.prepare(`UPDATE scan_requests SET status='iptal', result='Acil durdurma', finished_at=datetime('now','localtime') WHERE status IN ('kuyrukta','calisiyor')`).run();
    }
    audit('sahip', on ? 'ACIL_DURDURMA' : 'devam_et', null);
    return { stopped: on };
  },
  'GET /api/audit': () => db.prepare(`SELECT * FROM audit_log ORDER BY id DESC LIMIT 100`).all(),
};

function match(method, path) {
  for (const key of Object.keys(routes)) {
    const [m, pattern] = key.split(' ');
    if (m !== method) continue;
    const re = new RegExp('^' + pattern.replace(/:id/g, '([\\w-]+)') + '$');
    const mm = path.match(re);
    if (mm) return { fn: routes[key], param: mm[1] && /^\d+$/.test(mm[1]) ? Number(mm[1]) : mm[1] };
  }
  return null;
}

async function readBody(req) {
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 1e6) throw new HttpError(413, 'Çok büyük'); }
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { throw new HttpError(400, 'Geçersiz JSON'); }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      // Yerel CSRF koruması: yazma istekleri yalnızca panelin kendi JS'inden gelebilir.
      if (req.method !== 'GET' && req.headers['x-panel'] !== '1') throw new HttpError(403, 'Yasak');
      const r = match(req.method, url.pathname);
      if (!r) throw new HttpError(404, 'Bulunamadı');
      const body = req.method === 'GET' ? {} : await readBody(req);
      const out = await r.fn(body, r.param);
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify(out));
    }
    // Üretilen demo sayfaların önizlemesi: /demo/<slug>.html
    const demo = url.pathname.match(/^\/demo\/([a-z0-9-]+\.html)$/);
    if (demo) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(await readFile(join(here, '..', 'demo-site', 'out', demo[1])));
    }
    const file = url.pathname === '/' ? 'index.html' : null;
    if (!file) throw new HttpError(404, 'Bulunamadı');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(await readFile(join(here, 'public', file)));
  } catch (e) {
    const code = Number.isInteger(e.code) ? e.code : e.code === 'ENOENT' ? 404 : (/constraint/i.test(e.message) ? 400 : 500);
    if (code === 500) console.error(e);
    res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: e.message }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Panel: http://localhost:${PORT}`);
  startScheduler();
});
