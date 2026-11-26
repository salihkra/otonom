// Fotoğrafı olmayan araçlar için renge göre araç çizimi (misafir ekranı + admin paneli ortak)
(() => {
  const SHAPES = {
    sedan: {
      body: 'M28 128C22 128 18 124 18 118V104C18 94 24 88 34 86L92 78 140 50C150 44 160 42 172 42H250C266 42 278 46 290 54L326 80 362 86C376 89 384 96 384 108V120C384 125 380 128 375 128Z',
      windows: ['M148 78 178 52C182 49 186 48 192 48H220V78Z', 'M228 78V48H250C262 48 272 51 282 58L308 78Z'],
      wheels: [98, 312], wy: 128, door: 'M224 80V122M150 82V120',
    },
    suv: {
      body: 'M26 130C20 130 16 126 16 120V88C16 78 22 72 32 71L74 68 92 34C94 30 98 28 104 28H262C272 28 280 31 286 38L320 68 364 76C378 79 386 88 386 100V122C386 127 382 130 377 130Z',
      windows: ['M100 66 110 36H168V66Z', 'M176 66V36H230V66Z', 'M238 66V36H260C268 36 273 38 278 44L300 66Z'],
      wheels: [96, 314], wy: 130, door: 'M172 70V124M234 70V124',
    },
    van: {
      body: 'M24 132C18 132 14 128 14 122V36C14 26 20 20 30 20H290C304 20 312 26 320 36L350 72 370 78C380 81 386 90 386 100V124C386 129 382 132 377 132Z',
      windows: ['M28 32H96V66H28Z', 'M104 32H178V66H104Z', 'M186 32H260V66H186Z', 'M268 32H290C294 32 297 33 300 36L328 66H268Z'],
      wheels: [88, 318], wy: 132, door: 'M182 70V126M264 70V126',
    },
  };

  function bodyType(car) {
    if (car.bodyType === 'moto' || (car.bodyType && SHAPES[car.bodyType])) return car.bodyType;
    const c = (car.category || '').toLocaleLowerCase('tr');
    if (/motor|scooter|moto/.test(c)) return 'moto';
    if (/ticari|minivan|van/.test(c) || car.seats >= 7) return 'van';
    if (/suv|elektrik|crossover|jeep/.test(c)) return 'suv';
    return 'sedan';
  }

  let seq = 0;
  // Scooter / motosiklet çizimi
  function motoSvg(color) {
    const wheel = x => `<circle cx="${x}" cy="128" r="30" fill="#16181f"/><circle cx="${x}" cy="128" r="15" fill="#8b93a5"/><circle cx="${x}" cy="128" r="5" fill="#3b4150"/>`;
    return `<svg class="car-svg" viewBox="0 0 400 170" aria-hidden="true">
      <ellipse cx="200" cy="156" rx="150" ry="7" fill="#000" opacity=".12"/>
      ${wheel(110)}${wheel(300)}
      <path d="M150 122H262C270 122 276 116 276 108V96C276 88 270 84 262 84H196L176 104H150C142 104 138 110 140 116Z" fill="${color}" stroke="rgba(0,0,0,.2)"/>
      <path d="M190 84C192 72 202 66 214 66H262C272 66 278 72 276 80L274 84Z" fill="#1f2330"/>
      <path d="M262 84 300 128" stroke="#3b4150" stroke-width="8" stroke-linecap="round"/>
      <path d="M150 104 118 44" stroke="${color}" stroke-width="16" stroke-linecap="round"/>
      <path d="M118 44 110 128" stroke="#3b4150" stroke-width="7" stroke-linecap="round"/>
      <path d="M100 36H140" stroke="#1f2330" stroke-width="8" stroke-linecap="round"/>
      <rect x="104" y="52" width="16" height="10" rx="3" fill="#fff8d6"/>
    </svg>`;
  }

  function carSvg(car) {
    const color = /^#[0-9a-f]{3,8}$/i.test(car.color || '') ? car.color : '#64748b';
    if (bodyType(car) === 'moto') return motoSvg(color);
    const s = SHAPES[bodyType(car)];
    const id = 'cg' + (++seq);
    const wheel = x => `
      <circle cx="${x}" cy="${s.wy}" r="30" fill="#0f1320" opacity=".9"/>
      <circle cx="${x}" cy="${s.wy}" r="25" fill="#16181f"/>
      <circle cx="${x}" cy="${s.wy}" r="14" fill="url(#${id}r)"/>
      <circle cx="${x}" cy="${s.wy}" r="4" fill="#5b6273"/>`;
    return `<svg class="car-svg" viewBox="0 0 400 170" aria-hidden="true">
      <defs>
        <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/>
          <stop offset="1" stop-color="#000" stop-opacity=".22"/>
        </linearGradient>
        <linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#9fb4d6"/><stop offset=".5" stop-color="#2b3650"/><stop offset="1" stop-color="#111827"/>
        </linearGradient>
        <radialGradient id="${id}r"><stop offset="0" stop-color="#eef1f6"/><stop offset="1" stop-color="#8b93a5"/></radialGradient>
      </defs>
      <ellipse cx="200" cy="${s.wy + 26}" rx="180" ry="8" fill="#000" opacity=".12"/>
      <path d="${s.body}" fill="${color}" stroke="rgba(0,0,0,.18)" stroke-width="1.2"/>
      <path d="${s.body}" fill="url(#${id}b)"/>
      ${s.windows.map(w => `<path d="${w}" fill="url(#${id}w)" opacity=".92"/>`).join('')}
      <path d="${s.door}" stroke="rgba(0,0,0,.22)" stroke-width="1.5" fill="none"/>
      <rect x="372" y="${s.wy - 34}" width="12" height="8" rx="3" fill="#fff8d6"/>
      <rect x="16" y="${s.wy - 30}" width="8" height="10" rx="2" fill="#e11d48"/>
      ${s.wheels.map(wheel).join('')}
    </svg>`;
  }

  window.CarArt = { carSvg, bodyType };
})();
