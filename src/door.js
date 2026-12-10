// The tent door: two flaps of cloth and the zip that joins them.
// Cloth, tape, stitching and teeth are drawn on a canvas. The slider and its cord pull are a small SVG
// that is moved over the canvas, so the pull can swing without the whole door being redrawn.

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const CLOTH = ['#F3BC55', '#C88A2B', '#4E300B'];
const TAPE = '#2A1905';
const HARDWARE = 1.3;   // the slider is drawn a little larger than life so it reads from across the room
const STITCH = 'rgba(255, 228, 176, .58)';

export function createDoor({ canvas, slider, words = [], nav }) {
  const ctx = canvas.getContext('2d');
  const pull = slider.querySelector('.zip__pull');

  // z: how far the slider has travelled up the door.
  // s: how far the flaps are drawn back. 0 closed, 0.5 corners out at the walls, 1 tied back.
  // u: how far scrolling has pulled the whole door out of frame.  k: its scale.
  // a: angle of the pull in degrees. 0 hangs down, 180 points straight up (someone has hold of it).
  const st = { z: 0, s: 0, u: 0, k: 1, a: 0 };

  let W = 0, H = 0, dpr = 1, m = 1, cx = 0;
  let yRest = 0, yStop = 0, yFloor = 0, yTop = 0, xWall = 0, yText = 0;
  let pitch = 9, toothW = 4.3, toothIn = 6.5, toothOut = 4, tape = 13, jog = 4.5, slit = 9;
  let tooth = null, weave = null;
  let geo = null;
  const N = 60;
  const sx = new Float32Array(N + 1), sy = new Float32Array(N + 1), sl = new Float32Array(N + 1);

  function measure() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (W * H * dpr * dpr > 4.6e6) dpr = Math.sqrt(4.6e6 / (W * H));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    m = W < 700 ? 0.86 : 1;
    cx = W / 2;
    const navH = nav ? nav.offsetHeight : 64;
    yRest = H * 0.84;
    yStop = Math.max(H * 0.105, navH + 34 * m);
    yFloor = H * 1.02; yTop = -H * 0.02; xWall = -W * 0.02;
    if (words[0]) { const line = words[0].closest('p').getBoundingClientRect(); yText = line.top - r.top + line.height * 0.5; } else yText = H * 0.46;
    pitch = 9 * m; toothW = 4.3 * m; toothIn = 6.5 * m; toothOut = 4 * m; tape = 13 * m; jog = 4.5 * m; slit = 9 * m;
    buildSprites();
  }

  function buildSprites() {
    // one tooth: root on the tape at the left, rounded head to the right, lit from above
    const S = dpr * 1.3;
    const len = toothIn + toothOut;
    tooth = document.createElement('canvas');
    tooth.width = Math.ceil(len * S) + 2; tooth.height = Math.ceil(toothW * S) + 2;
    const t = tooth.getContext('2d');
    t.scale(S, S); t.translate(1 / S, 1 / S);
    const g = t.createLinearGradient(0, 0, 0, toothW);
    g.addColorStop(0, '#FBFDFC'); g.addColorStop(0.42, '#CBD5D8'); g.addColorStop(1, '#6C7A81');
    const r = toothW * 0.42;
    t.beginPath();
    t.moveTo(0, toothW * 0.1); t.lineTo(len - r, 0); t.quadraticCurveTo(len, 0, len, r);
    t.lineTo(len, toothW - r); t.quadraticCurveTo(len, toothW, len - r, toothW); t.lineTo(0, toothW * 0.9);
    t.closePath();
    t.fillStyle = g; t.fill();
    t.lineWidth = 0.7; t.strokeStyle = 'rgba(22, 16, 6, .7)'; t.stroke();
    t.fillStyle = 'rgba(255, 255, 255, .7)'; t.fillRect(len * 0.5, toothW * 0.16, len * 0.34, toothW * 0.16);

    // ripstop: the fine square grid woven into tent cloth
    const cell = Math.round(7 * m * dpr);
    weave = document.createElement('canvas');
    weave.width = weave.height = cell;
    const w = weave.getContext('2d');
    w.fillStyle = 'rgba(58, 32, 2, .055)'; w.fillRect(0, 0, cell, 1); w.fillRect(0, 0, 1, cell);
    w.fillStyle = 'rgba(255, 236, 180, .03)'; w.fillRect(0, 1, cell, 1); w.fillRect(1, 0, 1, cell);
  }

  // The free edge of the left flap is one cubic curve running down from the slider.
  function geom() {
    const { z, s, u } = st;
    const ys0 = lerp(yRest, yStop, z);
    const L = yFloor - ys0;
    let p1, p2, p3;
    if (s <= 0.5) {
      const t = s / 0.5;
      p1 = [cx - jog - t * 0.012 * W, ys0 + lerp(0.36, 0.30, t) * L];
      p2 = [lerp(cx - jog - slit * 0.55, cx - 0.16 * W, t), ys0 + lerp(0.70, 0.64, t) * L];
      p3 = [lerp(cx - jog - slit, xWall, t), yFloor];
    } else {
      const t = (s - 0.5) / 0.5;
      p1 = [cx - jog - 0.012 * W, lerp(ys0 + 0.30 * L, ys0 + 0.105 * H, t)];
      p2 = [lerp(cx - 0.16 * W, 0.315 * W, t), lerp(ys0 + 0.64 * L, Math.max(0.32 * H, ys0 + 0.1 * H), t)];
      p3 = [xWall, lerp(yFloor, Math.max(0.35 * H, ys0 + 0.12 * H), t)];
    }
    let ys = ys0;
    if (u > 0) {
      ys = lerp(ys0, -H * 0.14, u);
      p1 = [lerp(p1[0], 0.36 * W, u), lerp(p1[1], yTop, u)];
      p2 = [lerp(p2[0], 0.12 * W, u), lerp(p2[1], yTop, u)];
      p3 = [lerp(p3[0], xWall, u), lerp(p3[1], yTop, u)];
    }
    const a0 = [cx - jog, ys + 5 * m];
    const onFloor = s <= 0.5 && u === 0;

    // sample the edge so teeth can be set at even spacing along it
    let len = 0;
    for (let i = 0; i <= N; i++) {
      const t = i / N, q = 1 - t;
      const x = q * q * q * a0[0] + 3 * q * q * t * p1[0] + 3 * q * t * t * p2[0] + t * t * t * p3[0];
      const y = q * q * q * a0[1] + 3 * q * q * t * p1[1] + 3 * q * t * t * p2[1] + t * t * t * p3[1];
      if (i) len += Math.hypot(x - sx[i - 1], y - sy[i - 1]);
      sx[i] = x; sy[i] = y; sl[i] = len;
    }
    return { ys0, ys, shift: ys - ys0, a0, p1, p2, p3, onFloor, close: onFloor ? yFloor : p3[1], len };
  }

  // the left flap's outline (the right flap is the same thing drawn mirrored)
  function flapPath(g) {
    ctx.beginPath();
    ctx.moveTo(xWall, yTop); ctx.lineTo(cx, yTop); ctx.lineTo(cx, g.ys - 6 * m); ctx.lineTo(g.a0[0], g.a0[1]);
    ctx.bezierCurveTo(g.p1[0], g.p1[1], g.p2[0], g.p2[1], g.p3[0], g.p3[1]);
    ctx.lineTo(xWall, g.close);
    ctx.closePath();
  }
  // the seam itself: closed zip from the top stop to the slider, then the free edge
  function seamPath(g, from) {
    ctx.beginPath();
    ctx.moveTo(cx, from); ctx.lineTo(cx, g.ys - 6 * m); ctx.lineTo(g.a0[0], g.a0[1]);
    ctx.bezierCurveTo(g.p1[0], g.p1[1], g.p2[0], g.p2[1], g.p3[0], g.p3[1]);
  }
  // the same line moved d pixels into the cloth
  function insetPath(g, d, from) {
    ctx.beginPath();
    ctx.moveTo(cx - d, from); ctx.lineTo(cx - d, g.ys - 6 * m);
    for (let i = 1; i <= N; i++) {
      const j = Math.min(N, i + 1), h = Math.max(0, i - 1);
      let tx = sx[j] - sx[h], ty = sy[j] - sy[h];
      const n = Math.hypot(tx, ty) || 1; tx /= n; ty /= n;
      ctx.lineTo(sx[i] - ty * d, sy[i] + tx * d);
    }
  }

  function drawFlap(g) {
    const top = yStop + g.shift; // where the top stop sits right now
    flapPath(g);
    const grd = ctx.createLinearGradient(cx, yTop + 0.75 * (g.close - yTop), xWall, yTop);
    grd.addColorStop(0, CLOTH[0]); grd.addColorStop(0.38, CLOTH[1]); grd.addColorStop(1, CLOTH[2]);
    ctx.fillStyle = grd; ctx.fill();

    ctx.save();
    ctx.clip();

    // weave, carried along with the cloth as it is drawn aside
    const pat = ctx.createPattern(weave, 'repeat');
    const carry = (g.p2[0] - cx) * 0.55;
    pat.setTransform(new DOMMatrix().translateSelf(carry, g.shift).scaleSelf(1 / dpr));
    ctx.fillStyle = pat; ctx.fillRect(xWall, yTop, cx - xWall, yFloor - yTop);

    // folds gathering towards the tie as the flap is drawn back
    const f = st.u > 0 ? smooth(0.5, 1, st.s) * (1 - st.u) : smooth(0.5, 1, st.s);
    if (f > 0.01) {
      ctx.lineCap = 'round';
      for (let i = 1; i <= 3; i++) {
        const q = i / 4;
        const x0 = lerp(cx, xWall, q * 0.8);
        ctx.beginPath();
        ctx.moveTo(x0, yTop);
        ctx.bezierCurveTo(x0, lerp(yTop, g.p1[1], 1 - q * 0.7), lerp(g.p2[0], xWall, q * 0.5), lerp(g.p2[1], yTop, q * 0.62), g.p3[0], lerp(g.p3[1], yTop, q * 0.2));
        // a broad soft shadow built from a few passes, so the fold has no hard edge
        for (const [w, a] of [[110, 0.022], [72, 0.026], [40, 0.03], [16, 0.03]]) { ctx.lineWidth = w * m * lerp(1, 0.55, q); ctx.strokeStyle = `rgba(52, 28, 2, ${a * f})`; ctx.stroke(); }
      }
    }

    // the seam sits a little proud of the cloth: soft shadow beside it
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    seamPath(g, top - 7 * m);
    for (const w of [34, 22, 10]) { ctx.lineWidth = 2 * (tape + w * m); ctx.strokeStyle = 'rgba(64, 34, 3, .06)'; ctx.stroke(); }
    // tape
    ctx.lineWidth = 2 * tape; ctx.strokeStyle = TAPE; ctx.stroke();
    ctx.lineWidth = 2 * (tape - 1.2 * m); ctx.strokeStyle = '#33200A'; ctx.stroke();
    // stitching, and the bar tack that closes the top of the zip
    insetPath(g, tape - 3.4 * m, top - 3 * m);
    ctx.setLineDash([5 * m, 3.2 * m]); ctx.lineWidth = 1.15 * m; ctx.strokeStyle = STITCH; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - tape * 0.95, top - 11 * m); ctx.lineTo(cx, top - 11 * m);
    ctx.setLineDash([1.3 * m, 1.3 * m]); ctx.lineWidth = 3.4 * m; ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawTeeth(g, offset) {
    const top = yStop + g.shift;
    const len = toothIn + toothOut;
    const hidden = 12 * m;         // the slider body covers this much seam either side of itself
    let i = 0;
    for (let q = offset; ; q += pitch) {
      const y0 = yStop + q;        // where this tooth sits on the closed door
      if (y0 > yFloor + 20) break;
      const below = y0 - g.ys0;    // distance along the seam past the slider
      if (below < -hidden) {
        ctx.drawImage(tooth, cx - toothIn, top + q - toothW / 2, len, toothW);
      } else if (below > hidden * 0.4) {
        const d = below - 5 * m;
        if (d > g.len) break;
        while (i < N - 1 && sl[i + 1] < d) i++;
        const span = sl[i + 1] - sl[i] || 1, t = (d - sl[i]) / span;
        const x = lerp(sx[i], sx[i + 1], t), y = lerp(sy[i], sy[i + 1], t);
        let tx = sx[i + 1] - sx[i], ty = sy[i + 1] - sy[i];
        const n = Math.hypot(tx, ty) || 1; tx /= n; ty /= n;
        ctx.save();
        ctx.transform(ty, -tx, tx, ty, x, y);   // x axis points out of the cloth, into the opening
        ctx.drawImage(tooth, -toothIn, -toothW / 2, len, toothW);
        ctx.restore();
      }
    }
  }

  function drawStops(g) {
    const y = yStop + g.shift - 8 * m;
    const grd = ctx.createLinearGradient(0, y, 0, y + 6 * m);
    grd.addColorStop(0, '#FBFDFC'); grd.addColorStop(1, '#75838A');
    ctx.fillStyle = grd; ctx.strokeStyle = 'rgba(22, 16, 6, .7)'; ctx.lineWidth = 0.7;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx - toothIn - 1.5 * m, y, toothIn + 0.5 * m, 6 * m, 1.6 * m);
    else ctx.rect(cx - toothIn - 1.5 * m, y, toothIn + 0.5 * m, 6 * m);
    ctx.fill(); ctx.stroke();
  }

  function mirror() { ctx.translate(W, 0); ctx.scale(-1, 1); }

  function draw() {
    geo = geom();
    const g = geo, k = st.k;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (st.u < 1) {
      if (k !== 1) { ctx.translate(cx, 0); ctx.scale(k, k); ctx.translate(-cx, 0); }
      drawFlap(g);
      ctx.save(); mirror(); drawFlap(g); ctx.restore();
      drawTeeth(g, 0); drawStops(g);
      ctx.save(); mirror(); drawTeeth(g, pitch / 2); drawStops(g); ctx.restore();
    }

    // slider
    const y = g.ys * k;
    if (y < -90 || st.u >= 1) slider.style.visibility = 'hidden';
    else {
      slider.style.visibility = 'visible';
      slider.style.transform = `translate(${(cx - 30).toFixed(2)}px, ${(y - 30).toFixed(2)}px) scale(${(k * m * HARDWARE).toFixed(4)})`;
    }
    pull.setAttribute('transform', `rotate(${st.a.toFixed(2)})`);

    // the two words are printed on the cloth, one on each flap, so they go where the cloth goes
    if (words.length === 2) {
      let dx = 0, rot = 0, alpha = 1;
      if (g.ys0 < yText && st.u === 0) {
        let hit = -1;
        for (let i = 0; i < N; i++) if (sy[i] <= yText && sy[i + 1] > yText) { hit = i; break; }
        if (hit < 0) alpha = 0;
        else {
          const t = (yText - sy[hit]) / (sy[hit + 1] - sy[hit] || 1);
          dx = lerp(sx[hit], sx[hit + 1], t) - (cx - jog);
          rot = Math.atan2(-(sx[hit + 1] - sx[hit]), sy[hit + 1] - sy[hit]) * 0.55;
          alpha = 1 - smooth(0.08 * W, 0.3 * W, -dx);
        }
      } else if (st.u > 0) alpha = 0;
      words[0].style.transform = `translate(${dx.toFixed(1)}px, ${(-dx * 0.12).toFixed(1)}px) rotate(${rot.toFixed(4)}rad)`;
      words[1].style.transform = `translate(${(-dx).toFixed(1)}px, ${(-dx * 0.12).toFixed(1)}px) rotate(${(-rot).toFixed(4)}rad)`;
      words[0].style.opacity = words[1].style.opacity = alpha.toFixed(3);
    }
  }

  // Path of the opening between the flaps, for anything that should only show outside the tent.
  function clip(c, w, h) {
    if (!geo || st.u >= 1) return false;
    const g = geo, k = st.k;
    const X = (x) => cx + (x - cx) * k, Y = (y) => y * k;
    c.save();
    c.beginPath();
    c.moveTo(X(g.a0[0]), Y(g.a0[1]));
    c.bezierCurveTo(X(g.p1[0]), Y(g.p1[1]), X(g.p2[0]), Y(g.p2[1]), X(g.p3[0]), Y(g.p3[1]));
    if (!g.onFloor) { c.lineTo(-20, Y(g.close)); c.lineTo(-20, h + 20); c.lineTo(w + 20, h + 20); c.lineTo(w + 20, Y(g.close)); }
    c.lineTo(X(W - g.p3[0]), Y(g.p3[1]));
    c.bezierCurveTo(X(W - g.p2[0]), Y(g.p2[1]), X(W - g.p1[0]), Y(g.p1[1]), X(W - g.a0[0]), Y(g.a0[1]));
    c.closePath();
    c.clip();
    // and not over the slider or its pull, which hang inside the door
    const r = (st.a * Math.PI) / 180, s = k * m * HARDWARE, py = Y(g.ys);
    c.beginPath();
    c.rect(-40, -40, w + 80, h + 80);
    c.arc(cx, py, 24 * s, 0, Math.PI * 2);
    c.arc(cx - Math.sin(r) * 26 * s, py + Math.cos(r) * 26 * s, 13 * s, 0, Math.PI * 2);
    c.arc(cx - Math.sin(r) * 47 * s, py + Math.cos(r) * 47 * s, 15 * s, 0, Math.PI * 2);
    c.clip('evenodd');
    return true;
  }

  // Let go of the pull: it drops from wherever it is and swings until it hangs still.
  let swinging = null;
  function release(ticker) {
    if (swinging) return;
    let th = (st.a * Math.PI) / 180, om = -1.6;
    swinging = (time, delta) => {
      const dt = Math.min(0.032, (delta || 16) / 1000);
      for (let i = 0; i < 2; i++) {
        om += (-62 * Math.sin(th) - 2.7 * om) * (dt / 2);
        th += om * (dt / 2);
      }
      st.a = (th * 180) / Math.PI;
      pull.setAttribute('transform', `rotate(${st.a.toFixed(2)})`);
      if (Math.abs(th) < 0.004 && Math.abs(om) < 0.02) { st.a = 0; pull.setAttribute('transform', 'rotate(0)'); ticker.remove(swinging); swinging = null; }
    };
    ticker.add(swinging);
  }

  measure();
  let raf = 0;
  window.addEventListener('resize', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { measure(); draw(); }); });

  return { st, draw, clip, release };
}
