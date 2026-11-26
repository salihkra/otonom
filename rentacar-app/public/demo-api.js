// Demo modu: sunucu olmadan, /api/* isteklerini tarayıcıda karşılar.
// Veri bu tarayıcının localStorage'ında tutulur (müşteri ekranı ile yönetim paneli aynı veriyi görür).
// Kullanım: önce window.RAC_DEMO = { key, seed } tanımlanır, sonra rac-core.js ve bu dosya yüklenir.
(() => {
  const cfg = window.RAC_DEMO;
  if (!cfg) return;
  const core = window.RacCore;
  const KEY = 'rac-demo:' + cfg.key;
  const SEED_VER = cfg.version || '1';

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw && raw._v === SEED_VER) return core.normalizeDb(raw);
    } catch { /* bozuk veri: yeniden oluştur */ }
    return reset();
  }
  function save(db) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch { alert('Demo verisi bu tarayıcıda saklanamadı (yer dolu olabilir). Büyük fotoğraf yüklediyseniz daha küçük bir fotoğraf deneyin.'); }
  }
  function reset() {
    const db = core.normalizeDb(JSON.parse(JSON.stringify(cfg.seed)));
    db._v = SEED_VER;
    // Örnek kayıtlar bugüne göre: startIn gün sonra saat 10:00, days gün sürer
    const at = (inDays, h = 10) => { const d = new Date(); d.setHours(h, 0, 0, 0); d.setDate(d.getDate() + inDays); return d.toISOString(); };
    const sample = db._sample || {};
    for (const b of sample.bookings || []) {
      const car = db.cars.find(c => c.id === b.carId);
      if (!car) continue;
      const start = at(b.startIn), end = at(b.startIn + b.days);
      const pick = b.startIn % 2 ? 'ercan' : db.branches[0]?.id;
      const p = core.priceFor(db, car, start, end, [], pick, pick);
      db.reservations.push({
        id: b.id, carId: car.id, start, end, pickupBranch: pick, returnBranch: pick, days: p.days, dailyPrice: car.dailyPrice,
        extras: [], discount: p.discount, fees: p.fees, totalPrice: p.total, status: b.status, source: 'web',
        customer: { name: b.name, phone: b.phone, email: '', age: 34, licenseYears: 10, flight: b.flight || '', lang: b.lang || '', note: b.note || '' },
        createdAt: at(Math.min(b.startIn, 0) - 2, 15),
      });
    }
    for (const [i, b] of (sample.blocks || []).entries()) {
      db.blocks.push({ id: 'B' + (i + 1), carId: b.carId, start: at(b.startIn, 0), end: at(b.startIn + b.days, 0), reason: b.reason });
    }
    delete db._sample;
    save(db);
    return db;
  }

  const json = (status, data) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
  const realFetch = window.fetch.bind(window);

  window.fetch = async (input, opts = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    const i = url.pathname.indexOf('/api/');
    if (i < 0) return realFetch(input, opts);
    const parts = url.pathname.slice(i + 1).split('/').filter(Boolean).map(decodeURIComponent);
    const method = (opts.method || 'GET').toUpperCase();
    let body = {};
    try { body = opts.body ? JSON.parse(opts.body) : {}; } catch { return json(400, { error: 'Geçersiz JSON' }); }
    await new Promise(r => setTimeout(r, 120)); // gerçek ağ hissi

    const db = load();
    let out;
    if (parts[1] === 'admin') {
      const [, , resource, id] = parts;
      // Demoda şifre yok: panel doğrudan açılır. Gerçek kurulumda şifreli giriş vardır.
      if (resource === 'status') return json(200, { needsSetup: false, loggedIn: true, company: db.company, demo: true });
      if (resource === 'login' || resource === 'setup') return json(200, { ok: true });
      if (resource === 'logout') { reset(); return json(200, { ok: true }); }
      if (resource === 'password') return json(400, { error: 'Demoda şifre yok. Gerçek kurulumda şifre buradan değiştirilir.' });
      if (resource === 'upload') {
        const m = /^data:image\/(png|jpe?g|webp);base64,/.exec(String(body.data || ''));
        if (!m) return json(400, { error: 'Sadece PNG, JPG veya WEBP yükleyebilirsiniz.' });
        if (body.data.length > 1.5e6) return json(413, { error: 'Demoda fotoğraf en fazla ~1 MB olabilir (gerçek kurulumda 8 MB).' });
        return json(201, { url: body.data });
      }
      out = core.adminApi(db, method, resource, id, body);
    } else {
      out = core.publicApi(db, method, parts, url.searchParams, body);
    }
    if (out.changed) save(db);
    return json(out.status, out.data);
  };

  window.RacDemo = { reset };
})();
