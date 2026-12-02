// Renders the app icons (public/icons) from the title-screen hamster. Needs the dev server: npx vite --port 5199
import { chromium } from '@playwright/test';
const out = process.argv[2];
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 800, height: 800 } });
await p.goto('http://localhost:5199/');
await p.waitForSelector('#title-hamster .origin img', { state: 'attached' });
await p.waitForTimeout(500);
async function shot(size, safe, file) {
  await p.evaluate(({ size, safe }) => {
    let wrap = document.getElementById('icon-wrap');
    const src = document.querySelector('#title-hamster');
    if (!wrap) {
      wrap = document.createElement('div'); wrap.id = 'icon-wrap';
      const inner = src.cloneNode(true); inner.id = 'icon-inner';
      inner.querySelectorAll('.runner').forEach((f, i) => f.hidden = i !== 0);
      inner.querySelectorAll('.wheel').forEach(w => w.style.animation = 'none');
      wrap.append(inner);
      document.body.replaceChildren(wrap);
    }
    const inner = document.getElementById('icon-inner');
    Object.assign(document.body.style, { margin: 0, background: 'transparent' });
    Object.assign(wrap.style, { position: 'fixed', left: 0, top: 0, width: size + 'px', height: size + 'px', background: '#F3E3C3', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: safe ? '0' : (size * 0.22) + 'px' });
    const s = (size * (safe ? 0.62 : 0.86)) / 200;
    Object.assign(inner.style, { transform: `scale(${s})`, flex: 'none', margin: 0 });
  }, { size, safe });
  await p.waitForTimeout(200);
  await p.locator('#icon-wrap').screenshot({ path: file, omitBackground: true });
}
await shot(512, false, `${out}/icon-512.png`);
await shot(192, false, `${out}/icon-192.png`);
await shot(512, true, `${out}/maskable-512.png`);
await shot(180, true, `${out}/apple-touch-icon.png`);
await shot(64, false, `${out}/favicon-64.png`);
await b.close();
