#!/usr/bin/env node
// Build the multi-page SEO, Matrix, Human & LLM gallery site into dist/site/: static files only, no server code.
//   node tools/site.mjs                    every effect in effects/
//   node tools/site.mjs --only a.b,c.d     only these effect ids
//   node tools/site.mjs --chrome <folder>  inside a host site's own look (below); OPENVFX_CHROME=<folder> does the same
// Writes index.html, per-effect pages (/effects/<cat>/<name>/), matrix pages (/matrix/, /matrix/<style>-<element>/,
// /matrix/<engine>-<style>/), taxonomy & engine hubs (/categories/, /styles/, /elements/, /engines/, /events/,
// /customise/, /map/), Markdown mirrors (index.md beside every index.html), sitemap.xml, robots.txt, llms.txt,
// llms-full.txt, site.css (gallery.css in a host's chrome), gallery.js, icon.svg, og.svg, 404.html, and artifact.html
// (self-contained preview).
//
// Without a chrome the gallery is a complete site of its own: its own palette, type, header and footer
// (site/page.html). The 404 page reuses that palette: the block between shell:start and shell:end in page.html.
//
// A host's chrome. A site that serves the gallery under its own look can name a folder with --chrome. Every file in it
// is optional, but at least one must be there:
//   head.html    added at the end of <head>: the host's stylesheet, theme script, icons and meta.
//   header.html  added first in <body>: the host's navigation bar.
//   footer.html  the host's footer, added inside each page's footer after its own line (on 404, at the end of main).
//   page.css     added after the gallery's styles, outside their layer: the gallery's own tokens in the host's terms.
//   chrome.json  { "titleSuffix": " | Host", "bodyClass": "...", "classes": { "<gallery class>": "<host classes>" } }.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { galleryModules } from './lib/site-gallery.mjs';
import { bundle } from './lib/bundle.mjs';
import { ROOT, effectFiles, fileOfEffect } from './lib/effects.mjs';
import { ICON_SVG, esc, generateSitePages } from './lib/site-seo.mjs';
import { NON_DEFAULT_LANG_DIRS } from './lib/site-i18n.mjs';
import { publish } from './registry.mjs';

const SEARCH = 'OpenVFX is a gallery of ready-made game visual effects for AI coding agents. Watch hit sparks, slashes, pickups, projectiles and screen transitions play live, switch between neon, cartoon and pixel-art styles and fire, ice and lightning elements, scrub any effect to any moment and copy the one line that plays it in a game. Also called a VFX library, particle effects showcase or game juice kit.';
const SITE = 'https://openvfx.ai/';
const LLMS_LINK = /\s*<a [^>]*href="llms\.txt" data-local>llms\.txt<\/a>/;
const STYLE = /<style>\n?([\s\S]*?)<\/style>/;
const SHELL = /\/\* shell:start \*\/([\s\S]*?)\/\* shell:end \*\//;
const CHROME_FILES = ['head.html', 'header.html', 'footer.html', 'page.css', 'chrome.json'];
const GENERATED_DIRS = ['chunks', 'effects', 'genres', 'matrix', 'categories', 'styles', 'elements', 'engines', 'events', 'customise', 'map', ...NON_DEFAULT_LANG_DIRS];
// In a chrome, a host's element rules (button { font: inherit } or a { text-decoration: none }, say) would otherwise beat
// every rule of the gallery's layer for its own controls and text links. Inside the gallery's own parts these take
// their text styles back from the gallery's layer; a .btn stays the host's button.
const GUARD = `:is(.top, .board, main, .colophon, dialog) button:not(.btn) { color: revert-layer; font: revert-layer; }
:is(.board, main, dialog) a:not(.btn), .colophon > .lane > a, .colophon-links a { color: revert-layer; text-decoration: revert-layer; }
`;
// The 404 page's own rules. Without a chrome they sit on the page's palette; with one, under the host's look.
const NOT_FOUND_CSS = `.not-found { padding: 24px var(--gutter-r) 24px var(--gutter-l); max-width: 52ch; margin: 0 auto; }
.not-found h1 { font: 700 28px/1.2 var(--display); margin: 0 0 10px; }
.not-found p { margin: 0 0 18px; color: var(--muted); }
.not-found a { color: var(--fg); font-weight: 600; text-decoration-color: var(--accent); text-decoration-thickness: 2px; }
.not-found .links { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
`;

