// Lists the French UI strings (keys of src/i18n/ui.*.json): first argument of t()/tr(), plus labels in
// tables that are translated at render time. Usage: node scripts/i18n/ui-strings.mjs [--missing de|en]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(tsx?)$/.test(f) && !/\.test\./.test(f) && !p.includes('/test/')) files.push(p); } };
walk('src');
const keys = new Set();
const tkeys = new Set(); // explicit t()/tr() keys are always kept
const lit = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g;
const val = (x) => (x[1] ?? x[2]).replace(/\\(['"])/g, '$1');
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  // t('…') / tr('…') and string literals inside them (ternaries)
  for (const m of s.matchAll(/\b(?:t|tr)\(\s*((?:'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|[^()'"])*?)\s*[,)]/g)) for (const x of m[1].matchAll(lit)) tkeys.add(val(x));
  // tables translated at render time: string values with French text in object/array literals
  for (const x of s.matchAll(/(?:label|l|title|text):\s*'((?:[^'\\\n]|\\.)*)'/g)) keys.add(x[1]);
  for (const m of s.matchAll(/const [A-Z_]+(?:: [^=]+)? = (\[[^\]]*\]|\{[^}]*\})/g)) for (const x of m[1].matchAll(lit)) if (/[a-zà-ÿ]{2}/i.test(val(x)) && !/^[a-z]+$/.test(val(x))) keys.add(val(x));
  for (const x of s.matchAll(lit)) { const v = val(x); if (/[a-zà-ÿ]\s[a-zà-ÿ]/i.test(v) && /[éèàùçêâîôû’]|\b(le|la|les|de|des|du|une?|et|ou|ta|ton|tes)\b/i.test(v) && !/^[./@]/.test(v) && !/^[a-z]+$/.test(v)) keys.add(v); }
}
// DISCLAIMER / picto labels
try { for (const list of Object.values(JSON.parse(readFileSync('public/pictos/index.json', 'utf8')))) for (const p of list) if (p.label) tkeys.add(p.label); } catch { /* optional */ }
const all = [...new Set([...tkeys].filter((k) => /[A-Za-zÀ-ÿ]/.test(k)).concat([...keys].filter((k) => k && /[A-Za-zÀ-ÿ]/.test(k) && !/^\/|^[a-z]+[A-Z]\w*$|^[a-z]+$/.test(k))))].sort();
const i = process.argv.indexOf('--missing');
if (i > 0) {
  const lang = process.argv[i + 1];
  const d = JSON.parse(readFileSync(`src/i18n/ui.${lang}.json`, 'utf8'));
  const miss = all.filter((k) => !(k in d));
  console.log(JSON.stringify(miss, null, 1));
  console.error(`${miss.length}/${all.length} missing for ${lang}`);
  process.exit(miss.length ? 1 : 0);
} else console.log(JSON.stringify(all, null, 1));
