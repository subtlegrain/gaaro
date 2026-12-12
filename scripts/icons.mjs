// Renders public/icon.svg to the PNG sizes the manifest lists, using the system Chrome.
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
const svg = readFileSync(new URL('../public/icon.svg', import.meta.url), 'utf8');
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--headless=new', '--no-sandbox'] });
const page = await browser.newPage();
for (const s of [192, 512]) {
  await page.setViewport({ width: s, height: s });
  await page.setContent(`<style>html,body{margin:0}svg{width:${s}px;height:${s}px;display:block}</style>${svg}`);
  await page.screenshot({ path: new URL(`../public/icon-${s}.png`, import.meta.url).pathname, omitBackground: true });
}
await browser.close();
