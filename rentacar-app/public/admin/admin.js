// Rent a Car — Yönetim Paneli
(() => {
  'use strict';

  // ================================================================ Yardımcılar
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CUR = () => (D && D.company && D.company.currency) || 'TRY';
  const money = n => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: CUR(), maximumFractionDigits: 0 }).format(n || 0);
  const curSym = () => ({ TRY: '₺', EUR: '€', GBP: '£', USD: '$' })[CUR()] || CUR();
  const perLabel = x => x.perRental ? 'kiralama başı' : 'gün';
  // Fiyat kuralı sunucu ile aynı dosyadan gelir (rac-core.js)
  const quote = (c, start, end, extras, pick, ret) => window.RacCore.priceFor(D, c, start, end, extras, pick, ret);
  const pad = n => String(n).padStart(2, '0');
  const DAY = 86400000;
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const toIso = (date, time) => new Date(`${date}T${time || '10:00'}`).toISOString();
  const split = iso => { const d = new Date(iso); return { date: ymd(d), time: hm(d) }; };
  const startOfDay = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const fmtDT = iso => new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const fmtD = iso => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const fmtT = iso => new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const rentalDays = (s, e) => Math.max(1, Math.ceil((Date.parse(e) - Date.parse(s)) / DAY));
  const overlaps = (aS, aE, bS, bE) => aS < bE && bS < aE;
  const initials = n => String(n || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toLocaleUpperCase('tr');
  const lower = s => String(s || '').toLocaleLowerCase('tr');
  const dayLabel = iso => {
    const d = startOfDay(Date.parse(iso)), t = startOfDay(Date.now());
    const pre = d === t ? 'Bugün' : d === t + DAY ? 'Yarın' : d === t - DAY ? 'Dün' : fmtD(iso);
    return `${pre} ${fmtT(iso)}`;
  };

  const STATUS = {
    pending: { label: 'Onay Bekliyor' },
    confirmed: { label: 'Onaylandı' },
    completed: { label: 'Tamamlandı' },
    cancelled: { label: 'İptal' },
  };
  const BLOCKING = new Set(['pending', 'confirmed']);
  const stPill = s => `<span class="st st-${s}">${STATUS[s]?.label || s}</span>`;

  const I = {
    grid: '<svg viewBox="0 0 24 24"><path d="M3 3h8v8H3zm10 0h8v5h-8zM3 13h8v8H3zm10-3h8v11h-8z"/></svg>',
    calendar: '<svg viewBox="0 0 24 24"><path d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3zm12 8H5v9h14z"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M4 5h2v2H4zm4 0h12v2H8zm-4 6h2v2H4zm4 0h12v2H8zm-4 6h2v2H4zm4 0h12v2H8z"/></svg>',
    car: '<svg viewBox="0 0 24 24"><path d="M5 11 6.5 6.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11a2 2 0 0 1 2 2v4a1 1 0 0 1-1 1h-1a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H4a1 1 0 0 1-1-1v-4a2 2 0 0 1 2-2zm2.1 0h9.8l-1.2-3.6a.6.6 0 0 0-.5-.4H8.8a.6.6 0 0 0-.5.4zM7 14a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm10 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/></svg>',
    wrench: '<svg viewBox="0 0 24 24"><path d="M22 6.5a5.5 5.5 0 0 1-7.6 5.1L6 20a2.1 2.1 0 0 1-3-3l8.4-8.4A5.5 5.5 0 0 1 17.5 1l-3.3 3.3.5 3 3 .5L21 4.5c.6.6 1 1.3 1 2z"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3h-4l-.4 2.9a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.8 1.7 1L11 21h4l.4-2.9c.6-.2 1.2-.6 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>',
    logout: '<svg viewBox="0 0 24 24"><path d="M10 3h9a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-9v-2h9V5h-9zm-.5 4.5L11 9l-2 2h8v2H9l2 2-1.5 1.5L5 12z"/></svg>',
    external: '<svg viewBox="0 0 24 24"><path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14zM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><path d="M10 2a8 8 0 0 1 6.3 12.9l5.4 5.4-1.4 1.4-5.4-5.4A8 8 0 1 1 10 2zm0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12z"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="m6.4 5 5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 17.2V20h2.8L17 9.8 14.2 7zM19.7 7.1a1 1 0 0 0 0-1.4l-1.4-1.4a1 1 0 0 0-1.4 0l-1.3 1.3L18.4 8.4z"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M9 3h6l1 2h4v2H4V5h4zm-3 5h12l-1 13H7zm4 2v9h1.5v-9zm3.5 0v9H15v-9z"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm9 7L4 7v10h16V7z"/></svg>',
    chat: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 1 0 20 9.9 9.9 0 0 1-4.9-1.3L2 22l1.3-5A10 10 0 0 1 12 2zm-3 5.5c-.3 0-.7.1-1 .5-.4.4-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.2 5 4.4 2.5 1 3 .8 3.5.7.6 0 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4l-.5-.3-2-1c-.3-.1-.5-.1-.7.2l-.9 1.1c-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4a8.5 8.5 0 0 1-1.6-2c-.2-.3 0-.5.1-.6l.5-.6.3-.5v-.5L9.6 8c-.2-.5-.4-.5-.6-.5z"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><path d="M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z"/></svg>',
    money: '<svg viewBox="0 0 24 24"><path d="M3 6h18v12H3zm9 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM5 8v2a2 2 0 0 0 2-2zm12 0a2 2 0 0 0 2 2V8zM5 14v2h2a2 2 0 0 0-2-2zm14 0a2 2 0 0 0-2 2h2z"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm1 5h-2v6l5 3 1-1.7-4-2.3z"/></svg>',
    key: '<svg viewBox="0 0 24 24"><path d="M7 14a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm5.6-4A6 6 0 1 0 12.6 14H16v3h3v-3h2v-4z"/></svg>',
    chart: '<svg viewBox="0 0 24 24"><path d="M3 3h2v16h16v2H3zm4 10h3v4H7zm5-5h3v9h-3zm5-3h3v12h-3z"/></svg>',
  };

  // ================================================================ API
  async function api(path, method = 'GET', body) {
    const opts = { method, credentials: 'same-origin', headers: {} };
    if (method !== 'GET') { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body ?? {}); }
    const res = await fetch(path, opts);
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && !/\/(login|setup|status)$/.test(path)) {
      renderAuth('login');
      throw new Error('Oturumunuz sona erdi, lütfen tekrar giriş yapın.');
    }
    if (!res.ok) throw Object.assign(new Error(data.error || 'Bir hata oluştu'), { status: res.status });
    return data;
  }

  // ================================================================ Bildirim & modal
  function toast(msg, type = '', onClick) {
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.innerHTML = (type === 'ok' ? I.check : type === 'err' ? I.x : '') + `<span>${esc(msg)}</span>`;
    if (onClick) t.addEventListener('click', () => { onClick(); t.remove(); });
    $('#toasts').appendChild(t);
    setTimeout(() => t.remove(), type === 'info' ? 9000 : 3500);
  }

  function modal({ title = '', body = '', foot = '', size = '' }) {
    const el = document.createElement('div');
    el.className = 'modal ' + size;
    el.innerHTML = `<div class="modal-backdrop" data-close></div>
      <div class="modal-panel" role="dialog" aria-modal="true">
        ${title ? `<div class="modal-head">${title}<button type="button" class="btn btn-ghost btn-icon x" data-close aria-label="Kapat">${I.x}</button></div>` : ''}
        <div class="modal-content">${body}</div>
        ${foot ? `<div class="modal-foot">${foot}</div>` : ''}
      </div>`;
    document.body.appendChild(el);
    document.body.classList.add('lock');
    el.close = () => { el.remove(); if (!$('.modal')) document.body.classList.remove('lock'); };
    el.addEventListener('click', e => { if (e.target.closest('[data-close]')) el.close(); });
    return el;
  }
  addEventListener('keydown', e => { if (e.key === 'Escape') $$('.modal').at(-1)?.close(); });

  function confirmBox(message, { title = 'Emin misiniz?', ok = 'Onayla', danger = false } = {}) {
    return new Promise(resolve => {
      const m = modal({
        size: 'small', title: `<h2>${esc(title)}</h2>`, body: `<p style="margin:0;color:var(--ink-2)">${esc(message)}</p>`,
        foot: `<button class="btn" data-close>Vazgeç</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="cfOk">${esc(ok)}</button>`,
      });
      let done = false;
      const finish = v => { if (!done) { done = true; resolve(v); } };
      $('#cfOk', m).addEventListener('click', () => { finish(true); m.close(); });
      const close = m.close; m.close = () => { finish(false); close(); };
    });
  }

  // ================================================================ Veri
  let D = null;          // { company, branches, extras, cars, reservations, blocks }
  let company = { name: 'Rent a Car' };
  let seenPending = null;
  let pollTimer = null;

  async function load() {
    D = await api('/api/admin/data');
    company = D.company;
    updateBadges();
  }
  async function refresh() { await load(); rerender(); }

  const car = id => D.cars.find(c => c.id === id);
  const carLabel = id => { const c = car(id); return c ? `${c.brand} ${c.model}` : 'Silinmiş araç'; };
  const branchName = id => D.branches.find(b => b.id === id)?.name || '—';

  function busyList(carId, { exRes, exBlock } = {}) {
    return [
      ...D.reservations.filter(r => r.carId === carId && BLOCKING.has(r.status) && r.id !== exRes)
        .map(r => ({ s: Date.parse(r.start), e: Date.parse(r.end), type: 'reservation', ref: r })),
      ...D.blocks.filter(b => b.carId === carId && b.id !== exBlock)
        .map(b => ({ s: Date.parse(b.start), e: Date.parse(b.end), type: 'block', ref: b })),
    ];
  }
  function findConflict(carId, start, end, ex) {
    const s = Date.parse(start), e = Date.parse(end);
    return busyList(carId, ex).find(x => overlaps(s, e, x.s, x.e));
  }
  function conflictText(c) {
    if (!c) return '';
    return c.type === 'block'
      ? `Araç ${fmtDT(c.ref.start)} – ${fmtDT(c.ref.end)} arasında kiralamaya kapalı (${c.ref.reason}).`
      : `Araç ${fmtDT(c.ref.start)} – ${fmtDT(c.ref.end)} arasında ${c.ref.customer?.name || ''} adına rezerve (${c.ref.id}).`;
  }
  function carStateNow(c) {
    if (c.active === false) return 'inactive';
    const now = Date.now();
    const hit = busyList(c.id).find(x => x.s <= now && x.e > now);
    return !hit ? 'free' : hit.type === 'block' ? 'block' : 'rented';
  }
  const STATE_LABEL = { free: 'Müsait', rented: 'Kirada', block: 'Bakımda', inactive: 'Pasif' };
  const statePill = st => `<span class="st st-${st}">${STATE_LABEL[st]}</span>`;

  function updateBadges() {
    const n = D.reservations.filter(r => r.status === 'pending').length;
    const el = $('#pendingCount');
    if (el) el.textContent = n || '';
    document.title = (n ? `(${n}) ` : '') + 'Yönetim Paneli — ' + company.name;
  }

  // ================================================================ Giriş
  async function boot() {
    let st;
    try { st = await api('/api/admin/status'); }
    catch { $('#root').innerHTML = '<div class="empty-mini">Sunucuya bağlanılamadı.</div>'; return; }
    company = st.company || company;
    if (st.needsSetup) renderAuth('setup');
    else if (st.loggedIn) startApp();
    else renderAuth('login');
  }

  function renderAuth(mode) {
    clearInterval(pollTimer);
    $$('.modal').forEach(m => m.remove());
    document.body.classList.remove('lock');
    const setup = mode === 'setup';
    $('#root').innerHTML = `
      <div class="auth">
        <form class="auth-card" id="authForm" novalidate>
          <div class="logo"><span class="logo-mark">${esc(initials(company.name)[0])}</span>${esc(company.name)}</div>
          <div>
            <h1>${setup ? 'Yönetici şifresi oluşturun' : 'Yönetim paneline giriş'}</h1>
            <p>${setup ? 'İlk kurulum: panele girerken kullanacağınız şifreyi belirleyin (en az 8 karakter).' : 'Devam etmek için şifrenizi girin.'}</p>
          </div>
          <div class="field"><label for="pw">Şifre</label><input type="password" id="pw" autocomplete="${setup ? 'new-password' : 'current-password'}" autofocus></div>
          ${setup ? '<div class="field"><label for="pw2">Şifre (tekrar)</label><input type="password" id="pw2" autocomplete="new-password"></div>' : ''}
          <p class="form-error" id="authErr"></p>
          <button class="btn btn-primary" style="padding:12px">${setup ? 'Oluştur ve Giriş Yap' : 'Giriş Yap'}</button>
          <a href="${esc(window.RAC_SITE_HREF || "/")}" class="muted" style="text-align:center;font-size:13px">← Siteye dön</a>
        </form>
      </div>`;
    $('#authForm').addEventListener('submit', async e => {
      e.preventDefault();
      const err = $('#authErr'); err.textContent = '';
      const pw = $('#pw').value;
      if (setup) {
        if (pw.length < 8) return void (err.textContent = 'Şifre en az 8 karakter olmalı.');
        if (pw !== $('#pw2').value) return void (err.textContent = 'Şifreler eşleşmiyor.');
      }
      try {
        await api(setup ? '/api/admin/setup' : '/api/admin/login', 'POST', { password: pw });
        startApp();
      } catch (ex) { err.textContent = ex.message; }
    });
  }

  // ================================================================ Kabuk & yönlendirme
  const VIEWS = {};
  let current = 'overview';

  async function startApp() {
    $('#root').innerHTML = '<div class="boot-loader"></div>';
    try { await load(); } catch (e) { toast(e.message, 'err'); return; }
    seenPending = new Set(D.reservations.filter(r => r.status === 'pending').map(r => r.id));
    renderShell();
    route();
    clearInterval(pollTimer);
    pollTimer = setInterval(poll, 30000);
  }

  function renderShell() {
    const nav = [
      ['overview', 'Genel Bakış', I.grid], ['calendar', 'Doluluk Takvimi', I.calendar],
      ['reservations', 'Rezervasyonlar', I.list], ['cars', 'Araçlar', I.car],
      ['blocks', 'Bakım & Kapatma', I.wrench], ['settings', 'Ayarlar', I.gear],
    ];
    $('#root').innerHTML = `
      <div class="app">
        <aside class="sidebar" id="sidebar">
          <div class="logo"><span class="logo-mark">${esc(initials(company.name)[0])}</span><div><span id="sbName">${esc(company.name)}</span><small>Yönetim Paneli</small></div></div>
          ${nav.map(([k, l, ic]) => `<a class="nav-item" href="#/${k}" data-nav="${k}">${ic}<span>${l}</span>${k === 'reservations' ? '<span class="count" id="pendingCount"></span>' : ''}</a>`).join('')}
          <div class="sidebar-foot">
            <a class="nav-item" href="${esc(window.RAC_SITE_HREF || "/")}" target="_blank" rel="noopener">${I.external}<span>Siteyi Görüntüle</span></a>
            <a class="nav-item" href="#" id="logout">${I.logout}<span>Çıkış Yap</span></a>
          </div>
        </aside>
        <div class="main">
          <header class="topbar">
            <button class="btn btn-ghost btn-icon menu-btn" id="menuBtn" aria-label="Menü">${I.menu}</button>
            <h1 id="pageTitle"></h1>
            <div class="actions" id="topActions"></div>
          </header>
          <div class="view" id="view"></div>
        </div>
      </div>`;
    $('#menuBtn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
    $('#logout').addEventListener('click', async e => {
      e.preventDefault();
      await api('/api/admin/logout', 'POST').catch(() => {});
      renderAuth('login');
    });
    updateBadges();
  }

  function route() {
    const name = (location.hash.match(/^#\/(\w+)/) || [])[1];
    current = VIEWS[name] ? name : 'overview';
    $$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === current));
    $('#sidebar')?.classList.remove('open');
    rerender();
  }
  addEventListener('hashchange', () => { if (D && $('#view')) route(); });

  function rerender() {
    if (!$('#view')) return;
    const v = VIEWS[current];
    $('#pageTitle').textContent = v.title;
    $('#topActions').innerHTML = '';
    // Eski görünümün olay dinleyicileri birikmesin diye #view temiz bir kopyayla değiştirilir
    const old = $('#view');
    old.replaceWith(old.cloneNode(false));
    v.render();
  }
  function setActions(html, bind) { $('#topActions').innerHTML = html; bind?.($('#topActions')); }

  async function poll() {
    try {
      const prev = seenPending;
      await load();
      const fresh = D.reservations.filter(r => r.status === 'pending' && !prev.has(r.id));
      fresh.forEach(r => toast(`Yeni rezervasyon talebi: ${r.customer?.name} — ${carLabel(r.carId)}`, 'info', () => openReservation(r.id)));
      seenPending = new Set(D.reservations.filter(r => r.status === 'pending').map(r => r.id));
      const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
      if (fresh.length && !$('.modal') && !typing) rerender();
    } catch { /* sessiz */ }
  }

  // ================================================================ Genel Bakış
  VIEWS.overview = {
    title: 'Genel Bakış',
    render() {
      setActions(`<button class="btn btn-primary" id="aNew">${I.plus}<span>Yeni Rezervasyon</span></button>`,
        el => $('#aNew', el).onclick = () => openReservationForm());
      const now = Date.now();
      const active = D.cars.filter(c => c.active !== false);
      const states = D.cars.map(c => carStateNow(c));
      const rented = states.filter(s => s === 'rented').length;
      const inBlock = states.filter(s => s === 'block').length;
      const pending = D.reservations.filter(r => r.status === 'pending').sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
      const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
      const m1 = new Date(m0.getFullYear(), m0.getMonth() + 1, 1);
      const monthRes = D.reservations.filter(r => ['confirmed', 'completed'].includes(r.status) && Date.parse(r.start) >= m0 && Date.parse(r.start) < m1);
      const revenue = monthRes.reduce((s, r) => s + (r.totalPrice || 0), 0);
      let busyMs = 0;
      const wS = now, wE = now + 30 * DAY;
      active.forEach(c => D.reservations.filter(r => r.carId === c.id && BLOCKING.has(r.status)).forEach(r => {
        const s = Math.max(wS, Date.parse(r.start)), e = Math.min(wE, Date.parse(r.end));
        if (e > s) busyMs += e - s;
      }));
      const occ = active.length ? Math.round(busyMs / (active.length * 30 * DAY) * 100) : 0;
      const t0 = startOfDay(now), t2 = t0 + 2 * DAY;
      const pickups = D.reservations.filter(r => BLOCKING.has(r.status) && Date.parse(r.start) >= t0 && Date.parse(r.start) < t2).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
      const returns = D.reservations.filter(r => BLOCKING.has(r.status) && Date.parse(r.end) >= t0 && Date.parse(r.end) < t2).sort((a, b) => Date.parse(a.end) - Date.parse(b.end));
      const overdue = D.reservations.filter(r => r.status === 'confirmed' && Date.parse(r.end) < now);

      const kpi = (icon, color, label, value, sub, extra = '') => `
        <div class="panel kpi">
          <div class="k-label"><span class="k-icon" style="background:${color}1a;color:${color}">${icon}</span>${label}</div>
          <strong>${value}</strong><div class="k-sub">${sub}</div>${extra}
        </div>`;
      const resItem = (r, when) => `
        <div class="list-item" data-res="${esc(r.id)}">
          <div class="avatar">${esc(initials(r.customer?.name))}</div>
          <div class="li-main"><strong>${esc(r.customer?.name)}</strong><span>${esc(carLabel(r.carId))} · ${esc(when)}</span></div>
          ${stPill(r.status)}
        </div>`;

      $('#view').innerHTML = `
        <div class="kpis">
          ${kpi(I.car, '#5b5bf7', 'Filo', `${active.length}<small class="muted" style="font-size:14px"> / ${D.cars.length}</small>`, `${D.cars.length - active.length} pasif araç`)}
          ${kpi(I.key, '#0ea5e9', 'Şu An Kirada', rented, `${active.length - rented - inBlock} müsait · ${inBlock} bakımda`)}
          ${kpi(I.clock, '#f59e0b', 'Onay Bekleyen', pending.length, pending.length ? 'Yanıt bekliyor' : 'Bekleyen talep yok')}
          ${kpi(I.money, '#10b981', 'Bu Ay Ciro', money(revenue), `${monthRes.length} rezervasyon`)}
          ${kpi(I.chart, '#7c3aed', 'Doluluk (30 gün)', '%' + occ, 'Önümüzdeki 30 gün', `<div class="meter"><i style="width:${Math.min(occ, 100)}%"></i></div>`)}
        </div>

        ${overdue.length ? `<div class="notice bad">⚠ ${overdue.length} rezervasyonun teslim zamanı geçti ama hâlâ "Onaylandı" durumunda. Araç teslim alındıysa "Tamamlandı" olarak işaretleyin.
          <a href="#/reservations" class="btn btn-sm" style="margin-left:auto" id="showOverdue">Göster</a></div>` : ''}

        <div class="cols">
          <div class="panel">
            <div class="panel-head"><h3>Onay Bekleyen Talepler</h3><a href="#/reservations" class="btn btn-sm btn-ghost" id="allPending">Tümü →</a></div>
            <div class="list">
              ${pending.length ? pending.slice(0, 8).map(r => `
                <div class="list-item" data-res="${esc(r.id)}">
                  <div class="avatar">${esc(initials(r.customer?.name))}</div>
                  <div class="li-main"><strong>${esc(r.customer?.name)} <span class="mono muted">${esc(r.id)}</span></strong>
                    <span>${esc(carLabel(r.carId))} · ${esc(fmtD(r.start))} → ${esc(fmtD(r.end))} · ${r.days} gün · ${money(r.totalPrice)}</span></div>
                  <button class="btn btn-sm btn-soft-danger" data-act="cancelled" data-id="${esc(r.id)}">Reddet</button>
                  <button class="btn btn-sm btn-success" data-act="confirmed" data-id="${esc(r.id)}">${I.check} Onayla</button>
                </div>`).join('') : '<div class="empty-mini">🎉 Bekleyen talep yok</div>'}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:20px">
            <div class="panel">
              <div class="panel-head"><h3>Bugün & Yarın Teslim Edilecek</h3><span class="muted">${pickups.length}</span></div>
              <div class="list">${pickups.length ? pickups.map(r => resItem(r, dayLabel(r.start) + ' · ' + branchName(r.pickupBranch))).join('') : '<div class="empty-mini">Planlanmış teslim yok</div>'}</div>
            </div>
            <div class="panel">
              <div class="panel-head"><h3>Bugün & Yarın Geri Dönecek</h3><span class="muted">${returns.length}</span></div>
              <div class="list">${returns.length ? returns.map(r => resItem(r, dayLabel(r.end) + ' · ' + branchName(r.returnBranch))).join('') : '<div class="empty-mini">Planlanmış dönüş yok</div>'}</div>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><h3>Filo Durumu (şu an)</h3><a href="#/calendar" class="btn btn-sm btn-ghost">Takvimi aç →</a></div>
          <div class="panel-body fleet">
            ${D.cars.map((c, i) => `<a class="fleet-item" href="#/cars" data-car="${esc(c.id)}"><strong>${esc(c.brand)} ${esc(c.model)}</strong><span class="muted">${esc(c.plate || '')}</span><span style="margin-top:4px">${statePill(states[i])}</span></a>`).join('') || '<div class="empty-mini">Henüz araç eklenmedi</div>'}
          </div>
        </div>`;

      $('#view').addEventListener('click', async e => {
        const act = e.target.closest('[data-act]');
        if (act) { e.stopPropagation(); return setStatus(act.dataset.id, act.dataset.act); }
        const item = e.target.closest('[data-res]');
        if (item) openReservation(item.dataset.res);
      });
      $('#allPending')?.addEventListener('click', () => { resState.status = 'pending'; resState.when = 'all'; });
      $('#showOverdue')?.addEventListener('click', () => { resState.status = 'confirmed'; resState.when = 'past'; });
    },
  };

  // ================================================================ Doluluk takvimi
  const calState = { start: startOfDay(Date.now()) - DAY, days: 14 };

  VIEWS.calendar = {
    title: 'Doluluk Takvimi',
    render() {
      setActions(`
        <button class="btn" id="aBlock">${I.wrench}<span>Bakım Ekle</span></button>
        <button class="btn btn-primary" id="aNew">${I.plus}<span>Yeni Rezervasyon</span></button>`, el => {
        $('#aNew', el).onclick = () => openReservationForm();
        $('#aBlock', el).onclick = () => openBlockForm();
      });
      const { start: rS, days } = calState;
      const rE = rS + days * DAY;
      const now = Date.now();
      const pct = t => (t - rS) / (rE - rS) * 100;
      const dayCols = Array.from({ length: days }, (_, i) => {
        const d = new Date(rS + i * DAY);
        const cls = ['tl-day'];
        if (d.getDay() === 0 || d.getDay() === 6) cls.push('weekend');
        if (startOfDay(now) === startOfDay(d.getTime())) cls.push('today');
        return `<div class="${cls.join(' ')}">${d.toLocaleDateString('tr-TR', { weekday: 'short' })}<strong>${d.getDate()}</strong></div>`;
      }).join('');
      const cars = [...D.cars].sort((a, b) => (b.active !== false) - (a.active !== false) || a.brand.localeCompare(b.brand, 'tr'));

      const rows = cars.map(c => {
        const items = [
          ...D.reservations.filter(r => r.carId === c.id && r.status !== 'cancelled').map(r => ({ s: Date.parse(r.start), e: Date.parse(r.end), cls: r.status, attr: `data-res="${esc(r.id)}"`, label: r.customer?.name, sub: `${fmtD(r.start)} ${fmtT(r.start)} → ${fmtD(r.end)} ${fmtT(r.end)}`, title: `${r.customer?.name} · ${STATUS[r.status].label}` })),
          ...D.blocks.filter(b => b.carId === c.id).map(b => ({ s: Date.parse(b.start), e: Date.parse(b.end), cls: 'block', attr: `data-block="${esc(b.id)}"`, label: '🔧 ' + b.reason, sub: `${fmtD(b.start)} → ${fmtD(b.end)}`, title: b.reason })),
        ].filter(x => overlaps(x.s, x.e, rS, rE));
        const bars = items.map(x => {
          const l = Math.max(0, pct(x.s)), r = Math.min(100, pct(x.e));
          const cls = ['tl-bar', x.cls, x.s < rS ? 'clip-l' : '', x.e > rE ? 'clip-r' : ''].join(' ');
          return `<div class="${cls}" ${x.attr} style="left:${l}%;width:${Math.max(r - l, .6)}%" title="${esc(x.title)}">${esc(x.label)}<small>${esc(x.sub)}</small></div>`;
        }).join('');
        const nowLine = now >= rS && now < rE ? `<div class="tl-now" style="left:${pct(now)}%"></div>` : '';
        return `<div class="tl-row">
          <div class="tl-car"><strong>${esc(c.brand)} ${esc(c.model)}</strong><span>${esc(c.plate || '')} ${c.active === false ? '· Pasif' : ''}</span></div>
          <div class="tl-track ${c.active === false ? 'inactive' : ''}" data-car="${esc(c.id)}">${nowLine}${bars}</div>
        </div>`;
      }).join('');

      const rangeLabel = `${new Date(rS).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} – ${new Date(rE - DAY).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}`;
      $('#view').innerHTML = `
        <div class="tl-controls">
          <button class="btn btn-icon" data-shift="-1" aria-label="Geri">‹</button>
          <button class="btn" data-today>Bugün</button>
          <button class="btn btn-icon" data-shift="1" aria-label="İleri">›</button>
          <span class="range-label">${rangeLabel}</span>
          <div class="tabs">${[7, 14, 30].map(n => `<button class="tab ${n === days ? 'active' : ''}" data-days="${n}">${n} gün</button>`).join('')}</div>
          <div class="tl-legend">
            <span><i style="background:#f59e0b"></i>Onay bekliyor</span>
            <span><i style="background:#5b5bf7"></i>Onaylandı</span>
            <span><i style="background:#10b981"></i>Tamamlandı</span>
            <span><i style="background:#6b7280"></i>Bakım / Kapalı</span>
          </div>
        </div>
        <div class="panel timeline">
          <div class="tl" style="--days:${days}">
            <div class="tl-head"><div class="tl-car" style="background:#fafbfe"><span>Araç</span></div><div class="tl-days">${dayCols}</div></div>
            ${rows || '<div class="empty-mini">Henüz araç eklenmedi</div>'}
          </div>
        </div>
        <p class="muted" style="margin:0;font-size:12.5px">İpucu: Boş bir alana tıklayarak o araç ve gün için hızlıca rezervasyon oluşturabilirsiniz.</p>`;

      $$('[data-shift]').forEach(b => b.onclick = () => { calState.start += Number(b.dataset.shift) * Math.max(7, Math.floor(days / 2)) * DAY; rerender(); });
      $('[data-today]').onclick = () => { calState.start = startOfDay(Date.now()) - DAY; rerender(); };
      $$('[data-days]').forEach(b => b.onclick = () => { calState.days = Number(b.dataset.days); rerender(); });
      $('#view').addEventListener('click', e => {
        const bar = e.target.closest('.tl-bar');
        if (bar) return bar.dataset.res ? openReservation(bar.dataset.res) : openBlock(bar.dataset.block);
        const track = e.target.closest('.tl-track');
        if (!track) return;
        if (track.classList.contains('inactive')) return toast('Bu araç pasif. Önce Araçlar sayfasından aktif edin.', 'err');
        const rect = track.getBoundingClientRect();
        const idx = Math.floor((e.clientX - rect.left) / rect.width * days);
        const day = new Date(rS + idx * DAY);
        const s = ymd(day);
        openReservationForm(null, { carId: track.dataset.car, start: toIso(s, '10:00'), end: toIso(ymd(new Date(day.getTime() + 1.5 * DAY)), '10:00') });
      });
    },
  };

  // ================================================================ Rezervasyonlar
  const resState = { q: '', status: 'all', when: 'upcoming' };

  VIEWS.reservations = {
    title: 'Rezervasyonlar',
    render() {
      setActions(`<button class="btn btn-primary" id="aNew">${I.plus}<span>Yeni Rezervasyon</span></button>`,
        el => $('#aNew', el).onclick = () => openReservationForm());
      $('#view').innerHTML = `
        <div class="toolbar">
          <div class="search field">${I.search}<input class="input" id="rq" placeholder="İsim, telefon, rezervasyon no, plaka..." value="${esc(resState.q)}"></div>
          <div class="tabs" id="rTabs"></div>
          <select class="input" id="rWhen" style="width:auto">
            <option value="upcoming">Aktif & yaklaşan</option>
            <option value="past">Geçmiş</option>
            <option value="all">Tümü</option>
          </select>
        </div>
        <div class="panel table-wrap" id="rTable"></div>`;
      $('#rWhen').value = resState.when;
      const draw = () => {
        const now = Date.now();
        const q = lower(resState.q.trim());
        let list = D.reservations.filter(r => {
          if (resState.when === 'upcoming' && Date.parse(r.end) < now) return false;
          if (resState.when === 'past' && Date.parse(r.end) >= now) return false;
          if (!q) return true;
          const c = car(r.carId) || {};
          return [r.id, r.customer?.name, r.customer?.phone, r.customer?.email, c.brand, c.model, c.plate].some(v => lower(v).includes(q));
        });
        const counts = { all: list.length };
        Object.keys(STATUS).forEach(s => { counts[s] = list.filter(r => r.status === s).length; });
        $('#rTabs').innerHTML = [['all', 'Tümü'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])]
          .map(([k, l]) => `<button class="tab ${resState.status === k ? 'active' : ''}" data-st="${k}">${l}<span class="n">${counts[k]}</span></button>`).join('');
        if (resState.status !== 'all') list = list.filter(r => r.status === resState.status);
        list.sort(resState.when === 'past' ? (a, b) => Date.parse(b.start) - Date.parse(a.start) : (a, b) => Date.parse(a.start) - Date.parse(b.start));

        $('#rTable').innerHTML = list.length ? `
          <table>
            <thead><tr><th>Rezervasyon</th><th>Müşteri</th><th>Araç</th><th>Tarihler</th><th>Tutar</th><th>Durum</th><th></th></tr></thead>
            <tbody>${list.map(r => {
              const c = car(r.carId);
              const late = r.status === 'confirmed' && Date.parse(r.end) < now;
              return `<tr data-res="${esc(r.id)}">
                <td><span class="mono">${esc(r.id)}</span><span class="sub">${r.source === 'admin' ? 'Panelden' : 'Web sitesi'} · ${esc(fmtD(r.createdAt))}</span></td>
                <td><strong>${esc(r.customer?.name)}</strong><span class="sub">${esc(r.customer?.phone)}</span></td>
                <td>${esc(carLabel(r.carId))}<span class="sub">${esc(c?.plate || '')}</span></td>
                <td>${esc(fmtD(r.start))} ${esc(fmtT(r.start))} → ${esc(fmtD(r.end))} ${esc(fmtT(r.end))}<span class="sub">${r.days} gün · ${esc(branchName(r.pickupBranch))}</span></td>
                <td><strong>${money(r.totalPrice)}</strong></td>
                <td>${stPill(r.status)}${late ? '<span class="sub" style="color:var(--danger)">Teslim süresi geçti</span>' : ''}</td>
                <td class="actions">
                  ${r.status === 'pending' ? `<button class="btn btn-sm btn-soft-danger" data-act="cancelled" data-id="${esc(r.id)}">Reddet</button><button class="btn btn-sm btn-success" data-act="confirmed" data-id="${esc(r.id)}">Onayla</button>` : ''}
                  ${r.status === 'confirmed' && Date.parse(r.start) <= now ? `<button class="btn btn-sm" data-act="completed" data-id="${esc(r.id)}">${I.check} Tamamla</button>` : ''}
                </td>
              </tr>`;
            }).join('')}</tbody>
          </table>` : '<div class="empty-mini">Bu kriterlere uygun rezervasyon yok</div>';
      };
      draw();
      $('#rq').addEventListener('input', e => { resState.q = e.target.value; draw(); });
      $('#rWhen').addEventListener('change', e => { resState.when = e.target.value; draw(); });
      $('#rTabs').addEventListener('click', e => { const t = e.target.closest('[data-st]'); if (t) { resState.status = t.dataset.st; draw(); } });
      $('#rTable').addEventListener('click', e => {
        const act = e.target.closest('[data-act]');
        if (act) return setStatus(act.dataset.id, act.dataset.act);
        const row = e.target.closest('[data-res]');
        if (row) openReservation(row.dataset.res);
      });
    },
  };

  async function setStatus(id, status) {
    const r = D.reservations.find(x => x.id === id);
    if (!r) return;
    if (status === 'cancelled') {
      const ok = await confirmBox(`${r.customer?.name} adlı müşterinin ${carLabel(r.carId)} rezervasyonu ${r.status === 'pending' ? 'reddedilecek' : 'iptal edilecek'}. Araç bu tarihler için tekrar kiralanabilir olur.`,
        { title: r.status === 'pending' ? 'Talebi reddet' : 'Rezervasyonu iptal et', ok: r.status === 'pending' ? 'Reddet' : 'İptal Et', danger: true });
      if (!ok) return false;
    }
    try {
      await api('/api/admin/reservations/' + encodeURIComponent(id), 'PATCH', { status });
      toast({ confirmed: 'Rezervasyon onaylandı', cancelled: 'Rezervasyon iptal edildi', completed: 'Rezervasyon tamamlandı', pending: 'Rezervasyon yeniden açıldı' }[status], 'ok');
      await refresh();
      return true;
    } catch (e) { toast(e.message, 'err'); return false; }
  }

  function waLink(phone) {
    let d = String(phone || '').replace(/\D/g, '');
    if (d.startsWith('0')) d = '9' + d;
    else if (d.length === 10 && d.startsWith('5')) d = '90' + d;
    return 'https://wa.me/' + d;
  }

  function openReservation(id) {
    const r = D.reservations.find(x => x.id === id);
    if (!r) return toast('Rezervasyon bulunamadı', 'err');
    const c = car(r.carId);
    const cu = r.customer || {};
    const extras = (r.extras || []).map(eid => D.extras.find(x => x.id === eid)).filter(Boolean);
    const autoQ = c ? quote(c, r.start, r.end, r.extras || [], r.pickupBranch, r.returnBranch) : null;
    const now = Date.now();
    const statusBtns = {
      pending: `<button class="btn btn-soft-danger" data-s="cancelled">Reddet</button><button class="btn btn-success" data-s="confirmed">${I.check} Onayla</button>`,
      confirmed: `<button class="btn btn-soft-danger" data-s="cancelled">İptal Et</button>${Date.parse(r.start) <= now ? `<button class="btn btn-success" data-s="completed">${I.check} Tamamlandı</button>` : ''}`,
      cancelled: `<button class="btn" data-s="pending">Yeniden Aç</button>`,
      completed: `<button class="btn" data-s="confirmed">Onaylıya Geri Al</button>`,
    }[r.status];

    const m = modal({
      title: `<h2>Rezervasyon <span class="mono">${esc(r.id)}</span></h2>${stPill(r.status)}`,
      body: `
        <div class="info-grid">
          <div class="info"><small>Araç</small><strong>${esc(carLabel(r.carId))}</strong> <span class="muted">${esc(c?.plate || '')}</span></div>
          <div class="info"><small>Süre</small><strong>${r.days} gün</strong></div>
          <div class="info"><small>Alış</small><strong>${esc(fmtDT(r.start))}</strong><div class="muted">${esc(branchName(r.pickupBranch))}</div></div>
          <div class="info"><small>Teslim</small><strong>${esc(fmtDT(r.end))}</strong><div class="muted">${esc(branchName(r.returnBranch))}</div></div>
        </div>
        <h4 style="margin:18px 0 10px">Müşteri</h4>
        <div class="info-grid">
          <div class="info span-2"><small>Ad Soyad</small><strong>${esc(cu.name)}</strong>
            <div class="contact-links">
              <a class="btn btn-sm" href="tel:${esc(String(cu.phone || '').replace(/\s/g, ''))}">${I.phone} ${esc(cu.phone)}</a>
              <a class="btn btn-sm" href="${esc(waLink(cu.phone))}" target="_blank" rel="noopener">${I.chat} WhatsApp</a>
              ${cu.email ? `<a class="btn btn-sm" href="mailto:${esc(cu.email)}">${I.mail} ${esc(cu.email)}</a>` : ''}
            </div>
          </div>
          <div class="info"><small>Yaş</small><strong>${cu.age ?? '—'}</strong>${c?.minAge && cu.age != null && cu.age < c.minAge ? ' <span style="color:var(--danger)">(min ' + c.minAge + ')</span>' : ''}</div>
          <div class="info"><small>Ehliyet</small><strong>${cu.licenseYears != null ? cu.licenseYears + ' yıl' : '—'}</strong></div>
          ${cu.flight ? `<div class="info"><small>Uçuş</small><strong>${esc(cu.flight)}</strong></div>` : ''}
          ${cu.lang ? `<div class="info"><small>Müşterinin dili</small><strong>${esc(cu.lang.toUpperCase())}</strong></div>` : ''}
          ${cu.note ? `<div class="info span-2"><small>Müşteri notu</small>${esc(cu.note)}</div>` : ''}
          ${r.adminNote ? `<div class="info span-2" style="background:#fff7ed"><small>Yönetici notu</small>${esc(r.adminNote)}</div>` : ''}
        </div>
        <div class="price-box" style="margin-top:18px">
          <div class="line"><span>${money(r.dailyPrice)} × ${r.days} gün</span><span>${money(r.dailyPrice * r.days)}</span></div>
          ${r.discount ? `<div class="line"><span>Uzun kiralama indirimi</span><span>−${money(r.discount)}</span></div>` : ''}
          ${extras.map(x => `<div class="line"><span>${esc(x.name)}</span><span>${money(x.perRental ? x.pricePerDay : x.pricePerDay * r.days)}</span></div>`).join('')}
          ${r.fees ? `<div class="line"><span>Teslim noktası ücreti</span><span>${money(r.fees)}</span></div>` : ''}
          ${autoQ && r.totalPrice !== autoQ.total ? '<div class="line"><span>Özel fiyat uygulandı</span><span></span></div>' : ''}
          <div class="total"><span>Toplam</span><strong>${money(r.totalPrice)}</strong></div>
        </div>
        <p class="muted" style="font-size:12px;margin:12px 0 0">${r.source === 'admin' ? 'Panelden oluşturuldu' : 'Web sitesinden geldi'} · ${esc(fmtDT(r.createdAt))}${r.updatedAt ? ' · Son güncelleme ' + esc(fmtDT(r.updatedAt)) : ''}</p>`,
      foot: `<div class="left"><button class="btn btn-ghost" id="rDel">${I.trash} Sil</button><button class="btn" id="rEdit">${I.edit} Düzenle</button></div>${statusBtns}`,
    });
    $$('[data-s]', m).forEach(b => b.addEventListener('click', async () => {
      if (await setStatus(r.id, b.dataset.s)) { m.close(); openReservation(r.id); }
    }));
    $('#rEdit', m).onclick = () => { m.close(); openReservationForm(r); };
    $('#rDel', m).onclick = async () => {
      if (!await confirmBox('Bu rezervasyon kalıcı olarak silinecek ve geri alınamaz. Sadece kaydı tutmak istemiyorsanız silin; aksi halde "İptal" kullanın.', { title: 'Rezervasyonu sil', ok: 'Kalıcı Olarak Sil', danger: true })) return;
      try { await api('/api/admin/reservations/' + encodeURIComponent(r.id), 'DELETE'); m.close(); toast('Rezervasyon silindi', 'ok'); refresh(); }
      catch (e) { toast(e.message, 'err'); }
    };
  }

  function openReservationForm(existing = null, prefill = {}) {
    const r = existing || {};
    const cu = r.customer || {};
    const def = {
      carId: r.carId || prefill.carId || '',
      start: r.start || prefill.start || toIso(ymd(new Date(Date.now() + DAY)), '10:00'),
      end: r.end || prefill.end || toIso(ymd(new Date(Date.now() + 4 * DAY)), '10:00'),
    };
    const s0 = split(def.start), e0 = split(def.end);
    const cars = D.cars.filter(c => c.active !== false || c.id === def.carId);
    const brOpts = sel => D.branches.map(b => `<option value="${esc(b.id)}" ${b.id === sel ? 'selected' : ''}>${esc(b.name)}</option>`).join('');
    const pick = r.pickupBranch || D.branches[0]?.id;

    const m = modal({
      size: 'wide',
      title: `<h2>${existing ? 'Rezervasyonu Düzenle <span class="mono">' + esc(r.id) + '</span>' : 'Yeni Rezervasyon'}</h2>`,
      body: `
        <form id="rf" class="form-layout" novalidate>
          <div>
            <div class="form-section">
              <h4>Araç & Tarih</h4>
              <div class="grid-2">
                <div class="field span-2"><label>Araç</label>
                  <select id="fCar"><option value="">Araç seçin…</option>${cars.map(c => `<option value="${esc(c.id)}" ${c.id === def.carId ? 'selected' : ''}>${esc(c.brand)} ${esc(c.model)} · ${esc(c.plate || '')} · ${money(c.dailyPrice)}/gün</option>`).join('')}</select></div>
                <div class="field"><label>Alış</label><div class="dt"><input type="date" id="fSd" value="${s0.date}"><input type="time" id="fSt" step="900" value="${s0.time}"></div></div>
                <div class="field"><label>Teslim</label><div class="dt"><input type="date" id="fEd" value="${e0.date}"><input type="time" id="fEt" step="900" value="${e0.time}"></div></div>
                <div class="field"><label>Alış Noktası</label><select id="fPb">${brOpts(pick)}</select></div>
                <div class="field"><label>Teslim Noktası</label><select id="fRb">${brOpts(r.returnBranch || pick)}</select></div>
              </div>
              <div id="fAvail"></div>
            </div>
            <div class="form-section">
              <h4>Müşteri</h4>
              <div class="grid-2">
                <div class="field"><label>Ad Soyad *</label><input id="fName" value="${esc(cu.name || '')}"></div>
                <div class="field"><label>Telefon *</label><input id="fPhone" type="tel" value="${esc(cu.phone || '')}" placeholder="05xx xxx xx xx"></div>
                <div class="field"><label>E-posta</label><input id="fEmail" type="email" value="${esc(cu.email || '')}"></div>
                <div class="grid-2">
                  <div class="field"><label>Yaş</label><input id="fAge" type="number" min="18" value="${cu.age ?? ''}"></div>
                  <div class="field"><label>Ehliyet (yıl)</label><input id="fLic" type="number" min="0" value="${cu.licenseYears ?? ''}"></div>
                </div>
                <div class="field span-2"><label>Müşteri Notu</label><textarea id="fNote">${esc(cu.note || '')}</textarea></div>
              </div>
            </div>
            ${D.extras.length ? `<div class="form-section"><h4>Ek Hizmetler</h4><div class="check-list">
              ${D.extras.map(x => `<label class="check-pill"><input type="checkbox" value="${esc(x.id)}" ${(r.extras || []).includes(x.id) ? 'checked' : ''}>${esc(x.name)} <span class="muted">${money(x.pricePerDay)}/${perLabel(x)}</span></label>`).join('')}
            </div></div>` : ''}
          </div>
          <div class="preview-card">
            <div class="field"><label>Durum</label>
              <select id="fStatus">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${(r.status || 'confirmed') === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
            <div class="price-box" id="fPrice"></div>
            <div class="field"><label>Özel Toplam Fiyat</label><input id="fTotal" type="number" min="0" placeholder="Boş bırakılırsa otomatik"><span class="hint">İndirim veya pazarlık yapılan fiyat için doldurun.</span></div>
            <div class="field"><label>Yönetici Notu</label><textarea id="fAdminNote" placeholder="Sadece panelde görünür">${esc(r.adminNote || '')}</textarea></div>
          </div>
        </form>`,
      foot: `<p class="form-error" id="fErr" style="margin-right:auto"></p><button class="btn" data-close>Vazgeç</button><button class="btn btn-primary" id="fSave">${existing ? 'Değişiklikleri Kaydet' : 'Rezervasyonu Oluştur'}</button>`,
    });

    const val = id => $(id, m).value;
    const extrasSel = () => $$('.check-list input:checked', m).map(i => i.value);
    const range = () => (val('#fSd') && val('#fEd') ? { start: toIso(val('#fSd'), val('#fSt')), end: toIso(val('#fEd'), val('#fEt')) } : null);

    const update = () => {
      const c = car(val('#fCar'));
      const rg = range();
      const avail = $('#fAvail', m);
      let problem = '';
      if (!c) problem = 'info:Araç seçin.';
      else if (!rg) problem = 'info:Tarihleri seçin.';
      else if (Date.parse(rg.end) <= Date.parse(rg.start)) problem = 'bad:Teslim zamanı alış zamanından sonra olmalı.';
      else if (BLOCKING.has(val('#fStatus'))) {
        const cf = findConflict(c.id, rg.start, rg.end, { exRes: r.id });
        if (cf) problem = 'bad:' + conflictText(cf);
      }
      const [cls, msg] = problem ? problem.split(/:(.*)/s) : ['ok', 'Araç bu tarihlerde müsait'];
      avail.innerHTML = `<div class="notice ${cls}">${cls === 'ok' ? I.check : cls === 'bad' ? '⚠' : 'ℹ'} ${esc(msg)}</div>`;

      const days = c && rg && Date.parse(rg.end) > Date.parse(rg.start) ? rentalDays(rg.start, rg.end) : 0;
      const ex = D.extras.filter(x => extrasSel().includes(x.id));
      const q = c && days ? quote(c, rg.start, rg.end, extrasSel(), val('#fPb'), val('#fRb')) : null;
      const auto = q ? q.total : 0;
      const custom = val('#fTotal');
      $('#fPrice', m).innerHTML = `
        <div class="line"><span>${c ? money(c.dailyPrice) : '—'} × ${days || '—'} gün</span><span>${money(c ? c.dailyPrice * days : 0)}</span></div>
        ${q && q.discount ? `<div class="line"><span>Uzun kiralama indirimi (%${q.discountPct})</span><span>−${money(q.discount)}</span></div>` : ''}
        ${ex.map(x => `<div class="line"><span>${esc(x.name)}</span><span>${money(x.perRental ? x.pricePerDay : x.pricePerDay * days)}</span></div>`).join('')}
        ${q && q.fees ? `<div class="line"><span>Teslim noktası ücreti</span><span>${money(q.fees)}</span></div>` : ''}
        ${custom !== '' ? `<div class="line"><span>Otomatik fiyat</span><span style="text-decoration:line-through">${money(auto)}</span></div>` : ''}
        <div class="total"><span>Toplam</span><strong>${money(custom !== '' ? Number(custom) : (existing && !changedPricing() ? r.totalPrice : auto))}</strong></div>`;
      $('#fSave', m).disabled = cls === 'bad';
    };
    // Düzenlemede fiyatı etkileyen bir şey değişmediyse mevcut fiyat korunur
    const origExtras = JSON.stringify([...(r.extras || [])].sort());
    const changedPricing = () => {
      const rg = range();
      return !existing || val('#fCar') !== r.carId || !rg || rg.start !== new Date(r.start).toISOString() || rg.end !== new Date(r.end).toISOString() || JSON.stringify(extrasSel().sort()) !== origExtras;
    };
    $('#rf', m).addEventListener('input', update);
    $('#rf', m).addEventListener('change', update);
    $('#fPb', m).addEventListener('change', e => { $('#fRb', m).value = e.target.value; });
    update();

    $('#fSave', m).onclick = async () => {
      const err = $('#fErr', m); err.textContent = '';
      const rg = range();
      if (!val('#fCar')) return void (err.textContent = 'Araç seçin.');
      if (!rg) return void (err.textContent = 'Tarihleri seçin.');
      if (val('#fName').trim().length < 3) return void (err.textContent = 'Müşteri adını girin.');
      if (!/^[0-9+()\s-]{10,}$/.test(val('#fPhone').trim())) return void (err.textContent = 'Geçerli bir telefon girin.');
      const body = {
        carId: val('#fCar'), start: rg.start, end: rg.end, pickupBranch: val('#fPb'), returnBranch: val('#fRb'),
        status: val('#fStatus'), adminNote: val('#fAdminNote'),
        customer: { name: val('#fName'), phone: val('#fPhone'), email: val('#fEmail'), age: val('#fAge'), licenseYears: val('#fLic'), note: val('#fNote') },
      };
      if (!existing || JSON.stringify(extrasSel().sort()) !== origExtras) body.extras = extrasSel();
      if (val('#fTotal') !== '') body.totalPrice = Number(val('#fTotal'));
      const btn = $('#fSave', m); btn.disabled = true;
      try {
        const saved = existing
          ? await api('/api/admin/reservations/' + encodeURIComponent(r.id), 'PATCH', body)
          : await api('/api/admin/reservations', 'POST', body);
        m.close();
        toast(existing ? 'Rezervasyon güncellendi' : 'Rezervasyon oluşturuldu', 'ok');
        await refresh();
        openReservation(saved.id);
      } catch (e) { err.textContent = e.message; btn.disabled = false; }
    };
  }

  // ================================================================ Araçlar
  const carState = { q: '', cat: '' };

  VIEWS.cars = {
    title: 'Araçlar',
    render() {
      setActions(`<button class="btn btn-primary" id="aNew">${I.plus}<span>Yeni Araç Ekle</span></button>`,
        el => $('#aNew', el).onclick = () => openCarForm());
      const cats = [...new Set(D.cars.map(c => c.category))].sort((a, b) => a.localeCompare(b, 'tr'));
      $('#view').innerHTML = `
        <div class="toolbar">
          <div class="search field">${I.search}<input class="input" id="cq" placeholder="Marka, model, plaka..." value="${esc(carState.q)}"></div>
          <select class="input" id="cCat" style="width:auto"><option value="">Tüm kategoriler</option>${cats.map(c => `<option ${c === carState.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
          <span class="muted" id="cCount" style="margin-left:auto"></span>
        </div>
        <div class="car-grid" id="cGrid"></div>`;
      const now = Date.now();
      const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
      const draw = () => {
        const q = lower(carState.q.trim());
        const list = D.cars.filter(c => (!carState.cat || c.category === carState.cat) && (!q || [c.brand, c.model, c.plate, c.category].some(v => lower(v).includes(q))));
        $('#cCount').textContent = `${list.length} araç`;
        $('#cGrid').innerHTML = list.length ? list.map(c => {
          const res = D.reservations.filter(r => r.carId === c.id && r.status !== 'cancelled');
          const monthRev = res.filter(r => ['confirmed', 'completed'].includes(r.status) && Date.parse(r.start) >= m0).reduce((s, r) => s + r.totalPrice, 0);
          const next = res.filter(r => BLOCKING.has(r.status) && Date.parse(r.start) > now).sort((a, b) => Date.parse(a.start) - Date.parse(b.start))[0];
          return `<div class="panel car-card ${c.active === false ? 'inactive' : ''}" data-id="${esc(c.id)}">
            <div class="car-media" data-edit>${c.images?.length ? `<img src="${esc(c.images[0])}" alt="" loading="lazy">` : CarArt.carSvg(c)}
              ${c.plate ? `<span class="plate">${esc(c.plate)}</span>` : ''}${statePill(carStateNow(c))}</div>
            <div class="car-info">
              <h3>${esc(c.brand)} ${esc(c.model)}</h3>
              <div class="muted">${esc(c.year)} · ${esc(c.category)} · <strong style="color:var(--ink)">${money(c.dailyPrice)}</strong>/gün</div>
              <div class="car-meta"><span>${esc(c.transmission)}</span><span>${esc(c.fuel)}</span><span>${esc(c.seats)} kişi</span>${c.images?.length ? `<span>${c.images.length} foto</span>` : '<span style="color:#b45309">Foto yok</span>'}</div>
              <div class="car-stats">
                <div><strong>${res.length}</strong>Rezervasyon</div>
                <div><strong>${money(monthRev)}</strong>Bu ay</div>
                <div><strong>${next ? esc(fmtD(next.start)) : '—'}</strong>Sıradaki</div>
              </div>
            </div>
            <div class="car-actions">
              <label class="switch" title="Pasif araçlar sitede görünmez"><input type="checkbox" data-toggle ${c.active !== false ? 'checked' : ''}><span class="track"></span>${c.active !== false ? 'Yayında' : 'Pasif'}</label>
              <button class="btn btn-sm btn-icon" data-block title="Bakıma al">${I.wrench}</button>
              <button class="btn btn-sm btn-icon" data-del title="Sil">${I.trash}</button>
              <button class="btn btn-sm" data-edit>${I.edit} Düzenle</button>
            </div>
          </div>`;
        }).join('') : `<div class="panel empty-mini" style="grid-column:1/-1">${D.cars.length ? 'Aramaya uygun araç yok' : 'Henüz araç eklenmedi. Sağ üstten "Yeni Araç Ekle" ile başlayın.'}</div>`;
      };
      draw();
      $('#cq').addEventListener('input', e => { carState.q = e.target.value; draw(); });
      $('#cCat').addEventListener('change', e => { carState.cat = e.target.value; draw(); });
      $('#cGrid').addEventListener('click', async e => {
        const card = e.target.closest('.car-card'); if (!card) return;
        const c = car(card.dataset.id);
        if (e.target.closest('[data-edit]')) return openCarForm(c);
        if (e.target.closest('[data-block]')) return openBlockForm({ carId: c.id });
        if (e.target.closest('[data-del]')) {
          if (!await confirmBox(`${c.brand} ${c.model} (${c.plate || 'plakasız'}) kalıcı olarak silinecek. Geçmiş rezervasyon kayıtları "Silinmiş araç" olarak kalır. Sadece sitede gizlemek için pasife almanız yeterli.`, { title: 'Aracı sil', ok: 'Kalıcı Olarak Sil', danger: true })) return;
          try { await api('/api/admin/cars/' + encodeURIComponent(c.id), 'DELETE'); toast('Araç silindi', 'ok'); refresh(); }
          catch (ex) { toast(ex.message, 'err'); }
        }
      });
      $('#cGrid').addEventListener('change', async e => {
        if (!e.target.matches('[data-toggle]')) return;
        const c = car(e.target.closest('.car-card').dataset.id);
        try {
          await api('/api/admin/cars/' + encodeURIComponent(c.id), 'PUT', { ...c, active: e.target.checked });
          toast(e.target.checked ? 'Araç sitede yayında' : 'Araç sitede gizlendi', 'ok');
          refresh();
        } catch (ex) { toast(ex.message, 'err'); e.target.checked = !e.target.checked; }
      });
    },
  };

  async function imageToDataUrl(file) {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * scale); cv.height = Math.round(bmp.height * scale);
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.86);
  }

  function openCarForm(existing = null) {
    const c = existing || { year: new Date().getFullYear(), seats: 5, doors: 4, luggage: 2, transmission: 'Otomatik', fuel: 'Benzin', color: '#5b5bf7', minAge: 21, minLicenseYears: 1, mileageLimit: 300, airConditioning: true, active: true };
    const draft = { images: [...(c.images || [])], features: [...(c.features || [])] };
    const cats = [...new Set(['Ekonomi', 'Orta Sınıf', 'SUV', 'Lüks', 'Elektrikli', 'Ticari / Minivan', ...D.cars.map(x => x.category)])];
    const opt = (list, sel) => list.map(v => `<option ${v === sel ? 'selected' : ''}>${esc(v)}</option>`).join('');
    const f = (id, label, value, attrs = '', cls = '') => `<div class="field ${cls}"><label for="${id}">${label}</label><input id="${id}" value="${esc(value ?? '')}" ${attrs}></div>`;

    const m = modal({
      size: 'wide',
      title: `<h2>${existing ? 'Aracı Düzenle' : 'Yeni Araç Ekle'}</h2>`,
      body: `
        <form id="cf" class="form-layout" novalidate>
          <div>
            <div class="form-section">
              <h4>Temel Bilgiler</h4>
              <div class="grid-3">
                ${f('cBrand', 'Marka *', c.brand, 'placeholder="Örn. Toyota"')}
                ${f('cModel', 'Model *', c.model, 'placeholder="Örn. Corolla"')}
                ${f('cYear', 'Model Yılı *', c.year, 'type="number" min="1990"')}
                <div class="field"><label for="cCat2">Kategori</label><input id="cCat2" list="catList" value="${esc(c.category || '')}" placeholder="Seçin veya yazın"><datalist id="catList">${cats.map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>
                ${f('cPlate', 'Plaka', c.plate, 'placeholder="34 ABC 123" style="text-transform:uppercase"')}
                <div class="field"><label for="cBody">Gövde (çizim)</label><select id="cBody"><option value="">Otomatik</option>${[['sedan', 'Sedan / Hatchback'], ['suv', 'SUV'], ['van', 'Van / Minibüs'], ['moto', 'Motosiklet / Scooter']].map(([v, l]) => `<option value="${v}" ${c.bodyType === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
              </div>
            </div>
            <div class="form-section">
              <h4>Teknik Özellikler</h4>
              <div class="grid-3">
                <div class="field"><label for="cTr">Vites</label><select id="cTr">${opt(['Otomatik', 'Manuel', 'Yarı Otomatik'], c.transmission)}</select></div>
                <div class="field"><label for="cFuel">Yakıt</label><select id="cFuel">${opt(['Benzin', 'Dizel', 'Hibrit', 'Elektrik', 'LPG'], c.fuel)}</select></div>
                ${f('cEngine', 'Motor', c.engine, 'placeholder="1.6 Dizel 130 HP"')}
                ${f('cSeats', 'Koltuk', c.seats, 'type="number" min="1" max="60"')}
                ${f('cDoors', 'Kapı', c.doors, 'type="number" min="2" max="6"')}
                ${f('cLug', 'Bagaj (bavul)', c.luggage, 'type="number" min="0" max="20"')}
                <div class="field"><label>Renk</label><div class="color-field"><input type="color" id="cColor" value="${esc(/^#[0-9a-f]{6}$/i.test(c.color || '') ? c.color : '#64748b')}"><input id="cColorName" value="${esc(c.colorName || '')}" placeholder="Renk adı"></div></div>
                <div class="field" style="justify-content:flex-end"><label class="switch"><input type="checkbox" id="cAc" ${c.airConditioning !== false ? 'checked' : ''}><span class="track"></span>Klima</label></div>
              </div>
            </div>
            <div class="form-section">
              <h4>Fiyat & Kiralama Koşulları</h4>
              <div class="grid-3">
                ${f('cPrice', 'Günlük Fiyat (' + curSym() + ') *', c.dailyPrice, 'type="number" min="1"')}
                ${f('cDeposit', 'Depozito (' + curSym() + ')', c.deposit, 'type="number" min="0"')}
                <div class="field"><label for="cKm">Günlük Km Limiti</label><input id="cKm" type="number" min="0" value="${esc(c.mileageLimit ?? '')}"><span class="hint">0 = sınırsız</span></div>
                ${f('cAge', 'Min. Sürücü Yaşı', c.minAge, 'type="number" min="18" max="99"')}
                ${f('cLic', 'Min. Ehliyet Yılı', c.minLicenseYears, 'type="number" min="0" max="50"')}
              </div>
            </div>
            <div class="form-section">
              <h4>Donanım</h4>
              <div class="tags" id="cTags"><input id="cTagIn" placeholder="Özellik yazıp Enter'a basın (örn. Apple CarPlay)"></div>
            </div>
            <div class="form-section">
              <h4>Fotoğraflar</h4>
              <div class="images" id="cImgs"></div>
              <span class="hint muted" style="font-size:12px">İlk fotoğraf kapak olarak kullanılır. Fotoğraflar otomatik olarak küçültülür.</span>
            </div>
            <div class="form-section">
              <h4>Açıklamalar</h4>
              <div class="field"><label for="cDesc">Müşteriye görünen açıklama</label><textarea id="cDesc">${esc(c.description || '')}</textarea></div>
              <div class="field"><label for="cNote">İç not (sadece panelde)</label><textarea id="cNote" placeholder="Servis geçmişi, hasar kaydı...">${esc(c.internalNote || '')}</textarea></div>
            </div>
          </div>
          <div>
            <div class="preview-card">
              <span class="label">Önizleme</span>
              <div class="car-media" id="cPrev"></div>
              <div><h3 id="cPrevName"></h3><div class="muted" id="cPrevSub"></div></div>
              <label class="switch"><input type="checkbox" id="cActive" ${c.active !== false ? 'checked' : ''}><span class="track"></span>Sitede yayında</label>
            </div>
          </div>
        </form>`,
      foot: `<p class="form-error" id="cErr" style="margin-right:auto"></p><button class="btn" data-close>Vazgeç</button><button class="btn btn-primary" id="cSave">${existing ? 'Kaydet' : 'Aracı Ekle'}</button>`,
    });

    const v = id => $(id, m).value;
    const collect = () => ({
      brand: v('#cBrand'), model: v('#cModel'), year: v('#cYear'), category: v('#cCat2'), plate: v('#cPlate'), bodyType: v('#cBody'),
      transmission: v('#cTr'), fuel: v('#cFuel'), engine: v('#cEngine'), seats: v('#cSeats'), doors: v('#cDoors'), luggage: v('#cLug'),
      color: v('#cColor'), colorName: v('#cColorName'), airConditioning: $('#cAc', m).checked,
      dailyPrice: v('#cPrice'), deposit: v('#cDeposit'), mileageLimit: v('#cKm'), minAge: v('#cAge'), minLicenseYears: v('#cLic'),
      features: draft.features, images: draft.images, description: v('#cDesc'), internalNote: v('#cNote'), active: $('#cActive', m).checked,
    });
    const preview = () => {
      const d = collect();
      $('#cPrev', m).innerHTML = d.images.length ? `<img src="${esc(d.images[0])}" alt="">` : CarArt.carSvg({ ...d, seats: Number(d.seats) });
      $('#cPrevName', m).textContent = `${d.brand || 'Marka'} ${d.model || 'Model'}`;
      $('#cPrevSub', m).textContent = `${d.year || ''} · ${d.category || 'Kategori'} · ${d.dailyPrice ? money(d.dailyPrice) + '/gün' : 'Fiyat girilmedi'}`;
    };
    const drawTags = () => {
      $$('.tag', m).forEach(t => t.remove());
      $('#cTagIn', m).insertAdjacentHTML('beforebegin', draft.features.map((t, i) => `<span class="tag">${esc(t)}<button type="button" data-rm="${i}" aria-label="Kaldır">✕</button></span>`).join(''));
    };
    const drawImgs = () => {
      $('#cImgs', m).innerHTML = draft.images.map((src, i) => `
        <div class="img-tile ${i === 0 ? 'cover' : ''}"><img src="${esc(src)}" alt="">
          ${i === 0 ? '<span class="badge-cover">Kapak</span>' : ''}
          <div class="img-actions">${i ? `<button type="button" data-cover="${i}" title="Kapak yap">★</button>` : ''}<button type="button" data-rmimg="${i}" title="Kaldır">✕</button></div>
        </div>`).join('') + `<label class="upload-tile" id="cDrop"><input type="file" accept="image/png,image/jpeg,image/webp" multiple id="cFile"><span>＋<br>Fotoğraf ekle<br><small>veya sürükle bırak</small></span></label>`;
      const drop = $('#cDrop', m);
      $('#cFile', m).addEventListener('change', e => upload([...e.target.files]));
      drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('drag'); });
      drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
      drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('drag'); upload([...e.dataTransfer.files].filter(f => f.type.startsWith('image/'))); });
      preview();
    };
    const upload = async files => {
      for (const file of files) {
        try {
          toast(`${file.name} yükleniyor…`);
          const { url } = await api('/api/admin/upload', 'POST', { data: await imageToDataUrl(file) });
          draft.images.push(url); drawImgs();
        } catch (e) { toast(`${file.name}: ${e.message}`, 'err'); }
      }
    };

    $('#cTagIn', m).addEventListener('keydown', e => {
      const val = e.target.value.trim();
      if ((e.key === 'Enter' || e.key === ',') && val) {
        e.preventDefault();
        val.split(',').map(s => s.trim()).filter(Boolean).forEach(s => { if (!draft.features.includes(s)) draft.features.push(s); });
        e.target.value = ''; drawTags();
      } else if (e.key === 'Backspace' && !e.target.value && draft.features.length) { draft.features.pop(); drawTags(); }
    });
    $('#cTags', m).addEventListener('click', e => {
      const b = e.target.closest('[data-rm]');
      if (b) { draft.features.splice(Number(b.dataset.rm), 1); drawTags(); } else $('#cTagIn', m).focus();
    });
    $('#cImgs', m).addEventListener('click', e => {
      const rm = e.target.closest('[data-rmimg]'), cv = e.target.closest('[data-cover]');
      if (rm) { draft.images.splice(Number(rm.dataset.rmimg), 1); drawImgs(); }
      if (cv) { const [img] = draft.images.splice(Number(cv.dataset.cover), 1); draft.images.unshift(img); drawImgs(); }
    });
    $('#cf', m).addEventListener('input', preview);
    $('#cf', m).addEventListener('change', preview);
    drawTags(); drawImgs();

    $('#cSave', m).onclick = async () => {
      const err = $('#cErr', m); err.textContent = '';
      const pending = $('#cTagIn', m).value.trim();
      if (pending && !draft.features.includes(pending)) { draft.features.push(pending); $('#cTagIn', m).value = ''; drawTags(); }
      const body = collect();
      if (!body.brand.trim() || !body.model.trim()) return void (err.textContent = 'Marka ve model zorunlu.');
      if (!(Number(body.dailyPrice) > 0)) return void (err.textContent = 'Günlük fiyat girin.');
      const btn = $('#cSave', m); btn.disabled = true;
      try {
        if (existing) await api('/api/admin/cars/' + encodeURIComponent(existing.id), 'PUT', body);
        else await api('/api/admin/cars', 'POST', body);
        m.close();
        toast(existing ? 'Araç güncellendi' : 'Araç eklendi — sitede listeleniyor', 'ok');
        refresh();
      } catch (e) { err.textContent = e.message; btn.disabled = false; }
    };
  }

  // ================================================================ Bakım & Kapatma
  VIEWS.blocks = {
    title: 'Bakım & Kapatma',
    render() {
      setActions(`<button class="btn btn-primary" id="aNew">${I.plus}<span>Yeni Kapatma</span></button>`,
        el => $('#aNew', el).onclick = () => openBlockForm());
      const now = Date.now();
      const list = [...D.blocks].sort((a, b) => (Date.parse(a.end) < now) - (Date.parse(b.end) < now) || Date.parse(a.start) - Date.parse(b.start));
      $('#view').innerHTML = `
        <div class="notice info">ℹ Burada eklediğiniz dönemlerde araç misafir ekranında listelenmez ve kiralanamaz (bakım, servis, muayene, kişisel kullanım vb.).</div>
        <div class="panel table-wrap">${list.length ? `
          <table>
            <thead><tr><th>Araç</th><th>Başlangıç</th><th>Bitiş</th><th>Süre</th><th>Neden</th><th>Durum</th><th></th></tr></thead>
            <tbody>${list.map(b => {
              const s = Date.parse(b.start), e = Date.parse(b.end);
              const st = e < now ? ['completed', 'Geçmiş'] : s <= now ? ['block', 'Devam ediyor'] : ['confirmed', 'Planlandı'];
              return `<tr data-block="${esc(b.id)}">
                <td><strong>${esc(carLabel(b.carId))}</strong><span class="sub">${esc(car(b.carId)?.plate || '')}</span></td>
                <td>${esc(fmtDT(b.start))}</td><td>${esc(fmtDT(b.end))}</td><td>${rentalDays(b.start, b.end)} gün</td>
                <td>${esc(b.reason)}</td><td><span class="st st-${st[0]}">${st[1]}</span></td>
                <td class="actions"><button class="btn btn-sm btn-soft-danger" data-del="${esc(b.id)}">${I.trash} Kaldır</button></td>
              </tr>`;
            }).join('')}</tbody>
          </table>` : '<div class="empty-mini">Kayıtlı bakım / kapatma yok</div>'}
        </div>`;
      $('#view').addEventListener('click', e => {
        const d = e.target.closest('[data-del]') || e.target.closest('[data-block]');
        if (d) openBlock(d.dataset.del || d.dataset.block);
      });
    },
  };

  async function openBlock(id) {
    const b = D.blocks.find(x => x.id === id);
    if (!b) return;
    if (!await confirmBox(`${carLabel(b.carId)} · ${fmtDT(b.start)} – ${fmtDT(b.end)} (${b.reason}). Bu kapatma kaldırılırsa araç bu tarihlerde tekrar kiralanabilir olur.`, { title: 'Kapatmayı kaldır', ok: 'Kaldır', danger: true })) return;
    try { await api('/api/admin/blocks/' + encodeURIComponent(id), 'DELETE'); toast('Kapatma kaldırıldı', 'ok'); refresh(); }
    catch (e) { toast(e.message, 'err'); }
  }

  function openBlockForm(prefill = {}) {
    const s0 = split(prefill.start || toIso(ymd(new Date(Date.now() + DAY)), '09:00'));
    const e0 = split(prefill.end || toIso(ymd(new Date(Date.now() + 2 * DAY)), '18:00'));
    const m = modal({
      title: '<h2>Aracı Kiralamaya Kapat</h2>',
      body: `
        <div style="display:flex;flex-direction:column;gap:12px">
          <div class="field"><label>Araç</label><select id="bCar"><option value="">Araç seçin…</option>${D.cars.map(c => `<option value="${esc(c.id)}" ${c.id === prefill.carId ? 'selected' : ''}>${esc(c.brand)} ${esc(c.model)} · ${esc(c.plate || '')}</option>`).join('')}</select></div>
          <div class="grid-2">
            <div class="field"><label>Başlangıç</label><div class="dt"><input type="date" id="bSd" value="${s0.date}"><input type="time" id="bSt" step="900" value="${s0.time}"></div></div>
            <div class="field"><label>Bitiş</label><div class="dt"><input type="date" id="bEd" value="${e0.date}"><input type="time" id="bEt" step="900" value="${e0.time}"></div></div>
          </div>
          <div class="field"><label>Neden</label><input id="bReason" list="reasons" value="Periyodik bakım"><datalist id="reasons">${['Periyodik bakım', 'Hasar onarımı', 'Lastik değişimi', 'Araç muayenesi', 'Kişisel kullanım', 'Temizlik'].map(x => `<option value="${x}">`).join('')}</datalist></div>
          <div id="bAvail"></div>
        </div>`,
      foot: `<p class="form-error" id="bErr" style="margin-right:auto"></p><button class="btn" data-close>Vazgeç</button><button class="btn btn-primary" id="bSave">Kaydet</button>`,
    });
    const v = id => $(id, m).value;
    const rg = () => ({ start: toIso(v('#bSd'), v('#bSt')), end: toIso(v('#bEd'), v('#bEt')) });
    const check = () => {
      let msg = '';
      if (!v('#bCar')) msg = 'info:Araç seçin.';
      else if (!v('#bSd') || !v('#bEd')) msg = 'info:Tarihleri seçin.';
      else if (Date.parse(rg().end) <= Date.parse(rg().start)) msg = 'bad:Bitiş başlangıçtan sonra olmalı.';
      else { const cf = findConflict(v('#bCar'), rg().start, rg().end); if (cf) msg = 'bad:' + conflictText(cf) + ' Önce rezervasyonu taşıyın veya iptal edin.'; }
      const [cls, text] = msg ? msg.split(/:(.*)/s) : ['ok', 'Bu tarihlerde çakışan rezervasyon yok'];
      $('#bAvail', m).innerHTML = `<div class="notice ${cls}">${esc(text)}</div>`;
      $('#bSave', m).disabled = cls !== 'ok';
    };
    $$('input,select', m).forEach(el => el.addEventListener('change', check));
    check();
    $('#bSave', m).onclick = async () => {
      try {
        await api('/api/admin/blocks', 'POST', { carId: v('#bCar'), ...rg(), reason: v('#bReason') });
        m.close(); toast('Araç bu tarihler için kiralamaya kapatıldı', 'ok'); refresh();
      } catch (e) { $('#bErr', m).textContent = e.message; }
    };
  }

  // ================================================================ Ayarlar
  VIEWS.settings = {
    title: 'Ayarlar',
    render() {
      const draft = {
        branches: D.branches.map(b => ({ ...b })),
        extras: D.extras.map(x => ({ ...x })),
      };
      $('#view').innerHTML = `
        <div class="cols">
          <div style="display:flex;flex-direction:column;gap:20px">
            <div class="panel">
              <div class="panel-head"><h3>Şirket Bilgileri</h3></div>
              <div class="panel-body grid-2">
                <div class="field span-2"><label>Şirket Adı</label><input id="sName" value="${esc(D.company.name)}"></div>
                <div class="field"><label>Telefon</label><input id="sPhone" value="${esc(D.company.phone)}"></div>
                <div class="field"><label>E-posta</label><input id="sEmail" value="${esc(D.company.email)}"></div>
                <div class="field"><label>WhatsApp (ülke koduyla)</label><input id="sWa" value="${esc(D.company.whatsapp || '')}" placeholder="905338881122"><span class="hint">Müşteri talep gönderince size WhatsApp ile de yazabilir.</span></div>
                <div class="field"><label>Para Birimi</label><select id="sCur">${['EUR', 'TRY', 'GBP', 'USD'].map(k => `<option ${CUR() === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
                <div class="field span-2"><label>Uzun Kiralama İndirimi</label>
                  <div class="grid-2">${[0, 1].map(i => { const d = (D.company.discounts || [])[i] || {}; return `<div class="row-edit two"><input class="input" type="number" min="2" data-dm="${i}" value="${esc(d.minDays ?? '')}" placeholder="En az gün"><input class="input" type="number" min="0" max="90" data-dp="${i}" value="${esc(d.percent ?? '')}" placeholder="% indirim"></div>`; }).join('')}</div>
                  <span class="hint">Örn. 4+ gün %10, 8+ gün %20. Boş bırakılırsa indirim yok.</span></div>
              </div>
            </div>
            <div class="panel">
              <div class="panel-head"><h3>Şubeler / Teslim Noktaları</h3><button class="btn btn-sm" id="addBranch">${I.plus} Ekle</button></div>
              <div class="panel-body rows" id="branchRows"></div>
            </div>
            <div class="panel">
              <div class="panel-head"><h3>Ek Hizmetler</h3><button class="btn btn-sm" id="addExtra">${I.plus} Ekle</button></div>
              <div class="panel-body rows" id="extraRows"></div>
            </div>
            <div style="display:flex;gap:10px;align-items:center"><button class="btn btn-primary" id="saveSettings">Ayarları Kaydet</button><p class="form-error" id="sErr"></p></div>
          </div>
          <div class="panel">
            <div class="panel-head"><h3>Yönetici Şifresi</h3></div>
            <form class="panel-body" id="pwForm" style="display:flex;flex-direction:column;gap:12px" novalidate>
              <div class="field"><label>Mevcut Şifre</label><input type="password" id="pwCur" autocomplete="current-password"></div>
              <div class="field"><label>Yeni Şifre</label><input type="password" id="pwNew" autocomplete="new-password"><span class="hint">En az 8 karakter</span></div>
              <div class="field"><label>Yeni Şifre (tekrar)</label><input type="password" id="pwNew2" autocomplete="new-password"></div>
              <p class="form-error" id="pwErr"></p>
              <button class="btn">Şifreyi Değiştir</button>
            </form>
          </div>
        </div>`;

      const drawRows = () => {
        $('#branchRows').innerHTML = draft.branches.map((b, i) => `
          <div class="row-edit with-price"><input class="input" data-b="${i}" value="${esc(b.name)}" placeholder="Şube / teslim noktası">
            <input class="input" type="number" min="0" data-bf="${i}" value="${esc(b.fee || 0)}" title="Bu noktada alış veya teslim ücreti (${curSym()})" placeholder="Ücret">
            <button class="btn btn-icon btn-ghost" data-rb="${i}" aria-label="Sil">${I.trash}</button></div>`).join('') || '<div class="muted">Şube yok</div>';
        $('#extraRows').innerHTML = draft.extras.map((x, i) => `
          <div class="row-edit with-price"><input class="input" data-xn="${i}" value="${esc(x.name)}" placeholder="Hizmet adı">
            <input class="input" type="number" min="0" data-xp="${i}" value="${esc(x.pricePerDay)}" placeholder="${curSym()}" title="Fiyat (${curSym()})">
            <label class="check-pill" title="İşaretliyse ücret kiralama başına bir kez alınır, değilse günlük"><input type="checkbox" data-xr="${i}" ${x.perRental ? 'checked' : ''}>tek sefer</label>
            <button class="btn btn-icon btn-ghost" data-rx="${i}" aria-label="Sil">${I.trash}</button></div>`).join('') || '<div class="muted">Ek hizmet yok</div>';
      };
      drawRows();
      $('#view').addEventListener('input', e => {
        const t = e.target;
        if (t.dataset.b) draft.branches[t.dataset.b].name = t.value;
        if (t.dataset.xn) draft.extras[t.dataset.xn].name = t.value;
        if (t.dataset.xp) draft.extras[t.dataset.xp].pricePerDay = Number(t.value);
        if (t.dataset.bf) draft.branches[t.dataset.bf].fee = Number(t.value);
        if (t.dataset.xr) draft.extras[t.dataset.xr].perRental = t.checked;
      });
      $('#view').addEventListener('click', e => {
        const rb = e.target.closest('[data-rb]'), rx = e.target.closest('[data-rx]');
        if (rb) { draft.branches.splice(Number(rb.dataset.rb), 1); drawRows(); }
        if (rx) { draft.extras.splice(Number(rx.dataset.rx), 1); drawRows(); }
      });
      $('#addBranch').onclick = () => { draft.branches.push({ name: '' }); drawRows(); $$('[data-b]').at(-1).focus(); };
      $('#addExtra').onclick = () => { draft.extras.push({ name: '', pricePerDay: 0 }); drawRows(); $$('[data-xn]').at(-1).focus(); };
      $('#saveSettings').onclick = async () => {
        $('#sErr').textContent = '';
        if (!$('#sName').value.trim()) return void ($('#sErr').textContent = 'Şirket adı boş olamaz.');
        try {
          await api('/api/admin/settings', 'PUT', {
            company: {
              name: $('#sName').value, phone: $('#sPhone').value, email: $('#sEmail').value, whatsapp: $('#sWa').value, currency: $('#sCur').value,
              discounts: [0, 1].map(i => ({ minDays: $(`[data-dm="${i}"]`).value, percent: $(`[data-dp="${i}"]`).value })).filter(d => d.minDays && d.percent),
            },
            branches: draft.branches, extras: draft.extras,
          });
          toast('Ayarlar kaydedildi', 'ok');
          await refresh();
          $('#sbName').textContent = company.name;
        } catch (e) { $('#sErr').textContent = e.message; }
      };
      $('#pwForm').addEventListener('submit', async e => {
        e.preventDefault();
        const err = $('#pwErr'); err.textContent = '';
        if ($('#pwNew').value.length < 8) return void (err.textContent = 'Yeni şifre en az 8 karakter olmalı.');
        if ($('#pwNew').value !== $('#pwNew2').value) return void (err.textContent = 'Yeni şifreler eşleşmiyor.');
        try {
          await api('/api/admin/password', 'POST', { current: $('#pwCur').value, next: $('#pwNew').value });
          e.target.reset(); toast('Şifre değiştirildi', 'ok');
        } catch (ex) { err.textContent = ex.message; }
      });
    },
  };

  boot();
})();