/** A host's chrome from a folder (see the header), or null for none. Throws on a folder that holds none of its files. */
export function readChrome(dir) {
  if (!dir) return null;
  const root = resolve(dir);
  if (!existsSync(root) || !statSync(root).isDirectory()) throw new Error(`--chrome ${dir}: there is no such folder`);
  const text = Object.fromEntries(CHROME_FILES.map((name) => [name, existsSync(join(root, name)) ? readFileSync(join(root, name), 'utf8').trim() : '']));
  if (!CHROME_FILES.some((name) => text[name])) throw new Error(`--chrome ${dir}: none of ${CHROME_FILES.join(', ')} is in it`);
  let options = {};
  try { options = text['chrome.json'] ? JSON.parse(text['chrome.json']) : {}; } catch (err) { throw new Error(`--chrome ${dir}: chrome.json: ${err.message}`); }
  const classes = options.classes ?? {};
  if (typeof classes !== 'object' || Array.isArray(classes)) throw new Error(`--chrome ${dir}: chrome.json "classes" must map a class to classes`);
  return {
    dir: root, head: text['head.html'], header: text['header.html'], footer: text['footer.html'], css: text['page.css'],
    titleSuffix: String(options.titleSuffix ?? ''), bodyClass: String(options.bodyClass ?? '').trim(), classes,
  };
}

/** Every class="..." in markup that carries a key of `classes` also gets that key's classes. */
function addClasses(markup, classes) {
  return markup.replace(/class="([^"]*)"/g, (all, list) => {
    const have = list.split(/\s+/).filter(Boolean);
    const add = [...new Set(have.flatMap((c) => (Object.hasOwn(classes, c) ? String(classes[c]).split(/\s+/) : [])))]
      .filter((c) => c && !have.includes(c));
    return add.length ? `class="${[...have, ...add].join(' ')}"` : all;
  });
}

/** <head> lines every page shares: the icon (unless the chrome brings its own) and the chrome's head. */
function headEnd(chrome, rel = '') {
  const icon = chrome && /\brel="(?:shortcut )?icon"/.test(chrome.head) ? '' : `<link rel="icon" href="${rel}icon.svg" type="image/svg+xml">\n`;
  return icon + (chrome?.head ? `${chrome.head}\n` : '');
}

function writeOut(file, content) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

