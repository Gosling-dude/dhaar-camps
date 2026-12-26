// The footer's view: the Himalayan range as photographed from the Moila road above Chakrata, relit for
// first light. The name stands in ice between the snow peaks and the nearest ridge, and snow falls
// through all of it: some behind the letters, some in front of the lens, some settling on top of them.

const V_QUAD = `#version 300 es
in vec2 p; out vec2 px; uniform vec2 uRes;
void main(){ px = vec2(p.x, 1. - p.y) * uRes; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

// px is in CSS pixels from the top left of the footer
const SCENE = `#version 300 es
precision highp float;
in vec2 px; out vec4 o;
uniform vec2 uRes; uniform vec4 uPic; uniform vec4 uWord; uniform float uDawn, uGrow, uDpr;
uniform sampler2D uPhoto, uMask, uText;
const vec3 SKY = vec3(.055, .102, .165);
const vec3 NEAR = vec3(.027, .050, .086);
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 picUv(vec2 q){ return (q - uPic.xy) / uPic.zw; }
float ridge(vec2 uv){ return texture(uMask, vec2(uv.x, clamp(uv.y, 0., .998) * .5)).r; }
float snowline(vec2 uv){ return texture(uMask, vec2(uv.x, .5 + clamp(uv.y, .002, 1.) * .5)).r * smoothstep(.1, .2, uv.y); }

