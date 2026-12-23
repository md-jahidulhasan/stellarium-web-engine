// The haor, one of the views in the sky settings (the first is sky-scene.js): drawn by us (tools/scenery/haor.html), laid over the lower half of the sky.
// Its light follows the real Sun and Moon, and its water mirrors the sky the engine has just drawn.
const D2R = Math.PI / 180;
const VS = `#version 300 es
in vec2 p; out vec2 s; void main(){ s = p; gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
in vec2 s; out vec4 o;
uniform sampler2D uScene, uSky;
uniform mat3 uM;            // observed (north, east, up) to view
uniform vec2 uK;            // half width and half height of the view on the projection plane
uniform vec3 uSun, uMoon;   // directions, observed frame
uniform vec3 uAmb, uSunCol, uSkyLow, uSkyHigh, uDeep;
uniform float uT, uMoonUp, uNight, uMist, uFade, uDusk;
const float R2D = 57.29578;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
uniform sampler2D uNoise; // random numbers made once: each dot holds its own and its three neighbours', so a step of noise costs one look-up, light for a phone
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec4 c = texelFetch(uNoise, ivec2(i) & 255, 0); return mix(mix(c.r, c.g, f.x), mix(c.b, c.a, f.x), f.y); }
float fbm(vec2 p){ return ns(p)*.5 + ns(p*2.03+7.1)*.3 + ns(p*4.1+3.3)*.2; }
// The slope of three sizes of ripples; those finer than e, the size of a dot on the water, are smoothed away.
vec2 slope(vec2 p, float e){
  vec2 g = vec2(0.); float a = .5, k = 1.;
  for (int n = 0; n < 3; n++) {
    vec2 q = p * k + float(n) * 5.2, i = floor(q), f = q - i, u = f*f*(3.-2.*f), du = 6.*f*(1.-f); vec4 c = texelFetch(uNoise, ivec2(i) & 255, 0);
    g += a * k / (1. + e * e * k * k) * du * vec2(mix(c.g - c.r, c.a - c.b, u.y), mix(c.b - c.r, c.a - c.g, u.x));
    a *= .62; k *= 2.03;
  }
  return g;
}
vec2 toScreen(vec3 d){ vec3 v = uM * d; return 2. * v.xy / max(1. - v.z, .02) / uK; }
// The sky the engine drew, where it is on screen; else a plain gradient.
vec3 sky(vec3 d, float lod){
  float up = max(d.z, 0.);
  float sunny = pow(max(dot(normalize(d.xy + 1e-5), normalize(uSun.xy + 1e-5)), 0.), 3.) * exp(-up * 3.);
  vec3 g = mix(uSkyLow + uSunCol * sunny * .55, uSkyHigh, 1. - exp(-up * 2.6));
  vec2 q = toScreen(d), e = smoothstep(vec2(3.4), vec2(1.6), abs(q)); float off = max(max(abs(q.x), abs(q.y)) - .9, 0.);
  return mix(g, textureLod(uSky, clamp(q * .5 + .5, .01, .99), min(lod + off * 12., 6.)).rgb, e.x * e.y);
}
vec4 tex(float az, float alt, float y0, float top, float rows, vec2 dx, vec2 dy){
  float y = y0 + (top - alt) * 22.7556;
  if (y < y0 + 5. || y > y0 + rows - 1.) return vec4(0.);
  return textureGrad(uScene, vec2(az / 360., y / 1024.), dx, dy);
}
vec2 gx, gy;
vec3 lit(vec3 c, float az, vec3 d){
  float toSun = max(dot(normalize(d.xy), normalize(uSun.xy + 1e-5)), 0.);
  float low = smoothstep(.35, .0, abs(uSun.z));
  return c * uAmb * (1. - .45 * toSun * low) + c * uSunCol * low * .35 * (1. - toSun);
}
vec4 over(vec4 p, vec3 c, float a){ return vec4(c * a, a) + p * (1. - a); } // p is premultiplied
// Hills, then far trees, laid over p.
vec4 land(vec4 p, float az, float alt, vec3 d, vec3 haze){
  vec4 h = tex(az, alt, 0., 8.4, 192., gx, gy);
  vec3 hill = lit(mix(vec3(.10,.20,.17), vec3(.36,.47,.30), clamp(h.g * 1.5 - .25, 0., 1.)), az, d);
  p = over(p, mix(hill, haze, clamp(.18 + h.r * .72, 0., .96)), h.a);
  vec4 t = tex(az, alt, 192., 5.55, 128., gx, gy);
  return over(p, mix(lit(t.rgb, az, d), haze, .34), t.a);
}
vec3 veilCol(float alt, float side){ return mix(vec3(.62, .36, .46), mix(vec3(.93, .46, .34), vec3(1., .55, .22), exp(-max(alt, 0.) / 7.)), side * side); }
// Low towards the Sun it is thicker, to cover the hard-edged yellow band the engine draws there.
float veilAmt(float alt, float side){ float v = exp(-max(alt, 0.) / 17.) * (.22 + .50 * side * side); return uDusk * mix(v, .95, smoothstep(15., 4., max(alt, 0.)) * smoothstep(.80, .97, side)); }
// Night: the engine's sky stays greyish, most of all low down, like a sky with towns under it. This much of it is taken away.
float darkAmt(float alt){ return uNight * (.20 + .34 * exp(-max(alt, 0.) / 16.)); }
const vec3 DARK = vec3(.012, .018, .040);
void main(){
  vec2 q = s * uK; float r2 = dot(q, q);
  vec3 v = vec3(4. * q, r2 - 4.) / (r2 + 4.), d = normalize(transpose(uM) * v);
  float alt = asin(clamp(d.z, -1., 1.)) * R2D, az = atan(d.y, d.x) * R2D; az = az < 0. ? az + 360. : az;
  float px = length(vec2(dFdx(alt), dFdy(alt))) + 1e-5;
  // gradients by hand, so there is no seam at north
  float cz = max(cos(alt / R2D), .05); vec2 gd = vec2(px / cz / 360., px * 22.7556 / 1024.);
  gx = vec2(gd.x, 0.); gy = vec2(0., gd.y);
  // Sunset and sunrise: a warm veil over the engine's lemon-yellow glow, rose higher up. Thin enough for the stars.
  float side = .5 + .5 * dot(normalize(d.xy + 1e-5), normalize(uSun.xy + 1e-5));
  float veil = veilAmt(alt, side); vec3 vc = veilCol(alt, side);
  vec3 now = textureLod(uSky, s * .5 + .5, 0.).rgb; // stars and the Moon keep their full light; only the empty sky gets darker
  float dk = darkAmt(alt) * (1. - smoothstep(.34, .56, max(now.r, max(now.g, now.b)))); vec4 pic = over(vec4(DARK * dk, dk), vc, veil);
  if (alt > 16.) { o = pic * uFade; return; }
  vec3 hd = normalize(vec3(d.xy, .05));
  vec3 haze = mix(sky(hd, 5.), DARK, darkAmt(3.));
  haze = mix(max(haze, uSkyLow * .30), vc, uDusk * (.2 + .5 * side * side));
  float wet = smoothstep(px * .7, -px * .7, alt);
  if (alt < px) {
    // ---------- water ----------
    float dip = max(-alt, .02) / R2D, dist = 2.4 / tan(dip); // metres, from eye height
    vec2 w = d.xy / max(length(d.xy), 1e-4) * dist;
    float calm = 1. / (1. + dist * .035), e = .06 + dist * .012;
    vec2 m = w * vec2(1.15, .8); float t = uT * .35;
    vec2 sl = slope(m + vec2(t, t * .6), e) + .14 * slope(m * .31 - vec2(t * .4, -t * .2), e * .31);
    float breeze = smoothstep(.35, .75, fbm(w * .02 + uT * .01));
    float amp = (.012 + .03 * breeze) * mix(.35, 1., calm);
    vec3 nrm = normalize(vec3(-sl * amp, 1.));
    vec3 r = reflect(d, nrm); r.z = max(r.z, .0015); r = normalize(r);
    float ralt = asin(r.z) * R2D, raz = atan(r.y, r.x) * R2D; raz = raz < 0. ? raz + 360. : raz;
    vec3 mir = sky(r, 1.1 + breeze * 1.2 + 1.5 * smoothstep(.08, .3, dip)); mir = mix(mir, DARK, darkAmt(ralt) * (1. - smoothstep(.34, .60, max(mir.r, max(mir.g, mir.b))))); mir += mir * mir * (1. - mir) * uNight * 2.4; // the stars' mirror images, a little brighter than real
    mir = mix(mir, veilCol(ralt, side), veilAmt(ralt, side));
    mir = land(vec4(mir, 1.), raz, ralt, r, haze).rgb;
    // trees standing in the water 1° below the horizon mirror about their own waterline
    float ta = -2. - alt + (ralt + alt);
    if (alt < -1. && ta > -1.) { vec4 g = tex(raz, ta, 320., 16., 704., gx, gy); mir = mix(mir, lit(g.rgb, raz, r) * .85, g.a * step(ralt, 12.)); }
    float fres = mix(mix(.16, .42, uNight), 1., pow(1. - clamp(-d.z, 0., 1.), 3.2));
    vec3 col = mix(uDeep, mir, fres * .94);
    // glitter under the Sun and the Moon
    vec3 rg = normalize(vec3(r.xy, r.z)); float sg = max(dot(rg, uSun), 0.), mg = max(dot(rg, uMoon), 0.);
    col += uSunCol * (pow(sg, 900.) * 1.6 + pow(sg, 60.) * .16) * smoothstep(-.02, .04, uSun.z);
    col += vec3(.80, .86, 1.) * uMoonUp * (pow(mg, 1400.) * 1.1 + pow(mg, 90.) * .10);
    pic = over(pic, col, wet);
  }
  if (alt > -px) pic = land(pic, az, max(alt, 0.), d, haze);
  // ---------- mist lying on the water ----------
  float band = exp(-pow((alt + .25) / .95, 2.));
  float mist = band * uMist * smoothstep(.25, .8, fbm(normalize(d.xy) * 9. + vec2(uT * .02, alt * .9 - uT * .012)));
  vec3 mc = haze * 1.12 + uAmb * .05 + vec3(.55, .62, .75) * uMoonUp * .10;
  pic = over(pic, mc, mist * .8);
  // ---------- near: trees, reeds, lilies, boat ----------
  float sway = smoothstep(-9., 1., alt) * smoothstep(4., 0., alt) * sin(uT * .9 + az * 1.3) * .045;
  vec4 g = tex(az + sway, alt, 320., 16., 704., gx, gy);
  vec3 nc = lit(g.rgb, az, d) + g.rgb * vec3(.55, .65, .95) * uMoonUp * .16;
  nc = mix(nc, haze, .07 * smoothstep(-4., -1., alt));
  g.a *= smoothstep(-14.8, -13., alt);
  pic = over(pic, nc, g.a);
  // ---------- night: the boat's lamp ----------
  if (uNight > .01) {
    vec2 l = vec2((az - 159.73) * cz, alt + 3.72); float ld = length(l), fl = .92 + .08 * sin(uT * 7.) * sin(uT * 3.1);
    vec3 warm = vec3(1., .62, .24);
    float glow = exp(-ld * ld / (.012 + px * px * 2.)) * 1.4 + exp(-ld * 3.2) * .55 + exp(-ld * .75) * .13;
    vec2 lr = vec2(l.x * (1.6 + sin(alt * 22. + uT * 2.) * .5), 0.); float my = smoothstep(-5.9, -6.3, alt) * smoothstep(-10.5, -6.6, alt);
    glow += exp(-abs(lr.x) * 4.) * my * .55 * (.6 + .4 * sin(alt * 34. + uT * 2.6));
    pic.rgb += warm * glow * fl * uNight; // light only adds: nothing is hidden behind it
  }
  pic.rgb += (h1(gl_FragCoord.xy) - .5) / 255. * pic.a; // hides colour steps in the dark
  o = clamp(pic, 0., 1.) * uFade;
}`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// Light by the Sun's height in degrees: [height, land light, sun colour, sky low, sky high, deep water]
const LIGHT = [
  [-14, [.055, .075, .125], [0, 0, 0], [.045, .065, .115], [.008, .012, .03], [.004, .010, .022]],
  [-6, [.13, .15, .24], [.35, .14, .08], [.30, .24, .30], [.05, .08, .18], [.015, .03, .055]],
  [-1, [.36, .33, .40], [.95, .42, .18], [.80, .52, .42], [.22, .32, .50], [.04, .07, .10]],
  [5, [.80, .70, .60], [1, .68, .36], [.90, .74, .60], [.36, .52, .74], [.06, .13, .16]],
  [18, [1.02, 1, .95], [1, .93, .78], [.76, .85, .92], [.34, .56, .82], [.06, .17, .20]],
];
function light(h) {
  if (h <= LIGHT[0][0]) return LIGHT[0].slice(1);
  for (let i = 1; i < LIGHT.length; i++) if (h < LIGHT[i][0]) { const a = LIGHT[i - 1], b = LIGHT[i], t = (h - a[0]) / (b[0] - a[0]); return a.slice(1).map((c, k) => mix(c, b[k + 1], t)); }
  return LIGHT[LIGHT.length - 1].slice(1);
}
const smooth = (a, b, v) => { const t = Math.min(Math.max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const dir = ([az, alt]) => [Math.cos(alt) * Math.cos(az), Math.cos(alt) * Math.sin(az), Math.sin(alt)];

// state(): null while there is nothing to draw, else { m: the three observed axes in the view frame, fov, W, H, sun, moon, moonLit }
export async function createScene({ canvas, sky, url, urlSmall, small, pace, state }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('no WebGL2');
  // Unpacked in the background where the browser can, so the page does not hang
  const load = async (src, premultiplyAlpha) => {
    try { const r = await fetch(src); if (!r.ok) throw new Error(src); return await createImageBitmap(await r.blob(), { premultiplyAlpha, colorSpaceConversion: 'none' }); }
    catch { const i = new Image(); i.src = src; await i.decode(); return i; }
  };
  const half = small || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192, img = await load(half ? urlSmall : url, 'none'); // half the size: a quarter of the memory
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(pr, sh); }
  gl.linkProgram(pr);
  // A cheap phone can take seconds over this: let it work in the background where it can, so the page does not hang
  const later = gl.getExtension('KHR_parallel_shader_compile');
  while (later && !gl.isContextLost() && !gl.getProgramParameter(pr, later.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 50));
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || gl.getAttachedShaders(pr).map((sh) => gl.getShaderInfoLog(sh)).join());
  gl.useProgram(pr);
  const U = {}; for (let i = 0, c = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < c; i++) { const { name } = gl.getActiveUniform(pr, i); U[name] = gl.getUniformLocation(pr, name); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const texture = (unit, wrapS) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; };
  texture(0, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, half ? 1 : 2);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); img.close?.(); gl.generateMipmap(gl.TEXTURE_2D);
  const rnd = new Uint8Array(65536).map(() => Math.random() * 256), four = new Uint8Array(262144);
  for (let i = 0; i < 65536; i++) { const x = i & 255, y = i >> 8, X = (x + 1) & 255, Y = ((y + 1) & 255) << 8; four.set([rnd[i], rnd[(y << 8) + X], rnd[Y + x], rnd[Y + X]], i * 4); }
  texture(4, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, four);
  texture(1, gl.CLAMP_TO_EDGE);
  const copy = document.createElement('canvas'), cc = copy.getContext('2d', { alpha: false });
  gl.uniform1i(U.uScene, 0); gl.uniform1i(U.uSky, 1); gl.uniform1i(U.uNoise, 4);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let shown = false, lastDraw = 0, lastCopy = 0, lastKey = '';
  function frame(now) {
    requestAnimationFrame(frame);
    const st = state();
    if (!st) { if (shown) { canvas.style.opacity = 0; shown = false; } return; }
    const key = [...st.m.flat(), st.fov, st.W, st.H, st.sun[1].toFixed(4), st.moon[1].toFixed(4)].join(), moved = key !== lastKey, sharp = pace(now, moved);
    if (!moved && (still.matches || now - lastDraw < (small ? 64 : 32))) return; // nothing turned: a few pictures a second are plenty for ripples, and save the battery
    lastKey = key; lastDraw = now;
    const res = Math.min(devicePixelRatio || 1, sharp), w = Math.round(st.W * res), h = Math.round(st.H * res);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    if (moved || now - lastCopy > 400) { // the engine has just drawn this same frame, so its picture can be read
      lastCopy = now; const f = Math.min(1, sharp, 1024 / Math.max(st.W, st.H)); copy.width = Math.round(st.W * f); copy.height = Math.round(st.H * f);
      cc.drawImage(sky, 0, 0, copy.width, copy.height);
      gl.activeTexture(gl.TEXTURE1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copy); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    }
    const aspect = st.W / st.H, fovy = aspect < 1 ? 4 * Math.atan(Math.tan(st.fov / 4) / aspect) : st.fov, k = 2 * Math.tan(fovy / 4);
    const sunH = st.sun[1] / D2R, moonH = st.moon[1] / D2R, L = light(sunH), night = 1 - smooth(-9, -3, sunH);
    gl.uniformMatrix3fv(U.uM, false, st.m.flat());
    gl.uniform2f(U.uK, k * aspect, k);
    gl.uniform3fv(U.uSun, dir(st.sun)); gl.uniform3fv(U.uMoon, dir(st.moon));
    ['uAmb', 'uSunCol', 'uSkyLow', 'uSkyHigh', 'uDeep'].forEach((n, i) => gl.uniform3fv(U[n], L[i]));
    gl.uniform1f(U.uT, still.matches ? 20 : (now / 1000) % 3600);
    gl.uniform1f(U.uMoonUp, night * smooth(-1, 12, moonH) * st.moonLit);
    gl.uniform1f(U.uNight, night);
    gl.uniform1f(U.uMist, .30 + .5 * (1 - smooth(-2, 14, sunH)));
    gl.uniform1f(U.uFade, smooth(1, 14, st.fov / D2R)); // zoomed in on something low: see it through the trees
    gl.uniform1f(U.uDusk, smooth(-13, -3, sunH) * (1 - smooth(2, 12, sunH)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!shown) { canvas.style.opacity = 1; shown = true; }
  }
  requestAnimationFrame(frame);
}
