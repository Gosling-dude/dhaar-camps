import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { BRAND, PRICING, SPOTS, SEASONS, STEPS, KIT, MEALS, FAQS, CREDITS } from './data.js';
import { createAmbient } from './ambient.js';
import { createMap } from './map.js';
import { createDoor } from './door.js';
import { createRange } from './range.js';
import { nextMorning } from './sun.js';
import { icon } from './icons.js';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const media = (file) => `${import.meta.env.BASE_URL}media/${file}`;
const lerp = (a, b, t) => a + (b - a) * t;
const deg = (v) => String(Math.round(v)).replace('-', '−');

// Which pairs of widths each picture was exported at (see scripts/build-media.sh).
const WIDE = ['season-winter', 'season-monsoon', 'season-autumn'];
const TALL = ['season-spring'];
function picture(name, alt, sizes, pos) {
  const [small, large] = WIDE.includes(name) ? [960, 1920] : TALL.includes(name) ? [700, 1200] : [800, 1600];
  return `<img src="${media(`${name}-${small}.webp`)}" srcset="${media(`${name}-${small}.webp`)} ${small}w, ${media(`${name}-${large}.webp`)} ${large}w" sizes="${sizes}" alt="${alt}" loading="lazy" decoding="async"${pos ? ` style="object-position:${pos}"` : ''}>`;
}

let lenis = null;
let ambient = null;
let view = null;
let seasonAmbient = SEASONS[0].ambient;

