#!/usr/bin/env node
// After `vite build`: one small HTML page per entry of src/main.tsx's PAGES (all share assets/aufpv.js and .css), and
// each language's catalog as a classic script (i18n/<code>.js) the pages load by themselves. Classic scripts, not
// modules or fetch: the pages run in an opaque origin (see vite.config.ts).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const web = join(here, '..');
const ui = join(web, '..', 'ui');

/** The pages: id → title (kept in step with PAGES in src/main.tsx; the build checks it). */
const PAGES = {
  website: 'AUFPV publishing',
  settings: 'AUFPV',
  'meeting-sync': 'Sync meeting from AUFPV',
  'club-events': 'AUFPV clubs and their events',
  'club-event-pilots': 'From a club event',
  'import-pack': 'Import AUFPV pilot pack',
  'send-to': 'Send to AUFPV',
};

const main = readFileSync(join(web, 'src/main.tsx'), 'utf8');
for (const id of Object.keys(PAGES)) {
  if (!main.includes(`'${id}':`) && !main.includes(`${id}:`)) throw new Error(`page ${id} is not in src/main.tsx PAGES`);
}
if (!existsSync(join(ui, 'assets/aufpv.js')) || !existsSync(join(ui, 'assets/aufpv.css'))) throw new Error('run vite build first');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
for (const [id, title] of Object.entries(PAGES)) {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="stylesheet" href="./assets/aufpv.css">
</head>
<body data-page="${id}">
<div id="root"></div>
<script src="./assets/aufpv.js"></script>
</body>
</html>
`;
  writeFileSync(join(ui, `${id}.html`), html);
}

const locales = join(web, 'src/i18n/locales');
mkdirSync(join(ui, 'i18n'), { recursive: true });
let n = 0;
for (const name of readdirSync(locales).filter((f) => f.endsWith('.json')).sort()) {
  const code = name.replace(/\.json$/, '');
  const catalog = JSON.parse(readFileSync(join(locales, name), 'utf8'));
  const body = JSON.stringify(catalog, null, 1);
  writeFileSync(
    join(ui, 'i18n', `${code}.js`),
    `/* The AUFPV plugin pages' messages in ${code} (from src/i18n/locales/${name}; scripts/pages.mjs). */\nwindow.__frpAufpvCatalog && window.__frpAufpvCatalog(${JSON.stringify(code)}, ${body});\n`,
  );
  n++;
}
console.log(`${Object.keys(PAGES).length} pages, ${n} catalogs → ${ui}`);
