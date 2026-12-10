// One fixed canvas of weather that follows the time of day: snow at dawn, dust in the
// noon forest, embers at the fire, stars at night, and whatever the chosen season brings.

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

const CAPS = { snow: 120, motes: 16, embers: 48, petals: 34, rain: 110, leaves: 22, stars: 0, none: 0 };

export function createAmbient(canvas) {
  const ctx = canvas.getContext('2d');
  const small = matchMedia('(max-width: 700px)').matches;
  const density = small ? 0.5 : 1;

  let w = 0, h = 0, dpr = 1;
  let mode = 'none';
  let parts = [];
  let stars = [];
  let starAlpha = 0;
  let shooting = null;
  let nextShoot = 4;
  let wind = 0;
  let scrollV = 0;
  let last = 0;
  let running = false;
  let clip = null;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = Array.from({ length: Math.round(70 * density) }, () => ({
      x: Math.random() * w, y: Math.random() * h * 0.72, r: rand(0.5, 1.4), ph: Math.random() * TAU, sp: rand(0.4, 1.6),
    }));
  }

  function spawn(m, anywhere) {
    const p = { m, x: 0, y: 0, vx: 0, vy: 0, r: 1, a: 1, life: 0, max: 0, ph: Math.random() * TAU, rot: 0, vr: 0, depth: rand(0.08, 0.4) };
    if (m === 'snow') {
      p.r = rand(0.8, 3.1); p.x = rand(-40, w + 40); p.y = anywhere ? rand(0, h) : -10;
      p.vy = 22 + p.r * 18; p.vx = rand(-10, 10); p.a = rand(0.35, 0.92);
    } else if (m === 'motes') {
      p.r = rand(0.8, 2); p.x = rand(0, w); p.y = rand(0, h);
      p.vx = rand(3, 11); p.vy = rand(-9, -2); p.max = rand(6, 11); p.a = rand(0.14, 0.34);
    } else if (m === 'embers') {
      p.r = rand(0.8, 2.3); p.x = rand(w * 0.08, w * 0.92); p.y = anywhere ? rand(h * 0.4, h) : h + 8;
      p.vy = -rand(38, 120); p.vx = rand(-18, 18); p.max = rand(2.6, 5.4); p.a = rand(0.55, 1);
    } else if (m === 'petals') {
      p.r = rand(3, 6); p.x = rand(-40, w + 40); p.y = anywhere ? rand(0, h) : -12;
      p.vy = rand(26, 58); p.vx = rand(-14, 14); p.vr = rand(-1.6, 1.6); p.a = rand(0.55, 0.95); p.c = Math.random() < 0.6 ? '199,59,74' : '226,112,130';
    } else if (m === 'rain') {
      p.r = rand(9, 18); p.x = rand(-60, w + 60); p.y = anywhere ? rand(0, h) : -20;
      p.vy = rand(620, 900); p.vx = -70; p.a = rand(0.12, 0.3);
    } else if (m === 'leaves') {
      p.r = rand(3.5, 6.5); p.x = rand(-40, w + 40); p.y = anywhere ? rand(0, h) : -12;
      p.vy = rand(24, 52); p.vx = rand(-8, 22); p.vr = rand(-2.2, 2.2); p.a = rand(0.6, 0.95); p.c = Math.random() < 0.55 ? '214,148,52' : '171,100,40';
    }
    parts.push(p);
  }

  function draw(p, t) {
    if (p.m === 'snow') {
      ctx.globalAlpha = p.a;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    } else if (p.m === 'motes') {
      const k = Math.sin((p.life / p.max) * Math.PI);
      ctx.globalAlpha = p.a * k;
      ctx.fillStyle = 'rgb(255,236,190)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    } else if (p.m === 'embers') {
      const k = 1 - p.life / p.max;
      ctx.globalAlpha = p.a * k * (0.65 + 0.35 * Math.sin(t * 9 + p.ph));
      ctx.fillStyle = k > 0.5 ? 'rgb(255,206,120)' : 'rgb(255,122,48)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.6 + 0.4 * k), 0, TAU); ctx.fill();
    } else if (p.m === 'petals' || p.m === 'leaves') {
      ctx.globalAlpha = p.a;
      ctx.fillStyle = `rgb(${p.c})`;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * (0.45 + 0.3 * Math.abs(Math.sin(p.rot * 1.3 + p.ph))), 0, 0, TAU); ctx.fill();
      ctx.restore();
    } else if (p.m === 'rain') {
      ctx.globalAlpha = p.a;
      ctx.strokeStyle = 'rgb(205,218,228)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.r * 0.11, p.y + p.r); ctx.stroke();
    }
  }

  function frame(ms) {
    if (!running) return;
    const t = ms / 1000;
    const dt = Math.min(0.05, last ? t - last : 0.016);
    last = t;
    ctx.clearRect(0, 0, w, h);

    wind += (Math.max(-260, Math.min(260, scrollV * 9)) - wind) * 0.06;
    scrollV *= 0.9;

    // top up the current kind of particle
    const cap = Math.round((CAPS[mode] || 0) * density);
    let have = 0;
    for (const p of parts) if (p.m === mode) have++;
    for (let i = 0; i < 3 && have < cap; i++, have++) spawn(mode, false);

    // in the hero the weather is outside the tent: only draw it through the door
    const masked = clip && clip(ctx, w, h);
    const keep = [];
    for (const p of parts) {
      p.life += dt;
      const sway = p.m === 'snow' ? Math.sin(t * 0.9 + p.ph) * 12 : p.m === 'leaves' || p.m === 'petals' ? Math.sin(t * 1.4 + p.ph) * 34 : p.m === 'embers' ? Math.sin(t * 3 + p.ph) * 16 : 0;
      const blown = p.m === 'rain' || p.m === 'motes' ? 0.15 : p.m === 'embers' ? 0.35 : 1;
      p.x += (p.vx + sway + wind * blown * p.depth * 2.2) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const expired = p.max && p.life > p.max;
      const gone = p.y > h + 30 || p.y < -40 || p.x < -90 || p.x > w + 90;
      const stale = p.m !== mode && (p.m === 'motes' ? p.life > 1.2 : false);
      if (expired || gone || stale) continue;
      draw(p, t);
      keep.push(p);
    }
    parts = keep;
    if (masked) ctx.restore();

    // stars and the odd shooting star, at night only
    starAlpha += ((mode === 'stars' ? 1 : 0) - starAlpha) * 0.04;
    if (starAlpha > 0.01) {
      ctx.fillStyle = '#fff';
      for (const s of stars) {
        ctx.globalAlpha = starAlpha * (0.25 + 0.6 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph)));
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
      }
      if (mode === 'stars') {
        nextShoot -= dt;
        if (nextShoot <= 0 && !shooting) {
          shooting = { x: rand(w * 0.15, w * 0.75), y: rand(h * 0.05, h * 0.3), life: 0, max: 0.9, vx: rand(520, 760), vy: rand(180, 300) };
          nextShoot = rand(5, 11);
        }
      }
      if (shooting) {
        shooting.life += dt;
        const k = shooting.life / shooting.max;
        const x = shooting.x + shooting.vx * shooting.life;
        const y = shooting.y + shooting.vy * shooting.life;
        const g = ctx.createLinearGradient(x, y, x - shooting.vx * 0.16, y - shooting.vy * 0.16);
        g.addColorStop(0, `rgba(255,255,255,${0.9 * Math.sin(k * Math.PI) * starAlpha})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - shooting.vx * 0.16, y - shooting.vy * 0.16); ctx.stroke();
        if (k >= 1) shooting = null;
      }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { running = false; } else if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
  });

  return {
    start() { if (!running) { running = true; requestAnimationFrame(frame); } },
    setMode(next) {
      if (next === mode) return;
      mode = next in CAPS ? next : 'none';
      // seed a few straight away so a new season is visible at once
      const seed = Math.round((CAPS[mode] || 0) * density * (mode === 'rain' ? 0.5 : 0.35));
      for (let i = 0; i < seed; i++) spawn(mode, true);
    },
    // fn(ctx, w, h) may save the context, clip it and return true; restored after the particles are drawn
    setClip(fn) { clip = fn; },
    // called with scroll velocity; particles lean with the scroll like wind
    push(v) { scrollV = v; },
    // shift everything with the page so the weather feels attached to the world
    shift(dy) { for (const p of parts) p.y -= dy * p.depth; },
  };
}
