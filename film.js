/* Photographs that behave like film: live grain, halation, light leaks, a surface that ripples like satin under
   the pointer, and a burn from one frame to the next. Falls back to the plain photographs underneath. */
(() => {
  'use strict';
  const VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}';
  const FRAG = `#version 300 es
precision highp float;
uniform sampler2D A, B, W;
uniform vec2 R, P;
uniform vec4 fa, fb;
uniform float k, t, seed, flash, ma, mb, za, zb, px;
out vec4 o;
float h(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
float fbm(vec2 p){ return n(p) * .5 + n(p * 2.1 + 7.) * .28 + n(p * 4.3 + 3.) * .14 + n(p * 9.1) * .08; }
vec3 film(sampler2D s, vec2 uv, vec2 ca, float mono){
  vec3 c = vec3(texture(s, uv + ca).r, texture(s, uv).g, texture(s, uv - ca).b);
  vec3 g = vec3(0);
  for (int i = 0; i < 6; i++) { float a = float(i) * 1.047; g += textureLod(s, uv + vec2(cos(a), sin(a)) * .018, 5.).rgb; }
  float glow = max(0., dot(g / 6., vec3(.3, .59, .11)) - .2);
  c = mix(c * c * 1.3, c, .6);
  c += vec3(1., .3, .09) * glow * glow * 1.5 * (1. - mono);
  float l = dot(c, vec3(.62, .34, .04));
  return mix(c, vec3(smoothstep(.0, .92, l) * .9), mono);
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y) / R, asp = vec2(R.x / R.y, 1.);
  vec2 w = (texture(W, p).rg - .502) * 2.; float m = length(w);
  vec2 d = w * .075 + m * .012 * vec2(sin(p.y * 46. + t * 5.), cos(p.x * 38. - t * 4.));
  float q = fbm(p * asp * 2.6 + 4.), mid = k * (1. - k) * 4.;
  vec2 melt = vec2(q - .5, (q - .3) * 1.6) * mid * .16;
  vec2 ca = vec2(.0009 + m * .006 + mid * .004, 0.);
  vec3 a = film(A, (((p - d - melt) - .5) / za + .5) * fa.xy + fa.zw, ca, ma), c = a;
  if (k > 0.) {
    vec3 b = film(B, (((p - d + melt * (1. - k)) - .5) / zb + .5) * fb.xy + fb.zw, ca, mb);
    float e = q + dot(a, vec3(.12)) - .06, th = k * 1.25 - .12, s = smoothstep(th + .05, th - .05, e);
    c = mix(a, b, s) + vec3(1., .36, .08) * pow(1. - min(1., abs(e - th) / .13), 3.) * 1.7 * smoothstep(0., .12, k) * smoothstep(1., .85, k);
  }
  float near = exp(-dot((p - P) * asp, (p - P) * asp) * 2.4);
  c *= mix(1.02, 1.75, near) * mix(1., .8, mix(ma, mb, k));
  c *= 1. + flash * (1.1 + near);
  float edge = smoothstep(.42, 0., abs(p.x - (.5 + .62 * sin(t * .13)))) * fbm(vec2(p.y * 1.4 + t * .12, t * .1));
  c += vec3(1., .27, .06) * edge * edge * .55 * (1. - mix(ma, mb, k) * .8);
  c += vec3(.5, .4, .34) * fbm(p * asp * 1.7 + vec2(t * .05, t * .03)) * fbm(p * asp * 3. - t * .04) * .1;
  vec2 v = p - .5; c *= 1. - dot(v, v) * .9; c = c / (1. + max(vec3(0), c - .7) * .55);
  float l = dot(c, vec3(.3, .59, .11));
  vec2 gp = gl_FragCoord.xy / px;
  float g = (n(gp / 1.25 + seed * 91.) + n(gp / 2.3 + seed * 47.) * .8 + h(floor(gp) + seed * 13.) * .5) / 2.3 - .5;
  c += g * (.015 + .075 * smoothstep(0., .22, l) * smoothstep(1.15, .4, l));
  o = vec4(c, 1.);
}`;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const GW = 48, GH = 30;
  let quality = 1, pace = 16;

  /* host: the box to cover. shots: [{ img, mono }]. Returns { go(i) } or null when the browser can't. */
  window.film = (host, shots, wait = 0) => {
    if (calm.matches) return null;
    /* the plain photograph shows first; the film rolls once it is on screen */
    let reel = null, want = 0;
    const near = new IntersectionObserver((seen) => {
      if (!seen.some((e) => e.isIntersecting)) return;
      near.disconnect();
      setTimeout(() => { if (shots[0].img.isConnected) { reel = roll(host, shots); reel?.go(want); } }, wait);
    }, { rootMargin: '300px' });
    near.observe(host);
    return { go: (i) => { want = i; reel?.go(i); } };
  };
  const roll = (host, shots) => {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    cv.className = 'film'; cv.setAttribute('aria-hidden', 'true');
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('film', gl.getShaderInfoLog(s)); return null; }
      gl.attachShader(pr, s);
    }
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const u = new Proxy({}, { get: (o, name) => o[name] ??= gl.getUniformLocation(pr, name) });
    const tex = (min) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      return x; };
    gl.uniform1i(u.A, 0); gl.uniform1i(u.B, 1); gl.uniform1i(u.W, 2);

    const sheets = shots.map(() => null);
    const load = (i) => {
      const { img } = shots[i];
      if (!img.complete || !img.naturalWidth) return;
      if (!sheets[i]) sheets[i] = { x: tex(gl.LINEAR_MIPMAP_LINEAR) };
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sheets[i].x);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      sheets[i].src = img.currentSrc;
    };
    shots.forEach(({ img }, i) => img.addEventListener('load', () => { if (sheets[i]) load(i); }));

    /* the cloth: a small grid of velocities the pointer pushes around */
    const cloth = new Float32Array(GW * GH * 2), bytes = new Uint8Array(GW * GH * 4).fill(128), clothTex = tex(gl.LINEAR);
    const at0 = { x: .5, y: .35 }, light = { x: .5, y: .35 }; let last = null, touched = 0;
    host.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (last) {
        const vx = x - last.x, vy = y - last.y;
        for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
          const dx = ((i + .5) / GW - x) * r.width / r.height, dy = (j + .5) / GH - y, f = Math.exp(-(dx * dx + dy * dy) * 42), c = (j * GW + i) * 2;
          cloth[c] = Math.max(-1, Math.min(1, cloth[c] + vx * f * 5)); cloth[c + 1] = Math.max(-1, Math.min(1, cloth[c + 1] + vy * f * 5));
        }
      }
      last = { x, y }; at0.x = x; at0.y = y; touched = performance.now();
    }, { passive: true });
    host.addEventListener('pointerleave', () => { last = null; });

    const cover = (img) => {
      const s = Math.max(cv.width / img.naturalWidth, cv.height / img.naturalHeight), x = cv.width / (img.naturalWidth * s), y = cv.height / (img.naturalHeight * s);
      const [ox, oy] = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
      return [x, y, (1 - x) * ox, (1 - y) * oy];
    };
    let cur = -1, want = 0, next = -1, began = 0, born = [], flash = 0, seen = false, raf = 0, tick = 0, seed = 0, before = 0;
    const draw = (now) => {
      if (!cv.isConnected) { eye.disconnect(); host.classList.remove('filmed'); gl.getExtension('WEBGL_lose_context')?.loseContext(); return; }
      raf = requestAnimationFrame(draw);
      const gap = now - before, dt = Math.min(50, gap) / 16.7; before = now;
      /* a slow device gets a softer picture, never a stuttering one */
      if (gap < 150) { pace += (gap - pace) * .05; if (pace > 26 && quality > .5) { quality *= .8; pace = 16; } }
      const dpr = Math.min(devicePixelRatio || 1, 1.5) * quality, W = Math.round(host.clientWidth * dpr), H = Math.round(host.clientHeight * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
      if (!sheets[want]) load(want);
      if (cur < 0) { if (!sheets[want]) return; cur = want; born[cur] = now; flash = 1; host.classList.add('filmed'); }
      if (next < 0 && want !== cur && sheets[want]) { next = want; began = now; born[next] = now; }
      let k = next < 0 ? 0 : Math.min(1, (now - began) / 1500);
      if (k === 1) { cur = next; next = -1; k = 0; }
      if (next >= 0 && k > .45 && flash < .02 && !born.lit) { flash = .85; born.lit = true; }
      if (next < 0) born.lit = false;
      flash *= Math.pow(.9, dt);
      if (now - tick > 55) { tick = now; seed = Math.random(); }
      if (now - touched > 2500) { at0.x = .5 + Math.sin(now / 2600) * .26; at0.y = .34 + Math.sin(now / 1900) * .1; }
      light.x += (at0.x - light.x) * .07 * dt; light.y += (at0.y - light.y) * .07 * dt;
      const fade = Math.pow(.945, dt);
      for (let i = 0; i < GW * GH; i++) { bytes[i * 4] = 128 + (cloth[i * 2] *= fade) * 127; bytes[i * 4 + 1] = 128 + (cloth[i * 2 + 1] *= fade) * 127; }
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, clothTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      const a = shots[cur], b = shots[next < 0 ? cur : next], push = (i) => 1.02 + Math.min(1, (now - born[i]) / 9000) * .1;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sheets[cur].x);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sheets[next < 0 ? cur : next].x);
      gl.uniform4f(u.fa, ...cover(a.img)); gl.uniform4f(u.fb, ...cover(b.img));
      gl.uniform2f(u.R, W, H); gl.uniform2f(u.P, light.x, light.y);
      gl.uniform1f(u.k, k * k * (3 - 2 * k)); gl.uniform1f(u.t, now / 1000 % 1000); gl.uniform1f(u.seed, seed); gl.uniform1f(u.flash, flash); gl.uniform1f(u.px, dpr);
      gl.uniform1f(u.ma, a.mono ? 1 : 0); gl.uniform1f(u.mb, b.mono ? 1 : 0); gl.uniform1f(u.za, push(cur)); gl.uniform1f(u.zb, push(next < 0 ? cur : next));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    host.append(cv);
    const eye = new IntersectionObserver(([e]) => { if (e.isIntersecting === seen) return; seen = e.isIntersecting; cancelAnimationFrame(raf); if (seen) raf = requestAnimationFrame(draw); }, { rootMargin: '120px' });
    eye.observe(host);
    cv.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); host.classList.remove('filmed'); cv.remove(); });
    return { go: (i) => { want = i; } };
  };
})();
