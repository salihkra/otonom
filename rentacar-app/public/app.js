// Rent a Car — Misafir ekranı
(() => {
  'use strict';

  // ------------------------------------------------------------ Yardımcılar
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(n);
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const toIso = (date, time) => new Date(`${date}T${time}`).toISOString();
  const fmtDate = (iso, withTime = true) => new Date(iso).toLocaleString('tr-TR', {
    day: 'numeric', month: 'short', weekday: 'short', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
  const DAY = 86400000;
  const rentalDays = (s, e) => Math.max(1, Math.ceil((Date.parse(e) - Date.parse(s)) / DAY));
  const overlaps = (aS, aE, bS, bE) => aS < bE && bS < aE;

  async function api(path, opts = {}) {
    const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const err = new Error(data.error || 'Bir hata oluştu'); err.status = res.status; throw err; }
    return data;
  }

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2800);
  }

  // ------------------------------------------------------------ İkonlar
  const ICON = {
    seat: '<svg viewBox="0 0 24 24"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-4 0-8 2-8 5v1h16v-1c0-3-4-5-8-5z"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path d="M5 3a2 2 0 0 1 1 3.7V11h5V6.7a2 2 0 1 1 2 0V11h5V6.7a2 2 0 1 1 2 0V12a1 1 0 0 1-1 1h-6v4.3a2 2 0 1 1-2 0V13H6v4.3a2 2 0 1 1-2 0V6.7A2 2 0 0 1 5 3z"/></svg>',
    fuel: '<svg viewBox="0 0 24 24"><path d="M12 2s-6 6.7-6 11a6 6 0 0 0 12 0c0-4.3-6-11-6-11zm0 16a3 3 0 0 1-3-3h2a1 1 0 0 0 1 1z"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><path d="M9 3h6a1 1 0 0 1 1 1v2h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3V4a1 1 0 0 1 1-1zm1 2v1h4V5z"/></svg>',
    door: '<svg viewBox="0 0 24 24"><path d="M5 3h10l5 5v13H5zm2 2v6h11V9l-4-4zm9 9v2h2v-2z"/></svg>',
    engine: '<svg viewBox="0 0 24 24"><path d="M7 5h6v2h-2v2h4l2 2h2V9h2v8h-2v-2h-2l-2 3H8l-2-2H4v2H2V9h2v2h2V9h3V7H7z"/></svg>',
    calendar: '<svg viewBox="0 0 24 24"><path d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3zm12 8H5v9h14z"/></svg>',
    road: '<svg viewBox="0 0 24 24"><path d="M9 3h2l-1 18H4zM13 3h2l5 18h-6zm-2 4h2v3h-2zm0 5h2v4h-2z"/></svg>',
    snow: '<svg viewBox="0 0 24 24"><path d="M11 2h2v4l2-2 1.4 1.4L13 8.8V11h2.2l3.4-3.4L20 9l-2 2h4v2h-4l2 2-1.4 1.4-3.4-3.4H13v2.2l3.4 3.4L15 20l-2-2v4h-2v-4l-2 2-1.4-1.4 3.4-3.4V13H8.8l-3.4 3.4L4 15l2-2H2v-2h4L4 9l1.4-1.4L8.8 11H11V8.8L7.6 5.4 9 4l2 2z"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5z"/></svg>',
  };

  // Araç çizimi: /car-art.js
  const carSvg = window.CarArt.carSvg;
  const media = (car, cls = '') => car.images && car.images.length
    ? `<img src="${esc(car.images[0])}" alt="${esc(car.brand + ' ' + car.model)}" loading="lazy" class="${cls}">`
    : carSvg(car);

  // ------------------------------------------------------------ Durum
  const state = {
    meta: null,
    extras: [],
    allCars: [],      // tarih filtresiz tüm aktif araçlar
    cars: [],         // sunucudan gelen (tarih uygulanmışsa sadece müsait olanlar)
    search: null,     // { start, end, pickup, return }
    filters: { category: new Set(), transmission: new Set(), fuel: new Set(), brand: new Set(), seats: 0, priceMax: null },
    sort: 'recommended',
  };

  // ------------------------------------------------------------ Başlangıç
  const TIMES = [];
  for (let h = 8; h <= 22; h++) { TIMES.push(`${pad(h)}:00`); if (h < 22) TIMES.push(`${pad(h)}:30`); }
  const timeOptions = sel => TIMES.map(t => `<option ${t === sel ? 'selected' : ''}>${t}</option>`).join('');

  async function init() {
    setupNav();
    renderSkeleton();
    try {
      const [meta, extras, cars] = await Promise.all([api('/api/meta'), api('/api/extras'), api('/api/cars')]);
      state.meta = meta; state.extras = extras; state.allCars = cars; state.cars = cars;
    } catch (e) {
      $('#grid').innerHTML = '';
      $('#empty').hidden = false;
      $('#empty h3').textContent = 'Araçlar yüklenemedi';
      $('#emptyText').textContent = 'Lütfen sayfayı yenileyin. ' + e.message;
      return;
    }
    fillStatic();
    setupSearch();
    buildFilters();
    render();
  }

  function setupNav() {
    const nav = $('#nav');
    const onScroll = () => nav.classList.toggle('scrolled', scrollY > 30);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  function fillStatic() {
    const { company, branches } = state.meta;
    document.title = `${company.name} — Araç Kiralama`;
    ['#brandName', '#footerBrand', '#copyBrand'].forEach(s => $(s).textContent = company.name);
    $('#navPhone').href = 'tel:' + company.phone.replace(/\s/g, '');
    $('#navPhone span').textContent = company.phone;
    $('#footerContact').innerHTML = `${esc(company.phone)}<br>${esc(company.email)}`;
    $('#footerBranches').innerHTML = branches.map(b => esc(b.name)).join('<br>');
    $('#year').textContent = new Date().getFullYear();
    $('#statCars').textContent = state.allCars.length;
    $('#statBranches').textContent = branches.length;
  }

  // ------------------------------------------------------------ Arama (tarih)
  function setupSearch() {
    const opts = state.meta.branches.map(b => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('');
    $('#pickupBranch').innerHTML = opts;
    $('#returnBranch').innerHTML = opts;
    $('#pickupBranch').addEventListener('change', e => { $('#returnBranch').value = e.target.value; });

    const today = ymd(new Date());
    const tomorrow = ymd(new Date(Date.now() + DAY));
    const later = ymd(new Date(Date.now() + 4 * DAY));
    $('#startDate').min = today; $('#endDate').min = today;
    $('#startDate').value = tomorrow; $('#endDate').value = later;
    $('#startTime').innerHTML = timeOptions('10:00');
    $('#endTime').innerHTML = timeOptions('10:00');
    $('#startDate').addEventListener('change', () => {
      $('#endDate').min = $('#startDate').value;
      if ($('#endDate').value <= $('#startDate').value) $('#endDate').value = ymd(new Date(parseYmd($('#startDate').value).getTime() + 3 * DAY));
    });

    $('#searchForm').addEventListener('submit', async e => {
      e.preventDefault();
      const err = $('#searchError'); err.textContent = '';
      const start = toIso($('#startDate').value, $('#startTime').value);
      const end = toIso($('#endDate').value, $('#endTime').value);
      if (Date.parse(end) <= Date.parse(start)) { err.textContent = 'Teslim tarihi alış tarihinden sonra olmalı.'; return; }
      if (Date.parse(start) < Date.now()) { err.textContent = 'Alış zamanı geçmişte olamaz.'; return; }
      const btn = $('.btn-search'); btn.disabled = true;
      renderSkeleton();
      try {
        state.cars = await api(`/api/cars?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`);
        state.search = { start, end, pickup: $('#pickupBranch').value, return: $('#returnBranch').value };
        render();
        $('#araclar').scrollIntoView({ behavior: 'smooth' });
      } catch (ex) { err.textContent = ex.message; render(); }
      finally { btn.disabled = false; }
    });
  }

  function clearSearch() {
    state.search = null;
    state.cars = state.allCars;
    render();
  }

  async function refreshCars() {
    state.allCars = await api('/api/cars');
    state.cars = state.search
      ? await api(`/api/cars?start=${encodeURIComponent(state.search.start)}&end=${encodeURIComponent(state.search.end)}`)
      : state.allCars;
    render();
  }

  // ------------------------------------------------------------ Filtreler
  function buildFilters() {
    const m = state.meta;
    const chipGroup = (el, key, values) => {
      el.innerHTML = values.map(v => `<button type="button" class="chip" data-key="${key}" data-val="${esc(v)}">${esc(v)}</button>`).join('');
    };
    chipGroup($('#fCategory'), 'category', m.categories);
    chipGroup($('#fTransmission'), 'transmission', m.transmissions);
    chipGroup($('#fFuel'), 'fuel', m.fuels);

    const seatOpts = [...new Set(state.allCars.map(c => c.seats))].sort((a, b) => a - b);
    $('#fSeats').innerHTML = `<button type="button" class="chip active" data-seats="0">Tümü</button>` +
      seatOpts.map(s => `<button type="button" class="chip" data-seats="${s}">${s}+</button>`).join('');

    $('#fBrand').innerHTML = m.brands.map(b => {
      const n = state.allCars.filter(c => c.brand === b).length;
      return `<label class="check"><input type="checkbox" value="${esc(b)}"> ${esc(b)} <span class="count">${n}</span></label>`;
    }).join('');

    const range = $('#fPrice');
    const step = 50;
    range.min = Math.floor(m.priceMin / step) * step;
    range.max = Math.ceil(m.priceMax / step) * step;
    range.step = step;
    range.value = range.max;
    $('#priceMinLabel').textContent = money(range.min);
    $('#priceMaxLabel').textContent = money(range.max);
    updatePriceLabel();

    $('#filters').addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      if (chip.dataset.seats != null) {
        state.filters.seats = Number(chip.dataset.seats);
        $$('#fSeats .chip').forEach(c => c.classList.toggle('active', c === chip));
      } else {
        const set = state.filters[chip.dataset.key];
        const v = chip.dataset.val;
        set.has(v) ? set.delete(v) : set.add(v);
        chip.classList.toggle('active', set.has(v));
      }
      render();
    });
    $('#fBrand').addEventListener('change', e => {
      const set = state.filters.brand;
      e.target.checked ? set.add(e.target.value) : set.delete(e.target.value);
      render();
    });
    range.addEventListener('input', () => {
      state.filters.priceMax = Number(range.value) >= Number(range.max) ? null : Number(range.value);
      updatePriceLabel(); render();
    });
    $('#sort').addEventListener('change', e => { state.sort = e.target.value; render(); });
    $('#resetFilters').addEventListener('click', resetFilters);
    $('#emptyReset').addEventListener('click', () => { resetFilters(); if (state.search && !state.cars.length) clearSearch(); });

    // Mobil çekmece
    const open = () => { $('#filters').classList.add('open'); $('#filtersOverlay').classList.add('show'); document.body.classList.add('lock'); };
    const close = () => { $('#filters').classList.remove('open'); $('#filtersOverlay').classList.remove('show'); document.body.classList.remove('lock'); };
    $('#openFilters').addEventListener('click', open);
    $('#closeFilters').addEventListener('click', close);
    $('#applyFilters').addEventListener('click', close);
    $('#filtersOverlay').addEventListener('click', close);
  }

  function updatePriceLabel() {
    const r = $('#fPrice');
    $('#priceLabel').textContent = Number(r.value) >= Number(r.max) ? 'Tümü' : '≤ ' + money(r.value);
  }

  function resetFilters() {
    const f = state.filters;
    ['category', 'transmission', 'fuel', 'brand'].forEach(k => f[k].clear());
    f.seats = 0; f.priceMax = null;
    $$('#filters .chip').forEach(c => c.classList.toggle('active', c.dataset.seats === '0'));
    $$('#fBrand input').forEach(i => { i.checked = false; });
    $('#fPrice').value = $('#fPrice').max; updatePriceLabel();
    render();
  }

  function activeFilterCount() {
    const f = state.filters;
    return ['category', 'transmission', 'fuel', 'brand'].filter(k => f[k].size).length + (f.seats ? 1 : 0) + (f.priceMax ? 1 : 0);
  }

  function applyFilters(cars) {
    const f = state.filters;
    let list = cars.filter(c =>
      (!f.category.size || f.category.has(c.category)) &&
      (!f.transmission.size || f.transmission.has(c.transmission)) &&
      (!f.fuel.size || f.fuel.has(c.fuel)) &&
      (!f.brand.size || f.brand.has(c.brand)) &&
      (!f.seats || c.seats >= f.seats) &&
      (!f.priceMax || c.dailyPrice <= f.priceMax));
    const sorters = {
      'price-asc': (a, b) => a.dailyPrice - b.dailyPrice,
      'price-desc': (a, b) => b.dailyPrice - a.dailyPrice,
      'year-desc': (a, b) => b.year - a.year || a.dailyPrice - b.dailyPrice,
      recommended: () => 0,
    };
    return [...list].sort(sorters[state.sort]);
  }

  // ------------------------------------------------------------ Liste render
  function renderSkeleton() {
    $('#empty').hidden = true;
    $('#grid').innerHTML = Array.from({ length: 6 }, () => `
      <div class="card skeleton"><div class="card-media"></div>
        <div class="card-body"><div class="sk" style="width:60%"></div><div class="sk" style="width:40%"></div><div class="sk" style="height:44px"></div></div>
      </div>`).join('');
  }

  function render() {
    const list = applyFilters(state.cars);
    const s = state.search;
    const days = s ? rentalDays(s.start, s.end) : 0;

    // Başlık
    $('#resultsTitle').textContent = s ? 'Müsait Araçlar' : 'Tüm Araçlar';
    $('#resultsSub').textContent = `${list.length} araç listeleniyor` + (s ? '' : ' · Müsaitliği görmek için tarih seçin');
    const fc = activeFilterCount();
    $('#filterCount').textContent = fc || '';

    // Tarih bilgisi bandı
    const banner = $('#dateBanner');
    if (s) {
      const hiddenCount = state.allCars.length - state.cars.length;
      const br = id => (state.meta.branches.find(b => b.id === id) || {}).name || '';
      banner.hidden = false;
      banner.innerHTML = `
        ${ICON.calendar}
        <span><strong>${esc(fmtDate(s.start))}</strong> <span class="sep">→</span> <strong>${esc(fmtDate(s.end))}</strong> · ${days} gün</span>
        <span class="sep">•</span><span>${esc(br(s.pickup))}${s.return !== s.pickup ? ' → ' + esc(br(s.return)) : ''}</span>
        ${hiddenCount ? `<span class="hidden-info">· ${hiddenCount} araç bu tarihlerde dolu olduğu için gösterilmiyor</span>` : ''}
        <button class="link" type="button" id="clearDates">Tarihi kaldır</button>`;
      $('#clearDates').onclick = clearSearch;
    } else banner.hidden = true;

    // Kartlar
    const grid = $('#grid');
    $('#empty').hidden = list.length > 0;
    if (!list.length) {
      $('#empty h3').textContent = 'Uygun araç bulunamadı';
      $('#emptyText').textContent = s && !state.cars.length
        ? 'Seçtiğiniz tarihlerde tüm araçlarımız rezerve. Farklı tarihler deneyin.'
        : 'Filtreleri değiştirmeyi veya farklı tarihler seçmeyi deneyin.';
    }
    grid.innerHTML = list.map((c, i) => `
      <article class="card" data-id="${esc(c.id)}" style="animation-delay:${Math.min(i, 8) * 40}ms" tabindex="0">
        <div class="card-media">
          ${media(c)}
          <span class="tag">${esc(c.category)}</span>
          ${s ? '<span class="tag tag-avail">Müsait</span>' : ''}
        </div>
        <div class="card-body">
          <div class="card-title"><h3>${esc(c.brand)} ${esc(c.model)}</h3><span class="year">${esc(c.year)}</span></div>
          <div class="card-sub">${esc(c.engine || '')}</div>
          <div class="specs">
            <div class="spec">${ICON.seat}${esc(c.seats)} Kişi</div>
            <div class="spec">${ICON.gear}${esc(c.transmission)}</div>
            <div class="spec">${ICON.fuel}${esc(c.fuel)}</div>
            <div class="spec">${ICON.bag}${esc(c.luggage)} Bavul</div>
          </div>
          <div class="card-foot">
            <div class="price">
              <strong>${money(c.dailyPrice)} <small>/ gün</small></strong>
              ${s ? `<span class="total">Toplam ${money(c.dailyPrice * days)} · ${days} gün</span>` : `<span>Depozito ${money(c.deposit || 0)}</span>`}
            </div>
            <button class="btn btn-primary" type="button">${s ? 'Kirala' : 'İncele'}</button>
          </div>
        </div>
      </article>`).join('');
  }

  $('#grid').addEventListener('click', e => {
    const card = e.target.closest('.card[data-id]');
    if (card) openCar(card.dataset.id);
  });
  $('#grid').addEventListener('keydown', e => {
    const card = e.target.closest('.card[data-id]');
    if (card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openCar(card.dataset.id); }
  });

  // ------------------------------------------------------------ Araç detay & rezervasyon
  const booking = { car: null, busy: [], startDate: '', startTime: '10:00', endDate: '', endTime: '10:00', month: null, extras: new Set() };

  async function openCar(id) {
    let car;
    try { car = await api('/api/cars/' + encodeURIComponent(id)); }
    catch (e) { toast(e.message); return; }

    booking.car = car;
    booking.busy = car.busy.map(r => ({ s: Date.parse(r.start), e: Date.parse(r.end) }));
    booking.extras = new Set();
    const s = state.search;
    if (s) {
      const sd = new Date(s.start), ed = new Date(s.end);
      Object.assign(booking, {
        startDate: ymd(sd), startTime: `${pad(sd.getHours())}:${pad(sd.getMinutes())}`,
        endDate: ymd(ed), endTime: `${pad(ed.getHours())}:${pad(ed.getMinutes())}`,
      });
    } else Object.assign(booking, { startDate: '', endDate: '', startTime: '10:00', endTime: '10:00' });
    const mStart = booking.startDate ? parseYmd(booking.startDate) : new Date();
    booking.month = new Date(mStart.getFullYear(), mStart.getMonth(), 1);

    renderDetail();
    $('#modal').hidden = false;
    document.body.classList.add('lock');
    $('.modal-panel').scrollTop = 0;
  }

  function closeModal() {
    $('#modal').hidden = true;
    document.body.classList.remove('lock');
  }
  $('#modal').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

  function renderDetail() {
    const c = booking.car;
    const branches = state.meta.branches;
    const pick = state.search?.pickup || branches[0]?.id;
    const ret = state.search?.return || pick;
    const brOpts = sel => branches.map(b => `<option value="${esc(b.id)}" ${b.id === sel ? 'selected' : ''}>${esc(b.name)}</option>`).join('');
    const images = c.images || [];

    $('#modalBody').innerHTML = `
      <div class="detail">
        <div class="detail-left">
          <div class="gallery-main" id="galleryMain">${media(c)}</div>
          ${images.length > 1 ? `<div class="thumbs">${images.map((src, i) => `<img src="${esc(src)}" data-i="${i}" class="${i ? '' : 'active'}" alt="">`).join('')}</div>` : ''}

          <div class="detail-head">
            <h2 id="mTitle">${esc(c.brand)} ${esc(c.model)}</h2>
            <span class="cat-pill">${esc(c.category)}</span>
          </div>
          <div class="muted">${esc(c.year)} model · ${esc(c.engine || '')}</div>
          ${c.description ? `<p class="detail-desc">${esc(c.description)}</p>` : ''}

          <div class="section-title">Teknik Özellikler</div>
          <div class="spec-table">
            ${specRow(ICON.calendar, 'Model Yılı', c.year)}
            ${specRow(ICON.gear, 'Vites', c.transmission)}
            ${specRow(ICON.fuel, 'Yakıt', c.fuel)}
            ${specRow(ICON.engine, 'Motor', c.engine || '-')}
            ${specRow(ICON.seat, 'Koltuk', c.seats + ' kişi')}
            ${specRow(ICON.door, 'Kapı', c.doors + ' kapı')}
            ${specRow(ICON.bag, 'Bagaj', c.luggage + ' büyük bavul')}
            ${specRow(ICON.snow, 'Klima', c.airConditioning === false ? 'Yok' : 'Var')}
            ${c.colorName ? `<div class="spec-row"><span class="color-dot" style="background:${esc(c.color)}"></span><div><small>Renk</small><strong>${esc(c.colorName)}</strong></div></div>` : ''}
            ${specRow(ICON.road, 'Km Limiti', c.mileageLimit ? c.mileageLimit + ' km / gün' : 'Sınırsız')}
          </div>

          ${c.features?.length ? `<div class="section-title">Donanım</div>
            <div class="feature-list">${c.features.map(f => `<span class="feature">${ICON.check}${esc(f)}</span>`).join('')}</div>` : ''}

          <div class="section-title">Kiralama Koşulları</div>
          <div class="cond-list">
            <div class="cond"><strong>${c.minAge || 18}+ yaş</strong>Minimum sürücü yaşı</div>
            <div class="cond"><strong>${c.minLicenseYears || 1}+ yıl</strong>Ehliyet süresi</div>
            <div class="cond"><strong>${money(c.deposit || 0)}</strong>Depozito (kredi kartı provizyonu)</div>
            <div class="cond"><strong>${c.mileageLimit ? c.mileageLimit + ' km' : 'Sınırsız'}</strong>Günlük kilometre</div>
          </div>
        </div>

        <div class="detail-right">
          <div class="section-title" style="margin-top:0">Müsaitlik Takvimi</div>
          <div class="cal-wrap" id="calWrap"></div>

          <div class="section-title">Rezervasyon</div>
          <form class="bform" id="bform" novalidate>
            <div class="row">
              <div class="inp"><label>Alış Tarihi</label><input type="date" id="bStartDate" min="${ymd(new Date())}" value="${booking.startDate}" required></div>
              <div class="inp"><label>Saat</label><select id="bStartTime">${timeOptions(booking.startTime)}</select></div>
            </div>
            <div class="row">
              <div class="inp"><label>Teslim Tarihi</label><input type="date" id="bEndDate" min="${ymd(new Date())}" value="${booking.endDate}" required></div>
              <div class="inp"><label>Saat</label><select id="bEndTime">${timeOptions(booking.endTime)}</select></div>
            </div>
            <div class="row">
              <div class="inp"><label>Alış Noktası</label><select id="bPickup">${brOpts(pick)}</select></div>
              <div class="inp"><label>Teslim Noktası</label><select id="bReturn">${brOpts(ret)}</select></div>
            </div>
            <div id="availMsg"></div>

            ${state.extras.length ? `<div class="inp"><label>Ek Hizmetler</label><div class="extras">
              ${state.extras.map(x => `<label class="extra"><input type="checkbox" value="${esc(x.id)}"><span>${esc(x.name)}</span><span>${money(x.pricePerDay)} / gün</span></label>`).join('')}
            </div></div>` : ''}

            <div class="inp"><label>Ad Soyad</label><input id="cName" autocomplete="name" required></div>
            <div class="row">
              <div class="inp"><label>Telefon</label><input id="cPhone" type="tel" autocomplete="tel" placeholder="05xx xxx xx xx" required></div>
              <div class="inp"><label>E-posta</label><input id="cEmail" type="email" autocomplete="email" required></div>
            </div>
            <div class="row">
              <div class="inp"><label>Yaşınız</label><input id="cAge" type="number" min="18" max="99" required></div>
              <div class="inp"><label>Ehliyet Yılı</label><input id="cLicense" type="number" min="0" max="80" placeholder="Kaç yıllık?" required></div>
            </div>
            <div class="inp"><label>Not (opsiyonel)</label><textarea id="cNote" maxlength="500" placeholder="Uçuş numarası, özel istekler..."></textarea></div>

            <div class="summary" id="summary"></div>
            <label class="consent"><input type="checkbox" id="cConsent"> Kişisel verilerimin rezervasyon amacıyla işlenmesini ve kiralama koşullarını kabul ediyorum.</label>
            <p class="form-error" id="formError" role="alert"></p>
            <button class="btn btn-primary" type="submit" id="bSubmit" style="padding:15px">Rezervasyon Talebi Gönder</button>
          </form>
        </div>
      </div>`;

    // Galeri
    $$('.thumbs img').forEach(img => img.addEventListener('click', () => {
      $('#galleryMain img').src = img.src;
      $$('.thumbs img').forEach(t => t.classList.toggle('active', t === img));
    }));

    // Form olayları
    const sync = () => {
      booking.startDate = $('#bStartDate').value; booking.startTime = $('#bStartTime').value;
      booking.endDate = $('#bEndDate').value; booking.endTime = $('#bEndTime').value;
      renderCalendar(); updateSummary();
    };
    ['#bStartDate', '#bStartTime', '#bEndDate', '#bEndTime'].forEach(s => $(s).addEventListener('change', sync));
    $('#bPickup').addEventListener('change', e => { $('#bReturn').value = e.target.value; });
    $$('.extra input').forEach(i => i.addEventListener('change', () => {
      i.checked ? booking.extras.add(i.value) : booking.extras.delete(i.value);
      updateSummary();
    }));
    $('#bform').addEventListener('submit', submitBooking);

    renderCalendar();
    updateSummary();
  }

  const specRow = (icon, label, value) =>
    `<div class="spec-row">${icon}<div><small>${label}</small><strong>${esc(value)}</strong></div></div>`;

  // Takvim: bir gün tamamen doluysa (08:00-22:00 arası) seçilemez, kısmen doluysa uyarı ile gösterilir
  function dayStatus(d) {
    const open = new Date(d); open.setHours(8, 0, 0, 0);
    const close = new Date(d); close.setHours(22, 0, 0, 0);
    const dS = new Date(d); dS.setHours(0, 0, 0, 0);
    const dE = dS.getTime() + DAY;
    const hits = booking.busy.filter(r => overlaps(r.s, r.e, dS.getTime(), dE));
    if (!hits.length) return 'free';
    if (hits.some(r => r.s <= open.getTime() && r.e >= close.getTime())) return 'busy';
    return 'partial';
  }

  function renderCalendar() {
    const wrap = $('#calWrap');
    const m = booking.month;
    const first = new Date(m.getFullYear(), m.getMonth(), 1);
    const daysInMonth = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const offset = (first.getDay() + 6) % 7; // Pazartesi başlangıç
    const todayStr = ymd(new Date());
    const now = new Date();
    const isCurrentMonth = m.getFullYear() === now.getFullYear() && m.getMonth() === now.getMonth();
    const { startDate: sd, endDate: ed } = booking;

    let cells = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map(d => `<div class="dow">${d}</div>`).join('');
    cells += '<div></div>'.repeat(offset);
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(m.getFullYear(), m.getMonth(), i);
      const ds = ymd(d);
      const past = ds < todayStr;
      const st = past ? 'past' : dayStatus(d);
      const cls = ['day'];
      if (past) cls.push('past');
      if (st === 'busy') cls.push('busy');
      if (ds === todayStr) cls.push('today');
      if (ds === sd || ds === ed) cls.push('sel');
      else if (sd && ed && ds > sd && ds < ed) cls.push('in-range');
      const title = st === 'busy' ? 'Dolu' : st === 'partial' ? 'Kısmen dolu — saat seçimine dikkat' : '';
      const partialStyle = st === 'partial' && !cls.includes('sel')
        ? 'style="background:linear-gradient(135deg,transparent 50%,#fee2e2 50%)"' : '';
      cells += `<button type="button" class="${cls.join(' ')}" data-d="${ds}" ${past || st === 'busy' ? 'disabled' : ''} title="${title}" ${partialStyle}>${i}</button>`;
    }

    wrap.innerHTML = `
      <div class="cal-head">
        <strong>${m.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</strong>
        <div class="cal-nav">
          <button type="button" class="icon-btn" data-nav="-1" ${isCurrentMonth ? 'disabled' : ''} aria-label="Önceki ay">‹</button>
          <button type="button" class="icon-btn" data-nav="1" aria-label="Sonraki ay">›</button>
        </div>
      </div>
      <div class="cal">${cells}</div>
      <div class="cal-legend">
        <span><i style="background:#fee2e2"></i>Dolu</span>
        <span><i style="background:linear-gradient(135deg,#fff 50%,#fee2e2 50%);border:1px solid #f3d0d0"></i>Kısmen dolu</span>
        <span><i style="background:var(--primary)"></i>Seçiminiz</span>
      </div>`;

    $$('[data-nav]', wrap).forEach(b => b.addEventListener('click', () => {
      booking.month = new Date(m.getFullYear(), m.getMonth() + Number(b.dataset.nav), 1);
      renderCalendar();
    }));
    $$('.day[data-d]:not(:disabled)', wrap).forEach(b => b.addEventListener('click', () => pickDay(b.dataset.d)));
  }

  function pickDay(ds) {
    if (!booking.startDate || booking.endDate || ds <= booking.startDate) {
      booking.startDate = ds; booking.endDate = '';
    } else {
      booking.endDate = ds;
    }
    $('#bStartDate').value = booking.startDate;
    $('#bEndDate').value = booking.endDate;
    renderCalendar(); updateSummary();
  }

  function currentRange() {
    const b = booking;
    if (!b.startDate || !b.endDate) return null;
    return { start: toIso(b.startDate, b.startTime), end: toIso(b.endDate, b.endTime) };
  }

  function rangeProblem(r) {
    if (!r) return { cls: 'info', msg: 'Takvimden veya yukarıdan alış ve teslim tarihlerini seçin.' };
    const s = Date.parse(r.start), e = Date.parse(r.end);
    if (e <= s) return { cls: 'bad', msg: 'Teslim zamanı alış zamanından sonra olmalı.' };
    if (s < Date.now()) return { cls: 'bad', msg: 'Alış zamanı geçmişte olamaz.' };
    const clash = booking.busy.find(x => overlaps(s, e, x.s, x.e));
    if (clash) return {
      cls: 'bad',
      msg: `Bu araç ${fmtDate(new Date(clash.s).toISOString())} – ${fmtDate(new Date(clash.e).toISOString())} arasında rezerve. Lütfen başka tarih seçin.`,
    };
    return null;
  }

  function updateSummary() {
    const c = booking.car;
    const r = currentRange();
    const problem = rangeProblem(r);
    const msg = $('#availMsg');
    msg.innerHTML = problem
      ? `<div class="avail-msg ${problem.cls}">${problem.cls === 'bad' ? '⚠' : 'ℹ'} ${esc(problem.msg)}</div>`
      : `<div class="avail-msg ok">${ICON.check} Araç seçtiğiniz tarihlerde müsait</div>`;

    const days = r && !problem ? rentalDays(r.start, r.end) : 0;
    const extras = state.extras.filter(x => booking.extras.has(x.id));
    const extrasTotal = extras.reduce((s, x) => s + x.pricePerDay * days, 0);
    const total = days * c.dailyPrice + extrasTotal;
    $('#summary').innerHTML = `
      <div class="line"><span>Günlük fiyat</span><span>${money(c.dailyPrice)}</span></div>
      <div class="line"><span>Kiralama süresi</span><span>${days ? days + ' gün' : '—'}</span></div>
      ${extras.map(x => `<div class="line"><span>${esc(x.name)}</span><span>${days ? money(x.pricePerDay * days) : '—'}</span></div>`).join('')}
      <div class="line"><span>Depozito (iade edilir)</span><span>${money(c.deposit || 0)}</span></div>
      <div class="total-line"><span>Toplam</span><strong>${days ? money(total) : '—'}</strong></div>`;
    $('#bSubmit').disabled = !!problem;
  }

  async function submitBooking(e) {
    e.preventDefault();
    const c = booking.car;
    const err = $('#formError'); err.textContent = '';
    const r = currentRange();
    const problem = rangeProblem(r);
    if (problem) { err.textContent = problem.msg; return; }

    const customer = {
      name: $('#cName').value.trim(), phone: $('#cPhone').value.trim(), email: $('#cEmail').value.trim(),
      age: $('#cAge').value ? Number($('#cAge').value) : null,
      licenseYears: $('#cLicense').value !== '' ? Number($('#cLicense').value) : null,
      note: $('#cNote').value.trim(),
    };
    if (customer.name.length < 3) return void (err.textContent = 'Lütfen ad soyad girin.');
    if (!/^[0-9+()\s-]{10,}$/.test(customer.phone)) return void (err.textContent = 'Lütfen geçerli bir telefon numarası girin.');
    if (!/^\S+@\S+\.\S+$/.test(customer.email)) return void (err.textContent = 'Lütfen geçerli bir e-posta girin.');
    if (customer.age == null || customer.licenseYears == null) return void (err.textContent = 'Lütfen yaşınızı ve ehliyet sürenizi girin.');
    if (c.minAge && customer.age < c.minAge) return void (err.textContent = `Bu araç için minimum sürücü yaşı ${c.minAge}.`);
    if (c.minLicenseYears && customer.licenseYears < c.minLicenseYears) return void (err.textContent = `Bu araç için en az ${c.minLicenseYears} yıllık ehliyet gerekir.`);
    if (!$('#cConsent').checked) return void (err.textContent = 'Devam etmek için koşulları onaylayın.');

    const btn = $('#bSubmit'); btn.disabled = true; btn.textContent = 'Gönderiliyor...';
    try {
      const res = await api('/api/reservations', {
        method: 'POST',
        body: JSON.stringify({
          carId: c.id, start: r.start, end: r.end,
          pickupBranch: $('#bPickup').value, returnBranch: $('#bReturn').value,
          extras: [...booking.extras], customer,
        }),
      });
      showSuccess(res, r, customer);
      refreshCars().catch(() => {});
    } catch (ex) {
      err.textContent = ex.message;
      btn.disabled = false; btn.textContent = 'Rezervasyon Talebi Gönder';
      if (ex.status === 409) {
        // Biri bizden önce rezerve etti: takvimi güncelle
        try {
          const fresh = await api('/api/cars/' + encodeURIComponent(c.id));
          booking.busy = fresh.busy.map(x => ({ s: Date.parse(x.start), e: Date.parse(x.end) }));
          renderCalendar(); updateSummary();
          err.textContent = ex.message;
        } catch { /* yoksay */ }
      }
    }
  }

  function showSuccess(res, r, customer) {
    const c = booking.car;
    const br = id => (state.meta.branches.find(b => b.id === id) || {}).name || '';
    $('#modalBody').innerHTML = `
      <div class="success">
        <div class="success-icon">✓</div>
        <h2>Rezervasyon talebiniz alındı!</h2>
        <p>Sayın ${esc(customer.name)}, ekibimiz talebinizi onaylayıp kısa süre içinde <strong>${esc(customer.phone)}</strong> numarasından sizinle iletişime geçecek.</p>
        <div class="ref">${esc(res.id)}</div>
        <div class="success-grid">
          <div><small>Araç</small>${esc(c.brand)} ${esc(c.model)}</div>
          <div><small>Toplam</small>${money(res.totalPrice)} · ${res.days} gün</div>
          <div><small>Alış</small>${esc(fmtDate(r.start))}<br>${esc(br($('#bPickup')?.value || ''))}</div>
          <div><small>Teslim</small>${esc(fmtDate(r.end))}</div>
        </div>
        <button class="btn btn-primary" data-close type="button">Tamam</button>
      </div>`;
  }

  init();
})();
