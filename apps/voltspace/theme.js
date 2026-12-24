/* Volt Space: automatic solar day/night theme detection with persistent manual toggle. */
(() => {
  'use strict';
  const KEY = 'vs-theme';

  const coords = () => {
    try {
      const p = JSON.parse(localStorage.getItem('lite-place') || 'null');
      if (p && Number.isFinite(p.lat) && Number.isFinite(p.lon)) return [p.lat, p.lon];
    } catch { /* ignore */ }
    // Default Dhaka latitude & timezone-derived meridian when no manual place is saved
    const tzLon = -new Date().getTimezoneOffset() / 4;
    return [23.81, Number.isFinite(tzLon) ? tzLon : 90.41];
  };

  const sunIsUp = () => {
    const [lat, lon] = coords();
    const now = new Date(), rad = Math.PI / 180;
    const d = now.getTime() / 86400000 - 10957.5;
    const g = (357.529 + 0.98560028 * d) * rad;
    const q = 280.459 + 0.98564736 * d;
    const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad;
    const e = (23.439 - 0.00000036 * d) * rad;
    const dec = Math.asin(Math.sin(e) * Math.sin(L));
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad;
    let eq = (((q % 360) + 360) % 360) - (((ra % 360) + 360) % 360);
    if (eq > 180) eq -= 360; else if (eq < -180) eq += 360;
    const utH = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
    const ha = ((utH - 12) * 15 + lon + eq) * rad;
    const latR = lat * rad;
    const sinAlt = Math.sin(latR) * Math.sin(dec) + Math.cos(latR) * Math.cos(dec) * Math.cos(ha);
    return Math.asin(Math.max(-1, Math.min(1, sinAlt))) > -0.833 * rad;
  };

  const saved = () => {
    try {
      const v = localStorage.getItem(KEY);
      return v === 'day' || v === 'night' ? v : 'auto';
    } catch { return 'auto'; }
  };

  const autoMode = () => (sunIsUp() ? 'day' : 'night');

  const apply = () => {
    const pref = saved(), mode = pref === 'auto' ? autoMode() : pref;
    const isDay = mode === 'day';
    const root = document.documentElement;
    if (isDay) root.setAttribute('data-theme', 'day');
    else root.removeAttribute('data-theme');
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', isDay ? '#f2f5fb' : '#05070f');
    const btn = document.getElementById('themeBtn');
    if (btn) {
      btn.textContent = pref === 'auto' ? (isDay ? '☀️ অটো' : '🌙 অটো') : (isDay ? '☀️ দিন' : '🌙 রাত');
      btn.setAttribute('aria-pressed', String(isDay));
      btn.title = pref === 'auto'
        ? 'সূর্যের অবস্থান অনুযায়ী স্বয়ংক্রিয় মোড (বদলাতে ক্লিক করুন)'
        : 'অটো মোডে ফিরতে ক্লিক করুন';
    }
  };

  apply();

  const mountBtn = () => {
    const nav = document.querySelector('.site-nav');
    if (!nav || document.getElementById('themeBtn')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'themeBtn';
    b.className = 'theme-btn';
    b.setAttribute('aria-label', 'দিন বা রাতের থিম বদলান');
    b.addEventListener('click', () => {
      const pref = saved(), auto = autoMode();
      let nextPref;
      if (pref === 'auto') {
        nextPref = auto === 'day' ? 'night' : 'day';
      } else {
        const opp = pref === 'day' ? 'night' : 'day';
        nextPref = opp === auto ? 'auto' : opp;
      }
      try {
        if (nextPref === 'auto') localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, nextPref);
      } catch { /* ignore */ }
      apply();
    });
    nav.appendChild(b);
    apply();
    setInterval(() => { if (saved() === 'auto') apply(); }, 60000);
  };

  // Phones: one ☰ button opens and closes the site links (the header stays one line).
  const mountMenu = () => {
    const head = document.querySelector('.site-head'), nav = head && head.querySelector('.site-nav');
    if (!nav || head.querySelector('.nav-toggle')) return;
    if (!nav.id) nav.id = 'siteNav';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'nav-toggle';
    b.setAttribute('aria-controls', nav.id);
    const set = (open) => {
      head.classList.toggle('nav-open', open);
      b.setAttribute('aria-expanded', String(open));
      b.setAttribute('aria-label', open ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন');
      b.textContent = open ? '✕' : '☰';
    };
    set(false);
    b.addEventListener('click', () => set(!head.classList.contains('nav-open')));
    document.addEventListener('pointerdown', (e) => { if (head.classList.contains('nav-open') && !head.contains(e.target)) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && head.classList.contains('nav-open')) { set(false); b.focus(); } });
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    nav.parentNode.insertBefore(b, nav);

    // Home: first link in the menu, and on phones a 🏠 button beside ☰. The home page itself has neither.
    const atHome = location.pathname === '/' || location.pathname === '/index.html';
    if (!atHome && !nav.querySelector('a.home-link')) {
      const a = document.createElement('a');
      a.href = '/';
      a.className = 'home-link';
      a.textContent = '🏠 হোম';
      nav.insertBefore(a, nav.firstChild);
    }
    if (!atHome && !head.querySelector('.home-ic')) {
      const h = document.createElement('a');
      h.href = '/';
      h.className = 'home-ic';
      h.setAttribute('aria-label', 'হোম');
      h.title = 'হোম';
      h.textContent = '🏠';
      head.querySelector('.wrap').insertBefore(h, b);
    }
  };

  const mount = () => { mountBtn(); mountMenu(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
