// Writes every part drawing to art/parts/*.svg and rebuilds art/preview.html.
// Usage: node --experimental-strip-types --no-warnings tools/gen-art.mjs
import { writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { catalogue, PAL } from '../src/art/parts.ts';

const dir = new URL('../art/parts/', import.meta.url);
mkdirSync(dir, { recursive: true });
for (const f of readdirSync(dir)) if (f.endsWith('.svg')) unlinkSync(new URL(f, dir));
const cat = catalogue();
for (const e of cat) writeFileSync(new URL(`${e.id}.svg`, dir), e.art.svg);

const swatches = Object.entries(PAL)
  .map(([k, v]) => `<div class="swatch"><div style="background:${v}"></div><span>${k}<br>${v}</span></div>`)
  .join('\n    ');
const cards = cat
  .map((e) => `<div class="card"><div class="stage"><img src="parts/${e.id}.svg" alt="${e.name}" style="width:${e.art.box.w * 1.5}px"></div>
      <h3>${e.name}</h3><p>${e.note || '&nbsp;'}</p><span class="tag ${e.shape ? 'solid' : 'decor'}">${e.shape ? 'solid · outline = collision shape' : 'decoration'}</span></div>`)
  .join('\n    ');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Clatterworks · asset preview</title>
<style>
  :root { --ink: #2B2420; --paper: #FFF4E0; --bench: #F3E3C3; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 16px/1.4 ui-rounded, "SF Pro Rounded", system-ui, sans-serif; color: var(--ink); background: var(--bench); }
  header { padding: 20px 28px 8px; }
  h1 { margin: 0; font-size: 28px; }
  header p { margin: 4px 0 0; opacity: .75; max-width: 900px; }
  section { padding: 12px 28px 24px; }
  h2 { font-size: 15px; text-transform: uppercase; letter-spacing: 1.5px; opacity: .6; margin: 12px 0; }
  .swatches { display: flex; gap: 10px; flex-wrap: wrap; }
  .swatch { width: 92px; border: 3px solid var(--ink); border-radius: 12px; overflow: hidden; background: var(--paper); font-size: 11px; }
  .swatch div { height: 40px; border-bottom: 3px solid var(--ink); }
  .swatch span { display: block; padding: 4px 6px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
  .card { background: var(--paper); border: 3px solid var(--ink); border-radius: 16px; padding: 12px; }
  .stage { height: 220px; display: grid; place-items: center; border-radius: 10px; overflow: hidden;
           background: repeating-linear-gradient(0deg, #0000 0 35px, #2B242012 35px 36px),
                       repeating-linear-gradient(90deg, #0000 0 35px, #2B242012 35px 36px), #FFFBF2; }
  .stage img { max-width: 95%; max-height: 205px; }
  .card h3 { margin: 10px 0 2px; font-size: 17px; }
  .card p { margin: 0; font-size: 13px; opacity: .75; min-height: 1.4em; }
  .tag { display: inline-block; font-size: 11px; padding: 1px 8px; border-radius: 99px; border: 2px solid var(--ink); margin-top: 6px; }
  .tag.solid { background: #5B8C85; color: var(--paper); } .tag.decor { background: #F2B33D; }
  .shots img { width: 100%; border-radius: 10px; border: 3px solid var(--ink); }
</style>
</head>
<body>
<header>
  <h1>Clatterworks · asset preview</h1>
  <p>Generated from <code>src/art/parts.ts</code>. Every solid part's ink outline is its exact collision shape, verified pixel by pixel
  by <code>npm run check:art</code>. Shown at 1.5× game size; grid squares are one snap cell (0.25 m). Refresh to see changes.</p>
</header>
<section class="shots">
  <h2>In the game</h2>
  <img src="previews/test-bench.png" alt="Test bench in the game">
</section>
<section>
  <h2>Parts</h2>
  <div class="grid">
    ${cards}
  </div>
</section>
<section>
  <h2>Palette · tinkerer's workbench</h2>
  <div class="swatches">
    ${swatches}
  </div>
</section>
</body>
</html>
`;
writeFileSync(new URL('../art/preview.html', import.meta.url), html);
console.log(`wrote ${cat.length} drawings and art/preview.html`);
