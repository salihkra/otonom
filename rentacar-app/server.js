// Rent a Car - Sunucu (bağımlılık gerektirmez, Node.js 18+)
// Misafir ekranı (/) ve admin paneli (/admin) aynı veri dosyasını (data/db.json) kullanır.

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const UPLOAD_DIR = path.join(PUBLIC_DIR, 'uploads');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SESSION_HOURS = 12;

// ---------------------------------------------------------------- Veri katmanı

function loadDb() {
  if (!fs.existsSync(DB_FILE)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    delete require.cache[require.resolve('./seed.js')];
    fs.writeFileSync(DB_FILE, JSON.stringify(require('./seed.js'), null, 2));
  }
  return core.normalizeDb(JSON.parse(fs.readFileSync(DB_FILE, 'utf8')));
}

function saveDb(db) {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

const core = require('./public/rac-core.js');

// ---------------------------------------------------------------- Yardımcılar

function sendJson(res, status, data, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(data));
}

function readBody(req, limit = 1e6) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', chunk => {
      body += chunk;
      if (body.length > limit) { reject(Object.assign(new Error('Gönderilen veri çok büyük'), { status: 413 })); req.destroy(); }
    });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); } catch { reject(Object.assign(new Error('Geçersiz JSON'), { status: 400 })); }
    });
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
};

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname).replace(/^\/+/, '');
  if (rel === '' ) rel = 'index.html';
  if (rel === 'admin' || rel === 'admin/') rel = 'admin/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Bulunamadı'); }
    const headers = { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' };
    if (file.startsWith(UPLOAD_DIR)) headers['X-Content-Type-Options'] = 'nosniff';
    res.writeHead(200, headers);
    res.end(data);
  });
}

// ---------------------------------------------------------------- Admin oturumu

const sessions = new Map(); // token -> expiresAt
const loginFails = new Map(); // ip -> { count, until }

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString('hex') };
}
function checkPassword(db, password) {
  if (!db.admin.hash) return false;
  const { hash } = hashPassword(String(password), db.admin.salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(db.admin.hash, 'hex'));
}
function getCookie(req, name) {
  const m = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}
function isAuthed(req) {
  const token = getCookie(req, 'adm');
  const exp = token && sessions.get(token);
  if (!exp) return false;
  if (exp < Date.now()) { sessions.delete(token); return false; }
  return true;
}
function startSession() {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, Date.now() + SESSION_HOURS * 3600000);
  return `adm=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_HOURS * 3600}`;
}

// ---------------------------------------------------------------- API

function reply(res, db, out, headers) {
  if (out.changed) saveDb(db);
  return sendJson(res, out.status, out.data, headers);
}

async function handlePublicApi(req, res, url, parts) {
  const db = loadDb();
  const body = req.method === 'POST' ? await readBody(req) : {};
  return reply(res, db, core.publicApi(db, req.method, parts, url.searchParams, body));
}

async function handleAdminApi(req, res, url, parts) {
  const db = loadDb();
  const [, , resource, id] = parts; // ['api','admin', resource, id]
  const ip = req.socket.remoteAddress;

  // --- Oturum
  if (resource === 'status' && req.method === 'GET')
    return sendJson(res, 200, { needsSetup: !db.admin.hash, loggedIn: isAuthed(req), company: db.company });

  if (resource === 'setup' && req.method === 'POST') {
    if (db.admin.hash) return sendJson(res, 403, { error: 'Yönetici şifresi zaten oluşturulmuş.' });
    const { password } = await readBody(req);
    if (String(password || '').length < 8) return sendJson(res, 400, { error: 'Şifre en az 8 karakter olmalı.' });
    db.admin = hashPassword(String(password));
    saveDb(db);
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': startSession() });
  }

  if (resource === 'login' && req.method === 'POST') {
    const f = loginFails.get(ip);
    if (f && f.count >= 8 && f.until > Date.now())
      return sendJson(res, 429, { error: 'Çok fazla hatalı deneme. 15 dakika sonra tekrar deneyin.' });
    const { password } = await readBody(req);
    if (!checkPassword(db, password)) {
      const cur = f && f.until > Date.now() ? f : { count: 0, until: Date.now() + 15 * 60000 };
      cur.count++; loginFails.set(ip, cur);
      return sendJson(res, 401, { error: 'Şifre hatalı.' });
    }
    loginFails.delete(ip);
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': startSession() });
  }

  if (resource === 'logout' && req.method === 'POST') {
    sessions.delete(getCookie(req, 'adm'));
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': 'adm=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' });
  }

  // Buradan sonrası oturum ister. JSON gövdesi zorunlu tutularak form tabanlı CSRF engellenir.
  if (!isAuthed(req)) return sendJson(res, 401, { error: 'Oturum gerekli.' });
  if (req.method !== 'GET' && !/application\/json/.test(req.headers['content-type'] || ''))
    return sendJson(res, 415, { error: 'JSON bekleniyor.' });

  if (resource === 'password' && req.method === 'POST') {
    const { current, next } = await readBody(req);
    if (!checkPassword(db, current)) return sendJson(res, 400, { error: 'Mevcut şifre hatalı.' });
    if (String(next || '').length < 8) return sendJson(res, 400, { error: 'Yeni şifre en az 8 karakter olmalı.' });
    db.admin = hashPassword(String(next));
    saveDb(db);
    return sendJson(res, 200, { ok: true });
  }

  // --- Fotoğraf yükleme: { data: 'data:image/jpeg;base64,...' }
  if (resource === 'upload' && req.method === 'POST') {
    const { data } = await readBody(req, 12e6);
    const m = /^data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(data || ''));
    if (!m) return sendJson(res, 400, { error: 'Sadece PNG, JPG veya WEBP yükleyebilirsiniz.' });
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 8e6) return sendJson(res, 413, { error: 'Fotoğraf en fazla 8 MB olabilir.' });
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const name = crypto.randomBytes(12).toString('hex') + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
    fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
    return sendJson(res, 201, { url: '/uploads/' + name });
  }

  // --- Araçlar, rezervasyonlar, bakım kapatmaları, ayarlar: ortak çekirdek
  const body = req.method === 'GET' || req.method === 'DELETE' ? {} : await readBody(req);
  return reply(res, db, core.adminApi(db, req.method, resource, id, body));
}

// ---------------------------------------------------------------- Sunucu

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'api' && parts[1] === 'admin') return await handleAdminApi(req, res, url, parts);
    if (parts[0] === 'api') return await handlePublicApi(req, res, url, parts);
    if (req.method !== 'GET') { res.writeHead(405); return res.end(); }
    serveStatic(req, res, url.pathname);
  } catch (e) {
    if (e.status) return sendJson(res, e.status, { error: e.message });
    console.error(e);
    sendJson(res, 500, { error: 'Sunucu hatası' });
  }
}).listen(PORT, () => {
  console.log(`Misafir ekranı: http://localhost:${PORT}`);
  console.log(`Admin paneli:   http://localhost:${PORT}/admin`);
});
