#!/usr/bin/env node
// The AUFPV pages' translations, taken from the app's catalogs.
//
//   node scripts/extract-i18n.mjs <app>/web/src/i18n/locales
//
// Collects every message the pages say (t('…'), tr('…'), msg('…'), tx('context', '…') in src/, tests left out),
// then writes src/i18n/locales/<code>.json with the app's translation of each one (the app keys messages by their
// English text; a context is `${context}\u0004${text}`). English needs no catalog. Messages the app hasn't
// translated into a language stay English there, as in the app.
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const from = process.argv[2];
if (!from) {
  console.error('usage: node scripts/extract-i18n.mjs <app>/web/src/i18n/locales');
  process.exit(2);
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== 'locales' && name !== 'test') walk(p, out);
    } else if (/\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}

/** A JS string literal's body (single or double quoted) as its value. */
function unquote(body, quote) {
  const json = body.replace(/\\'/g, "'").replace(quote === "'" ? /"/g : /(?!)/g, '\\"');
  return JSON.parse(`"${json}"`);
}

const lit = String.raw`(['"])((?:\\.|(?!\1)[^\\\n])*)\1`;
const plain = new RegExp(String.raw`(?<![\w.$])(?:t|tr|msg)\(\s*` + lit, 'g');
const ctx = new RegExp(String.raw`(?<![\w.$])tx\(\s*` + lit + String.raw`\s*,\s*(['"])((?:\\.|(?!\3)[^\\\n])*)\3`, 'g');

const keys = new Set();
for (const file of walk(join(root, 'src'))) {
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(plain)) keys.add(unquote(m[2], m[1]));
  for (const m of src.matchAll(ctx)) keys.add(`${unquote(m[2], m[1])}\u0004${unquote(m[4], m[3])}`);
}

const outDir = join(root, 'src/i18n/locales');
mkdirSync(outDir, { recursive: true });
const sorted = [...keys].sort();
let langs = 0;
const missingEverywhere = new Set(sorted);
for (const name of readdirSync(from).filter((n) => n.endsWith('.json')).sort()) {
  const code = name.replace(/\.json$/, '');
  const catalog = JSON.parse(readFileSync(join(from, name), 'utf8'));
  const out = {};
  for (const k of sorted) {
    if (typeof catalog[k] === 'string' && catalog[k]) {
      out[k] = catalog[k];
      missingEverywhere.delete(k);
    }
  }
  writeFileSync(join(outDir, name), `${JSON.stringify(out, null, 1)}\n`);
  langs++;
}
writeFileSync(join(outDir, '..', 'messages.json'), `${JSON.stringify(sorted, null, 1)}\n`);
console.log(`${sorted.length} messages, ${langs} languages`);
if (missingEverywhere.size) {
  console.log(`not in any of the app's catalogs (${missingEverywhere.size}):`);
  for (const k of missingEverywhere) console.log(`  ${JSON.stringify(k)}`);
}