function scrollToTarget(target) {
  if (!target) return;
  if (lenis) lenis.scrollTo(target, { duration: 1.5, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}

/* ------------------------------------------------------------------ content */
function renderContent() {
  $('#spots-list').innerHTML = SPOTS.map((s) => `
    <article class="spot" data-spot="${s.id}">
      <figure class="spot__fig${s.tall ? ' spot__fig--tall' : ''}" data-reveal><video muted loop playsinline preload="none" poster="${media(`${s.video}-poster.webp`)}" data-src="${media(`${s.video}.mp4`)}" data-lazy data-speed="0.8" aria-label="${s.alt_text}"></video></figure>
      <p class="spot__tag">${s.tag}</p>
      <h3 class="spot__name">${s.name}</h3>
      <p class="spot__body">${s.body}</p>
      <dl class="facts">
        <div><dt>Height</dt><dd>${s.alt.toLocaleString('en-IN')} m</dd></div>
        <div><dt>Getting there</dt><dd>${s.distance}</dd></div>
        <div><dt>Best in</dt><dd>${s.best}</dd></div>
      </dl>
      <button class="link" type="button" data-book="${s.id}">Camp at ${s.name}</button>
    </article>`).join('');

  $('#steps').innerHTML = STEPS.map((s) => `<li><div><h3>${s.t}</h3><p>${s.d}</p></div></li>`).join('');
  const item = (k) => `<li>${icon(k.icon)}<div><h4>${k.t}</h4><p>${k.d}</p></div></li>`;
  $('#kit').innerHTML = KIT.map(item).join('');
  $('#meals').innerHTML = MEALS.map(item).join('');

  $('#faq').innerHTML = FAQS.map((f) => `<details><summary>${f.q}</summary><p>${f.a}</p></details>`).join('');
  $('#credits-list').innerHTML = CREDITS.map(([what, who, where]) => `<li><span>${what}</span><span>${who}, ${where}</span></li>`).join('');
  $('#f-spot').innerHTML = SPOTS.map((s) => `<option value="${s.id}">${s.name}</option>`).join('');
}

/* --------------------------------------------------------------------- hero */
function initHero() {
  const door = createDoor({ canvas: $('.flaps'), slider: $('.zip'), words: $$('.gm i'), nav: $('#nav') });
  const st = door.st;
  if (reduce) { st.z = 1; st.s = 1; }
  door.draw();
  let dirty = false;
  const draw = () => { dirty = true; };
  gsap.ticker.add(() => { if (dirty) { dirty = false; door.draw(); } });

  // Snow belongs outside the tent, so the weather canvas is clipped to the door opening.
  if (ambient) ambient.setClip((ctx, w, h) => (window.scrollY > $('.hero').offsetHeight ? false : door.clip(ctx, w, h)));

  const video = $('.hero__video');
  if (reduce) return;
  video.play().catch(() => {});

  gsap.set('.hero .line__in', { yPercent: 118 });
  gsap.set(['.hero__lede', '.hero__cta', '.hero__meta', '.hero__hint p'], { autoAlpha: 0, y: 18 });
  gsap.set('.nav', { autoAlpha: 0, y: -14 });
  gsap.set('.hero__media', { scale: 1.22 });
  gsap.set('.gm', { opacity: 0, y: 14 });

  // Someone takes hold of the pull, runs the zip up the door, and lets go. The flaps follow the slider.
  const intro = gsap.timeline({ paused: true });
  intro
    .to('.hero__morning', { opacity: 1, duration: 0.01 })
    .to('.gm', { opacity: 1, y: 0, duration: 0.75, stagger: 0.1, ease: 'power3.out' })
    .addLabel('grab', '+=0.12')
    .to(st, { a: 174, duration: 0.3, ease: 'power2.out', onUpdate: draw }, 'grab')
    .addLabel('open', 'grab+=0.26')
    .to(st, { z: 1, duration: 1.45, ease: 'power2.inOut', onUpdate: draw }, 'open')
    .to(st, { s: 1, duration: 2.1, ease: 'power4.inOut', onUpdate: draw }, 'open+=0.1')
    .call(() => door.release(gsap.ticker), null, 'open+=1.33')
    .to('.hero__media', { scale: 1, duration: 2.6, ease: 'expo.out' }, 'open+=0.5')
    .to('.hero .line__in', { yPercent: 0, duration: 1.3, stagger: 0.11, ease: 'expo.out' }, 'open+=1.5')
    .to(['.hero__lede', '.hero__cta', '.hero__meta', '.hero__hint p'], { autoAlpha: 1, y: 0, duration: 1, stagger: 0.09, ease: 'power3.out' }, 'open+=1.95')
    .to('.nav', { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 'open+=1.4');

  const videoReady = new Promise((res) => {
    if (video.readyState >= 2) return res();
    video.addEventListener('loadeddata', res, { once: true });
    setTimeout(res, 2200);
  });
  // arriving part-way down the page (a reload, or a link to a section): skip straight to the opened door
  Promise.all([document.fonts.ready, videoReady]).then(() => {
    if (window.scrollY > window.innerHeight * 0.5) intro.progress(1); else intro.play();
  });

  // anyone who scrolls on before the door has finished opening gets the finished door, nav and all
  ScrollTrigger.create({ trigger: '.hero', start: () => `top+=${window.innerHeight * 0.5} top`, once: true, onEnter: () => intro.progress(1) });

  // Scrolling pulls the flaps right away, as if you step out through the door.
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: 0.5 } })
    .to(st, { u: 1, k: 1.3, duration: 0.62, ease: 'power1.in', onUpdate: draw }, 0)
    .to('.hero__video', { scale: 1.12, duration: 1, ease: 'none' }, 0)
    .to('.hero__hint', { opacity: 0, duration: 0.1, ease: 'none' }, 0.02)
    .to('.hero__fore', { yPercent: -7, opacity: 0, duration: 0.3, ease: 'power1.in' }, 0.7);
}

/* ------------------------------------------------------- themes and the clock */
function initThemes() {
  const setTheme = (sec) => {
    root.dataset.theme = sec.dataset.theme;
    const a = sec.dataset.ambient;
    if (ambient) ambient.setMode(a === 'season' ? seasonAmbient : a || 'none');
  };
  $$('[data-theme]').filter((e) => e !== root).forEach((sec) => {
    ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => self.isActive && setTheme(sec) });
  });
}

// While one of the full-screen films is under the nav, the nav goes clear and light.
const FILMS = ['.hero', '.fire__pin', '.night__pin'];
function updateNav() {
  const over = FILMS.some((sel) => { const r = $(sel).getBoundingClientRect(); return r.top <= 44 && r.bottom > 44; });
  if ((root.dataset.over === 'film') !== over) root.dataset.over = over ? 'film' : '';
}

