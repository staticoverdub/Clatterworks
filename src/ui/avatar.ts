// Builder avatars: a little face each kid makes for themselves (face, skin, hair, eyes, mouth,
// something to wear, shirt). Drawn as SVG in the game's style (thick ink outlines).

export interface Avatar {
  face: number;
  skin: number;
  hair: number;
  hairColour: number;
  eyes: number;
  mouth: number;
  extra: number;
  shirt: number;
}

const INK = '#2b2420';
export const SKINS = ['#FBE0CC', '#F5CBA7', '#E8B48A', '#D49A6A', '#B77B4E', '#965F3A', '#714428', '#4E2E1C'];
export const HAIR_COLOURS = ['#2b2420', '#5A3A22', '#8B5A2B', '#B5522B', '#E08A3C', '#F2CF6B', '#BFB8AE', '#4C9BD6', '#E77BB0', '#6BBF59'];
export const SHIRTS = ['#E8553D', '#F2B33D', '#6BBF59', '#4C9BD6', '#8A6BBF', '#E77BB0', '#5B8C85', '#FFF4E0', '#2b2420'];

export const FACES = ['Round', 'Tall', 'Square', 'Wide'];
export const HAIRS = ['None', 'Short', 'Spiky', 'Curly', 'Long', 'Bob', 'Ponytail', 'Buns', 'Mohawk', 'Side swoop'];
export const EYES = ['Dots', 'Big', 'Happy', 'Sleepy', 'Wink', 'Stars', 'Lashes'];
export const MOUTHS = ['Smile', 'Grin', 'Oh!', 'Tongue', 'Smirk', 'Teeth', 'Little'];
export const EXTRAS = ['Nothing', 'Glasses', 'Shades', 'Cap', 'Beanie', 'Crown', 'Bow', 'Headphones', 'Freckles', 'Flower', 'Goggles'];

export const PARTS: { key: keyof Avatar; n: number }[] = [
  { key: 'face', n: FACES.length }, { key: 'skin', n: SKINS.length }, { key: 'hair', n: HAIRS.length },
  { key: 'hairColour', n: HAIR_COLOURS.length }, { key: 'eyes', n: EYES.length }, { key: 'mouth', n: MOUTHS.length },
  { key: 'extra', n: EXTRAS.length }, { key: 'shirt', n: SHIRTS.length },
];