// sky and snow range at first light
vec3 far(vec2 q, float lod){
  vec2 uv = picUv(q);
  vec3 c = textureLod(uPhoto, clamp(uv, .001, .999), lod).rgb;
  float L = dot(c, vec3(.3, .59, .11));
  float side = smoothstep(-.1, 1.05, q.x / uRes.x);               // the sun is coming up on the right
  float up = clamp((.33 - uv.y) / .5, 0., 1.);                     // 0 at the peaks, 1 high in the sky
  vec3 low = mix(vec3(.16, .22, .33), mix(vec3(.50, .42, .47), vec3(.93, .62, .42), side), uDawn);
  vec3 mid = mix(vec3(.09, .14, .23), vec3(.22, .28, .40), uDawn);
  vec3 sky = mix(low, mid, smoothstep(0., .42, up));
  sky = mix(sky, SKY, smoothstep(.3, 1., up));
  float cloud = (L - .80) * smoothstep(0., .12, uv.y);
  sky *= 1. + cloud * mix(1.3, 2.2, uDawn) * (1. - smoothstep(.55, 1., up));
  // rock stays blue, and the light comes down the snow from the summits
  float lit = smoothstep(.45, .88, L);
  float reach = smoothstep(-.02, .10, mix(.27, .50, uDawn) - uv.y);
  vec3 shade = mix(vec3(.06, .10, .18), vec3(.40, .49, .63), pow(L, 1.5));
  vec3 glow = mix(vec3(.86, .55, .50), vec3(1.08, .76, .54), side);
  vec3 rock = mix(shade * mix(.62, .9, uDawn), glow, lit * reach * uDawn * .92);
  rock = mix(rock, low * .8, smoothstep(.36, .47, uv.y) * .5);    // haze pooled in the valley
  return mix(sky, rock, snowline(uv));
}
`;

const F_FAR = `${SCENE}
void main(){
  float lod = max(0., log2(float(textureSize(uPhoto, 0).x) / (uPic.z * uDpr)));
  vec3 c = far(px, lod);
  c += (hash(px * 1.7) - .5) / 160.;
  o = vec4(c, 1.);
}`;

const F_NEAR = `${SCENE}
vec4 word(vec2 uv, float lod){ return textureLod(uText, uv, lod); }
void main(){
  vec4 acc = vec4(0.);
  float side = px.x / uRes.x;
  vec2 w = (px - uWord.xy) / uWord.zw;
  if (w.x > 0. && w.x < 1. && w.y > 0. && w.y < 1.) {
    vec4 t = texture(uText, w);
    vec2 e = 1. / vec2(textureSize(uText, 0));
    // a rounded edge, read from blurred copies of the letter
    vec2 n = vec2(0.);
    for (int i = 2; i < 6; i++) {
      float l = float(i), s = exp2(l);
      n += vec2(word(w - vec2(e.x * s, 0.), l).r - word(w + vec2(e.x * s, 0.), l).r,
                word(w - vec2(0., e.y * s), l).r - word(w + vec2(0., e.y * s), l).r) * .36;
    }
    float body = smoothstep(.0, .95, word(w, 5.).r);
    // ice: what is behind it, bent at the edges and clouded in the middle
    vec2 q = px + n * uRes.x * -.07 + vec2(0., uRes.x * .012);
    vec3 thru = vec3(far(q + n * 6., 2.2).r, far(q, 2.2).g, far(q - n * 6., 2.2).b);
    float vein = textureLod(uPhoto, vec2(w.x * 1.1, .60 + w.y * .34), 1.6).g;      // the grain is rock from the same photo
    vec3 frost = mix(vec3(.56, .67, .80), mix(vec3(.80, .88, .96), vec3(.93, .92, .92), side), uDawn);
    vec3 ice = mix(thru * 1.1, frost, clamp((uRes.x < 700. ? .68 : .56) + .16 * body + (vein - .42) * .5, 0., .9));
    ice *= mix(.84, 1.03, smoothstep(1., .1, w.y));
    ice += vec3(1., .66, .36) * pow(max(dot(n, normalize(vec2(.9, -.45))), 0.), 1.8) * .42 * uDawn * (.35 + .65 * side);
    ice += vec3(.6, .75, .95) * pow(max(dot(n, normalize(vec2(-.7, -.7))), 0.), 2.) * .22;
    ice -= vec3(.20, .16, .10) * max(dot(n, vec2(.2, .98)), 0.) * .6;
    acc = vec4(ice, 1.) * t.r;
    // settled snow: g says how much has to fall before this pixel is covered
    float need = t.g * 1.4167, has = t.b;
    float cover = smoothstep(0., .14, uGrow - need) * smoothstep(.0, 1., has);
    if (cover > 0.) {
      float hgt = clamp(need / max(uGrow, .05), 0., 1.);
      float g = hash(floor(px * uDpr * .8));
      vec3 top = mix(vec3(.80, .87, .95), mix(vec3(.93, .95, .98), vec3(1.05, .95, .87), side), uDawn);
      vec3 sn = mix(top * vec3(.80, .86, .94), top, smoothstep(.0, .55, hgt));
      sn += (g - .5) * .035 + step(.994, g) * .10;
      acc = mix(acc, vec4(sn, 1.), cover);
    }
    acc.rgb *= mix(1., .80, smoothstep(.72, 1., w.y));
  }
  vec2 uv = picUv(px);
  float m = uv.y > 1. ? 1. : ridge(uv);
  if (m > 0.) {
    float lod = max(0., log2(float(textureSize(uPhoto, 0).x) / (uPic.z * uDpr)));
    vec3 c = textureLod(uPhoto, clamp(uv, .001, .999), lod).rgb;
    float L = dot(c, vec3(.3, .59, .11));
    float depth = smoothstep(.44, .66, uv.y);
    vec3 cool = mix(vec3(.035, .062, .105), vec3(.42, .50, .63), pow(L, 1.7) * 1.15);
    vec3 warm = cool + vec3(.30, .15, .05) * smoothstep(.35, .75, L) * side;
    vec3 r = mix(cool * .72, warm, uDawn * .8);
    r = mix(r, mix(vec3(.11, .16, .25), vec3(.30, .29, .36), uDawn), (1. - depth) * .42);    // morning haze on the far slopes
    r = mix(r, NEAR, smoothstep(.0, 1., (px.y - uPic.y - uPic.w * .47) / (uRes.y - uPic.y - uPic.w * .47)) * .86);
    acc = mix(acc, vec4(r, 1.), m);
  }
  o = acc;
}`;

// Each flake is worked out from its number and the clock, so nothing is stored or updated on the CPU.
const V_SNOW = `#version 300 es
in vec4 s; out float vA; out float vBlur; out vec2 vSeed; out vec2 vDir; out float vLit;
uniform vec2 uRes; uniform float uT, uDrift, uDpr, uDawn; uniform vec2 uZ;
void main(){
  float z = mix(uZ.x, uZ.y, s.z * s.z * .6 + s.z * .4);            // distance, where 1 is the plane in focus
  float k = 1. / z;
  float fall = (24. + 20. * s.w) * k;
  float ph = s.w * 40.;
  // slow gusts, plus the wobble of a flake that is not quite flat
  float gx = sin(uT * .23 + s.y * 3.) * 16. + sin(uT * .61 + s.x * 5.) * 7.;
  vec2 wob = vec2(sin(uT * (.7 + s.w) + ph), cos(uT * (1.1 + s.w * .7) + ph) * .35) * (7. + 7. * s.w);
  vec2 box = uRes + 160.;
  vec2 q = vec2(s.x * box.x + (uDrift + gx) * k + wob.x * k, s.y * box.y + uT * fall + wob.y * k);
  q = mod(q, box) - 80.;
  float size = mix(1.5, 3.4, s.w * s.w) * k;
  float blur = abs(k - 1.) * 5.2;
  float d = size + blur;
  vA = clamp((size * size) / (d * d) * 1.9, .0, 1.) * mix(.95, .60, smoothstep(1., 3., z));
  vA *= smoothstep(-20., 60., q.y);
  vBlur = blur / d; vSeed = s.xw * 37.;
  vDir = normalize(vec2(cos(uT * .4 + ph) * 12. + 10., fall));
  vLit = uDawn * smoothstep(.2, 1., q.x / uRes.x) * smoothstep(.25, .8, q.y / uRes.y);
  gl_Position = vec4(q.x / uRes.x * 2. - 1., 1. - q.y / uRes.y * 2., 0., 1.);
  gl_PointSize = max(2., d * 1.5 * uDpr);
}`;
const F_SNOW = `#version 300 es
precision highp float;
in float vA, vBlur, vLit; in vec2 vSeed, vDir; out vec4 o;
void main(){
  vec2 c = (gl_PointCoord - .5) * 2.;
  c = vec2(dot(c, vec2(vDir.y, -vDir.x)) * 1.18, dot(c, vDir));     // drawn out a little along its fall
  float a = atan(c.y, c.x), r = length(c);
  float lump = sin(a * 3. + vSeed.x) * .13 + sin(a * 5. + vSeed.y) * .09 + sin(a * 2. - vSeed.y) * .08;
  r *= 1. + lump * (1. - smoothstep(.3, .8, vBlur));                               // clumped crystals up close, a soft disc out of focus
  float f = 1. - smoothstep(mix(.25, .0, vBlur), .98, r);
  vec3 col = mix(vec3(.83, .89, .97), vec3(1., .87, .74), vLit);
  float al = f * vA; o = vec4(col * al, al);
}`;

const SMALL = matchMedia('(max-width: 700px)').matches;
const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

// Draws the name and works out where snow would lie on it: on every upward edge, thickest in the middle
// of a flat run and thinning to nothing where the letter gets steep.
function drawWord(W, scale) {
  const size = W * 0.43, pad = W * 0.03;
  const cv = document.createElement('canvas');
  const cw = cv.width = Math.round(W * scale), ch = cv.height = Math.round((size * 0.76 + pad) * scale);
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.scale(scale, scale); c.font = `400 ${size}px Erode, Georgia, serif`; c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
  const track = -0.05 * size, word = [...'dhaar'];
  const adv = word.map((l) => c.measureText(l).width + track);
  let x = (W - adv.reduce((a, b) => a + b, 0) + track) / 2;
  const base = ch / scale - 2;
  word.forEach((l, i) => { c.fillText(l, x, base); x += adv[i]; });

  const img = c.getImageData(0, 0, cw, ch), d = img.data;
  const on = (px, py) => d[(py * cw + px) * 4 + 3] > 127;
  // follow each upward edge from column to column
  const edges = []; let open = [];
  for (let px = 0; px < cw; px++) {
    const tops = [];
    for (let py = 1; py < ch; py++) if (on(px, py) && !on(px, py - 1)) tops.push(py);
    const next = [];
    for (const y of tops) {
      let e = open.find((o) => !o.used && Math.abs(o.ys[o.ys.length - 1] - y) <= 2.4 * scale + 1);
      if (e) { e.used = true; e.ys.push(y); } else { e = { x0: px, ys: [y] }; edges.push(e); }
      next.push(e);
    }
    next.forEach((e) => { e.used = false; }); open = next;
  }
  const a = new Uint8ClampedArray(cw * ch * 4);
  for (let i = 0; i < cw * ch; i++) { a[i * 4] = d[i * 4 + 3]; a[i * 4 + 3] = 255; }
  const max = W * 0.0125 * scale + 3 * scale;
  for (const { x0, ys } of edges) {
    const n = ys.length;
    if (n < 6 * scale) continue;
    const R = Math.max(2, Math.round(4 * scale));
    let th = ys.map((y, i) => {
      const l = Math.max(0, i - R), r = Math.min(n - 1, i + R);
      const slope = Math.abs(ys[r] - ys[l]) / (r - l || 1);
      const hold = Math.max(0, 1 - slope / 1.25);
      const end = Math.min(i, n - 1 - i) / (max * 1.3);
      const lump = 0.82 + 0.12 * Math.sin((x0 + i) / scale * 0.071 + y) + 0.08 * Math.sin((x0 + i) / scale * 0.19);
      return max * hold * Math.sqrt(Math.min(1, end)) * lump;
    });
    for (let pass = 0; pass < 2; pass++) th = th.map((_, i) => { let s = 0, k = 0; for (let j = -R; j <= R; j++) if (i + j >= 0 && i + j < n) { s += th[i + j]; k++; } return s / k; });
    const soft = 2.5 * scale;
    for (let i = 0; i < n; i++) {
      const t = th[i]; if (t < 0.6) continue;
      let y = 0, m = 0;                                 // the edge without its pixel steps
      for (let j = -R; j <= R; j++) if (i + j >= 0 && i + j < n) { y += ys[i + j]; m++; }
      y /= m;
      const lip = t * 0.22 + soft;
      for (let py = Math.max(0, Math.floor(y - t * 1.4)); py <= Math.min(ch - 1, y + lip); py++) {
        const k = (py * cw + x0 + i) * 4;
        a[k + 1] = Math.max(0, (y - py) / t) * 180;      // 180 is a full cap; more than that is never reached
        a[k + 2] = 255 * Math.min(1, (y + lip - py) / soft) * Math.min(1, t / 2);
      }
    }
  }
  return { data: a, cw, ch, w: W, h: ch / scale, base };
}

export async function createRange({ canvas, foot, scene, media, still }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const [photo, mask] = await Promise.all([load(media(`foot-range-${SMALL ? 1400 : 2400}.webp`)), load(media('foot-masks.webp')), document.fonts.load('400 100px Erode', 'dhar')]);

  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, vs === V_SNOW ? 's' : 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  const far = program(V_QUAD, F_FAR), near = program(V_QUAD, F_NEAR), snow = program(V_SNOW, F_SNOW);

  const vao = (data, size) => {
    const v = gl.createVertexArray(); gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0);
    return v;
  };
  const quad = vao([0, 0, 1, 0, 0, 1, 1, 1], 2);
  const MAX = 1600;
  const flakes = vao(Array.from({ length: MAX * 4 }, Math.random), 4);

  const texture = (unit, put) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); put();
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const image = (im) => () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  texture(0, image(photo)); texture(1, image(mask));
  gl.activeTexture(gl.TEXTURE1); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  let W = 0, H = 0, dpr = 1, pic, word, wordTex, rect, dawn = still ? 1 : 0, wind = 0, push = 0, drift = 0, grow = still ? 0.9 : 0.12, T = 40, last = 0, raf = 0, seen = false;

  function layout() {
    const w = foot.clientWidth, h = foot.clientHeight;
    if (!w || (w === W && h === H)) return;
    const newWidth = w !== W; W = w; H = h;
    dpr = Math.min(window.devicePixelRatio || 1, SMALL ? 2 : 1.5);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (newWidth) {
      word = drawWord(W, Math.min(dpr, 2400 / W));
      if (wordTex) gl.deleteTexture(wordTex);
      wordTex = texture(2, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, word.cw, word.ch, 0, gl.RGBA, gl.UNSIGNED_BYTE, word.data));
    }
    const bottom = scene.offsetTop + scene.offsetHeight;
    rect = [0, bottom - word.h, W, word.h];
    const line = bottom - W * 0.035;                    // where the ridge crosses the letters
    const pw = Math.max(W * 1.28, 900, (H - line) / 0.31), ph = pw * photo.height / photo.width;
    pic = [-(pw - W) * 0.62, line - ph * 0.462, pw, ph];
    draw();
  }

  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    const common = ({ p, u }) => {
      gl.useProgram(p);
      gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uDawn, dawn); gl.uniform1f(u.uDpr, dpr);
      if (u.uPic) gl.uniform4fv(u.uPic, pic);
      if (u.uWord) gl.uniform4fv(u.uWord, rect);
      if (u.uGrow) gl.uniform1f(u.uGrow, grow);
      gl.uniform1i(u.uPhoto, 0); if (u.uMask) gl.uniform1i(u.uMask, 1); if (u.uText) gl.uniform1i(u.uText, 2);
    };
    const fall = (from, to, start, n) => {
      gl.useProgram(snow.p); gl.bindVertexArray(flakes);
      gl.uniform2f(snow.u.uRes, W, H); gl.uniform2f(snow.u.uZ, from, to);
      gl.uniform1f(snow.u.uT, T); gl.uniform1f(snow.u.uDrift, drift); gl.uniform1f(snow.u.uDpr, dpr); gl.uniform1f(snow.u.uDawn, dawn);
      gl.drawArrays(gl.POINTS, start, n);
    };
    const share = Math.min(1, (W * H) / 1.7e6);
    gl.disable(gl.BLEND);
    common(far); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    fall(1.5, 3.4, 0, Math.round(1000 * Math.max(0.35, share)));
    common(near); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    fall(0.75, 1.5, 1000, Math.round(330 * Math.max(0.3, share)));
    fall(0.2, 0.6, 1400, Math.round(22 * Math.max(0.4, share)));
  }

  function frame(ms) {
    raf = 0;
    if (!seen || document.hidden) return;
    const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016); last = ms;
    T += dt;
    push *= 0.92; wind += (Math.max(-160, Math.min(160, push * 5)) - wind) * 0.05;
    drift += (9 + wind) * dt;
    grow = Math.min(1, grow + dt / 28);                 // about half a minute to cap the letters
    draw();
    raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!still && seen && !document.hidden && !raf) { last = 0; raf = requestAnimationFrame(frame); } };

  layout();
  new ResizeObserver(layout).observe(foot);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(foot);
  document.addEventListener('visibilitychange', wake);
  return {
    setDawn(v) { dawn = v; if (still) draw(); },
    push(v) { push = v; },
  };
}
