// The sky while the sky engine is on its way: the real bright stars, Moon, Sun and planets for the chosen place and time,
// facing the same way as the engine's first view, so the sky that takes over is already in place. Needs wait.js and astronomy.js.
window.skyWait = (() => {
  // the brightest stars: right ascension (h), declination (degrees), J2000, magnitude, colour (0 blue-white, 1 white, 2 yellow, 3 orange)
  const STARS = [[6.752,-16.72,-1.46,0],[6.399,-52.7,-.74,1],[14.66,-60.83,-.27,2],[14.261,19.18,-.05,3],[18.616,38.78,.03,0],[5.278,46,.08,2],[5.242,-8.2,.13,0],[7.655,5.22,.34,1],[1.629,-57.24,.46,0],[5.919,7.41,.5,3],[14.064,-60.37,.61,0],[19.846,8.87,.77,1],[12.443,-63.1,.77,0],[4.599,16.51,.86,3],[16.49,-26.43,1.0,3],[13.42,-11.16,.98,0],[7.755,28.03,1.14,2],[22.961,-29.62,1.16,1],[20.69,45.28,1.25,0],[12.795,-59.69,1.25,0],[10.139,11.97,1.35,0],[6.977,-28.97,1.5,0],[7.577,31.89,1.58,1],[17.56,-37.1,1.62,0],[12.519,-57.11,1.63,3],[5.419,6.35,1.64,0],[5.438,28.61,1.65,0],[9.22,-69.72,1.68,1],[5.604,-1.2,1.69,0],[22.137,-46.96,1.74,0],[12.9,55.96,1.77,1],[5.679,-1.94,1.77,0],[11.062,61.75,1.79,2],[3.405,49.86,1.79,1],[8.158,-47.34,1.78,0],[18.403,-34.38,1.85,0],[7.14,-26.39,1.84,1],[13.792,49.31,1.86,0],[8.375,-59.51,1.86,3],[17.622,-43,1.87,1],[5.992,44.95,1.9,1],[16.811,-69.03,1.92,3],[6.629,16.4,1.93,1],[20.427,-56.74,1.94,0],[6.378,-17.96,1.98,0],[9.46,-8.66,1.98,3],[2.53,89.26,1.98,1],[2.12,23.46,2,3],[10.333,19.84,2.08,2],[.726,-17.99,2.04,2],[18.921,-26.3,2.05,0],[14.111,-36.37,2.06,2],[1.162,35.62,2.06,3],[.14,29.09,2.06,0],[5.796,-9.67,2.09,0],[14.845,74.16,2.08,3],[17.582,12.56,2.07,1],[22.711,-46.88,2.1,3],[3.136,40.96,2.12,0],[11.818,14.57,2.13,1],[12.692,-48.96,2.17,1],[8.06,-40,2.25,0],[.675,56.54,2.23,2],[17.943,51.49,2.23,3],[5.533,-.3,2.23,0],[20.37,40.26,2.2,1],[15.578,26.71,2.23,1],[2.065,42.33,2.26,2],[13.399,54.93,2.27,1],[.153,59.15,2.27,1],[16.836,-34.29,2.29,2],[16.005,-22.62,2.32,0],[14.699,-47.39,2.3,0],[11.031,56.38,2.37,1],[.438,-42.31,2.38,2],[21.736,9.88,2.39,3],[17.708,-39.03,2.41,0],[23.063,28.08,2.42,3],[11.897,53.69,2.44,1],[7.402,-29.3,2.45,0],[21.31,62.59,2.51,1],[23.079,15.21,2.49,0],[17.173,-15.72,2.43,1],[10.127,-10,2.98,2],[16.091,-19.81,2.62,0],[5.995,37.21,2.62,1],[4.95,33.17,2.69,3],[5.588,-5.91,2.77,0],[5.131,-5.09,2.79,1],[.22,15.18,2.83,0],[3.791,24.1,2.87,0],[6.383,22.51,2.87,3],[7.453,8.29,2.9,0],[6.732,25.13,3,2],[5.627,21.14,3,0],[4.83,6.96,3.19,1],[5.585,9.93,3.3,0],[4.477,15.87,3.4,1],[4.477,19.18,3.53,2],[3.819,24.05,3.63,0],[4.33,15.63,3.65,2],[3.77,24.11,3.7,0],[3.763,24.37,3.87,0]];
  const HUE = ['190,212,255', '236,241,255', '255,232,190', '255,196,144'], D = Math.PI / 180, { track, show, clamp } = window.WAIT;
  const PLANETS = [['Venus', '255,250,230', 2.9], ['Jupiter', '255,238,208', 2.5], ['Mars', '255,150,104', 2], ['Saturn', '250,222,160', 1.8], ['Mercury', '235,222,205', 1.5]];
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), css = (c) => `rgb(${c.join()})`;
  const w = track({ page: .12, engine: .1, wasm: .58, stars: .2 }); let end = null;
  // lat, lon, date: the place and the moment to show; fov: how wide the engine's first view is, in degrees
  function start(canvas, { lat, lon, date, fov }) {
    const A = window.Astronomy, obs = new A.Observer(lat, lon, 0), lst = (A.SiderealTime(date) * 15 + lon) * D, la = lat * D;
    const altaz = (ra, de) => { const h = lst - ra * 15 * D, d = de * D, s = Math.sin(d) * Math.sin(la) + Math.cos(d) * Math.cos(la) * Math.cos(h);
      return [Math.asin(s), Math.atan2(-Math.sin(h) * Math.cos(d), Math.sin(d) * Math.cos(la) - Math.cos(d) * Math.sin(la) * Math.cos(h))]; };
    const body = (n) => { const e = A.Equator(n, date, obs, true, true), h = A.Horizon(date, obs, e.ra, e.dec, 'normal'); return [h.altitude * D, h.azimuth * D]; };
    const stars = STARS.map(([ra, de, m, c]) => ({ m, c, at: altaz(ra, de) })).filter((s) => s.at[0] > 0), sun = body('Sun'), moon = body('Moon');
    const planets = PLANETS.map(([n, c, r]) => ({ c, r, at: body(n), m: A.Illumination(n, date).mag })), lit = A.Illumination('Moon', date);
    // Which way to face: the page's own rule (introTarget in sky/index.html). The brightest planet that is up and not beside the Sun, else the Moon.
    const free = (b) => b.at[0] > 8 * D && Math.acos(Math.min(1, Math.sin(b.at[0]) * Math.sin(sun[0]) + Math.cos(b.at[0]) * Math.cos(sun[0]) * Math.cos(b.at[1] - sun[1]))) > 12 * D;
    const up = planets.filter(free).sort((a, b) => a.m - b.m)[0] || [{ at: moon }].filter(free)[0];
    const yaw = up ? up.at[1] : Math.PI, pitch = 24 * D, cp = Math.cos(pitch), sp = Math.sin(pitch), day = clamp((sun[0] / D + 8) / 14), dark = clamp((-sun[0] / D - 3) / 9);
    end = show(canvas, w, (g, W, H, p, t) => {
      const k = Math.min(W, H) / 4 / Math.tan(fov * D / 4); // the engine's projection (stereographic; fov is across the shorter side)
      const at = ([a, z]) => { const d = z - yaw, ca = Math.cos(a), x = ca * Math.sin(d), f = sp * Math.sin(a) + cp * ca * Math.cos(d), y = cp * Math.sin(a) - sp * ca * Math.cos(d); return f < -.6 ? null : [W / 2 + 2 * k * x / (1 + f), H / 2 - 2 * k * y / (1 + f)]; };
      const light = day * clamp(p * 1.15), bg = g.createLinearGradient(0, 0, 0, at([0, yaw])[1]);
      bg.addColorStop(0, css(mix([4, 7, 16], [42, 98, 172], light))); bg.addColorStop(1, css(mix([20, 28, 46], [150, 190, 226], light)));
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      const dot = (q, r, c, a) => { if (!q || a <= 0) return; const s = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r * 3.2); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(.24, `rgba(${c},${a * .9})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.beginPath(); g.arc(q[0], q[1], r * 3.2, 0, 7); g.fill(); };
      stars.forEach((s, i) => { const from = (s.m + 1.5) / 5.5 * .82; dot(at(s.at), Math.max(.7, 2.7 - s.m * .5), HUE[s.c], clamp((p - from) / .1 + .1) * dark * Math.min(1, 1.25 - s.m * .15) * (t ? .9 + .1 * Math.sin(t * (2 + i % 5) + i) : 1)); });
      for (const b of planets) if (b.at[0] > 0) dot(at(b.at), b.r, b.c, clamp(p * 5) * (b.m < -3 ? Math.max(dark, .4) : dark));
      if (sun[0] > -.01) { const q = at(sun); if (q) { dot(q, 34, '255,240,200', .55 * clamp(p * 3)); dot(q, 7, '255,252,240', clamp(p * 3)); } }
      if (moon[0] > 0) { // its lit side faces the Sun
        const q = at(moon), s = at([sun[0], sun[1]]) || [W / 2, H * 2];
        if (q) { const f = lit.phase_fraction, R = 7, a = clamp(p * 4); g.save(); g.globalAlpha = a; g.translate(q[0], q[1]); g.rotate(Math.atan2(s[1] - q[1], s[0] - q[0]));
          g.fillStyle = '#f6f1df'; g.beginPath(); g.arc(0, 0, R, -Math.PI / 2, Math.PI / 2); g.ellipse(0, 0, Math.abs(1 - 2 * f) * R, R, 0, Math.PI / 2, -Math.PI / 2, f < .5); g.fill(); g.restore(); if (f > .3) dot(q, 9, '240,236,215', .28 * a * f); } }
      g.fillStyle = css(mix([13, 14, 17], [56, 59, 64], light)); g.beginPath(); // the ground
      for (let i = -24; i <= 24; i++) { const q = at([0, yaw + i * 4.5 * D]); if (q) g.lineTo(q[0], q[1]); }
      g.lineTo(W * 3, H * 3); g.lineTo(-W * 2, H * 3); g.fill();
    });
  }
  return Object.assign(w, { start, stop() { end && end(); } });
})();
