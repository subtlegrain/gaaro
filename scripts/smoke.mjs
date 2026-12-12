// End-to-end smoke test at 390×844 against `vite preview` on port 4185.
// Daily loop → brick count → quote total → 3D chunk on demand → offline reload → SVG fallback.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const PORT = 4185;
const VW = Number(process.env.VW || 390), VH = Number(process.env.VH || 844);
const SHOTS = VW === 390; // README screenshots come from the 390 px run
const URL0 = `http://localhost:${PORT}/`;
const docs = new URL('../docs/', import.meta.url).pathname;
mkdirSync(docs, { recursive: true });

let server = null;
async function up() {
  try { await fetch(URL0); return; } catch { /* start it */ }
  server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 500));
    try { await fetch(URL0); return; } catch { /* wait */ }
  }
  throw new Error('preview did not start');
}

const fail = (m) => { throw new Error('SMOKE FAIL: ' + m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await up();
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--headless=new', '--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-component-update', '--no-first-run']
});
const errors = [];
const chunkRequests = [];
let passed = 0;
const ok = (m) => { passed++; console.log('  ✓ ' + m); };

try {
  const page = await browser.newPage();
  await page.setViewport({ width: VW, height: VH, deviceScaleFactor: 2 });
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => /preview3d/.test(r.url()) && chunkRequests.push(r.url()));

  await page.goto(URL0, { waitUntil: 'networkidle0' });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: 'networkidle0' });
  if (!(await page.evaluate(() => !!navigator.serviceWorker.controller))) fail('service worker not controlling');
  ok('service worker active and controlling');
  if (chunkRequests.length) fail('three.js chunk loaded on first load');
  ok('three.js chunk not in first load');
  if (!(await page.$('[data-testid=result-empty]'))) fail('no empty state');
  ok('empty state teaches the first action');

  const type = async (sel, v) => { await page.click(sel, { clickCount: 3 }); await page.type(sel, v); };
  // rates (once)
  await page.click('[data-testid=nav-rates]');
  await type('#rate-brick', '18');
  await type('#rate-cement', '850');
  await type('#rate-sand', '15000');
  await type('#rate-labourDay', '2500');
  await type('#mistri-name', 'दिल बहादुर तामाङ');
  await page.click('[data-testid=nav-calc]');

  // the daily loop: 10 ft × 9 ft, 9", one door
  await type('#wall-L', '10');
  await type('#wall-H', '9');
  await page.click('[data-testid=thick-one]');
  await page.click('[data-testid=op-door]');
  await sleep(200);
  const bricks = await page.$eval('[data-testid=bricks]', (e) => e.textContent);
  if (bricks !== '८६३') fail('brick count ' + bricks);
  ok('10×9 ft 9" wall with a door → ८६३ bricks (822 + 5% wastage)');
  await page.$eval('[data-testid=result]', (e) => e.scrollIntoView({ block: 'end' }));
  await page.evaluate(() => window.scrollBy(0, 140));
  await sleep(200);
  if (SHOTS) await page.screenshot({ path: docs + 'screenshot.png' });
  // the live strip must stay one line
  const lb = await page.evaluate(() => { const e = document.querySelector('[data-testid=livebar]'); return e ? e.getBoundingClientRect().height : 0; });
  if (lb > 60) fail('live strip wraps: ' + lb + 'px');

  await page.$eval('[data-testid=add]', (e) => e.scrollIntoView({ block: 'center' }));
  await page.click('[data-testid=add]');
  await sleep(150);
  await type('#labour-days', '2');
  await sleep(200);
  const total = await page.$eval('[data-testid=job-total]', (e) => e.textContent);
  if (total !== 'रु २४,३३१') fail('job total ' + total);
  ok('job total रु २४,३३१ (863 × 18 + 2 bags × 850 + sand 0.14 tipper + 2 days × 2,500)');

  // ठेक्का: 69 sq ft × रु 25 = रु 1,725, then back to days
  await page.$eval('[data-testid=lm-sqft]', (e) => e.scrollIntoView({ block: 'center' }));
  await page.click('[data-testid=lm-sqft]');
  await type('#contract-rate', '25');
  await sleep(200);
  const lt = await page.$eval('[data-testid=labour-total]', (e) => e.textContent);
  if (lt !== 'रु १,७२५') fail('ठेक्का labour ' + lt);
  ok('ठेक्का per sq ft: 69 sq ft × रु 25 = रु १,७२५');
  await page.click('[data-testid=lm-days]');
  await sleep(200);

  await page.$eval('[data-testid=make-quote]', (e) => e.scrollIntoView({ block: 'center' }));
  await page.click('[data-testid=make-quote]');
  await page.waitForSelector('[data-testid=quote-img]', { timeout: 10000 });
  const qt = await page.$eval('[data-testid=quote-text]', (e) => e.textContent);
  if (!qt.includes('जम्मा: रु २४,३३१') || !/मिति: २०\S+ \S+ \S+/.test(qt) || !qt.includes('सम्म मात्र मान्य') || !qt.startsWith('दिल बहादुर तामाङ')) fail('quote text ' + qt);
  ok('quote: letterhead, BS date, validity, total');
  await sleep(300);
  if (SHOTS) {
    await page.screenshot({ path: docs + 'quote.png' });
    const png = await page.$eval('[data-testid=quote-img]', (i) => i.src);
    writeFileSync(docs + 'quote-image.png', Buffer.from(png.split(',')[1], 'base64'));
  }
  await page.click('[data-testid=close-quote]');

  // 3D on demand from the saved wall
  const before = chunkRequests.length;
  await page.$eval('[data-testid=item-3d]', (b) => b.click());
  await page.waitForFunction(() => {
    const s = document.querySelector('.stage');
    return s && (s.dataset.mode === '3d' || s.dataset.mode === 'svg');
  }, { timeout: 30000 });
  const mode = await page.$eval('.stage', (s) => s.dataset.mode);
  if (chunkRequests.length <= before && mode === '3d') fail('3D without chunk request?');
  if (mode === '3d') {
    const n = await page.$eval('.stage', (s) => Number(s.dataset.instances));
    if (!(n > 0) || !(await page.$('[data-testid=wall-3d]'))) fail('3D canvas missing');
    ok(`3D chunk loaded on demand (${chunkRequests.length - before} request), ${n} brick instances, WebGL ok`);
    const chips = await page.$$eval('.schip', (c) => c.map((x) => x.textContent));
    if (!chips.includes('लम्बाइ १०\'-०" · उचाइ ९\'-०"') || !chips.includes('४३ लहर इँटा') || !chips.includes('८२२ इँटा · ढोका-झ्याल घटाएर')) fail('chips ' + chips);
    ok('3D overlay: dimensions, ४३ courses, ८२२ bricks');
    // tap a brick a little above mid-height, left of the door
    const box = await page.$eval('[data-testid=wall-3d]', (c) => { const r = c.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    let lit = false;
    for (const fx of [0.2, 0.3, 0.75, 0.5]) {
      await page.mouse.click(box.x + box.w * fx, box.y + box.h * 0.45);
      await sleep(250);
      if (await page.$('[data-testid=chip-course]')) { lit = true; break; }
    }
    if (!lit) fail('tapping a brick did not highlight a course');
    ok('tap highlights one course: ' + (await page.$eval('[data-testid=chip-course]', (e) => e.textContent)));
  } else {
    if (!(await page.$('[data-testid=elevation-svg]'))) fail('neither 3D nor SVG');
    ok('WebGL unavailable headless → SVG fallback shown');
  }
  await sleep(500);
  if (SHOTS) await page.screenshot({ path: docs + 'wall-3d.png' });
  await page.click('[data-testid=close-preview]');

  // offline reload keeps everything
  await sleep(600); // let the debounced save land
  await page.setOfflineMode(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid=job-total]', { timeout: 10000 });
  const t2 = await page.$eval('[data-testid=job-total]', (e) => e.textContent);
  if (t2 !== total) fail('after offline reload total ' + t2);
  ok('offline reload: site and total persisted (' + t2 + ')');
  await page.setOfflineMode(false);

  // WebGL-absent path
  const p2 = await browser.newPage();
  await p2.setViewport({ width: VW, height: VH });
  p2.on('console', (m) => m.type() === 'error' && errors.push('[p2] ' + m.text()));
  p2.on('pageerror', (e) => errors.push('[p2] ' + e.message));
  await p2.evaluateOnNewDocument(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) {
      return String(t).startsWith('webgl') ? null : orig.call(this, t, ...a);
    };
  });
  await p2.goto(URL0, { waitUntil: 'networkidle0' });
  await p2.waitForSelector('[data-testid=item-3d]');
  await p2.$eval('[data-testid=item-3d]', (b) => b.click());
  await p2.waitForSelector('[data-testid=elevation-svg]', { timeout: 5000 });
  const rects = await p2.$$eval('[data-testid=elevation-svg] rect.b', (r) => r.length);
  if (!(rects > 100)) fail('svg bricks ' + rects);
  ok(`no WebGL → SVG elevation with ${rects} bricks`);
  await p2.close();

  if (errors.length) fail('console errors:\n' + errors.join('\n'));
  ok('zero console errors');
  console.log(`\nsmoke @ ${VW}×${VH}: ${passed} checks passed`);
} finally {
  await browser.close();
  if (server) try { process.kill(-server.pid); } catch { /* gone */ }
}
