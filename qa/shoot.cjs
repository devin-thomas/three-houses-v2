const { chromium } = require('playwright-core');
const exe = process.env.HOME + '/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
const URL = process.argv[2] || 'http://localhost:4173/';
const OUT = process.argv[3] || '/workspace/three-houses-v2/shots';
const fs = require('fs'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
  const report = {};
  for (const [name, vp] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
    const ctx = await browser.newContext(vp); const page = await ctx.newPage();
    const errors = [], failed = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('requestfailed', (r) => failed.push(r.url() + ' ' + (r.failure() || {}).errorText));
    page.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); });
    await page.goto(URL, { waitUntil: 'networkidle' });
    await page.mouse.move(900, 380);
    await page.waitForTimeout(2600); await page.screenshot({ path: OUT + '/' + name + '-01-hero.png' });
    const sec = await page.evaluate(() => { const g = (id) => { const e = document.getElementById(id); return { top: e.offsetTop, travel: e.offsetHeight - innerHeight }; }; return { preface: g('preface'), houses: g('houses'), look: g('lookbook'), index: g('index').top, commission: g('commission').top, H: document.documentElement.scrollHeight }; });
    const go = async (y, label, wait = 2600) => { await page.evaluate((y) => window.scrollTo(0, y), Math.round(y)); await page.waitForTimeout(wait); if (label) await page.screenshot({ path: OUT + '/' + name + '-' + label + '.png' }); };
    await go(sec.preface.top + sec.preface.travel * 0.7, '02-preface');
    await go(sec.houses.top + sec.houses.travel * 0.08, '03-house-labs');
    await go(sec.houses.top + sec.houses.travel * 0.33, '04-house-transition', 2000);
    await go(sec.houses.top + sec.houses.travel * 0.5, '05-house-sound');
    await go(sec.houses.top + sec.houses.travel * 0.9, '06-house-fgc');
    // dossier for FGC then Labs
    await page.click('[data-open-dossier]'); await page.waitForTimeout(1400); await page.screenshot({ path: OUT + '/' + name + '-07-dossier-fgc.png' });
    await page.keyboard.press('Escape'); await page.waitForTimeout(900);
    await page.click('.houses__tabs [data-go="1"]'); await page.waitForTimeout(2600);
    await page.click('[data-open-dossier]'); await page.waitForTimeout(1400); await page.screenshot({ path: OUT + '/' + name + '-08-dossier-sound.png' });
    await page.click('.dossier__close'); await page.waitForTimeout(900);
    await go(sec.look.top + sec.look.travel * 0.15, '09-look-a');
    await go(sec.look.top + sec.look.travel * 0.75, '10-look-b');
    await go(sec.index - 40, '11-index', 2400);
    await go(sec.commission, '12-commission');
    await go(sec.H, '13-footer');
    const qa = await page.evaluate(() => ({
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      glOn: document.querySelector('.hero').classList.contains('gl-on'),
      fonts: [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family))],
      brokenImgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src),
      accent: getComputedStyle(document.documentElement).getPropertyValue('--accent'),
    }));
    report[name] = { errors, failed, ...qa };
    await ctx.close();
  }
  console.log(JSON.stringify(report, null, 1));
  await browser.close();
})();
