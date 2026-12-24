// What a page shows while its big files are on the way. Every movement follows what has really arrived; nothing here is a timer.
window.WAIT = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v) => Math.min(1, Math.max(0, v));
  // parts: { name: its share of the wait }. set(name, 0..1) as it arrives; p: how much of everything is here.
  function track(parts) {
    const got = {}, all = Object.values(parts).reduce((a, b) => a + b, 0);
    const w = {
      set(k, v = 1) { got[k] = Math.max(got[k] || 0, clamp(v)); },
      get p() { return Object.keys(parts).reduce((a, k) => a + parts[k] * (got[k] || 0), 0) / all; },
      // The same answer, counted while it streams in. bytes: its full size, for files the server sends compressed.
      count(k, r, bytes) {
        const size = bytes || (!r.headers.get('content-encoding') && +r.headers.get('content-length')) || 0;
        if (!r.ok || !r.body || !size || !window.TransformStream) return r;
        let n = 0;
        return new Response(r.body.pipeThrough(new TransformStream({
          transform(b, c) { n += b.byteLength; w.set(k, n / size); c.enqueue(b); }, flush() { w.set(k); },
        })), { status: r.status, headers: r.headers });
      },
      // Downloads a picture, counted, and gives an address to load it from. If that fails, the picture's own address: the page then handles it.
      async file(k, url) {
        try {
          const r = await fetch(url); if (!r.ok) throw 0;
          const u = URL.createObjectURL(await w.count(k, r).blob()); w.set(k);
          setTimeout(() => URL.revokeObjectURL(u), 60e3); return u;
        } catch { return url; }
      },
    };
    return w;
  }
  // Calls draw(g, width, height, p, seconds) on a canvas until it leaves the page. p glides to the true value, so a step does not jump.
  function show(canvas, w, draw) {
    const g = canvas.getContext('2d'), t0 = performance.now(); let p = 0, last = t0, end = false;
    const frame = (now) => {
      if (end || !canvas.isConnected) return;
      const W = canvas.clientWidth, H = canvas.clientHeight, k = Math.min(devicePixelRatio || 1, 2), a = Math.round(W * k), b = Math.round(H * k);
      if (a && b) {
        if (canvas.width !== a || canvas.height !== b) { canvas.width = a; canvas.height = b; }
        p += (w.p - p) * (1 - Math.exp(-Math.max(0, now - last) / 220)); last = now;
        g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); draw(g, W, H, p, still ? 0 : (now - t0) / 1000);
      }
      requestAnimationFrame(frame);
    };
    frame(t0);
    return () => { end = true; };
  }
  // An article's 3D planet: sunrise crosses the photo as the 3D one arrives. disc: where the planet is in the photo, [x, y, radius]
  // in parts of its width; without it (the Sun, a drawing) only a thin line fills up.
  function planet(box, word, disc, parts) {
    const w = track(parts || { lib: 1, pic: 1 }), photo = box.querySelector('img'), c = document.createElement('canvas'), say = document.createElement('div');
    c.setAttribute('aria-hidden', 'true'); c.style.cssText = 'pointer-events:none;transition:opacity .5s';
    say.setAttribute('role', 'status'); say.textContent = word;
    say.style.cssText = 'position:absolute;left:0;right:0;bottom:5%;text-align:center;color:#eef1fa;font-size:15px;text-shadow:0 0 6px #000,0 1px 10px #000;pointer-events:none;transition:opacity .4s';
    box.append(c, say);
    const stop = show(c, w, (g, W, H, p) => {
      if (disc && photo && photo.naturalWidth) {
        const iw = photo.naturalWidth, ih = photo.naturalHeight, s = Math.max(W / iw, H / ih) * iw; // the photo covers the box
        const x = W / 2 + (disc[0] - .5) * s, y = H / 2 + (disc[1] - .5 * ih / iw) * s, R = disc[2] * s * 1.035 + 2, edge = -Math.cos((.26 + .74 * p) * Math.PI);
        for (let i = 0; i < 26; i++) { // where night begins, softly
          const e = Math.max(-1, Math.min(1, edge + (i - 13) * .016 * (1 - p)));
          g.fillStyle = 'rgba(2,3,8,.17)'; g.beginPath(); g.arc(x, y, R, -Math.PI / 2, Math.PI / 2); g.ellipse(x, y, Math.abs(e) * R, R, 0, Math.PI / 2, -Math.PI / 2, e > 0); g.fill();
        }
      } else {
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, H * .8, W, H * .2);
        g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(W * .3, H * .965, W * .4, 2); g.fillStyle = '#f2c66d'; g.fillRect(W * .3, H * .965, W * .4 * p, 2);
      }
    });
    const off = () => { stop(); c.remove(); say.remove(); };
    // done: the 3D picture is in the box; the photo fades from in front of it. fail: the photo stays, as it was.
    return Object.assign(w, { fail: off, done() {
      off(); if (!photo || still) return;
      photo.style.cssText = 'pointer-events:none;transition:opacity .6s'; photo.alt = ''; box.append(photo);
      requestAnimationFrame(() => requestAnimationFrame(() => { photo.style.opacity = 0; })); setTimeout(() => photo.remove(), 900);
    } });
  }
  return { track, show, planet, still, clamp };
})();