function initClock() {
  const clock = $('.clock'), timeEl = $('.clock__time'), dot = $('.clock__dot');
  const stops = $$('[data-clock]').map((el) => { const [h, m] = el.dataset.clock.split(':').map(Number); return { el, min: h * 60 + m, top: 0 }; });
  // the first stop is pinned to the very top of the page, so the day starts on its own time
  const measure = () => stops.forEach((s, i) => { s.top = i === 0 ? window.innerHeight * 0.45 : s.el.getBoundingClientRect().top + window.scrollY; });
  let lastText = '';
  function update() {
    const y = window.scrollY + window.innerHeight * 0.45;
    let i = 0;
    while (i < stops.length - 1 && y >= stops[i + 1].top) i++;
    const a = stops[i], b = stops[i + 1];
    const end = document.documentElement.scrollHeight;
    const t = b ? Math.min(1, Math.max(0, (y - a.top) / (b.top - a.top))) : Math.min(1, Math.max(0, (y - a.top) / (end - a.top)));
    const min = b ? lerp(a.min, b.min, t) : a.min + t * 20;
    const day = Math.round(min) % 1440;
    const h = Math.floor(day / 60), m = day % 60;
    const text = `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
    if (text !== lastText) { timeEl.textContent = text; lastText = text; }
    // December light at Chakrata: sun from about 7:05 to 17:20 across the arc, then the moon
    const sunUp = 425, sunDown = 1040;
    const isDay = day >= sunUp && day < sunDown;
    const p = isDay ? (day - sunUp) / (sunDown - sunUp) : ((day - sunDown + 1440) % 1440) / (1440 - (sunDown - sunUp));
    const ang = Math.PI * (1 - p);
    dot.setAttribute('cx', (24 + 20 * Math.cos(ang)).toFixed(2));
    dot.setAttribute('cy', (25 - 20 * Math.sin(ang)).toFixed(2));
    clock.classList.toggle('is-night', !isDay);
  }
  measure(); update();
  ScrollTrigger.addEventListener('refresh', () => { measure(); update(); });
  return update;
}

/* ------------------------------------------------------------ 8:15, the idea */
function initStatement() {
  const el = $('.statement');
  if (!el || reduce) return;
  const split = SplitText.create(el, { type: 'words', wordsClass: 'w' });
  const words = split.words;
  const lastIn = (sel) => Math.max(...$$(`${sel} .w`, el).map((w) => words.indexOf(w)));
  gsap.set(words, { opacity: 0.14 });
  gsap.set(['.was', '.now'], { '--p': 0 });
  gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: 0.4 } })
    .to(words, { opacity: 1, duration: 0.3, stagger: 0.1, ease: 'none' }, 0)
    .to('.was', { '--p': 1, duration: 0.6, ease: 'power2.out' }, (lastIn('.was') + 2) * 0.1)
    .to('.now', { '--p': 1, duration: 0.6, ease: 'power2.out' }, (lastIn('.now') + 1) * 0.1);
}

function tripCost({ nights, people, meals }) {
  const rate = PRICING.tent + (meals ? PRICING.meals : 0);
  const dhaar = rate * people * nights;
  const hotel = Math.ceil(people / PRICING.hotelRoomSleeps) * PRICING.hotelRoom * nights;
  return { rate, dhaar, hotel };
}

function initCalc() {
  const form = $('#calc');
  const state = { nights: 2, people: 2, meals: true };
  const out = { hotel: $('[data-out="hotel"]', form), dhaar: $('[data-out="dhaar"]', form), keep: $('[data-out="keep"]', form) };
  const bar = $('[data-bar="dhaar"]', form);
  const shown = { hotel: 0, dhaar: 0, keep: 0 };
  function update(animate) {
    const { dhaar, hotel } = tripCost(state);
    gsap.to(shown, {
      hotel, dhaar, keep: hotel - dhaar, duration: animate && !reduce ? 0.8 : 0, ease: 'power3.out', overwrite: true,
      onUpdate: () => { out.hotel.textContent = inr(shown.hotel); out.dhaar.textContent = inr(shown.dhaar); out.keep.textContent = inr(shown.keep); },
    });
    bar.style.transform = `scaleX(${Math.max(0.03, dhaar / hotel).toFixed(3)})`;
  }
  $$('.stepper', form).forEach((stp) => {
    const key = stp.dataset.key, min = +stp.dataset.min, max = +stp.dataset.max, val = $('.stepper__val', stp);
    $$('.stepper__btn', stp).forEach((btn) => btn.addEventListener('click', () => {
      state[key] = Math.min(max, Math.max(min, state[key] + +btn.dataset.step));
      val.textContent = state[key];
      if (!reduce) gsap.fromTo(val, { y: +btn.dataset.step > 0 ? 10 : -10, opacity: 0.3 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
      update(true);
    }));
  });
  $('#calc-meals').addEventListener('change', (e) => { state.meals = e.target.checked; update(true); });
  update(false);
  if (!reduce) {
    gsap.set(bar, { transform: 'scaleX(1)' });
    ScrollTrigger.create({ trigger: form, start: 'top 75%', once: true, onEnter: () => update(true) });
  }
}

/* ------------------------------------------------------------- 12:10, spots */
function initSpots() {
  const map = createMap($('#map'), SPOTS, BRAND.town);
  ScrollTrigger.create({ trigger: '#map', start: 'top 80%', once: true, onEnter: () => map.reveal() });
  $$('.spot').forEach((el) => {
    ScrollTrigger.create({
      trigger: el, start: 'top 62%', end: 'bottom 62%',
      onToggle: (self) => { if (self.isActive) map.setActive(el.dataset.spot); },
      onLeaveBack: () => { if (el === $('.spot')) map.setActive('town'); },
    });
  });
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-book]');
    if (!btn) return;
    const sel = $('#f-spot');
    sel.value = btn.dataset.book;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    scrollToTarget($('#book'));
  });
}

/* ------------------------------------------------------------ 2:00, seasons */
function initSeasons() {
  const tabs = $('#season-tabs'), mediaBox = $('#season-media'), text = $('#season-text');
  tabs.innerHTML = SEASONS.map((s, i) => `<button class="season-tab" role="tab" type="button" id="tab-${s.id}" aria-selected="${i === 0}" aria-controls="season-text" tabindex="${i === 0 ? 0 : -1}">${s.name}</button>`).join('') + '<span class="seasons__ink" aria-hidden="true"></span>';
  mediaBox.innerHTML = SEASONS.map((s, i) => `<div class="season-shot${i === 0 ? ' is-on' : ''}" data-shot="${s.id}">${
    s.video
      ? `<video muted loop playsinline preload="none" poster="${media(`${s.video}-poster.webp`)}" data-src="${media(`${s.video}.mp4`)}" data-lazy aria-label="${s.alt_text}"></video>`
      : picture(s.img, s.alt_text, '(min-width: 900px) 56vw, 92vw')
  }</div>`).join('');
  const ink = $('.seasons__ink', tabs), btns = $$('.season-tab', tabs), shots = $$('.season-shot', mediaBox);
  let current = -1, z = 1;

  const panel = (s) => `
    <p class="season__months">${s.months}</p>
    <h3 class="season__line">${s.line}</h3>
    <p class="season__temp"><b><span data-lo>${deg(s.temp[0])}</span>° to <span data-hi>${deg(s.temp[1])}</span>°C</b><small>typical night low and day high</small></p>
    <p class="season__body">${s.body}</p>
    <p class="season__bring"><span>Bring</span> ${s.bring}</p>`;

  function moveInk(i) { const b = btns[i]; ink.style.width = `${b.offsetWidth}px`; ink.style.transform = `translateX(${b.offsetLeft}px)`; }

  function select(i, animate) {
    if (i === current) return;
    const s = SEASONS[i], prev = SEASONS[current];
    btns.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    moveInk(i);
    const shot = shots[i];
    shot.style.zIndex = ++z;
    if (animate && !reduce) {
      gsap.fromTo(shot, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, ease: 'expo.inOut' });
      gsap.fromTo(shot.firstElementChild, { scale: 1.18 }, { scale: 1, duration: 1.6, ease: 'expo.out' });
      gsap.to(text, { opacity: 0, y: 10, duration: 0.2, ease: 'power1.in', onComplete: () => {
        text.innerHTML = panel(s);
        const lo = $('[data-lo]', text), hi = $('[data-hi]', text), v = { lo: prev ? prev.temp[0] : s.temp[0], hi: prev ? prev.temp[1] : s.temp[1] };
        gsap.to(v, { lo: s.temp[0], hi: s.temp[1], duration: 0.9, ease: 'power3.out', onUpdate: () => { lo.textContent = deg(v.lo); hi.textContent = deg(v.hi); } });
        gsap.to(text, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' });
      } });
    } else {
      shot.style.clipPath = 'inset(0% 0% 0% 0%)';
      text.innerHTML = panel(s);
    }
    text.setAttribute('aria-labelledby', `tab-${s.id}`);
    current = i;
    seasonAmbient = s.ambient;
    if (ambient && root.dataset.theme === 'noon') ambient.setMode(seasonAmbient);
  }

  btns.forEach((b, i) => {
    b.addEventListener('click', () => select(i, true));
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      const k = (i + d + btns.length) % btns.length;
      btns[k].focus(); select(k, true);
    });
  });
  select(0, false);
  document.fonts.ready.then(() => moveInk(Math.max(0, current)));
  window.addEventListener('resize', () => moveInk(Math.max(0, current)));
}

/* ------------------------------------------------- pictures, video, headings */
function initMedia() {
  // video is fetched only when it is about to be seen, and paused when it is not
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) {
        if (!v.src && v.dataset.src) v.src = v.dataset.src;
        if (!reduce) v.play().catch(() => {});
      } else if (!v.paused) v.pause();
    });
  }, { rootMargin: '25% 0px' });
  $$('video[data-lazy]').forEach((v) => io.observe(v));
  const hero = $('.hero__video');
  new IntersectionObserver(([e]) => { if (reduce) return; if (e.isIntersecting) hero.play().catch(() => {}); else hero.pause(); }).observe(hero);
}

function initReveals() {
  if (reduce) return;
  $$('[data-reveal]').forEach((fig) => {
    const inner = fig.firstElementChild;
    const drift = inner && inner.dataset.speed ? +inner.dataset.speed : 0;
    gsap.timeline({ scrollTrigger: { trigger: fig, start: 'top 86%', once: true } })
      .to(fig, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.out' }, 0)
      .to(inner, { scale: drift ? 1.14 : 1, duration: 1.9, ease: 'expo.out' }, 0);
    if (drift) gsap.fromTo(inner, { yPercent: -5 * drift }, { yPercent: 5 * drift, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  $$('[data-split]').forEach((h) => {
    SplitText.create(h, {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, { yPercent: 112, duration: 1.2, stagger: 0.09, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%', once: true } }),
    });
  });

  // icons draw themselves in, once
  ['#kit', '#meals'].forEach((sel) => {
    gsap.to(`${sel} .ico path`, { strokeDashoffset: 0, duration: 1.3, stagger: 0.045, ease: 'power2.inOut', scrollTrigger: { trigger: sel, start: 'top 82%', once: true } });
  });
}

/* ------------------------------------------------------------------- footer */
function initFooter() {
  const { when, light, sun } = nextMorning(BRAND.town);
  $('#first-light').textContent = `${when} in Chakrata that is ${light}, with the sun up at ${sun}.`;

  // the view is heavy, so it is only made when the end of the page is near
  const foot = $('.foot');
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    createRange({ canvas: $('.foot__view'), foot, scene: $('.foot__scene'), media, still: reduce }).then((v) => {
      if (!v) return;
      view = v;
      foot.classList.add('has-view');
      // the light comes up on the peaks as the last of the page scrolls in
      if (!reduce) ScrollTrigger.create({ trigger: '.foot', start: 'top 60%', end: 'bottom bottom', scrub: true, onUpdate: (s) => v.setDawn(s.progress), onRefresh: (s) => v.setDawn(s.progress) });
    }).catch((err) => console.warn('Footer view not drawn:', err));
  }, { rootMargin: '150% 0px' }).observe(foot);
}

function initFilms() {
  if (reduce) return;
  [['.fire__pin', '.fire__video', '.fire__copy'], ['.night__pin', '.night__video', '.night__copy']].forEach(([pin, film, copy]) => {
    gsap.timeline({ scrollTrigger: { trigger: pin, start: 'top bottom', end: 'bottom bottom', scrub: 0.4 } })
      .fromTo(film, { scale: 1.16 }, { scale: 1, duration: 1, ease: 'none' }, 0)
      .to(copy, { yPercent: -22, opacity: 0, duration: 0.2, ease: 'power1.in' }, 0.8);
  });
}

/* ------------------------------------------------------------------ retries */
// On a patchy connection a picture or clip can fail once. Hide the broken-image mark and ask again.
function initRetries() {
  document.addEventListener('error', (e) => {
    const el = e.target;
    const isImg = el instanceof HTMLImageElement, isVideo = el instanceof HTMLVideoElement;
    if (!isImg && !isVideo) return;
    const n = +(el.dataset.retry || 0);
    if (n >= 4) return;
    el.dataset.retry = n + 1;
    const bust = (u) => `${u.split('?')[0]}?r=${n + 1}`;
    if (isImg) el.style.visibility = 'hidden';
    setTimeout(() => {
      if (isImg) {
        if (el.getAttribute('srcset')) el.setAttribute('srcset', el.getAttribute('srcset').split(',').map((part) => { const [u, d] = part.trim().split(/\s+/); return `${bust(u)} ${d || ''}`.trim(); }).join(', '));
        el.setAttribute('src', bust(el.getAttribute('src')));
      } else if (el.dataset.src) {
        el.src = bust(el.dataset.src); el.load();
        if (!reduce) el.play().catch(() => {});
      }
    }, 1200 * (n + 1));
  }, true);
  document.addEventListener('load', (e) => { if (e.target instanceof HTMLImageElement) e.target.style.visibility = ''; }, true);
  // the season photos sit behind tabs; have them ready before anyone clicks
  ScrollTrigger.create({ trigger: '#seasons', start: 'top 250%', once: true, onEnter: () => $$('#season-media img').forEach((img) => { img.loading = 'eager'; }) });
}

/* ------------------------------------------------------------------ credits */
function initCredits() {
  const sheet = $('#credits');
  const open = () => { if (sheet.showModal) sheet.showModal(); else sheet.setAttribute('open', ''); if (lenis) lenis.stop(); };
  $('#credits-open').addEventListener('click', open);
  $('#credits-close').addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });   // a click on the dimmed page
  sheet.addEventListener('close', () => { if (lenis) lenis.start(); });
}

/* ------------------------------------------------------------------ booking */
function initBooking() {
  const form = $('#book-form'), status = $('#form-status');
  const f = { spot: $('#f-spot'), date: $('#f-date'), nights: $('#f-nights'), people: $('#f-people'), meals: $('#f-meals') };
  const t = (k) => $(`[data-trip="${k}"]`);

  // default to the coming Saturday
  const d = new Date(); const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const sat = new Date(today); sat.setDate(today.getDate() + ((6 - today.getDay() + 7) % 7 || 7));
  const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  f.date.min = iso(today); f.date.value = iso(sat);
  f.spot.value = 'deoban';

  function update() {
    const nights = Math.min(14, Math.max(1, parseInt(f.nights.value, 10) || 1));
    const people = Math.min(20, Math.max(1, parseInt(f.people.value, 10) || 1));
    const meals = f.meals.checked;
    const { rate, dhaar, hotel } = tripCost({ nights, people, meals });
    const spot = SPOTS.find((s) => s.id === f.spot.value) || SPOTS[0];
    const when = f.date.value ? new Date(`${f.date.value}T00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';
    t('where').textContent = spot.name;
    t('when').textContent = `${when ? `From ${when}, ` : ''}${nights} ${nights === 1 ? 'night' : 'nights'}`;
    t('who').textContent = `${people} ${people === 1 ? 'person' : 'people'}, ${meals ? 'with meals' : 'tent only'}`;
    t('rate').textContent = `${inr(rate)} each a night`;
    t('total').textContent = inr(dhaar);
    t('hotel').textContent = inr(hotel);
    status.textContent = '';
  }
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const missing = $$('input[required]', form).find((i) => !i.value.trim());
    if (missing) { status.textContent = `Add ${missing.labels[0].textContent.toLowerCase()} to request these dates.`; missing.focus(); return; }
    status.textContent = 'Online requests are not open yet, so this has not been sent.';
  });
}

/* --------------------------------------------------------------------- boot */
function boot() {
  renderContent();

  if (!reduce) {
    ambient = createAmbient($('#ambient'));
    ambient.setMode('snow');
    ambient.start();
    lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1 });
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  initHero();
  initStatement();
  initCalc();
  initSpots();
  initSeasons();
  initMedia();
  initReveals();
  initFilms();
  initFooter();
  initBooking();
  initCredits();
  initRetries();
  initThemes();
  const tick = initClock();

  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    if (ambient) { ambient.push((y - lastY)); ambient.shift(y - lastY); }
    if (view) view.push(y - lastY);
    lastY = y;
    tick();
    updateNav();
  };
  if (lenis) lenis.on('scroll', () => { ScrollTrigger.update(); onScroll(); });
  else window.addEventListener('scroll', onScroll, { passive: true });

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    scrollToTarget(target);
  });

  updateNav();
  ScrollTrigger.addEventListener('refresh', updateNav);
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

boot();
