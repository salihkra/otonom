// Rent a Car — ortak iş kuralları (müsaitlik, fiyat, doğrulama, API işleyicileri).
// Hem Node sunucusu (server.js) hem de tarayıcıdaki demo modu (demo-api.js) aynı kodu kullanır.
// Oturum, dosya yazma ve fotoğraf yükleme burada YOK; onları çağıran taraf yapar.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RacCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DAY = 86400000;
  const rnd = n => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('').toUpperCase();
  const newId = prefix => prefix + Date.now().toString(36).toUpperCase() + rnd(4);

  function normalizeDb(db) {
    db.cars ||= []; db.reservations ||= []; db.blocks ||= []; db.branches ||= []; db.extras ||= [];
    db.company ||= { name: 'Rent a Car', phone: '', email: '' };
    db.company.currency ||= 'TRY';
    db.admin ||= {};
    return db;
  }

  const overlaps = (aStart, aEnd, bStart, bEnd) => aStart < bEnd && bStart < aEnd;
  // Aracı meşgul eden durumlar
  const BLOCKING_STATUSES = new Set(['pending', 'confirmed']);
  const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

  function busyRanges(db, carId, { excludeReservation, excludeBlock } = {}) {
    const res = db.reservations
      .filter(r => r.carId === carId && BLOCKING_STATUSES.has(r.status) && r.id !== excludeReservation)
      .map(r => ({ start: r.start, end: r.end, type: 'reservation', id: r.id }));
    const blocks = db.blocks
      .filter(b => b.carId === carId && b.id !== excludeBlock)
      .map(b => ({ start: b.start, end: b.end, type: 'block', id: b.id }));
    return [...res, ...blocks];
  }

  function conflicts(db, carId, start, end, exclude) {
    const s = Date.parse(start), e = Date.parse(end);
    return busyRanges(db, carId, exclude).filter(r => overlaps(s, e, Date.parse(r.start), Date.parse(r.end)));
  }
  const isAvailable = (db, carId, start, end) => conflicts(db, carId, start, end).length === 0;

  const rentalDays = (start, end) => Math.max(1, Math.ceil((Date.parse(end) - Date.parse(start)) / DAY));

  // Uzun kiralama indirimi: company.discounts = [{ minDays: 4, percent: 10 }, ...]
  function discountFor(db, days) {
    const list = (db.company.discounts || []).filter(d => days >= d.minDays).sort((a, b) => b.minDays - a.minDays);
    return list[0] ? Number(list[0].percent) || 0 : 0;
  }
  const branchFee = (db, id) => Number((db.branches.find(b => b.id === id) || {}).fee) || 0;

  // Toplam = gün × günlük fiyat (− uzun kiralama indirimi) + ek hizmetler + alış/teslim noktası ücretleri
  function priceFor(db, car, start, end, extraIds = [], pickupBranch = null, returnBranch = null) {
    const days = rentalDays(start, end);
    const extras = db.extras.filter(x => extraIds.includes(x.id));
    const base = days * car.dailyPrice;
    const discountPct = discountFor(db, days);
    const discount = Math.round(base * discountPct / 100);
    const extrasTotal = extras.reduce((s, x) => s + (x.perRental ? x.pricePerDay : x.pricePerDay * days), 0);
    const fees = branchFee(db, pickupBranch) + branchFee(db, returnBranch || pickupBranch);
    return { days, extras: extras.map(x => x.id), discountPct, discount, fees, total: base - discount + extrasTotal + fees };
  }

  // Misafire gösterilmeyecek alanlar (plaka, iç notlar)
  function publicCar(car) {
    const { plate, internalNote, ...rest } = car;
    return rest;
  }

  function validRange(start, end, { allowPast = false } = {}) {
    const s = Date.parse(start), e = Date.parse(end);
    if (Number.isNaN(s) || Number.isNaN(e)) return 'Geçerli alış ve teslim tarihi seçin.';
    if (e <= s) return 'Teslim tarihi alış tarihinden sonra olmalı.';
    if (!allowPast && s < Date.now() - 15 * 60000) return 'Alış tarihi geçmişte olamaz.';
    return null;
  }

  function conflictMessage(db, list) {
    const c = list[0];
    const fmt = iso => new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    if (c.type === 'block') {
      const b = db.blocks.find(x => x.id === c.id);
      return `Araç ${fmt(c.start)} – ${fmt(c.end)} arasında kiralamaya kapalı (${(b && b.reason) || 'bakım'}).`;
    }
    const r = db.reservations.find(x => x.id === c.id);
    return `Araç ${fmt(c.start)} – ${fmt(c.end)} arasında ${(r && r.customer && r.customer.name) || 'başka bir müşteri'} adına rezerve (${c.id}).`;
  }

  const num = (v, def = 0) => (v === '' || v == null || Number.isNaN(Number(v)) ? def : Number(v));

  function normalizeCar(input, existing = {}) {
    const c = { ...existing };
    const str = k => String(input[k] ?? existing[k] ?? '').trim();
    Object.assign(c, {
      brand: str('brand'), model: str('model'), category: str('category') || 'Diğer', plate: str('plate').toUpperCase(),
      transmission: str('transmission') || 'Otomatik', fuel: str('fuel') || 'Benzin', engine: str('engine'),
      colorName: str('colorName'), description: str('description').slice(0, 2000), internalNote: str('internalNote').slice(0, 2000),
      color: /^#[0-9a-f]{6}$/i.test(input.color) ? input.color : (existing.color || '#64748b'),
      bodyType: ['sedan', 'suv', 'van', 'moto'].includes(input.bodyType) ? input.bodyType : (input.bodyType === '' ? '' : (existing.bodyType || '')),
      year: num(input.year, new Date().getFullYear()), seats: num(input.seats, 5), doors: num(input.doors, 4),
      luggage: num(input.luggage, 2), dailyPrice: num(input.dailyPrice), deposit: num(input.deposit),
      mileageLimit: num(input.mileageLimit), minAge: num(input.minAge, 21), minLicenseYears: num(input.minLicenseYears, 1),
      airConditioning: input.airConditioning !== false,
      features: Array.isArray(input.features) ? input.features.map(f => String(f).trim()).filter(Boolean).slice(0, 40) : (existing.features || []),
      images: Array.isArray(input.images) ? input.images.filter(u => typeof u === 'string' && (/^\/uploads\/[\w.-]+$|^https?:\/\//.test(u) || /^data:image\/(png|jpe?g|webp);base64,/.test(u))).slice(0, 20) : (existing.images || []),
      active: input.active !== false,
    });
    if (!c.brand || !c.model) return { error: 'Marka ve model zorunludur.' };
    if (!(c.dailyPrice > 0)) return { error: 'Günlük fiyat 0\'dan büyük olmalı.' };
    if (c.year < 1990 || c.year > new Date().getFullYear() + 1) return { error: 'Model yılı geçersiz.' };
    if (c.seats < 1 || c.seats > 60) return { error: 'Koltuk sayısı geçersiz.' };
    return { car: c };
  }

  // E-posta isteğe bağlı: KKTC'de müşteriler çoğunlukla telefon/WhatsApp ile döner
  function normalizeCustomer(customer = {}, { emailRequired = false } = {}) {
    const name = String(customer.name || '').trim();
    const phone = String(customer.phone || '').trim();
    const email = String(customer.email || '').trim();
    if (name.length < 3) return { error: 'Ad soyad girin.' };
    if (!/^[0-9+()\s-]{10,}$/.test(phone)) return { error: 'Geçerli bir telefon numarası girin.' };
    if ((emailRequired || email) && !/^\S+@\S+\.\S+$/.test(email)) return { error: 'Geçerli bir e-posta girin.' };
    return {
      customer: {
        name, phone, email,
        age: customer.age != null && customer.age !== '' ? Number(customer.age) : null,
        licenseYears: customer.licenseYears != null && customer.licenseYears !== '' ? Number(customer.licenseYears) : null,
        flight: String(customer.flight || '').trim().slice(0, 20),
        lang: String(customer.lang || '').slice(0, 5),
        note: String(customer.note || '').slice(0, 500),
      },
    };
  }

  const slugId = s => (String(s).toLocaleLowerCase('tr').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ı/g, 'i')
    .replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x') + '-' + rnd(4).toLowerCase();

  const ok = (status, data) => ({ status, data, changed: false });
  const saved = (status, data) => ({ status, data, changed: true });
  const fail = (status, error) => ({ status, data: { error } });

  // ------------------------------------------------------------ Misafir API
  // parts: ['api', 'cars', id] gibi; query: URLSearchParams
  function publicApi(db, method, parts, query, body) {
    if (method === 'GET' && parts[1] === 'meta') {
      const cars = db.cars.filter(c => c.active !== false);
      const uniq = key => [...new Set(cars.map(c => c[key]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'tr'));
      const prices = cars.map(c => c.dailyPrice);
      return ok(200, {
        company: db.company, branches: db.branches,
        categories: uniq('category'), transmissions: uniq('transmission'), fuels: uniq('fuel'), brands: uniq('brand'),
        priceMin: prices.length ? Math.min(...prices) : 0, priceMax: prices.length ? Math.max(...prices) : 0,
      });
    }

    if (method === 'GET' && parts[1] === 'cars' && !parts[2]) {
      const start = query.get('start'), end = query.get('end');
      let cars = db.cars.filter(c => c.active !== false);
      if (start && end) {
        const err = validRange(start, end);
        if (err) return fail(400, err);
        cars = cars.filter(c => isAvailable(db, c.id, start, end));
      }
      return ok(200, cars.map(publicCar));
    }

    if (method === 'GET' && parts[1] === 'cars' && parts[2]) {
      const car = db.cars.find(c => c.id === parts[2] && c.active !== false);
      if (!car) return fail(404, 'Araç bulunamadı.');
      const busy = busyRanges(db, car.id)
        .filter(r => Date.parse(r.end) > Date.now())
        .map(r => ({ start: r.start, end: r.end }))
        .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
      return ok(200, { ...publicCar(car), busy });
    }

    if (method === 'GET' && parts[1] === 'extras') return ok(200, db.extras);

    if (method === 'POST' && parts[1] === 'reservations') {
      const { carId, start, end, pickupBranch, returnBranch, extras = [] } = body;
      const car = db.cars.find(c => c.id === carId && c.active !== false);
      if (!car) return fail(404, 'Araç bulunamadı.');
      const rangeErr = validRange(start, end);
      if (rangeErr) return fail(400, rangeErr);
      const { customer, error } = normalizeCustomer(body.customer, { emailRequired: !!db.company.emailRequired });
      if (error) return fail(400, error);
      if (customer.age != null && car.minAge && customer.age < car.minAge) return fail(400, `Bu araç için minimum sürücü yaşı ${car.minAge}.`);
      if (customer.licenseYears != null && car.minLicenseYears && customer.licenseYears < car.minLicenseYears)
        return fail(400, `Bu araç için en az ${car.minLicenseYears} yıllık ehliyet gerekir.`);
      // Çakışma kontrolü tekrar yapılır (aynı anda iki talep gelirse ikincisi reddedilir)
      if (!isAvailable(db, car.id, start, end))
        return fail(409, 'Üzgünüz, bu araç seçtiğiniz tarihlerde rezerve edilmiş. Lütfen başka tarih veya araç seçin.');

      const ret = returnBranch || pickupBranch || null;
      const price = priceFor(db, car, start, end, extras, pickupBranch, ret);
      const reservation = {
        id: newId('R'), carId: car.id,
        start: new Date(start).toISOString(), end: new Date(end).toISOString(),
        pickupBranch: pickupBranch || null, returnBranch: ret,
        days: price.days, dailyPrice: car.dailyPrice, extras: price.extras, discount: price.discount, fees: price.fees, totalPrice: price.total,
        customer, status: 'pending', source: 'web', createdAt: new Date().toISOString(),
      };
      db.reservations.push(reservation);
      return saved(201, { id: reservation.id, totalPrice: reservation.totalPrice, days: reservation.days, status: reservation.status });
    }
    return fail(404, 'Bulunamadı');
  }

  // ------------------------------------------------------------ Yönetici API (oturum kontrolü çağıranda)
  function adminApi(db, method, resource, id, body) {
    if (resource === 'data' && method === 'GET') {
      return ok(200, { company: db.company, branches: db.branches, extras: db.extras, cars: db.cars, reservations: db.reservations, blocks: db.blocks });
    }

    if (resource === 'cars') {
      if (method === 'POST' && !id) {
        const { car, error } = normalizeCar(body);
        if (error) return fail(400, error);
        if (car.plate && db.cars.some(c => c.plate === car.plate)) return fail(400, 'Bu plaka başka bir araçta kayıtlı.');
        car.id = newId('C'); car.createdAt = new Date().toISOString();
        db.cars.push(car);
        return saved(201, car);
      }
      const idx = db.cars.findIndex(c => c.id === id);
      if (idx < 0) return fail(404, 'Araç bulunamadı.');
      if (method === 'PUT') {
        const { car, error } = normalizeCar(body, db.cars[idx]);
        if (error) return fail(400, error);
        if (car.plate && db.cars.some(c => c.plate === car.plate && c.id !== id)) return fail(400, 'Bu plaka başka bir araçta kayıtlı.');
        car.updatedAt = new Date().toISOString();
        db.cars[idx] = car;
        return saved(200, car);
      }
      if (method === 'DELETE') {
        const future = db.reservations.filter(r => r.carId === id && BLOCKING_STATUSES.has(r.status) && Date.parse(r.end) > Date.now());
        if (future.length) return fail(409, `Bu aracın ${future.length} aktif/gelecek rezervasyonu var. Önce rezervasyonları iptal edin veya aracı pasife alın.`);
        db.cars.splice(idx, 1);
        db.blocks = db.blocks.filter(b => b.carId !== id);
        return saved(200, { ok: true });
      }
    }

    if (resource === 'reservations') {
      if (method === 'POST' && !id) {
        const car = db.cars.find(c => c.id === body.carId);
        if (!car) return fail(400, 'Araç seçin.');
        const rangeErr = validRange(body.start, body.end, { allowPast: true });
        if (rangeErr) return fail(400, rangeErr);
        const { customer, error } = normalizeCustomer(body.customer);
        if (error) return fail(400, error);
        const status = STATUSES.includes(body.status) ? body.status : 'confirmed';
        if (BLOCKING_STATUSES.has(status)) {
          const cl = conflicts(db, car.id, body.start, body.end);
          if (cl.length) return fail(409, conflictMessage(db, cl));
        }
        const pick = body.pickupBranch || null, ret = body.returnBranch || body.pickupBranch || null;
        const price = priceFor(db, car, body.start, body.end, body.extras || [], pick, ret);
        const r = {
          id: newId('R'), carId: car.id,
          start: new Date(body.start).toISOString(), end: new Date(body.end).toISOString(),
          pickupBranch: pick, returnBranch: ret,
          days: price.days, dailyPrice: car.dailyPrice, extras: price.extras, discount: price.discount, fees: price.fees,
          totalPrice: body.totalPrice != null && body.totalPrice !== '' ? num(body.totalPrice) : price.total,
          customer, status, source: 'admin', adminNote: String(body.adminNote || '').slice(0, 1000),
          createdAt: new Date().toISOString(),
        };
        db.reservations.push(r);
        return saved(201, r);
      }
      const r = db.reservations.find(x => x.id === id);
      if (!r) return fail(404, 'Rezervasyon bulunamadı.');
      if (method === 'PATCH') {
        const next = { ...r };
        if (body.status) {
          if (!STATUSES.includes(body.status)) return fail(400, 'Geçersiz durum.');
          next.status = body.status;
        }
        if (body.carId) {
          if (!db.cars.some(c => c.id === body.carId)) return fail(400, 'Araç bulunamadı.');
          next.carId = body.carId;
        }
        if (body.start || body.end) {
          const s = body.start || r.start, e = body.end || r.end;
          const err = validRange(s, e, { allowPast: true });
          if (err) return fail(400, err);
          next.start = new Date(s).toISOString(); next.end = new Date(e).toISOString();
        }
        if (body.customer) {
          const { customer, error } = normalizeCustomer({ ...r.customer, ...body.customer });
          if (error) return fail(400, error);
          next.customer = customer;
        }
        for (const k of ['pickupBranch', 'returnBranch']) if (k in body) next[k] = body[k] || null;
        if ('adminNote' in body) next.adminNote = String(body.adminNote || '').slice(0, 1000);
        if ('extras' in body) next.extras = db.extras.filter(x => (body.extras || []).includes(x.id)).map(x => x.id);

        // Tarih/araç/ek hizmet/şube değiştiyse fiyat yeniden hesaplanır; yönetici elle fiyat da girebilir
        const priceChanged = next.carId !== r.carId || next.start !== r.start || next.end !== r.end || 'extras' in body
          || next.pickupBranch !== r.pickupBranch || next.returnBranch !== r.returnBranch;
        if (priceChanged) {
          const car = db.cars.find(c => c.id === next.carId);
          const p = priceFor(db, car, next.start, next.end, next.extras || [], next.pickupBranch, next.returnBranch);
          next.days = p.days; next.dailyPrice = car.dailyPrice; next.discount = p.discount; next.fees = p.fees; next.totalPrice = p.total;
        }
        if (body.totalPrice != null && body.totalPrice !== '') next.totalPrice = num(body.totalPrice);

        if (BLOCKING_STATUSES.has(next.status)) {
          const cl = conflicts(db, next.carId, next.start, next.end, { excludeReservation: r.id });
          if (cl.length) return fail(409, conflictMessage(db, cl));
        }
        next.updatedAt = new Date().toISOString();
        Object.assign(r, next);
        return saved(200, r);
      }
      if (method === 'DELETE') {
        db.reservations = db.reservations.filter(x => x.id !== id);
        return saved(200, { ok: true });
      }
    }

    if (resource === 'blocks') {
      if (method === 'POST' && !id) {
        if (!db.cars.some(c => c.id === body.carId)) return fail(400, 'Araç seçin.');
        const err = validRange(body.start, body.end, { allowPast: true });
        if (err) return fail(400, err);
        const cl = conflicts(db, body.carId, body.start, body.end);
        if (cl.length) return fail(409, conflictMessage(db, cl));
        const b = {
          id: newId('B'), carId: body.carId, start: new Date(body.start).toISOString(), end: new Date(body.end).toISOString(),
          reason: String(body.reason || 'Bakım').slice(0, 200), createdAt: new Date().toISOString(),
        };
        db.blocks.push(b);
        return saved(201, b);
      }
      if (method === 'DELETE' && id) {
        db.blocks = db.blocks.filter(b => b.id !== id);
        return saved(200, { ok: true });
      }
    }

    if (resource === 'settings' && method === 'PUT') {
      if (body.company) {
        const c = body.company;
        db.company = {
          ...db.company,
          name: String(c.name || '').trim().slice(0, 80) || db.company.name,
          phone: String(c.phone ?? db.company.phone ?? '').trim().slice(0, 40),
          email: String(c.email ?? db.company.email ?? '').trim().slice(0, 120),
          whatsapp: String(c.whatsapp ?? db.company.whatsapp ?? '').replace(/\D/g, '').slice(0, 20),
          currency: ['TRY', 'EUR', 'GBP', 'USD'].includes(c.currency) ? c.currency : db.company.currency,
        };
        if (Array.isArray(c.discounts)) {
          db.company.discounts = c.discounts
            .map(d => ({ minDays: Math.max(2, Math.round(num(d.minDays))), percent: Math.min(90, Math.max(0, num(d.percent))) }))
            .filter(d => d.percent > 0).slice(0, 5);
        }
      }
      if (Array.isArray(body.branches)) {
        db.branches = body.branches.filter(b => String(b.name || '').trim()).map(b => ({
          id: b.id || slugId(b.name), name: String(b.name).trim().slice(0, 80), fee: Math.max(0, num(b.fee)),
        }));
      }
      if (Array.isArray(body.extras)) {
        db.extras = body.extras.filter(x => String(x.name || '').trim()).map(x => ({
          id: x.id || slugId(x.name), name: String(x.name).trim().slice(0, 80),
          pricePerDay: Math.max(0, num(x.pricePerDay)), perRental: !!x.perRental,
        }));
      }
      return saved(200, { company: db.company, branches: db.branches, extras: db.extras });
    }

    return fail(404, 'Bulunamadı');
  }

  return {
    DAY, newId, normalizeDb, overlaps, busyRanges, conflicts, isAvailable, rentalDays, discountFor, priceFor,
    publicCar, validRange, normalizeCar, normalizeCustomer, publicApi, adminApi,
  };
});
