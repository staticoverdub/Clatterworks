// Turns raw narrator takes (audio/voice-raw/lessons/<key>/*.mp3, newest wins) into
// public/audio/voice/<key>.mp3 (silence trimmed, loudness -16 LUFS, mono 64k) and rewrites voice.json.
// Needs ffmpeg. Usage: node tools/voice-process.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
const RAW = 'audio/voice-raw/lessons', OUT = 'public/audio/voice';
mkdirSync(OUT, { recursive: true });
const keys = [];
for (const k of readdirSync(RAW).sort()) {
  const takes = readdirSync(`${RAW}/${k}`).filter((f) => f.endsWith('.mp3')).sort();
  if (!takes.length) continue;
  keys.push(k);
  if (existsSync(`${OUT}/${k}.mp3`)) continue;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${RAW}/${k}/${takes.pop()}`, '-af',
    'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11,apad=pad_dur=0.15',
    '-ac', '1', '-ar', '44100', '-b:a', '64k', `${OUT}/${k}.mp3`]);
  console.log('made', k);
}
writeFileSync(`${OUT}/voice.json`, JSON.stringify(keys));
console.log(`${keys.length} recordings listed in voice.json`);
