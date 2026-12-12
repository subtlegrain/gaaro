// Dev helper: screenshot the running preview at 390×844. Usage: node scripts/shot.mjs out.png [js-to-run]
import puppeteer from 'puppeteer-core';
const [out = '/tmp/gaaro_shot.png', js = ''] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--headless=new', '--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-component-update', '--no-first-run'] });
const p = await b.newPage();
p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
p.on('pageerror', (e) => console.log('PAGEERR', e.message));
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await p.goto('http://localhost:4185/', { waitUntil: 'networkidle0' });
if (js) { await p.evaluate(`(async()=>{${js}})()`); await new Promise((r) => setTimeout(r, 600)); }
await p.screenshot({ path: out, fullPage: !process.env.VIEWPORT });
await b.close();