export async function buildSite({ only, chrome: chromeDir, out: outDir } = {}) {
  const chrome = readChrome(chromeDir);
  const files = only ? only.map(fileOfEffect) : undefined;
  for (const file of files ?? []) if (!existsSync(join(ROOT, file))) throw new Error(`No effect file ${file}`);
  const standalone = await bundle('site/app.ts', { minify: true, only: files });
  const modules = await galleryModules(files);
  const script = modules.get('gallery.js');
  const out = resolve(outDir ?? join(ROOT, 'dist', 'site'));
  mkdirSync(out, { recursive: true });
  for (const dir of GENERATED_DIRS) rmSync(join(out, dir), { recursive: true, force: true });

  // A full build also publishes the registry: /registry/index.json, every source file under /registry/files/, the
  // fetch tool at /registry/vfx.mjs, /llms.txt and /llms-full.txt.
  const hasRegistry = !only;
  const source = readFileSync(join(ROOT, 'site', 'page.html'), 'utf8');
  const styleMatch = source.match(STYLE);
  if (!styleMatch) throw new Error('site/page.html has no <style> block');
  const shell = source.match(SHELL)?.[1];
  if (!shell) throw new Error('site/page.html has no /* shell:start */ ... /* shell:end */ block');

  rmSync(join(out, 'llms.txt'), { force: true });
  rmSync(join(out, 'llms-full.txt'), { force: true });
  let llmsTxt = '';
  if (hasRegistry) {
    await publish(join(out, 'registry'));
    const baseLlms = readFileSync(join(out, 'registry', 'llms.txt'), 'utf8');
    const sitePointer = `\n## Site Map, 10 Languages & Markdown Mirrors\n- Complete single-file knowledge base: ${SITE}llms-full.txt\n- Complete HTML & Markdown site map: ${SITE}map/ (Markdown: ${SITE}map/index.md)\n- Master effect matrix (Styles × Elements × Engines): ${SITE}matrix/index.md\n- Every HTML page publishes a clean Markdown mirror at \`index.md\` in 10 languages: \`/\` (en), \`/zh/\`, \`/es/\`, \`/ja/\`, \`/ko/\`, \`/pt/\`, \`/fr/\`, \`/de/\`, \`/ru/\`, \`/ar/\`.\n`;
    writeOut(join(out, 'llms.txt'), `${baseLlms.trimEnd()}\n${sitePointer}`);
    // llms-full.txt starts with the registry's full reference (every effect, host, option and event).
    llmsTxt = `${readFileSync(join(out, 'registry', 'llms-full.txt'), 'utf8').trimEnd()}\n${sitePointer}`;
  } else {
    rmSync(join(out, 'registry'), { recursive: true, force: true });
  }

  const rawCss = styleMatch[1];
  const siteCss = chrome ? `@layer openvfx {\n${rawCss}}\n${GUARD}` : rawCss;
  const cssStamp = createHash('sha256').update(siteCss).digest('hex').slice(0, 10);
  const jsStamp = createHash('sha256').update(script).digest('hex').slice(0, 10);
  // In a host's chrome the gallery's stylesheet is gallery.css: a host that shares its own /site.css with the gallery
  // (as the chrome's head.html may link it) answers that address itself, so a site.css of the gallery would never load.
  const cssFile = chrome ? 'gallery.css' : 'site.css';
  rmSync(join(out, chrome ? 'site.css' : 'gallery.css'), { force: true });
  writeOut(join(out, cssFile), siteCss);
  for (const [file, text] of modules) writeOut(join(out, file), text);
  writeOut(join(out, 'icon.svg'), ICON_SVG);

  // Each page is written as soon as it is made, so the whole site's text is never held at once.
  const built = await generateSitePages({
    onlyIds: only ?? null,
    hasRegistry,
    chrome,
    cssHref: `${cssFile}?v=${cssStamp}`,
    jsHref: `gallery.js?v=${jsStamp}`,
    addClasses,
    headEnd,
    llmsTxt,
    onPage: (page) => {
      writeOut(join(out, page.file), page.html);
      writeOut(join(out, page.mdFile), page.md);
    },
  });

  writeOut(join(out, 'og.svg'), built.ogSvg);
  writeOut(join(out, 'robots.txt'), built.robotsTxt);
  writeOut(join(out, 'sitemap.xml'), built.sitemapXml);
  if (hasRegistry) writeOut(join(out, 'llms-full.txt'), built.llmsFullTxt);

  // The 404 page may be served at any URL depth, so every link and icon in it is absolute.
  const suffix = esc(chrome?.titleSuffix ?? '');
  const body = chrome?.bodyClass ? `<body class="${esc(chrome.bodyClass)}">` : '<body>';
  const missing = `<main class="not-found">
<h1>There is no page at this address</h1>
<p>Explore the live OpenVFX gallery, browse every effect, or jump into the complete effect matrix and site map.</p>
<div class="links">
  <a class="btn primary" href="${SITE}">Open the gallery</a>
  <a class="btn" href="${SITE}effects/">All effects</a>
  <a class="btn" href="${SITE}matrix/">Effect matrix</a>
  <a class="btn" href="${SITE}map/">Site map</a>
</div>
</main>`;
  writeOut(join(out, '404.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Page not found: OpenVFX${suffix}</title>
${headEnd(chrome, SITE)}<style>
${chrome ? `@layer openvfx {\n${NOT_FOUND_CSS}}` : `${shell.trim()}\nbody { min-height: 100vh; min-height: 100dvh; display: grid; place-items: center; }\n${NOT_FOUND_CSS}`}
</style>${chrome?.css ? `\n<style>\n${chrome.css}\n</style>` : ''}
</head>
${body}
${chrome ? `${chrome.header ? `${chrome.header}\n` : ''}${addClasses(missing, chrome.classes).replace('</main>', chrome.footer ? `${chrome.footer}\n</main>` : '</main>')}` : missing}
</body>
</html>
`);

  // The self-contained preview fragment: no document tags, everything inline, links to files that only exist on the site removed.
  const fragment = `<title>OpenVFX</title>
<meta name="robots" content="noindex, nofollow">
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="claude:search" content="${SEARCH}">
${source.replace(LLMS_LINK, '')}
<script>
${standalone.replaceAll('</script', '<\\/script')}
</script>
`;
  writeOut(join(out, 'artifact.html'), fragment);

  const count = (files ?? effectFiles()).length;
  return { out, effects: count, pages: built.pages.length, bytes: script.length, chrome: chrome?.dir ?? null };
}

if (import.meta.filename === process.argv[1]) {
  const arg = (name) => {
    const i = process.argv.indexOf(name);
    return i > 0 ? process.argv[i + 1] : undefined;
  };
  const only = arg('--only')?.split(',').filter(Boolean);
  const chrome = arg('--chrome') || process.env.OPENVFX_CHROME || undefined;
  const result = await buildSite({ only, chrome });
  console.log(`Built ${result.out} with ${result.effects} effects across ${result.pages} HTML + Markdown pages (gallery.js ${(result.bytes / 1024).toFixed(1)} KB)${result.chrome ? `, in the chrome from ${result.chrome}` : ''}`);
}
