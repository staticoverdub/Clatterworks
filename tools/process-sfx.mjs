// Turns the raw ElevenLabs takes in audio/sfx-raw/<name>/ into game-ready sounds in
// public/audio/sfx/<name>.mp3: trimmed to the first hit, short fade-out, peak-levelled to
// -1 dBFS, mono. Relative volumes are set in the game (src/audio/sound.ts), not here.
// Needs ffmpeg. Usage: node tools/process-sfx.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync } from 'node:fs';

// start/end in seconds within the raw take (end = where the first hit has died away).
const CUTS = {
  'impact-wood-light': [0, 0.1],
  'impact-heavy': [0, 0.4],
  boing: [0, 0.42],
  crate: [0, 0.27],
  marble: [0.085, 0.2],
  metal: [0, 0.3],
  bowl: [0, 0.5],
  squeak: [0, 0.68],
  button: [0, 0.08],
  snip: [0, 0.21],
  pulley: [0, 0.88],
  win: [0, 1.92],
  pickup: [0, 0.16],
  drop: [0, 0.15],
  return: [0, 0.24],
  nope: [0, 0.4],
  go: [0, 1.04],
  tap: [0, 0.14],
  rotate: [0, 0.2],
  pop: [0, 0.35],
  domino: [0, 0.12],
  seesaw: [0.05, 0.6],
  whoosh: [0, 0.38],
  splash: [0, 0.55],
  quack: [0, 0.17],
  zap: [0, 0.3],
  grow: [0, 1.15],
  ignite: [0, 0.68],
  rocket: [0, 1.33],
  bang: [0, 1.45],
  fizz: [0, 0.8],
  hiss: [0, 0.53],
  swish: [0.1, 0.75],
  boom: [0, 0.5],
  crumble: [0, 0.5],
  'wheel-loop': null, // loops: keep whole (generated as seamless loops)
  'conveyor-loop': null,
  'fan-loop': null,
  'pour-loop': null,
  'motor-loop': null,
  'fire-loop': null,
  'whirr-loop': null,
  'rumble-loop': null,
};

const RAW = 'audio/sfx-raw', OUT = 'public/audio/sfx';
mkdirSync(OUT, { recursive: true });
const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-y', ...args], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();

for (const [name, cut] of Object.entries(CUTS)) {
  const file = readdirSync(`${RAW}/${name}`).filter((f) => f.endsWith('.mp3')).sort().pop();
  const src = `${RAW}/${name}/${file}`;
  const trim = cut ? `atrim=${cut[0]}:${cut[1]},asetpts=PTS-STARTPTS,afade=t=out:st=${Math.max(0, cut[1] - cut[0] - 0.03)}:d=0.03,` : '';
  // Measure the peak after trimming, then level it to -1 dBFS.
  let log = '';
  try {
    execFileSync('ffmpeg', ['-hide_banner', '-i', src, '-af', `${trim}volumedetect`, '-f', 'null', '-'], { stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    log = String(e.stderr);
  }
  log ||= execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${src}" -af "${trim}volumedetect" -f null - 2>&1`]).toString();
  const peak = Number(/max_volume: (-?[\d.]+) dB/.exec(log)?.[1] ?? 0);
  const gain = -1 - peak;
  ff(['-i', src, '-af', `${trim}volume=${gain.toFixed(1)}dB`, '-ac', '1', '-ar', '44100', '-b:a', '96k', `${OUT}/${name}.mp3`]);
  console.log(`${name.padEnd(18)} peak ${peak.toFixed(1).padStart(6)} dB → gain ${gain.toFixed(1).padStart(5)} dB${cut ? `  cut ${cut[0]}–${cut[1]} s` : '  (loop)'}`);
}
