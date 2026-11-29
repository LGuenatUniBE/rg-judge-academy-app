// Lists the content strings (content-src/i18n/source.fr.json) without a German or English translation.
import { readFileSync, existsSync } from 'node:fs';
const src = JSON.parse(readFileSync('content-src/i18n/source.fr.json', 'utf8'));
let bad = 0;
for (const L of ['de', 'en']) {
  const f = `content-src/i18n/${L}.json`;
  const d = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {};
  const miss = Object.keys(src).filter((k) => !(k in d));
  const stale = Object.keys(d).filter((k) => !(k in src));
  console.log(`${L}: ${miss.length} missing, ${stale.length} unused`);
  if (process.argv.includes('-v')) for (const k of miss) console.log(`  ${k}  ${src[k].slice(0, 90)}`);
  bad += miss.length;
}
process.exit(bad ? 1 : 0);
