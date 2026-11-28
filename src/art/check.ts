// Art ↔ physics checker. For every part drawing, rasterise the SVG and the collision shapes
// at 4× and compare: no ink more than TOL px outside the solid shape ("spill"), and no part
// of the solid shape left undrawn ("invisible solid"). Results go to window.__artcheck.

import { catalogue, crateArt, PPM } from './parts.ts';
import type { Prim } from '../sim/geometry.ts';

const S = 4; // supersampling
const TOL = 1; // game px of allowed difference (anti-aliased edge)

function drawPrim(ctx: CanvasRenderingContext2D, p: Prim, grow: number) {
  const m = (v: number) => v * PPM;
  ctx.beginPath();
  if (p.k === 'circle') {
    ctx.arc(m(p.x), -m(p.y), m(p.r) + grow, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.k === 'capsule') {
    ctx.lineCap = 'round';
    ctx.lineWidth = 2 * (m(p.r) + grow);
    ctx.moveTo(m(p.x1), -m(p.y1));
    ctx.lineTo(m(p.x2), -m(p.y2));
    ctx.stroke();
  } else {
    ctx.save();
    ctx.translate(m(p.x), -m(p.y));
    if (p.q) ctx.rotate(-Math.atan2(p.q[1], p.q[0]));
    const hw = m(p.hw) + grow, hh = m(p.hh) + grow;
    ctx.roundRect(-hw, -hh, 2 * hw, 2 * hh, Math.max(0, m(p.r) + grow));
    ctx.fill();
    ctx.restore();
  }
}

function mask(w: number, h: number, box: { x: number; y: number }, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.setTransform(S, 0, 0, S, -box.x * S, -box.y * S);
  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';
  draw(ctx);
  const d = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] > 127 ? 1 : 0;
  return { out, canvas: c };
}

async function loadSvg(svg: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  await img.decode();
  return img;
}

export async function runCheck() {
  const results: { id: string; ok: boolean; spill: number; hole: number; kind: string }[] = [];
  const report = document.getElementById('report')!;
  // Self-test: the checker must catch a drawing that is 2 px too big and one that is 2 px too small.
  const crate = crateArt(false);
  const tooSmall: Prim[] = [{ k: 'rbox', x: 0, y: 0, hw: 0.25 - 2 / PPM, hh: 0.25 - 2 / PPM, r: 0.02 }];
  const tooBig: Prim[] = [{ k: 'rbox', x: 0, y: 0, hw: 0.25 + 2 / PPM, hh: 0.25 + 2 / PPM, r: 0.06 }];
  const entries = [
    { id: 'selftest-spill', name: 'Self-test: shape 2 px too small (must show red)', note: '', art: crate, shape: tooSmall, expectFail: 'spill' },
    { id: 'selftest-undrawn', name: 'Self-test: shape 2 px too big (must show blue)', note: '', art: crate, shape: tooBig, expectFail: 'hole' },
    ...catalogue(),
  ] as (ReturnType<typeof catalogue>[number] & { expectFail?: 'spill' | 'hole' })[];
  for (const e of entries) {
    const prims = e.shape ?? e.within;
    if (!prims) continue;
    const { box } = e.art;
    const w = box.w * S, h = box.h * S;
    const img = await loadSvg(e.art.svg);
    const art = mask(w, h, box, (ctx) => ctx.drawImage(img, box.x, box.y, box.w, box.h));
    const grown = mask(w, h, box, (ctx) => prims.forEach((p) => drawPrim(ctx, p, TOL)));
    const shrunk = mask(w, h, box, (ctx) => prims.forEach((p) => drawPrim(ctx, p, -TOL)));
    let spill = 0, hole = 0;
    // A diagnostic image: grey = shape, red = ink outside the shape, blue = undrawn solid.
    const vis = document.createElement('canvas');
    vis.width = w;
    vis.height = h;
    const vctx = vis.getContext('2d')!;
    vctx.drawImage(art.canvas, 0, 0);
    const id = vctx.getImageData(0, 0, w, h);
    for (let i = 0; i < w * h; i++) {
      const a = art.out[i], g = grown.out[i], s = shrunk.out[i];
      let col: number[] | null = a ? [200, 200, 200, 255] : null;
      if (a && !g) { spill++; col = [230, 40, 40, 255]; }
      if (e.shape && s && !a) { hole++; col = [40, 90, 230, 255]; }
      if (col) id.data.set(col, i * 4);
      else id.data.set([255, 255, 255, 0], i * 4);
    }
    vctx.putImageData(id, 0, 0);
    const ok = e.expectFail === 'spill' ? spill > 0 : e.expectFail === 'hole' ? hole > 0 : spill === 0 && hole === 0;
    results.push({ id: e.id, ok, spill, hole, kind: e.expectFail ? 'test' : e.shape ? 'solid' : 'decor' });
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<b>${ok ? '✓' : '✗'} ${e.name}</b> <span>${e.shape ? 'solid' : 'decor'} · spill ${spill} · undrawn ${hole}</span>`;
    vis.style.width = `${box.w}px`;
    row.appendChild(vis);
    report.appendChild(row);
  }
  (window as unknown as { __artcheck: unknown }).__artcheck = results;
}

runCheck();
