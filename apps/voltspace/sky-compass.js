/* Shared W3C DeviceOrientation -> Sky/Orbital compass controller for /sky/ and /earth-satellites/. */

const D2R = Math.PI / 180;
const wrapPi = (a) => {
  a = ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  return a;
};

/** Compute unit ENU look vector [east, north, up] of device back camera (-Z_dev). */
export function deviceLookVector(alphaDeg, betaDeg, gammaDeg) {
  const a = (alphaDeg || 0) * D2R;
  const b = (betaDeg || 0) * D2R;
  const g = (gammaDeg || 0) * D2R;
  const ca = Math.cos(a), sa = Math.sin(a);
  const cb = Math.cos(b), sb = Math.sin(b);
  const cg = Math.cos(g), sg = Math.sin(g);
  const east = -sg * ca - sb * cg * sa;
  const north = -sg * sa + sb * cg * ca;
  const up = -cb * cg;
  const len = Math.hypot(east, north, up) || 1;
  return [east / len, north / len, up / len];
}

export function vectorToAzAlt(v) {
  const az = Math.atan2(v[0], v[1]); // 0 = North, +pi/2 = East, pi = South
  const alt = Math.asin(Math.max(-1, Math.min(1, v[2])));
  return { az, alt };
}

/** Button icon: a phone with turning arrows; with a slash where the device has no motion sensor. */
export function rotateIcon(noSensor = false) {
  return '<svg class="rot-ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<rect x="8.5" y="4.5" width="7" height="15" rx="1.6"/><path d="M5 8 A8 8 0 0 0 5 16"/><path d="M19 16 A8 8 0 0 0 19 8"/>'
    + (noSensor ? '<path d="M3.5 3.5l17 17"/>' : '<path d="M3.4 14.6 5 16l1.7-1.3"/><path d="M20.6 9.4 19 8l-1.7 1.3"/>')
    + '</svg>';
}

/** Draw the motion-view button: on (gold), off, or no sensor (grey with a slash). Phones show the icon only. */
export function paintRotateButton(btn, { active, reason }) {
  const none = !active && (reason === 'no-sensor' || reason === 'unsupported');
  const label = active ? 'ঘুরিয়ে দেখা চালু' : none ? 'সেন্সর নেই' : 'ঘুরিয়ে দেখুন';
  btn.innerHTML = rotateIcon(none) + '<span class="lbl">' + label + '</span>';
  btn.classList.toggle('active', active);
  btn.classList.toggle('nosensor', none);
  btn.setAttribute('aria-pressed', String(active));
  btn.setAttribute('aria-label', label);
}

/** A phone or tablet (touch screen as the main pointer), where phone mode starts by itself. */
export function isPhone() {
  try { return matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0; } catch { return false; }
}

const NO_SENSOR = 'এই ডিভাইসে সক্রিয় কম্পাস/জাইরোস্কোপ সেন্সর মেলেনি (স্মার্টফোনে চেষ্টা করুন)।';
const OFF_KEY = 'voltspace-phone-mode-off'; // set when the visitor switches phone mode off with the button
const userTurnedOff = () => { try { return localStorage.getItem(OFF_KEY) === '1'; } catch { return false; } };
const rememberOff = (off) => { try { off ? localStorage.setItem(OFF_KEY, '1') : localStorage.removeItem(OFF_KEY); } catch { /* private mode */ } };

