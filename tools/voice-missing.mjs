// Lists narrator lines with no recording yet: lessons, and lesson questions (read with their answers
// in button order). One per line: key<TAB>text. Run after adding levels.
// Usage: node --experimental-strip-types --no-warnings tools/voice-missing.mjs [--json]
import { readFileSync } from 'node:fs';
import { LEVELS, lessonKey, quizKey, quizScript } from '../src/game/levels.ts';
const have = new Set(JSON.parse(readFileSync('public/audio/voice/voice.json', 'utf8')));
const seen = new Set();
const out = [];
for (const l of LEVELS) {
  if (!l.lesson) continue;
  const lines = [[lessonKey(l.lesson), l.lesson.text]];
  if (l.lesson.quiz) lines.push([quizKey(l.lesson), quizScript(l.lesson)]);
  for (const [k, t] of lines) {
    if (have.has(k) || seen.has(k)) continue;
    seen.add(k);
    out.push({ key: k, text: t });
  }
}
if (process.argv.includes('--json')) console.log(JSON.stringify(out, null, 1));
else for (const o of out) console.log(`${o.key}\t${o.text}`);
console.error(`${out.length} missing, ${out.reduce((a, o) => a + o.text.length, 0)} characters`);
