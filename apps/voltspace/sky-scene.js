// The ground of the 3D sky: a rooftop by a river, laid over the lower half of the sky. The roof, its plants and the
// trees are modelled and rendered by us (tools/scenery/roof.cpp) as colour, sunlight from seven places and lantern
// light; here they are put together for the real Sun and Moon, and the river mirrors the sky the engine has just drawn.
const D2R = Math.PI / 180;
const VS = `#version 300 es
in vec2 p; out vec2 s; void main(){ s = p; gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
in vec2 s; out vec4 o;
uniform sampler2D uBase, uSky, uLamp, uLight;
uniform mat3 uM;            // observed (north, east, up) to view
uniform vec2 uK, uSize;     // half width and half height of the view on the projection plane; size of the colour picture
uniform vec3 uSun, uMoon;   // directions, observed frame
uniform vec3 uAmb, uSunCol, uSkyLow, uSkyHigh, uDeep;
uniform float uT, uMoonUp, uNight, uMist, uFade, uDusk, uLamps, uSunW[7], uMoonW[7];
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
  vec3 g = mix(uSkyLow + uSunCol * sunny * .3, uSkyHigh, 1. - exp(-up * 2.6));
  vec2 q = toScreen(d), e = smoothstep(vec2(3.4), vec2(1.6), abs(q)); float off = max(max(abs(q.x), abs(q.y)) - .9, 0.);
  return mix(g, textureLod(uSky, clamp(q * .5 + .5, .01, .99), min(lod + off * 12., 6.)).rgb, e.x * e.y);
}
vec4 over(vec4 p, vec3 c, float a){ return vec4(c * a, a) + p * (1. - a); } // p is premultiplied
vec3 veilCol(float alt, float side){ return mix(vec3(.62, .36, .46), mix(vec3(.93, .46, .34), vec3(1., .55, .22), exp(-max(alt, 0.) / 7.)), side * side); }
// Low towards the Sun it is thicker, to cover the hard-edged yellow band the engine draws there.
float veilAmt(float alt, float side){ float v = exp(-max(alt, 0.) / 17.) * (.22 + .50 * side * side); return uDusk * mix(v, .95, smoothstep(15., 4., max(alt, 0.)) * smoothstep(.80, .97, side)); }
// Night: the engine's sky stays greyish, most of all low down, like a sky with towns under it. This much of it is taken away.
float darkAmt(float alt){ return uNight * (.20 + .34 * exp(-max(alt, 0.) / 16.)); }
const vec3 DARK = vec3(.012, .018, .040);
// Rows of the pictures: +18 degrees at the top, then one row in four below -26.
float row(float alt){ return (alt > -26. ? 18. - alt : 44. + (-26. - alt) * .25) / 60.; }
float panel(vec2 uv, float i){ float k = 1.5 / (uSize.y * .5); return textureLod(uLight, vec2(uv.x, (i + clamp(uv.y, k, 1. - k)) / 8.), 0.).r; }
vec4 scene(vec3 d, float az, float alt, vec2 gx, vec2 gy, vec3 haze, out float far){
  vec2 uv = vec2(az / 360., row(alt)); far = 1.; if (alt > 17.8) return vec4(0.);
  vec4 t = textureGrad(uBase, uv, gx, gy); if (t.a < .004) return vec4(0.);
  vec3 c = pow(t.rgb / t.a, vec3(2.2)); far = panel(uv, 7.);
  float sun = 0., moon = 0.;
  for (int i = 0; i < 7; i++) if (uSunW[i] + uMoonW[i] > .01) { float r = min(panel(uv, float(i)), .97); r = r / (1. - r); sun += uSunW[i] * r; moon += uMoonW[i] * r; }
  vec3 L = textureLod(uLamp, uv, 0.).rgb; L = L * L; L = L / max(1. - L, .02);
  float toSun = dot(normalize(d.xy + 1e-5), normalize(uSun.xy + 1e-5)); // the far side of the sky lights what we see facing it
  vec3 col = c * uAmb * (1. - .30 * toSun * uDusk) + c * uSunCol * sun + c * vec3(.075, .098, .150) * uMoonUp * moon;
  col += L * uLamps * mix(.55, 1., uNight) * (.955 + .045 * sin(uT * 5.3) * sin(uT * 2.1));
  col = pow(col / (1. + col * .42), vec3(1. / 2.2));
  col = mix(col, haze, min(far * mix(.50, .85, uMist), .8));
  return vec4(col, t.a);
}
void main(){
  vec2 q = s * uK; float r2 = dot(q, q);
  vec3 v = vec3(4. * q, r2 - 4.) / (r2 + 4.), d = normalize(transpose(uM) * v);
  float alt = asin(clamp(d.z, -1., 1.)) * R2D, az = atan(d.y, d.x) * R2D; az = az < 0. ? az + 360. : az;
  float px = length(vec2(dFdx(alt), dFdy(alt))) + 1e-5;
  // gradients by hand, so there is no seam at north
  float cz = max(cos(alt / R2D), .05); vec2 gx = vec2(px / cz / 360., 0.), gy = vec2(0., px / (alt > -26. ? 60. : 240.));
  // Sunset and sunrise: a warm veil over the engine's lemon-yellow glow, rose higher up. Thin enough for the stars.
  float side = .5 + .5 * dot(normalize(d.xy + 1e-5), normalize(uSun.xy + 1e-5));
  float veil = veilAmt(alt, side); vec3 vc = veilCol(alt, side);
  vec3 now = textureLod(uSky, s * .5 + .5, 0.).rgb; // stars and the Moon keep their full light; only the empty sky gets darker
  float dk = darkAmt(alt) * (1. - smoothstep(.34, .56, max(now.r, max(now.g, now.b)))); vec4 pic = over(vec4(DARK * dk, dk), vc, veil);
  if (alt < 18.) {
    vec3 haze = mix(sky(normalize(vec3(d.xy, .05)), 5.), DARK, darkAmt(3.));
    haze = mix(max(haze, uSkyLow * .30), vc, uDusk * (.2 + .5 * side * side));
    float far; vec4 g = scene(d, az, alt, gx, gy, haze, far);
    float wet = smoothstep(px * .7, -px * .7, alt);
    if (wet > 0. && g.a < .996) { // ---------- the river ----------
      float dip = max(-alt, .02) / R2D, dist = 5. / tan(dip);
      vec2 w = d.xy / max(length(d.xy), 1e-4) * dist;
      float e = .06 + dist * .012; vec2 m = w * vec2(1.15, .8); float t = uT * .28;
      vec2 sl = slope(m + vec2(t, t * .6), e) + .14 * slope(m * .31 - vec2(t * .4, -t * .2), e * .31);
      float breeze = smoothstep(.35, .75, fbm(w * .03 + uT * .01));
      float amp = (.010 + .022 * breeze) / (1. + dist * .02) * (.10 + .90 * smoothstep(.02, .16, dip)); // smooth far off, where ripples are too fine to see
      vec3 r = reflect(d, normalize(vec3(-sl * amp, 1.))); r.z = max(r.z, .0015); r = normalize(r);
      float ralt = asin(r.z) * R2D, raz = atan(r.y, r.x) * R2D; raz = raz < 0. ? raz + 360. : raz;
      vec3 mir = sky(r, 1. + breeze); mir = mix(mir, DARK, darkAmt(ralt) * (1. - smoothstep(.34, .60, max(mir.r, max(mir.g, mir.b))))); mir += mir * mir * (1. - mir) * uNight * 2.2; // the stars' mirror images, a little brighter than real
      mir = mix(mir, veilCol(ralt, side), veilAmt(ralt, side));
      float bank = -atan(10.6 * max(-d.x, .02) / length(d.xy) / 540.) * R2D, f2; // the far bank mirrors about its own waterline
      float ta = 2. * bank + ralt; vec4 b = scene(r, raz, ta, gx, gy * 2., haze, f2);
      if (f2 < .3) b = scene(r, raz + 7., ta, gx, gy * 2., haze, f2); if (f2 < .3) b = scene(r, raz - 7., ta, gx, gy * 2., haze, f2); // something near hides that bit of bank: take the bank beside it
      mir = mix(mir, b.rgb * .82, b.a * smoothstep(.22, .34, f2));
      float fres = mix(mix(.34, .55, uNight), 1., pow(1. - clamp(-d.z, 0., 1.), 3.2));
      vec3 col = mix(uDeep, mir, fres * .95);
      float sg = max(dot(r, uSun), 0.), mg = max(dot(r, uMoon), 0.);
      col += uSunCol * (pow(sg, 700.) * .8 + pow(sg, 60.) * .10) * smoothstep(-.02, .04, uSun.z);
      col += vec3(.80, .86, 1.) * uMoonUp * (pow(mg, 900.) * 1.1 + pow(mg, 70.) * .14);
      pic = over(pic, col, wet);
    }
    pic = over(pic, g.rgb, g.a);
    // ---------- thin mist over the water and the far trees; never on the roof ----------
    float mist = exp(-pow((alt + .6) / 1.1, 2.)) * uMist * smoothstep(.25, .8, fbm(normalize(d.xy) * 7. + vec2(uT * .015, alt * .9 - uT * .01))) * mix(1., smoothstep(.10, .35, far), g.a);
    pic = over(pic, haze * 1.08 + vec3(.55, .62, .75) * uMoonUp * .06, mist * .5);
    vec2 fl = vec2((az - 85.24) * cz, alt + 15.59); // a soft glow round the flame
    pic.rgb += vec3(1., .50, .17) * uLamps * (.34 * exp(-dot(fl, fl) / 1.3) + .09 * exp(-length(fl) / 2.6)) * g.a;
  }
  pic.rgb += (h1(gl_FragCoord.xy) - .5) / 255. * pic.a; // hides colour steps in the dark
  o = clamp(pic, 0., 1.) * uFade;
}`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// Where the Sun stood in each picture of sunlight: [azimuth, altitude], the same list as in roof.cpp
const SUNS = [[100, 13], [128, 36], [165, 46], [195, 46], [232, 36], [260, 13], [180, 75]];
// Light by the Sun's height in degrees: [height, light from the sky, sunlight, sky low, sky high, deep water]
const LIGHT = [
  [-14, [.030, .038, .060], [0, 0, 0], [.040, .055, .095], [.008, .012, .03], [.004, .010, .022]],
  [-7, [.062, .066, .100], [0, 0, 0], [.26, .21, .27], [.05, .08, .18], [.015, .03, .055]],
  [-2, [.22, .19, .21], [0, 0, 0], [.74, .48, .40], [.20, .29, .46], [.04, .07, .10]],
  [3, [.42, .38, .38], [1.10, .52, .20], [.90, .70, .54], [.34, .48, .70], [.06, .12, .15]],
  [12, [.52, .53, .58], [1.75, 1.20, .72], [.84, .82, .80], [.35, .54, .78], [.06, .15, .18]],
  [30, [.66, .67, .73], [1.90, 1.56, 1.12], [.76, .85, .92], [.34, .56, .82], [.06, .17, .20]],
];
function light(h) {
  if (h <= LIGHT[0][0]) return LIGHT[0].slice(1);
  for (let i = 1; i < LIGHT.length; i++) if (h < LIGHT[i][0]) { const a = LIGHT[i - 1], b = LIGHT[i], t = (h - a[0]) / (b[0] - a[0]); return a.slice(1).map((c, k) => mix(c, b[k + 1], t)); }
  return LIGHT[LIGHT.length - 1].slice(1);
}
const smooth = (a, b, v) => { const t = Math.min(Math.max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const dir = ([az, alt]) => [Math.cos(alt) * Math.cos(az), Math.cos(alt) * Math.sin(az), Math.sin(alt)];

// state(): null while there is nothing to draw, else { m: the three observed axes in the view frame, fov, W, H, sun, moon, moonLit }
export async function createScene({ canvas, sky, base, small, pace, state }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('no WebGL2');
  // Unpacked in the background where the browser can, so the page does not hang
  const load = async (src, premultiplyAlpha) => {
    try { const r = await fetch(src); if (!r.ok) throw new Error(src); return await createImageBitmap(await r.blob(), { premultiplyAlpha, colorSpaceConversion: 'none' }); }
    catch { const i = new Image(); i.src = src; await i.decode(); return i; }
  };
  const size = small || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192 ? '-phone' : ''; // a phone needs less, and saves data and memory
  const [img, lamp, sunlit] = await Promise.all(['base', 'lamp', 'light'].map((n) => load(base + n + size + '.webp', n === 'base' ? 'premultiply' : 'none')));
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
  texture(0, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 3);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  for (const [unit, p, f] of [[2, lamp, [gl.RGB8, gl.RGB]], [3, sunlit, [gl.R8, gl.RED]]]) { texture(unit, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, ...f, gl.UNSIGNED_BYTE, p); }
  const rnd = new Uint8Array(65536).map(() => Math.random() * 256), four = new Uint8Array(262144);
  for (let i = 0; i < 65536; i++) { const x = i & 255, y = i >> 8, X = (x + 1) & 255, Y = ((y + 1) & 255) << 8; four.set([rnd[i], rnd[(y << 8) + X], rnd[Y + x], rnd[Y + X]], i * 4); }
  texture(4, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, four);
  texture(1, gl.CLAMP_TO_EDGE);
  const copy = document.createElement('canvas'), cc = copy.getContext('2d', { alpha: false });
  gl.uniform1i(U.uBase, 0); gl.uniform1i(U.uSky, 1); gl.uniform1i(U.uLamp, 2); gl.uniform1i(U.uLight, 3); gl.uniform1i(U.uNoise, 4); gl.uniform2f(U.uSize, sunlit.width, sunlit.height / 4);
  for (const p of [img, lamp, sunlit]) p.close?.(); // the graphics chip has its own copy now
  // How much each picture of sunlight counts: the nearest one, blended only about half way to the next, so there is one shadow and not three
  const near = (at) => { const p = dir(at), w = SUNS.map(([a, h]) => { const q = dir([a * D2R, h * D2R]); return Math.exp(45 * (p[0] * q[0] + p[1] * q[1] + p[2] * q[2] - 1)); }), t = w.reduce((a, b) => a + b, 1e-9); return w.map((x) => x / t); };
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
    gl.uniform1fv(U['uSunW[0]'], near(st.sun)); gl.uniform1fv(U['uMoonW[0]'], near(st.moon));
    gl.uniform1f(U.uMoonUp, night * smooth(-1, 12, moonH) * st.moonLit);
    gl.uniform1f(U.uNight, night); gl.uniform1f(U.uLamps, 1 - smooth(-5, 0, sunH));
    gl.uniform1f(U.uMist, .22 + .38 * (1 - smooth(0, 16, sunH)));
    gl.uniform1f(U.uFade, smooth(1, 14, st.fov / D2R)); // zoomed in on something low: see it through the trees
    gl.uniform1f(U.uDusk, smooth(-13, -3, sunH) * (1 - smooth(2, 12, sunH)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!shown) { canvas.style.opacity = 1; shown = true; }
  }
  requestAnimationFrame(frame);
}
