// Lists lessons that have no narrator recording yet (key, then text). Run after adding levels.
// Usage: node --experimental-strip-types --no-warnings tools/voice-missing.mjs
import { readFileSync } from 'node:fs';
import { LEVELS, lessonKey } from '../src/game/levels.ts';
const have = new Set(JSON.parse(readFileSync('public/audio/voice/voice.json', 'utf8')));
const seen = new Set();
for (const l of LEVELS) {
  if (!l.lesson) continue;
  const k = lessonKey(l.lesson);
  if (have.has(k) || seen.has(k)) continue;
  seen.add(k);
  console.log(`${k}\t${l.lesson.text}`);
}
