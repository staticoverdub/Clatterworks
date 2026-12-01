// Like voice-missing.mjs, but straight from the generator families and the hand-made puzzles
// (so narration can be recorded before the levels are generated). key<TAB>text per line.
// Usage: node --experimental-strip-types --no-warnings tools/voice-missing-fam.mjs [--json]
import { readFileSync } from 'node:fs';
import { FAMILIES } from './gen/all.ts';
import { LEVELS, lessonKey, quizKey, quizScript } from '../src/game/levels.ts';
const have = new Set(JSON.parse(readFileSync('public/audio/voice/voice.json', 'utf8')));
const lessons = [...LEVELS.filter((l) => !l.id.match(/-\d+$/)).map((l) => l.lesson), ...FAMILIES.flatMap((f) => f.lessons)].filter(Boolean);
const seen = new Set(), out = [];
let noQuiz = 0;
for (const l of lessons) {
  if (!l.quiz) noQuiz++;
  for (const [k, t] of [[lessonKey(l), l.text], ...(l.quiz ? [[quizKey(l), quizScript(l)]] : [])]) {
    if (have.has(k) || seen.has(k)) continue;
    seen.add(k);
    out.push({ key: k, text: t });
  }
}
if (process.argv.includes('--json')) console.log(JSON.stringify(out));
else for (const o of out) console.log(`${o.key}\t${o.text}`);
console.error(`${out.length} missing, ${out.reduce((a, o) => a + o.text.length, 0)} characters; ${noQuiz} lessons without a quiz`);
