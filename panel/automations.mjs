// Zamanlanmış otomasyonlar. Hiçbiri dışarıya mesaj göndermez ya da para harcamaz:
// yalnızca görev oluşturur, rapor yazar veya onay kuyruğuna öneri ekler.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, isStopped, audit } from './db.mjs';
import { summary } from './metrics.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD yerel

const jobs = {
  takip() {
    const due = db.prepare(`SELECT id, business, status FROM leads
      WHERE next_followup IS NOT NULL AND next_followup <= ? AND status IN ('gonderildi','gorusme','teklif_taslak')`).all(today());
    let created = 0;
    for (const l of due) {
      const title = `Takip: ${l.business} (#${l.id})`;
      const exists = db.prepare(`SELECT 1 FROM tasks WHERE title=? AND status IN ('kuyrukta','calisiyor')`).get(title);
      if (!exists) { db.prepare(`INSERT INTO tasks (title, source) VALUES (?, 'otomasyon')`).run(title); created++; }
    }
    return `${due.length} aday takipte, ${created} yeni görev`;
  },

  rapor() {
    const s = summary();
    const lines = [
      `# Yönetici Raporu — ${today()}`,
      '',
      `Acil durdurma: ${s.stopped ? 'AÇIK' : 'kapalı'}`,
      '',
      '## Finans (yalnızca faturalanmış gerçek işlemler)',
      `- Bugün: ${s.revenue.day} TL · Bu hafta: ${s.revenue.week} TL · Bu ay: ${s.revenue.month} TL`,
      `- Toplam gelir: ${s.totals.income} TL · Toplam gider: ${s.totals.expense} TL · Net: ${s.totals.net} TL`,
      `- AI/API maliyeti (toplam): ${s.aiCostUsd} USD`,
      '',
      '## Satış hunisi',
      ...Object.entries(s.pipeline).map(([k, v]) => `- ${k}: ${v}`),
      `- Dönüşüm (kazanılan / temas edilen): ${s.conversion == null ? 'veri yok' : (s.conversion * 100).toFixed(1) + '%'}`,
      `- Açık tahmini huni değeri: ${s.pipelineValue} TL (TAHMİN, gerçekleşmiş değil)`,
      '',
      '## Operasyon',
      `- Onay bekleyen: ${s.pendingApprovals} · Aktif görev: ${s.activeTasks} · Tamamlanan görev: ${s.doneTasks}`,
      '',
      '## Hedefler',
      ...s.milestones.map((m) => `- [${m.reached ? 'x' : ' '}] ${m.label}`),
    ];
    const dir = process.env.PANEL_REPORTS ?? join(here, '..', 'reports');
    mkdirSync(dir, { recursive: true });
    const file = join(dir, `rapor-${today()}.md`);
    writeFileSync(file, lines.join('\n') + '\n');
    return `Rapor yazıldı: reports/rapor-${today()}.md`;
  },

  bayat() {
    const stale = db.prepare(`SELECT id, business FROM leads
      WHERE status='gonderildi' AND date(updated_at) <= date('now','localtime','-10 day')`).all();
    let n = 0;
    for (const l of stale) {
      const title = `"${l.business}" adayını kaybedildi olarak kapat (10 gün yanıt yok)`;
      if (!db.prepare(`SELECT 1 FROM approvals WHERE title=? AND status='bekliyor'`).get(title)) {
        db.prepare(`INSERT INTO approvals (kind, title, body, lead_id) VALUES ('diger', ?, 'Takip planı gereği bir daha yazılmayacak.', ?)`).run(title, l.id);
        n++;
      }
    }
    return `${stale.length} bayat aday, ${n} onay önerisi`;
  },
};

export function runAutomation(id, actor = 'zamanlayici') {
  const a = db.prepare(`SELECT * FROM automations WHERE id=?`).get(id);
  if (!a) throw new Error('Bilinmeyen otomasyon');
  if (isStopped()) throw new Error('Acil durdurma aktif — otomasyon çalıştırılmadı');
  const now = new Date().toLocaleString('sv-SE');
  try {
    const msg = jobs[id]();
    db.prepare(`UPDATE automations SET last_run=?, last_status='ok', last_message=? WHERE id=?`).run(now, msg, id);
    audit(actor, `otomasyon:${id}`, { ok: true, msg });
    return msg;
  } catch (e) {
    db.prepare(`UPDATE automations SET last_run=?, last_status='hata', last_message=? WHERE id=?`).run(now, String(e.message), id);
    db.prepare(`INSERT INTO tasks (title, source, status, result, finished_at) VALUES (?, 'otomasyon', 'hata', ?, datetime('now','localtime'))`)
      .run(`Otomasyon hatası: ${a.name}`, String(e.stack ?? e.message));
    audit(actor, `otomasyon:${id}`, { ok: false, error: e.message });
    throw e;
  }
}

// Basit zamanlayıcı: her dakika kontrol eder, süresi gelenleri çalıştırır.
export function startScheduler() {
  const tick = () => {
    if (isStopped()) return;
    const due = db.prepare(`SELECT id FROM automations WHERE enabled=1 AND
      (last_run IS NULL OR datetime(last_run, '+' || interval_min || ' minutes') <= datetime('now','localtime'))`).all();
    for (const { id } of due) { try { runAutomation(id); } catch { /* kaydedildi */ } }
  };
  tick();
  return setInterval(tick, 60_000);
}
