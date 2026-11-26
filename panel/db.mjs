import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.PANEL_DB ?? join(here, 'data', 'panel.db');
mkdirSync(dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;`);

db.exec(`
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY,
  business TEXT NOT NULL,
  category TEXT, city TEXT, district TEXT,
  contact_channel TEXT,          -- işletmenin kendi yayımladığı kanal
  source_url TEXT,               -- bilginin alındığı herkese açık kaynak
  findings TEXT,                 -- denetim bulguları
  needs TEXT,
  package TEXT,                  -- baslangic | standart | tam
  est_value_try REAL DEFAULT 0,  -- TAHMİNİ değer (gerçekleşmiş değil)
  status TEXT NOT NULL DEFAULT 'aday'
    CHECK (status IN ('aday','teklif_taslak','onay_bekliyor','gonderildi','gorusme','kazanildi','kaybedildi')),
  next_followup TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- Gelir yalnızca tahsil edilmiş + faturalanmış işlemdir. invoice_no zorunlu.
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('gelir','gider')),
  amount_try REAL NOT NULL CHECK (amount_try > 0),
  date TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT,
  lead_id INTEGER REFERENCES leads(id) ON DELETE SET NULL,
  invoice_no TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  CHECK (type = 'gider' OR (invoice_no IS NOT NULL AND length(trim(invoice_no)) > 0))
);

CREATE TABLE IF NOT EXISTS approvals (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,           -- mesaj | teklif | harcama | abonelik | diger
  title TEXT NOT NULL,
  body TEXT,
  lead_id INTEGER REFERENCES leads(id) ON DELETE SET NULL,
  amount_try REAL,
  status TEXT NOT NULL DEFAULT 'bekliyor' CHECK (status IN ('bekliyor','onaylandi','reddedildi')),
  decision_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  decided_at TEXT
);

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  source TEXT,                  -- ai | otomasyon | manuel
  status TEXT NOT NULL DEFAULT 'kuyrukta' CHECK (status IN ('kuyrukta','calisiyor','tamamlandi','hata','iptal')),
  result TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  finished_at TEXT
);

CREATE TABLE IF NOT EXISTS opportunities (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  score INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'izleniyor' CHECK (status IN ('aktif','izleniyor','elendi')),
  note TEXT
);

CREATE TABLE IF NOT EXISTS automations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  interval_min INTEGER NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  last_run TEXT, last_status TEXT, last_message TEXT
);

CREATE TABLE IF NOT EXISTS ai_costs (
  id INTEGER PRIMARY KEY,
  date TEXT NOT NULL,
  provider TEXT NOT NULL,
  description TEXT,
  usd REAL NOT NULL CHECK (usd >= 0)
);

-- Sahibin yazdığı tarama istekleri. Tarama Claude tarafından herkese açık Google Haritalar
-- listelerinden elle (tarayıcıda, oturumsuz) yapılır; CAPTCHA/engel çıkarsa durur.
CREATE TABLE IF NOT EXISTS scan_requests (
  id INTEGER PRIMARY KEY,
  sector TEXT NOT NULL,          -- örn. "oto galeri"
  cities TEXT NOT NULL,          -- virgülle: "Girne, Lefkoşa"
  queries TEXT,                  -- ek arama ifadeleri (isteğe bağlı)
  min_reviews INTEGER NOT NULL DEFAULT 8,
  min_rating REAL NOT NULL DEFAULT 4.0,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'kuyrukta' CHECK (status IN ('kuyrukta','calisiyor','tamamlandi','hata','iptal')),
  result TEXT,
  found INTEGER, added INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  finished_at TEXT
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY,
  at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT
);
`);

// --- seed (yalnızca ilk çalıştırmada; gelir/gider SEED EDİLMEZ) ---
const seeded = db.prepare(`SELECT value FROM settings WHERE key='seeded'`).get();
if (!seeded) {
  const ins = db.prepare(`INSERT OR IGNORE INTO opportunities (name, score, status, note) VALUES (?,?,?,?)`);
  [
    ['Dijital Ön Büro (yerel işletmeler, TR)', 74, 'aktif', 'Seçilen model — 2026-11-25 sahip onayı'],
    ['Upwork/Fiverr otomasyon hizmeti', 70, 'izleniyor', 'Sahip hesabı gerekir'],
    ['AI WhatsApp randevu asistanı (SaaS)', 70, 'izleniyor', 'A modelinin ürünleşmiş hali'],
    ['AI Google yorum yanıt SaaS (TR)', 68, 'izleniyor', ''],
    ['Excel\'den kurtarma otomasyon kurulumu', 66, 'izleniyor', ''],
    ['KVKK web uyum taraması', 66, 'izleniyor', ''],
    ['n8n şablon paketleri', 65, 'izleniyor', ''],
    ['Trendyol sipariş bazlı kâr takibi', 64, 'izleniyor', 'Ücretsiz rakipler çok'],
    ['Ön muhasebe / e-Fatura mini-SaaS', 47, 'elendi', 'Dev rakipler + yasal şartlar'],
    ['Lead scraping hizmeti', 60, 'elendi', 'KVKK / platform kuralı riski'],
  ].forEach((r) => ins.run(...r));

  const auto = db.prepare(`INSERT OR IGNORE INTO automations (id,name,description,interval_min,enabled) VALUES (?,?,?,?,?)`);
  auto.run('takip', 'Takip hatırlatıcı', 'Takip tarihi gelen adaylar için görev oluşturur (mesaj GÖNDERMEZ).', 60, 1);
  auto.run('rapor', 'Günlük yönetici raporu', 'Performans özetini reports/ klasörüne yazar.', 1440, 1);
  auto.run('bayat', 'Bayat aday temizliği', 'Gönderimden 10 gün sonra yanıt yoksa adayı "kaybedildi" yapmayı ONAYA sunar.', 1440, 1);

  db.prepare(`INSERT INTO settings (key,value) VALUES ('emergency_stop','0')`).run();
  db.prepare(`INSERT INTO settings (key,value) VALUES ('seeded','1')`).run();
}

export const getSetting = (k) => db.prepare(`SELECT value FROM settings WHERE key=?`).get(k)?.value;
export const setSetting = (k, v) => db.prepare(`INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value`).run(k, String(v));
export const isStopped = () => getSetting('emergency_stop') === '1';
export const audit = (actor, action, detail) =>
  db.prepare(`INSERT INTO audit_log (actor, action, detail) VALUES (?,?,?)`).run(actor, action, detail == null ? null : JSON.stringify(detail));