/** A random avatar. Pass a seed (e.g. a player id) for the same one every time. */
export function randomAvatar(seed?: string): Avatar {
  let h = 2166136261;
  for (const ch of seed ?? `${Math.random()}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const next = (n: number) => {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    return (h >>> 8) % n;
  };
  const a = Object.fromEntries(PARTS.map((p) => [p.key, next(p.n)])) as unknown as Avatar;
  // most random builders look nicer without a hat on
  if (next(3) > 0) a.extra = [0, 0, 1, 8, 6][next(5)];
  // fewer odd hair colours
  if (a.hairColour > 6 && next(2)) a.hairColour = next(6);
  return a;
}

/** Make sure every field is in range (old saves, hand edits). */
export function fixAvatar(a: Partial<Avatar> | undefined, seed: string): Avatar {
  const r = randomAvatar(seed);
  if (!a) return r;
  for (const p of PARTS) {
    const v = a[p.key];
    if (typeof v !== 'number' || v < 0 || v >= p.n || !Number.isInteger(v)) (a as Avatar)[p.key] = r[p.key];
  }
  return a as Avatar;
}

const f = (n: number) => +n.toFixed(1);

/** The head's shape: half width w, half height h, centred on (50, 47). */
function head(face: number) {
  return [{ w: 23, h: 24 }, { w: 20, h: 26 }, { w: 23, h: 24 }, { w: 26, h: 22 }][face] ?? { w: 23, h: 24 };
}

/** The avatar as an SVG (100 × 100, transparent background: sits on the player's colour). */
/** `view`: 'bust' (head and shoulders) or 'head' (close up, for picking eyes and mouths). */
export function avatarSvg(a: Avatar, view: 'bust' | 'head' = 'bust'): string {
  const { w, h } = head(a.face);
  const cx = 50, cy = 47, top = cy - h;
  const skin = SKINS[a.skin], hc = HAIR_COLOURS[a.hairColour], shirt = SHIRTS[a.shirt];
  const st = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const out: string[] = [];
  const hairFill = `fill="${hc}" ${st}`;

  // ---- behind the head: long hair, ponytail, buns
  if (a.hair === 4) out.push(`<path d="M${f(cx - w - 4)} ${f(cy - 4)} Q${f(cx - w - 6)} ${f(top - 4)} ${cx} ${f(top - 4)} Q${f(cx + w + 6)} ${f(top - 4)} ${f(cx + w + 4)} ${f(cy - 4)} L${f(cx + w + 6)} 84 L${f(cx - w - 6)} 84 Z" ${hairFill}/>`);
  if (a.hair === 5) out.push(`<path d="M${f(cx - w - 5)} ${f(cy + 14)} Q${f(cx - w - 7)} ${f(top - 4)} ${cx} ${f(top - 4)} Q${f(cx + w + 7)} ${f(top - 4)} ${f(cx + w + 5)} ${f(cy + 14)} Z" ${hairFill}/>`);
  if (a.hair === 6) out.push(`<path d="M${f(cx + w - 2)} ${f(cy - 12)} Q${f(cx + w + 16)} ${f(cy - 14)} ${f(cx + w + 10)} ${f(cy + 14)} Q${f(cx + w + 4)} ${f(cy)} ${f(cx + w - 2)} ${f(cy - 4)} Z" ${hairFill}/>`);
  if (a.hair === 7) for (const s of [-1, 1]) out.push(`<circle cx="${f(cx + s * (w - 3))}" cy="${f(top + 1)}" r="9" ${hairFill}/>`);

  // ---- shirt and neck
  out.push(`<path d="M14 101 Q15 80 50 77 Q85 80 86 101 Z" fill="${shirt}" ${st}/>`);
  out.push(`<path d="M43 ${f(cy + h - 6)} L43 78 Q50 82 57 78 L57 ${f(cy + h - 6)} Z" fill="${skin}" ${st}/>`);
  out.push(`<path d="M42 78.5 Q50 85 58 78.5" fill="none" ${st}/>`);

  // ---- ears and head
  if (a.extra !== 7) for (const s of [-1, 1]) out.push(`<circle cx="${f(cx + s * w)}" cy="${cy + 2}" r="5.5" fill="${skin}" ${st}/>`);
  if (a.face === 2) out.push(`<rect x="${cx - w}" y="${top}" width="${2 * w}" height="${2 * h}" rx="13" fill="${skin}" ${st}/>`);
  else out.push(`<ellipse cx="${cx}" cy="${cy}" rx="${w}" ry="${h}" fill="${skin}" ${st}/>`);

  // ---- cheeks
  out.push(`<circle cx="${f(cx - w * 0.6)}" cy="${cy + 8}" r="4" fill="#E8553D" opacity=".18"/><circle cx="${f(cx + w * 0.6)}" cy="${cy + 8}" r="4" fill="#E8553D" opacity=".18"/>`);
  if (a.extra === 8) for (const s of [-1, 1]) for (const [dx, dy] of [[0, 0], [3.5, 2], [-1.5, 3.5]]) out.push(`<circle cx="${f(cx + s * (w * 0.55) + dx)}" cy="${cy + 5 + dy}" r="1.1" fill="#8B5A2B"/>`);

  // ---- eyes
  const ey = cy - 1, ex = 9;
  const eye = (x: number, kind: number, side = 1) => {
    switch (kind) {
      case 1: return `<circle cx="${x}" cy="${ey}" r="5.5" fill="#fff" stroke="${INK}" stroke-width="2.2"/><circle cx="${x + 0.8}" cy="${ey + 0.8}" r="3" fill="${INK}"/><circle cx="${x + 2}" cy="${ey - 0.6}" r="1.1" fill="#fff"/>`;
      case 2: return `<path d="M${x - 4.5} ${ey + 1.5} Q${x} ${ey - 5} ${x + 4.5} ${ey + 1.5}" fill="none" ${st}/>`;
      case 3: return `<path d="M${x - 4.5} ${ey} Q${x} ${ey + 4} ${x + 4.5} ${ey}" fill="none" ${st}/><path d="M${x - 4.5} ${ey - 1} L${x + 4.5} ${ey - 1}" ${st}/>`;
      case 5: {
        let d = '';
        for (let i = 0; i < 10; i++) {
          const r = i % 2 ? 2.2 : 5, ang = -Math.PI / 2 + (i * Math.PI) / 5;
          d += `${i ? 'L' : 'M'}${f(x + r * Math.cos(ang))} ${f(ey + r * Math.sin(ang))}`;
        }
        return `<path d="${d}Z" fill="#F2B33D" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
      }
      case 6: return `<circle cx="${x}" cy="${ey}" r="3.4" fill="${INK}"/><circle cx="${x + 1.2}" cy="${ey - 1.2}" r="1" fill="#fff"/><path d="M${x + side * 2} ${ey - 3} L${x + side * 4.5} ${ey - 6} M${x + side * 3.2} ${ey - 1.2} L${x + side * 6.5} ${ey - 3}" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`;
      default: return `<circle cx="${x}" cy="${ey}" r="3.4" fill="${INK}"/><circle cx="${x + 1.2}" cy="${ey - 1.2}" r="1" fill="#fff"/>`;
    }
  };
  if (a.eyes === 4) out.push(eye(cx - ex, 0), eye(cx + ex, 2));
  else out.push(eye(cx - ex, a.eyes, -1), eye(cx + ex, a.eyes, 1));

  // ---- mouth
  const my = cy + 11;
  switch (a.mouth) {
    case 1: out.push(`<path d="M${cx - 8} ${my - 1} Q${cx} ${my + 10} ${cx + 8} ${my - 1} Z" fill="#8C2B2B" ${st}/><path d="M${cx - 6} ${my} L${cx + 6} ${my}" stroke="#fff" stroke-width="2.5"/>`); break;
    case 2: out.push(`<ellipse cx="${cx}" cy="${my + 1}" rx="3.6" ry="4.4" fill="#8C2B2B" ${st}/>`); break;
    case 3: out.push(`<path d="M${cx - 2.5} ${my + 2} Q${cx + 1} ${my + 10} ${cx + 5} ${my + 2} Z" fill="#E77BB0" stroke="${INK}" stroke-width="2"/><path d="M${cx - 7} ${my} Q${cx} ${my + 5} ${cx + 7} ${my}" fill="none" ${st}/>`); break;
    case 4: out.push(`<path d="M${cx - 6} ${my + 2} Q${cx + 2} ${my + 4} ${cx + 7} ${my - 2}" fill="none" ${st}/>`); break;
    case 5: out.push(`<rect x="${cx - 8}" y="${my - 2}" width="16" height="8" rx="4" fill="#fff" ${st}/><path d="M${cx - 7} ${my + 2} L${cx + 7} ${my + 2} M${cx - 2.5} ${my - 1} L${cx - 2.5} ${my + 5} M${cx + 2.5} ${my - 1} L${cx + 2.5} ${my + 5}" stroke="${INK}" stroke-width="1.5"/>`); break;
    case 6: out.push(`<path d="M${cx - 3.5} ${my} Q${cx} ${my + 3} ${cx + 3.5} ${my}" fill="none" ${st}/>`); break;
    default: out.push(`<path d="M${cx - 8} ${my - 1} Q${cx} ${my + 7} ${cx + 8} ${my - 1}" fill="none" ${st}/>`);
  }

  // ---- hair on top
  const L = cx - w - 1.5, R = cx + w + 1.5;
  const cap = (fringeY: number) => `M${f(L)} ${f(cy - 2)} C${f(L - 1)} ${f(top - 9)} ${f(R + 1)} ${f(top - 9)} ${f(R)} ${f(cy - 2)} Q${f(cx + w - 4)} ${f(top + fringeY)} ${cx} ${f(top + fringeY - 1)} Q${f(cx - w + 4)} ${f(top + fringeY)} ${f(L)} ${f(cy - 2)} Z`;
  switch (a.hair) {
    case 1: case 4: case 5: case 6: case 7: out.push(`<path d="${cap(12)}" ${hairFill}/>`); break;
    case 2: {
      let d = `M${f(L)} ${f(cy - 3)}`;
      const n = 6;
      for (let i = 0; i <= n; i++) {
        const x = L + ((R - L) * i) / n;
        const arch = 1 - ((2 * i) / n - 1) ** 2;
        d += ` L${f(x)} ${f(top - 4 - 7 * arch)}`;
        if (i < n) d += ` L${f(x + (R - L) / n / 2)} ${f(top + 3 - 3 * arch)}`;
      }
      d += ` L${f(R)} ${f(cy - 3)} Q${cx} ${f(top + 8)} ${f(L)} ${f(cy - 3)} Z`;
      out.push(`<path d="${d}" ${hairFill}/>`);
      break;
    }
    case 3: {
      const n = 9;
      for (let i = 0; i < n; i++) {
        const ang = Math.PI * (1.05 + (0.9 * i) / (n - 1));
        out.push(`<circle cx="${f(cx + (w + 1) * Math.cos(ang))}" cy="${f(cy - 4 + (h + 1) * Math.sin(ang))}" r="7" ${hairFill}/>`);
      }
      out.push(`<ellipse cx="${cx}" cy="${f(top + 4)}" rx="${f(w - 3)}" ry="7" fill="${hc}"/>`);
      break;
    }
    case 8: out.push(`<rect x="${cx - 6}" y="${f(top - 13)}" width="12" height="20" rx="6" ${hairFill}/>`); break;
    case 9: out.push(`<path d="M${f(L)} ${f(cy - 2)} C${f(L - 1)} ${f(top - 9)} ${f(R + 1)} ${f(top - 9)} ${f(R)} ${f(cy - 2)} Q${f(R - 3)} ${f(top + 6)} ${f(cx - 4)} ${f(top + 6)} Q${f(cx - w + 2)} ${f(top + 10)} ${f(L)} ${f(cy + 4)} Z" ${hairFill}/>`); break;
    default: break;
  }

  // ---- extras
  const hat = SHIRTS[a.shirt] === '#FFF4E0' ? '#E8553D' : shirt;
  switch (a.extra) {
    case 1: out.push(`<g fill="#fff" fill-opacity=".25" stroke="${INK}" stroke-width="2.6"><circle cx="${cx - ex}" cy="${ey}" r="7.5"/><circle cx="${cx + ex}" cy="${ey}" r="7.5"/></g><path d="M${cx - 1.5} ${ey} L${cx + 1.5} ${ey} M${cx - ex - 7.5} ${ey - 1} L${cx - w + 1} ${ey - 3} M${cx + ex + 7.5} ${ey - 1} L${cx + w - 1} ${ey - 3}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`); break;
    case 2: out.push(`<g fill="${INK}"><rect x="${cx - ex - 8}" y="${ey - 5}" width="15" height="10" rx="4"/><rect x="${cx + ex - 7}" y="${ey - 5}" width="15" height="10" rx="4"/></g><path d="M${cx - 2} ${ey - 2} L${cx + 2} ${ey - 2} M${cx - ex - 8} ${ey - 2} L${cx - w + 1} ${ey - 4} M${cx + ex + 8} ${ey - 2} L${cx + w - 1} ${ey - 4}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M${cx - ex - 4} ${ey - 2} L${cx - ex - 1} ${ey - 2}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`); break;
    case 3: out.push(`<path d="M${f(cx - w - 2)} ${f(top + 11)} Q${f(cx - w)} ${f(top - 10)} ${cx} ${f(top - 10)} Q${f(cx + w)} ${f(top - 10)} ${f(cx + w + 2)} ${f(top + 11)} Z" fill="${hat}" ${st}/><path d="M${f(cx - 4)} ${f(top + 11)} L${f(cx + w + 16)} ${f(top + 12)} Q${f(cx + w + 16)} ${f(top + 6)} ${f(cx + w)} ${f(top + 6)} Z" fill="${hat}" ${st}/><circle cx="${cx}" cy="${f(top - 10)}" r="2.5" fill="${INK}"/>`); break;
    case 4: out.push(`<path d="M${f(cx - w - 2)} ${f(top + 12)} Q${f(cx - w - 1)} ${f(top - 12)} ${cx} ${f(top - 12)} Q${f(cx + w + 1)} ${f(top - 12)} ${f(cx + w + 2)} ${f(top + 12)} Z" fill="${hat}" ${st}/><rect x="${f(cx - w - 3)}" y="${f(top + 6)}" width="${f(2 * w + 6)}" height="8" rx="4" fill="${hat}" ${st}/><circle cx="${cx}" cy="${f(top - 13)}" r="5" fill="#FFF4E0" ${st}/>`); break;
    case 5: out.push(`<path d="M${cx - 15} ${f(top + 4)} L${cx - 17} ${f(top - 12)} L${cx - 8} ${f(top - 4)} L${cx} ${f(top - 15)} L${cx + 8} ${f(top - 4)} L${cx + 17} ${f(top - 12)} L${cx + 15} ${f(top + 4)} Z" fill="#F2B33D" ${st}/><circle cx="${cx}" cy="${f(top - 2)}" r="2.6" fill="#E8553D"/><circle cx="${cx - 10}" cy="${f(top)}" r="2" fill="#4C9BD6"/><circle cx="${cx + 10}" cy="${f(top)}" r="2" fill="#6BBF59"/>`); break;
    case 6: { const bx = cx + w - 6, by = top + 1; out.push(`<path d="M${bx} ${by} L${bx - 11} ${by - 7} L${bx - 11} ${by + 7} Z M${bx} ${by} L${bx + 11} ${by - 7} L${bx + 11} ${by + 7} Z" fill="#E77BB0" ${st}/><circle cx="${bx}" cy="${by}" r="3.5" fill="#E77BB0" ${st}/>`); break; }
    case 7: out.push(`<path d="M${f(cx - w - 3)} ${cy} Q${f(cx - w - 3)} ${f(top - 9)} ${cx} ${f(top - 9)} Q${f(cx + w + 3)} ${f(top - 9)} ${f(cx + w + 3)} ${cy}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M${f(cx - w - 3)} ${cy} Q${f(cx - w - 3)} ${f(top - 9)} ${cx} ${f(top - 9)} Q${f(cx + w + 3)} ${f(top - 9)} ${f(cx + w + 3)} ${cy}" fill="none" stroke="${hat}" stroke-width="3" stroke-linecap="round"/>${[-1, 1].map((s) => `<rect x="${f(cx + s * (w + 3) - 5)}" y="${cy - 6}" width="10" height="15" rx="5" fill="${hat}" ${st}/>`).join('')}`); break;
    case 9: { const fx = cx - w + 1, fy = top + 7; out.push(`${[0, 1, 2, 3, 4].map((i) => `<circle cx="${f(fx + 4.5 * Math.cos((i * 2 * Math.PI) / 5))}" cy="${f(fy + 4.5 * Math.sin((i * 2 * Math.PI) / 5))}" r="3.6" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`).join('')}<circle cx="${fx}" cy="${fy}" r="2.6" fill="#F2B33D" stroke="${INK}" stroke-width="1.8"/>`); break; }
    case 10: out.push(`<path d="M${f(cx - w - 2)} ${f(top + 12)} L${f(cx + w + 2)} ${f(top + 12)}" stroke="${INK}" stroke-width="5"/>${[-1, 1].map((s) => `<circle cx="${cx + s * 9}" cy="${f(top + 11)}" r="6.5" fill="#BFE3F2" ${st}/><circle cx="${cx + s * 9 + 2}" cy="${f(top + 9)}" r="1.6" fill="#fff"/>`).join('')}`); break;
    default: break;
  }
  const vb = view === 'head' ? '16 10 68 68' : '4 2 92 92';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${out.join('')}</svg>`;
}
