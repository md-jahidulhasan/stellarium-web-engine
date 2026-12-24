/* Volt Space: sky helpers shared by the home page, /sky-info/ and /sky/lite/. Needs Astronomy Engine (window.Astronomy) loaded first. */
(() => {
  'use strict';
  const A = window.Astronomy;
  const TZ = 'Asia/Dhaka', OFFSET_MS = 6 * 3600 * 1000;

  const CITIES = [
    ['dhaka', 'ঢাকা', 23.8103, 90.4125], ['coxsbazar', 'কক্সবাজার', 21.443, 91.974], ['kishoreganj', 'কিশোরগঞ্জ', 24.445, 90.777],
    ['kurigram', 'কুড়িগ্রাম', 25.805, 89.636], ['cumilla', 'কুমিল্লা', 23.468, 91.179], ['kushtia', 'কুষ্টিয়া', 23.901, 89.12],
    ['khagrachhari', 'খাগড়াছড়ি', 23.119, 91.985], ['khulna', 'খুলনা', 22.816, 89.569], ['gaibandha', 'গাইবান্ধা', 25.329, 89.528],
    ['gazipur', 'গাজীপুর', 24.002, 90.426], ['gopalganj', 'গোপালগঞ্জ', 23.005, 89.827], ['chattogram', 'চট্টগ্রাম', 22.335, 91.834],
    ['chandpur', 'চাঁদপুর', 23.233, 90.671], ['chapainababganj', 'চাঁপাইনবাবগঞ্জ', 24.597, 88.278], ['chuadanga', 'চুয়াডাঙ্গা', 23.64, 88.842],
    ['joypurhat', 'জয়পুরহাট', 25.096, 89.04], ['jamalpur', 'জামালপুর', 24.938, 89.938], ['jhalokati', 'ঝালকাঠি', 22.642, 90.2],
    ['jhenaidah', 'ঝিনাইদহ', 23.545, 89.154], ['tangail', 'টাঙ্গাইল', 24.264, 89.918], ['thakurgaon', 'ঠাকুরগাঁও', 26.034, 88.462],
    ['dinajpur', 'দিনাজপুর', 25.622, 88.635], ['naogaon', 'নওগাঁ', 24.833, 88.925], ['narail', 'নড়াইল', 23.173, 89.513],
    ['narsingdi', 'নরসিংদী', 23.932, 90.715], ['natore', 'নাটোর', 24.421, 89.0], ['narayanganj', 'নারায়ণগঞ্জ', 23.634, 90.496],
    ['nilphamari', 'নীলফামারী', 25.932, 88.856], ['netrakona', 'নেত্রকোণা', 24.871, 90.728], ['noakhali', 'নোয়াখালী', 22.87, 91.099],
    ['panchagarh', 'পঞ্চগড়', 26.341, 88.554], ['patuakhali', 'পটুয়াখালী', 22.36, 90.33], ['pabna', 'পাবনা', 23.999, 89.234],
    ['pirojpur', 'পিরোজপুর', 22.578, 89.998], ['faridpur', 'ফরিদপুর', 23.607, 89.843], ['feni', 'ফেনী', 23.023, 91.384],
    ['bogura', 'বগুড়া', 24.847, 89.378], ['barguna', 'বরগুনা', 22.159, 90.126], ['barishal', 'বরিশাল', 22.7, 90.373],
    ['bagerhat', 'বাগেরহাট', 22.652, 89.786], ['bandarban', 'বান্দরবান', 22.195, 92.218], ['brahmanbaria', 'ব্রাহ্মণবাড়িয়া', 23.957, 91.112],
    ['bhola', 'ভোলা', 22.686, 90.648], ['mymensingh', 'ময়মনসিংহ', 24.747, 90.407], ['magura', 'মাগুরা', 23.487, 89.42],
    ['madaripur', 'মাদারীপুর', 23.164, 90.19], ['manikganj', 'মানিকগঞ্জ', 23.86, 90.002], ['munshiganj', 'মুন্সিগঞ্জ', 23.544, 90.535],
    ['meherpur', 'মেহেরপুর', 23.762, 88.632], ['moulvibazar', 'মৌলভীবাজার', 24.483, 91.777], ['jashore', 'যশোর', 23.166, 89.208],
    ['rangpur', 'রংপুর', 25.756, 89.244], ['rangamati', 'রাঙ্গামাটি', 22.656, 92.175], ['rajbari', 'রাজবাড়ী', 23.757, 89.644],
    ['rajshahi', 'রাজশাহী', 24.372, 88.563], ['lakshmipur', 'লক্ষ্মীপুর', 22.942, 90.841], ['lalmonirhat', 'লালমনিরহাট', 25.917, 89.453],
    ['shariatpur', 'শরীয়তপুর', 23.206, 90.348], ['sherpur', 'শেরপুর', 25.02, 90.015], ['satkhira', 'সাতক্ষীরা', 22.718, 89.069],
    ['sirajganj', 'সিরাজগঞ্জ', 24.453, 89.701], ['sylhet', 'সিলেট', 24.89, 91.87], ['sunamganj', 'সুনামগঞ্জ', 25.066, 91.395],
    ['habiganj', 'হবিগঞ্জ', 24.375, 91.416],
  ];
  const PLANETS = [['Mercury', 'বুধ'], ['Venus', 'শুক্র'], ['Mars', 'মঙ্গল'], ['Jupiter', 'বৃহস্পতি'], ['Saturn', 'শনি']];
  const DIRS = ['উত্তর', 'উত্তর-পূর্ব', 'পূর্ব', 'দক্ষিণ-পূর্ব', 'দক্ষিণ', 'দক্ষিণ-পশ্চিম', 'পশ্চিম', 'উত্তর-পশ্চিম'];

  const fDay = new Intl.DateTimeFormat('bn-BD', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fShort = new Intl.DateTimeFormat('bn-BD', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
  const fDM = new Intl.DateTimeFormat('bn-BD', { timeZone: TZ, day: 'numeric', month: 'long' });
  const n = (x, d = 0) => Number(x).toLocaleString('bn-BD', { minimumFractionDigits: d, maximumFractionDigits: d });

  // Bangla time of day instead of AM/PM: "ভোর ৫:০৫", "রাত ১১:৫০".
  // Pass a time zone for a place outside Bangladesh (the lite map's "my location"); undefined = the device's own.
  const fHMs = {};
  const fHM = (tz) => (fHMs[tz] ??= new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
  const t = (d, tz = TZ) => {
    if (!d) return '—';
    const [h, m] = fHM(tz).format(d).split(':').map(Number);
    const part = h >= 4 && h < 6 ? 'ভোর' : h >= 6 && h < 12 ? 'সকাল' : h >= 12 && h < 15 ? 'দুপুর'
      : h >= 15 && h < 17 ? 'বিকাল' : h >= 17 && h < 19 ? 'সন্ধ্যা' : 'রাত';
    return `${part} ${n(h % 12 || 12)}:${n(m).padStart(2, '০')}`;
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const dir = (az) => DIRS[Math.round(((az % 360) + 360) % 360 / 45) % 8];
  // Bangla possessive: a name ending in a vowel sign takes "র" (ঢাকার), otherwise "ের" (সিলেটের).
  const poss = (name) => /[ািীুূেৈোৌ]$/.test(name) ? `${name}র` : `${name}ের`;

  const todayStr = () => new Date(Date.now() + OFFSET_MS).toISOString().slice(0, 10);
  /** Midnight in Bangladesh for a YYYY-MM-DD date, as a JS Date (UTC instant). */
  const midnight = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d) - OFFSET_MS); };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  const city = (id) => CITIES.find((c) => c[0] === id) || CITIES[0];

  function horizon(body, time, obs) {
    const eq = A.Equator(body, time, obs, true, true);
    return A.Horizon(time, obs, eq.ra, eq.dec, 'normal');
  }
  function riseSet(body, obs, from) {
    const rise = A.SearchRiseSet(body, obs, +1, from, 1);
    const set = A.SearchRiseSet(body, obs, -1, from, 1);
    return { rise: rise && rise.date, set: set && set.date };
  }

  /** Tonight runs from this day's sunset to the next sunrise. */
  function night(obs, day) {
    const sun = riseSet('Sun', obs, day);
    const night0 = sun.set || new Date(day.getTime() + 18 * 3600e3);
    const nextRise = A.SearchRiseSet('Sun', obs, +1, night0, 1);
    return { sun, night0, night1: nextRise ? nextRise.date : new Date(night0.getTime() + 12 * 3600e3) };
  }

  /** Each planet tonight, scanned every 10 minutes: visible when the Sun is 8° below and the planet 8° above the horizon. */
  function planetsTonight(obs, night0, night1, noon) {
    return PLANETS.map(([body, bn]) => {
      let first = null, last = null, best = null;
      for (let ms = night0.getTime(); ms <= night1.getTime(); ms += 10 * 60e3) {
        const at = new Date(ms);
        if (horizon('Sun', at, obs).altitude > -8) continue;
        const h = horizon(body, at, obs);
        if (h.altitude < 8) continue;
        first ??= at; last = at;
        if (!best || h.altitude > best.alt) best = { at, alt: h.altitude, az: h.azimuth };
      }
      return { body, bn, first, last, best, mag: A.Illumination(body, best ? best.at : noon).mag };
    });
  }

  /** The Moon's lit part as seen from the northern tropics: waxing lit on the right. */
  function moonSvg(phaseDeg, fraction, size = 96, cls = '') {
    const r = 44, waxing = phaseDeg < 180;
    const k = 1 - 2 * fraction; // terminator ellipse: +1 new … -1 full
    const rx = Math.abs(k) * r;
    const sweepOuter = waxing ? 1 : 0;
    const sweepInner = (k > 0) === waxing ? 0 : 1;
    const d = `M48 ${48 - r} A${r} ${r} 0 0 ${sweepOuter} 48 ${48 + r} A${rx} ${r} 0 0 ${sweepInner} 48 ${48 - r}Z`;
    return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 96 96" role="img" aria-label="চাঁদের আলোকিত অংশ ${n(fraction * 100)}%">
      <defs><radialGradient id="mlit" cx="40%" cy="38%" r="70%"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#d9d3c2"/></radialGradient></defs>
      <circle cx="48" cy="48" r="${r}" fill="#161d36"/><path d="${d}" fill="url(#mlit)"/></svg>`;
  }

  function phaseName(deg) {
    if (deg < 10 || deg >= 350) return 'অমাবস্যার কাছাকাছি';
    if (deg < 80) return 'শুক্লপক্ষের বাঁকা চাঁদ';
    if (deg < 100) return 'প্রথম অর্ধচন্দ্র';
    if (deg < 170) return 'শুক্লপক্ষের কুঁজো চাঁদ';
    if (deg < 190) return 'পূর্ণিমার কাছাকাছি';
    if (deg < 260) return 'কৃষ্ণপক্ষের কুঁজো চাঁদ';
    if (deg < 280) return 'শেষ অর্ধচন্দ্র';
    return 'কৃষ্ণপক্ষের বাঁকা চাঁদ';
  }

  window.VS = { A, TZ, OFFSET_MS, CITIES, PLANETS, fDay, fShort, fDM, n, t, esc, dir, poss, todayStr, midnight, store, city,
    horizon, riseSet, night, planetsTonight, moonSvg, phaseName };
})();
