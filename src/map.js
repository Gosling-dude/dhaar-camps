// Sketch map of the spots. Positions come from each spot's latitude and longitude;
// the contour lines are drawn from a made-up height field that peaks and dips at the
// real altitudes, so it reads like the terrain without claiming to be a survey.
import gsap from 'gsap';

const LINE = '231,237,228';

function seeded(seed) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function createMap(root, spots, town) {
  const canvas = root.querySelector('.map__topo');
  const svg = root.querySelector('.map__svg');
  const nameEl = root.querySelector('.map__name');
  const coordsEl = root.querySelector('.map__coords');
  const altEl = root.querySelector('.map__alt span');
  const ctx = canvas.getContext('2d');
  const pts = [{ id: 'town', name: `${town.name} town`, ...town }, ...spots];
  const shown = { alt: town.alt };
  let W = 0, H = 0, project = null, pxPerKm = 1, active = 'town', revealed = false;

  // a handful of invented hills, fixed in lat/long so they stay put across resizes
  const rnd = seeded(2118);
  const extra = Array.from({ length: 11 }, () => ({ lat: 30.64 + rnd() * 0.17, lon: 77.76 + rnd() * 0.19, amp: 220 + rnd() * 520, sig: 1.4 + rnd() * 1.8 }));

  function layout() {
    const r = root.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    const wide = W >= 560;
    const pad = wide ? { t: 120, r: 150, b: 170, l: 70 } : { t: 70, r: 62, b: 78, l: 40 };
    const lats = pts.map((p) => p.lat), lons = pts.map((p) => p.lon);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLon = Math.min(...lons), maxLon = Math.max(...lons);
    const kx = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
    const spanX = (maxLon - minLon) * kx, spanY = maxLat - minLat;
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const scale = Math.min(iw / spanX, ih / spanY);
    const ox = pad.l + (iw - spanX * scale) / 2, oy = pad.t + (ih - spanY * scale) / 2;
    project = (lat, lon) => [ox + (lon - minLon) * kx * scale, oy + (maxLat - lat) * scale];
    pxPerKm = scale / 111.2;
  }

  function drawTopo() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const hills = [
      ...pts.map((p) => { const [x, y] = project(p.lat, p.lon); return { x, y, amp: p.alt - 1550, s2: 2 * (2.1 * pxPerKm) ** 2 }; }),
      ...extra.map((e) => { const [x, y] = project(e.lat, e.lon); return { x, y, amp: e.amp, s2: 2 * (e.sig * pxPerKm) ** 2 }; }),
    ];
    const height = (x, y) => {
      let v = 1550 + 60 * Math.sin(x / (3.1 * pxPerKm)) * Math.cos(y / (2.6 * pxPerKm));
      for (const k of hills) { const dx = x - k.x, dy = y - k.y; v += k.amp * Math.exp(-(dx * dx + dy * dy) / k.s2); }
      return v;
    };

    const g = W >= 560 ? 7 : 6;
    const nx = Math.ceil(W / g) + 1, ny = Math.ceil(H / g) + 1;
    const f = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[j * nx + i] = height(i * g, j * g);

    const lerp = (a, b, va, vb, L) => a + (b - a) * ((L - va) / (vb - va));
    for (let L = 1100; L <= 3300; L += 100) {
      const index = L % 500 === 0;
      ctx.beginPath();
      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          const a = f[j * nx + i], b = f[j * nx + i + 1], c = f[(j + 1) * nx + i + 1], d = f[(j + 1) * nx + i];
          if (Math.min(a, b, c, d) > L || Math.max(a, b, c, d) < L) continue;
          const x0 = i * g, y0 = j * g, x1 = x0 + g, y1 = y0 + g;
          const e = [];
          if ((a > L) !== (b > L)) e.push([lerp(x0, x1, a, b, L), y0]);
          if ((b > L) !== (c > L)) e.push([x1, lerp(y0, y1, b, c, L)]);
          if ((d > L) !== (c > L)) e.push([lerp(x0, x1, d, c, L), y1]);
          if ((a > L) !== (d > L)) e.push([x0, lerp(y0, y1, a, d, L)]);
          for (let k = 0; k + 1 < e.length; k += 2) { ctx.moveTo(e[k][0], e[k][1]); ctx.lineTo(e[k + 1][0], e[k + 1][1]); }
        }
      }
      ctx.strokeStyle = `rgba(${LINE},${index ? 0.3 : 0.13})`;
      ctx.lineWidth = index ? 1.1 : 0.8;
      ctx.stroke();
    }
  }

  function drawSvg() {
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const [tx, ty] = project(town.lat, town.lon);
    let routes = '', pins = '';
    spots.forEach((s, i) => {
      const [x, y] = project(s.lat, s.lon);
      const mx = (tx + x) / 2, my = (ty + y) / 2, dx = x - tx, dy = y - ty;
      const bend = (i % 2 ? -1 : 1) * 0.2;
      const d = `M${tx.toFixed(1)} ${ty.toFixed(1)} Q${(mx - dy * bend).toFixed(1)} ${(my + dx * bend).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
      routes += `<path class="map__route" d="${d}"/><path class="map__route map__route--on" data-route="${s.id}" d="${d}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`;
      const room = s.name.length * 7.4 + 18;
      const left = x < tx - 6 ? x - room > 8 : x + room > W - 8;
      pins += `<g class="map__pin" data-pin="${s.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="ring" r="6"/><circle r="4.5"/><text x="${left ? -12 : 12}" y="4.5" text-anchor="${left ? 'end' : 'start'}">${s.name}</text></g>`;
    });
    const bar = 5 * pxPerKm;
    const bx = W - (W >= 560 ? 44 : 20) - bar, by = W >= 560 ? 104 : 62;
    const deco = `<path class="map__deco" d="M${bx} ${by - 4}v4h${bar}v-4"/><text class="map__deco-t" x="${bx + bar / 2}" y="${by + 15}" text-anchor="middle">5 km</text>`
      + `<path class="map__deco" d="M${bx + bar} ${by - 44}v24m-4-18 4-6 4 6"/><text class="map__deco-t" x="${bx + bar}" y="${by - 50}" text-anchor="middle">N</text>`;
    const townG = `<g class="map__town" transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)})"><rect x="-4.5" y="-4.5" width="9" height="9" transform="rotate(45)"/><text x="-12" y="4" text-anchor="end">Chakrata</text></g>`;
    svg.innerHTML = routes + deco + townG + pins;
    apply(false);
  }

  function apply(animate) {
    const p = pts.find((q) => q.id === active) || pts[0];
    svg.querySelectorAll('.map__pin').forEach((el) => el.classList.toggle('is-on', el.dataset.pin === active));
    svg.querySelectorAll('[data-route]').forEach((el) => {
      const on = el.dataset.route === active;
      gsap.to(el, { strokeDashoffset: on ? 0 : 1, duration: animate ? (on ? 1.1 : 0.45) : 0, ease: on ? 'power2.out' : 'power2.in', overwrite: true });
    });
    nameEl.textContent = p.name;
    coordsEl.textContent = `${p.lat.toFixed(2)}° N, ${p.lon.toFixed(2)}° E`;
    gsap.to(shown, { alt: p.alt, duration: animate ? 0.9 : 0, ease: 'power3.out', overwrite: true, onUpdate: () => { altEl.textContent = Math.round(shown.alt).toLocaleString('en-IN'); } });
  }

  function render() { layout(); drawTopo(); drawSvg(); }

  render();
  let timer;
  let lastW = W;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { const w = root.getBoundingClientRect().width; if (Math.abs(w - lastW) > 2 || W >= 560) { lastW = w; render(); } }, 180);
  });

  return {
    setActive(id) { if (id === active) return; active = id; apply(true); },
    reveal() {
      if (revealed) return; revealed = true;
      const [tx, ty] = project(town.lat, town.lon);
      gsap.fromTo(canvas, { clipPath: `circle(0px at ${tx}px ${ty}px)` }, { clipPath: `circle(${Math.hypot(W, H)}px at ${tx}px ${ty}px)`, duration: 2.6, ease: 'power2.out', clearProps: 'clipPath' });
    },
  };
}
