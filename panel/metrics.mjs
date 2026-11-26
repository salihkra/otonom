import { db, isStopped } from './db.mjs';

const sum = (sql, ...p) => Number(db.prepare(sql).get(...p)?.s ?? 0);
const round = (n) => Math.round(n * 100) / 100;

// Hedefler: aylık gelir için TL karşılığı USD kuruna bağlıdır — kur sahip tarafından girilir.
export function summary() {
  const usdTry = Number(db.prepare(`SELECT value FROM settings WHERE key='usd_try'`).get()?.value ?? 0);
  const income = (where) => sum(`SELECT SUM(amount_try) s FROM transactions WHERE type='gelir' AND ${where}`);
  const revenue = {
    day: income(`date = date('now','localtime')`),
    week: income(`date >= date('now','localtime','weekday 1','-7 days')`),
    month: income(`strftime('%Y-%m', date) = strftime('%Y-%m','now','localtime')`),
  };
  const totalIncome = income('1=1');
  const totalExpense = sum(`SELECT SUM(amount_try) s FROM transactions WHERE type='gider'`);
  const aiCostUsd = sum(`SELECT SUM(usd) s FROM ai_costs`);
  const aiCostTry = usdTry > 0 ? aiCostUsd * usdTry : 0;

  const pipeline = Object.fromEntries(
    ['aday', 'teklif_taslak', 'onay_bekliyor', 'gonderildi', 'gorusme', 'kazanildi', 'kaybedildi']
      .map((s) => [s, Number(db.prepare(`SELECT COUNT(*) c FROM leads WHERE status=?`).get(s).c)]));
  const contacted = pipeline.gonderildi + pipeline.gorusme + pipeline.kazanildi + pipeline.kaybedildi;
  const conversion = contacted ? pipeline.kazanildi / contacted : null;
  const pipelineValue = sum(`SELECT SUM(est_value_try) s FROM leads WHERE status NOT IN ('kazanildi','kaybedildi')`);

  const monthlyBest = sum(`SELECT MAX(t) s FROM (SELECT SUM(amount_try) t FROM transactions WHERE type='gelir' GROUP BY strftime('%Y-%m', date))`);
  const toUsd = (tl) => (usdTry > 0 ? tl / usdTry : null);
  const firstSale = Number(db.prepare(`SELECT COUNT(*) c FROM transactions WHERE type='gelir'`).get().c) > 0;
  const m = (label, usd, val) => ({ label, reached: val != null && val >= usd });
  const milestones = [
    { label: 'İlk gerçek satış', reached: firstSale },
    m('İlk 100 USD toplam gelir', 100, toUsd(totalIncome)),
    m('Aylık 500 USD', 500, toUsd(monthlyBest)),
    m('Aylık 1.000 USD', 1000, toUsd(monthlyBest)),
    m('Aylık 3.000 USD', 3000, toUsd(monthlyBest)),
    m('Aylık 5.000 USD', 5000, toUsd(monthlyBest)),
  ];

  const daily = db.prepare(`SELECT date d, SUM(CASE WHEN type='gelir' THEN amount_try ELSE 0 END) inc,
      SUM(CASE WHEN type='gider' THEN amount_try ELSE 0 END) exp
    FROM transactions WHERE date >= date('now','localtime','-29 days') GROUP BY date ORDER BY date`).all();

  return {
    stopped: isStopped(),
    usdTry: usdTry || null,
    revenue: Object.fromEntries(Object.entries(revenue).map(([k, v]) => [k, round(v)])),
    totals: { income: round(totalIncome), expense: round(totalExpense + aiCostTry), net: round(totalIncome - totalExpense - aiCostTry), aiCostTryIncluded: usdTry > 0 },
    aiCostUsd: round(aiCostUsd),
    pipeline, conversion, pipelineValue: round(pipelineValue),
    sales: pipeline.kazanildi,
    pendingApprovals: Number(db.prepare(`SELECT COUNT(*) c FROM approvals WHERE status='bekliyor'`).get().c),
    activeTasks: Number(db.prepare(`SELECT COUNT(*) c FROM tasks WHERE status IN ('kuyrukta','calisiyor')`).get().c),
    doneTasks: Number(db.prepare(`SELECT COUNT(*) c FROM tasks WHERE status='tamamlandi'`).get().c),
    milestones, daily,
  };
}
