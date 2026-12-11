// Dev helper: proves that a picture which fails to load once is fetched again.
// It drops the first request for the spring photo, opens the Spring tab and reports what the page ends up showing.
// usage: node scripts/retry-check.mjs <url>
import puppeteer from 'puppeteer-core';

const url = process.argv[2] || 'http://localhost:4173/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.setRequestInterception(true);
let dropped = 0;
const seen = [];
page.on('request', (req) => {
  const u = req.url();
  if (u.includes('season-spring')) {
    seen.push(u.split('/').pop());
    if (dropped < 1) { dropped += 1; return req.abort('failed'); }
  }
  req.continue();
});
await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await page.evaluate(() => window.scrollTo(0, document.querySelector('#seasons').getBoundingClientRect().top + window.scrollY + 80));
await wait(1500);
await page.click('#tab-spring');
await wait(4500);
const state = await page.evaluate(() => {
  const img = document.querySelector('[data-shot="spring"] img');
  return { complete: img.complete, width: img.naturalWidth, hidden: img.style.visibility, retries: img.dataset.retry || '0', src: img.currentSrc.split('/').pop() };
});
console.log('requests for the spring photo:', seen.join(', '));
console.log('first request dropped:', dropped === 1);
console.log('picture now:', JSON.stringify(state));
console.log(state.complete && state.width > 0 && state.hidden !== 'hidden' ? 'PASS: the photo recovered' : 'FAIL: the photo is still missing');
if (process.argv[3]) await page.screenshot({ path: process.argv[3], type: 'jpeg', quality: 75 });
await browser.close();
