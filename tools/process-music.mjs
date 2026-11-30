// Makes a song loop seamlessly in the game.
//   1. Finds a loop end near the end of the song and a loop start earlier on where the music
//      that follows sounds the same (compares ~4 s of spectrum after each candidate).
//   2. Refines both points to the exact sample by matching the waveform.
//   3. Bakes a short crossfade into the file just before the loop end, so the jump back is
//      continuous by construction, then writes the track and its loop points to tracks.json.
// Needs ffmpeg. Usage:
//   node tools/process-music.mjs <input.mp3> <key> [--gain 0.9] [--slack 1.3]
//   (lower --slack, e.g. 1.0, if a loop seam hiccups: shorter loop, closer match)
//   keys: title, levels, set:<set id> (see SETS in src/game/levels.ts), sandbox, finale
//   e.g.  node tools/process-music.mjs audio/music/set1-workshop.mp3 set:workshop
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const [input, key] = process.argv.slice(2);
const gainArg = process.argv.indexOf('--gain');
const gain = gainArg > 0 ? Number(process.argv[gainArg + 1]) : 1;
// How much worse than the best match a longer loop may be (1 = always the closest match).
const slackArg = process.argv.indexOf('--slack');
const slack = slackArg > 0 ? Number(process.argv[slackArg + 1]) : 1.3;
const once = key === 'finale'; // plays once, no loop
if (!input || !key) throw new Error('usage: process-music.mjs <input> <key>');

const SR = 44100;
const decode = (file, ch) => {
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', String(ch), '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
};
const stereo = decode(input, 2);
const N = stereo.length / 2;
const mono = new Float32Array(N);
for (let i = 0; i < N; i++) mono[i] = (stereo[2 * i] + stereo[2 * i + 1]) / 2;
console.log(`${input}: ${(N / SR).toFixed(1)} s`);

const outName = `${key.replace(/[^a-z0-9]+/gi, '-')}.mp3`;
let loopStart = 0, loopEnd = N;

if (!once) {
  // ---- 1. coarse search on band energies (~10.8 frames/s) ----
  const HOP = 4096, WIN = 4096, BANDS = 24;
  const frames = Math.floor((N - WIN) / HOP);
  const feat = new Float32Array(frames * BANDS);
  const re = new Float64Array(WIN), im = new Float64Array(WIN);
  for (let f = 0; f < frames; f++) {
    for (let i = 0; i < WIN; i++) {
      re[i] = mono[f * HOP + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / WIN));
      im[i] = 0;
    }
    fft(re, im);
    // log-spaced bands from ~60 Hz to ~11 kHz
    for (let b = 0; b < BANDS; b++) {
      const lo = Math.floor(60 * Math.pow(11000 / 60, b / BANDS) / (SR / WIN));
      const hi = Math.max(lo + 1, Math.floor(60 * Math.pow(11000 / 60, (b + 1) / BANDS) / (SR / WIN)));
      let e = 0;
      for (let k = lo; k < hi; k++) e += re[k] * re[k] + im[k] * im[k];
      feat[f * BANDS + b] = Math.log10(1e-9 + e / (hi - lo));
    }
  }
  const fps = SR / HOP;
  const L = Math.round(6 * fps); // compare 6 s of music after each point
  const endLo = Math.floor(frames * 0.5), endHi = frames - L - Math.round(2 * fps);
  const startLo = Math.round(1 * fps);
  const minLoop = Math.round(Math.min(45, (N / SR) * 0.35) * fps);
  const dist = (i, j, cap) => {
    let d = 0;
    for (let k = 0; k < L && d < cap; k++) {
      const a = (i + k) * BANDS, b = (j + k) * BANDS;
      for (let q = 0; q < BANDS; q++) {
        const x = feat[a + q] - feat[b + q];
        d += x * x;
      }
    }
    return d;
  };
  // Pass 1: the best match anywhere. Pass 2: the LONGEST loop within 30% of it, so kids hear
  // as much of the song as possible before it repeats.
  let best = Infinity;
  for (let j = endLo; j < endHi; j++) for (let i = startLo; i < j - minLoop; i++) best = Math.min(best, dist(i, j, best));
  const cap = best * slack;
  let bi = 0, bj = 0, bd = Infinity;
  for (let j = endHi - 1; j >= endLo; j--) {
    for (let i = startLo; i < j - minLoop; i++) {
      if (bj - bi >= j - i) break; // can't beat the length we already have
      const d = dist(i, j, cap);
      if (d <= cap && (j - i > bj - bi || d < bd)) {
        bi = i;
        bj = j;
        bd = d;
        break; // the earliest i is the longest loop for this j
      }
    }
  }
  console.log(`coarse match: start ${(bi / fps).toFixed(2)} s → end ${(bj / fps).toFixed(2)} s · loop ${((bj - bi) / fps).toFixed(1)} s of ${(N / SR).toFixed(1)} s (distance ${(bd / L).toFixed(2)}/frame, best ${(best / L).toFixed(2)})`);

  // ---- 2a. beat alignment: onset envelope (spectral flux, 5.8 ms hop) over 6 s, lag ±190 ms ----
  const OH = 256, OW = 1024;
  const onset = (from, count) => {
    const out = new Float64Array(count);
    const r = new Float64Array(OW), m = new Float64Array(OW);
    let prev = new Float64Array(OW / 2);
    for (let f = 0; f < count + 1; f++) {
      for (let i = 0; i < OW; i++) {
        r[i] = (mono[from + f * OH + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / OW));
        m[i] = 0;
      }
      fft(r, m);
      const mag = new Float64Array(OW / 2);
      let flux = 0;
      for (let k = 1; k < OW / 2; k++) {
        mag[k] = Math.log1p(10 * Math.hypot(r[k], m[k]));
        flux += Math.max(0, mag[k] - prev[k]);
      }
      if (f > 0) out[f - 1] = flux;
      prev = mag;
    }
    return out;
  };
  const span = Math.round((6 * SR) / OH), lagMax = Math.round(HOP / OH) * 2;
  const s0 = bi * HOP, e0c = bj * HOP;
  const A = onset(s0, span);
  const B = onset(e0c - lagMax * OH, span + 2 * lagMax);
  let bestLag = 0, bestR = -Infinity;
  for (let lag = -lagMax; lag <= lagMax; lag++) {
    let c = 0, na = 0, nb = 0;
    for (let k = 0; k < span; k++) {
      const a = A[k], b = B[k + lag + lagMax];
      c += a * b;
      na += a * a;
      nb += b * b;
    }
    const r = c / Math.sqrt(na * nb + 1e-12);
    if (r > bestR) {
      bestR = r;
      bestLag = lag;
    }
  }
  const e1 = e0c + bestLag * OH;
  // ---- 2b. phase: waveform match of 40 ms within ±3 ms ----
  const W = Math.round(0.04 * SR), FINE = Math.round(0.003 * SR);
  let bestC = -Infinity, off = 0;
  for (let o = -FINE; o <= FINE; o++) {
    let c = 0, na = 0, nb = 0;
    for (let k = 0; k < W; k++) {
      const a = mono[s0 + k], b = mono[e1 + o + k];
      c += a * b;
      na += a * a;
      nb += b * b;
    }
    const r = c / Math.sqrt(na * nb + 1e-12);
    if (r > bestC) {
      bestC = r;
      off = o;
    }
  }
  loopStart = s0;
  loopEnd = e1 + off;
  console.log(`beats line up: onset correlation ${bestR.toFixed(3)} (shift ${((bestLag * OH * 1000) / SR).toFixed(0)} ms) · waveform ${bestC.toFixed(3)} · loop ${((loopEnd - loopStart) / SR).toFixed(2)} s`);

  // ---- 3. bake a crossfade: the last X before loopEnd fades into the X before loopStart ----
  const X = Math.min(Math.round(0.25 * SR), loopStart);
  for (let k = 0; k < X; k++) {
    const t = k / X; // 0 → 1 across the fade
    const w = Math.sin((t * Math.PI) / 2); // equal-power
    const u = Math.cos((t * Math.PI) / 2);
    for (let c = 0; c < 2; c++) {
      const dst = 2 * (loopEnd - X + k) + c, src = 2 * (loopStart - X + k) + c;
      stereo[dst] = stereo[dst] * u + stereo[src] * w;
    }
  }
}

