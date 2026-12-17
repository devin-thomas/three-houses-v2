const { chromium } = require('playwright-core');
const URL = process.argv[2] || 'https://three-houses-v2.pages.dev/';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome', args: ['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist','--hide-scrollbars'] });
  // warm the cache so the recording starts on a loaded page
  const warm = await b.newContext({ viewport: { width: 1440, height: 900 } }); const wp = await warm.newPage(); await wp.goto(URL, { waitUntil: 'networkidle' }); await warm.close();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: '/tmp/th2-rec', size: { width: 1440, height: 900 } } });
  const tStart = Date.now();
  const p = await ctx.newPage();
  await p.addInitScript(() => Object.defineProperty(window, 'devicePixelRatio', { get: () => 0.6 }));
  await p.mouse.move(820, 420);
  await p.goto(URL, { waitUntil: 'networkidle' });
  const tReady = Date.now();
  await p.waitForTimeout(400);
  const timeline = p.evaluate(() => new Promise(done => {
    const t0 = performance.now();
    const H = document.getElementById('houses'), L = document.getElementById('lookbook'), I = document.getElementById('index');
    const hy = (f) => H.offsetTop + (H.offsetHeight - innerHeight) * f;
    const ly = (f) => L.offsetTop + (L.offsetHeight - innerHeight) * f;
    const ease = k => k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k+2, 3)/2;
    let from = null;
    const segs = [ [2.0, 3.3, () => hy(0.08)], [7.9, 9.4, () => ly(0.62)], [9.4, 10.6, () => I.offsetTop - 30] ];
    const events = { 3.7: () => document.querySelector('[data-go="1"]').click(), 5.1: () => document.querySelector('[data-go="2"]').click(), 6.3: () => document.querySelector('[data-open-dossier]').click(), 7.5: () => document.querySelector('.dossier__close').click() };
    const fired = {};
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      for (const k in events) if (!fired[k] && t >= +k) { fired[k] = 1; events[k](); }
      const s = segs.find(([a, b2]) => t >= a && t < b2);
      if (s) { if (!s.from) s.from = scrollY; const k = (t - s[0]) / (s[1] - s[0]); window.scrollTo(0, Math.round(s.from + (s[2]() - s.from) * ease(k))); }
      if (t < 11.6) requestAnimationFrame(tick); else done();
    };
    requestAnimationFrame(tick);
  }));
  let running = true; timeline.then(() => running = false);
  const tl0 = Date.now();
  while (running) { const t = (Date.now() - tl0) / 1000; await p.mouse.move(900 + 200 * Math.sin(t * 0.8), 430 + 80 * Math.cos(t * 1.0)); await p.waitForTimeout(70); }
  console.log(JSON.stringify({ offset: (tReady - tStart) / 1000 + 0.3, total: (Date.now() - tStart) / 1000 }));
  await ctx.close(); await b.close();
})();