export function createCompassController({ onSample, onStateChange }) {
  let active = false;
  let quiet = false; // started automatically: failures stay silent instead of showing a message
  let hasAbsListener = false;
  let receivedData = false;
  let fallbackTimer = 0;
  let alphaOffset = null;
  let smoothV = null;

  const stop = (reason = 'user') => {
    if (!active) return;
    if (reason === 'user') rememberOff(true);
    active = false;
    clearTimeout(fallbackTimer);
    window.removeEventListener('deviceorientationabsolute', onAbs);
    window.removeEventListener('deviceorientation', onRel);
    alphaOffset = null;
    smoothV = null;
    onStateChange?.({ active: false, reason });
  };

  const handleEvent = (e, isAbs) => {
    if (!active) return;
    if (e.alpha == null && e.beta == null && e.gamma == null) return;
    receivedData = true;

    let alphaDeg = e.alpha ?? 0;
    const betaDeg = e.beta ?? 90;
    const gammaDeg = e.gamma ?? 0;

    // On iOS Safari, e.alpha is relative to startup while webkitCompassHeading gives magnetic/true North clockwise.
    if (!isAbs && !e.absolute && typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
      const rawV = deviceLookVector(alphaDeg, betaDeg, gammaDeg);
      if (Math.hypot(rawV[0], rawV[1]) > 0.35) {
        const rawAz = Math.atan2(rawV[0], rawV[1]);
        const targetOff = wrapPi(rawAz - e.webkitCompassHeading * D2R);
        alphaOffset = alphaOffset === null ? targetOff : wrapPi(alphaOffset + 0.15 * wrapPi(targetOff - alphaOffset));
      }
      if (alphaOffset !== null) alphaDeg += alphaOffset / D2R;
    }

    const v = deviceLookVector(alphaDeg, betaDeg, gammaDeg);
    if (!smoothV) smoothV = v;
    else {
      const k = 0.28;
      smoothV = [
        smoothV[0] + (v[0] - smoothV[0]) * k,
        smoothV[1] + (v[1] - smoothV[1]) * k,
        smoothV[2] + (v[2] - smoothV[2]) * k,
      ];
      const len = Math.hypot(smoothV[0], smoothV[1], smoothV[2]) || 1;
      smoothV[0] /= len; smoothV[1] /= len; smoothV[2] /= len;
    }

    onSample(vectorToAzAlt(smoothV));
  };

  const onAbs = (e) => {
    hasAbsListener = true;
    handleEvent(e, true);
  };
  const onRel = (e) => {
    if (hasAbsListener && !e.webkitCompassHeading) return;
    handleEvent(e, Boolean(e.absolute));
  };

  const say = (state) => onStateChange?.(quiet ? { active: state.active, reason: state.reason } : state);

  /** auto: started by the page, not by the button, so problems are not announced. */
  const toggle = async ({ auto = false } = {}) => {
    if (active) {
      stop('user');
      return;
    }
    quiet = auto;
    if (!auto) rememberOff(false);
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      say({ active: false, reason: 'unsupported', message: 'এই ব্রাউজারে কম্পাস/জাইরোস্কোপ সেন্সর সমর্থিত নয়।' });
      return;
    }
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') {
          say({ active: false, reason: 'denied', message: 'ঘুরিয়ে দেখতে ফোনের মোশন/কম্পাস অনুমতি দিন।' });
          return;
        }
      } catch {
        say({ active: false, reason: 'denied', message: 'কম্পাস অনুমতি নেওয়া যায়নি (HTTPS প্রয়োজন)।' });
        return;
      }
    }

    active = true;
    receivedData = false;
    hasAbsListener = false;
    alphaOffset = null;
    smoothV = null;
    if ('ondeviceorientationabsolute' in window) window.addEventListener('deviceorientationabsolute', onAbs);
    window.addEventListener('deviceorientation', onRel);
    onStateChange?.({ active: true });

    clearTimeout(fallbackTimer);
    fallbackTimer = setTimeout(() => {
      if (active && !receivedData) {
        stop('no-sensor');
        say({ active: false, reason: 'no-sensor', message: NO_SENSOR });
      }
    }, 1500);
  };

  /** On phones, start by itself. Android allows it right away; iPhone/iPad refuse motion sensors until the visitor
   *  touches the screen, so there it starts at the first tap. Not if the visitor switched it off with the button before.
   *  Computers are left alone: there only a press of the button tries the sensor, and says so when there is none. */
  const autoStart = async () => {
    if (!isPhone() || userTurnedOff()) return;
    let refused = false;
    const watch = onStateChange;
    onStateChange = (st) => { if (st.reason === 'denied') refused = true; watch?.(st); };
    await toggle({ auto: true });
    onStateChange = watch;
    if (active || !refused) return;
    const first = (e) => {
      document.removeEventListener('pointerup', first, true); // only the very first tap: a later one may be a drag that just switched it off
      if (e.target.closest?.('#compassBtn,#turnOn')) return; // these buttons handle themselves
      if (!active && !userTurnedOff()) toggle({ auto: true });
    };
    document.addEventListener('pointerup', first, true);
  };

  return { toggle, stop, autoStart, isActive: () => active };
}