// Keep a short tail after the loop end (never heard, but protects against decoder padding).
const keep = once ? N : Math.min(N, loopEnd + Math.round(0.5 * SR));
const raw = Buffer.from(stereo.buffer, 0, keep * 2 * 4);
const tmp = `/tmp/cw-music-${process.pid}.f32`;
writeFileSync(tmp, raw);
// One fixed gain for the whole track (a time-varying normaliser would break the loop seam).
const meter = execFileSync('sh', ['-c', `ffmpeg -hide_banner -f f32le -ar ${SR} -ac 2 -i ${tmp} -af ebur128=peak=true -f null - 2>&1`]).toString();
const I = Number(/I:\s+(-?[\d.]+) LUFS/.exec(meter.slice(meter.lastIndexOf('Summary')))?.[1] ?? -18);
const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(meter.slice(meter.lastIndexOf('Summary')))?.[1] ?? 0);
const db = Math.min(-18 - I, -1.5 - peak); // aim for -18 LUFS, never past -1.5 dB peak
console.log(`loudness ${I} LUFS, peak ${peak} dBFS → gain ${db.toFixed(1)} dB`);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', tmp,
  '-af', `volume=${db.toFixed(2)}dB`, '-ar', String(SR), '-b:a', '160k', `public/audio/music/${outName}`]);

if (!once) {
  // A clip across the seam (4 s before the loop end, then 4 s from the loop start) to listen to.
  const out = `public/audio/music/${outName}`;
  const ls = (loopStart / SR).toFixed(5), le = (loopEnd / SR).toFixed(5);
  execFileSync('mkdir', ['-p', 'audio/seams']);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-filter_complex',
    `[0:a]atrim=${(loopEnd / SR - 4).toFixed(5)}:${le},asetpts=PTS-STARTPTS[a];[0:a]atrim=${ls}:${(loopStart / SR + 4).toFixed(5)},asetpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=0:a=1`,
    '-b:a', '128k', `audio/seams/${outName}`]);
}

const manifestPath = 'public/audio/music/tracks.json';
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
manifest[key] = once
  ? { file: outName, gain, once: true }
  : { file: outName, loopStart: +(loopStart / SR).toFixed(5), loopEnd: +(loopEnd / SR).toFixed(5), gain };
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`wrote public/audio/music/${outName} and ${manifestPath} [${key}]`);

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ar = re[i + k], ai = im[i + k];
        const br = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const bi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ar + br;
        im[i + k] = ai + bi;
        re[i + k + len / 2] = ar - br;
        im[i + k + len / 2] = ai - bi;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}
