// Dev helper: screenshots the running site at a list of scroll stops, using the Chrome already installed.
// usage: node scripts/shoot.mjs <url> <outDir> <width>x<height> [stop ...]
//   a stop is a CSS selector (scrolls its top to the top of the viewport), a number (px),
//   "sel+300" (selector plus offset), or "t=1500" (just wait that many ms and shoot again).
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const [url, outDir, size = '1440x900', ...stops] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
fs.mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--autoplay-policy=no-user-gesture-required', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width, height, deviceScaleFactor: Number(process.env.DSF || 1), isMobile: width < 700, hasTouch: width < 700 });
if (process.env.RM) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
page.on('requestfailed', (r) => errors.push(`failed: ${r.url()} ${r.failure()?.errorText}`));
await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let n = 0;
const shoot = async (label) => {
  n += 1;
  const file = `${outDir}/${String(n).padStart(2, '0')}-${label.replace(/[^a-z0-9]+/gi, '_').slice(0, 30)}.jpg`;
  await page.screenshot({ path: file, type: 'jpeg', quality: Number(process.env.Q || 72) });
  console.log(file);
};

for (const stop of stops.length ? stops : ['t=4500']) {
  if (stop.startsWith('t=')) { await wait(Number(stop.slice(2))); await shoot(stop); continue; }
  if (stop.startsWith('click:')) { await page.click(stop.slice(6)); await wait(1600); await shoot(stop); continue; }
  const m = stop.match(/^(.*?)([+-]\d+)?$/);
  const y = await page.evaluate((sel, off) => {
    const base = /^\d+$/.test(sel) ? Number(sel) : (document.querySelector(sel)?.getBoundingClientRect().top ?? 0) + window.scrollY;
    const target = Math.max(0, base + off);
    window.scrollTo(0, target);
    return target;
  }, m[1], Number(m[2] || 0));
  await wait(Number(process.env.SETTLE || 1900));
  await shoot(`${stop}@${Math.round(y)}`);
}
if (errors.length) console.log('ERRORS:\n' + [...new Set(errors)].slice(0, 12).join('\n'));
await browser.close();
