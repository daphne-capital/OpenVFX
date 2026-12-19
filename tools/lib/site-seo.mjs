// Multi-page static SEO, Matrix, Human & LLM site generator for OpenVFX.
// Derived 100% from the live repository code (effects, themes, elements, hosts, events, core types) so every page,
// matrix cell, JSON-LD graph, sitemap entry and Markdown mirror stays in lockstep as the library scales.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './effects.mjs';
import { aliasTarget } from '../pages.mjs';
import { OPTION_GROUPS, SITE, collect, headerOf, interfaceMembers, optionRanges } from './registry.mjs';
import { LANGUAGES, fmt, hreflangTags, ogLocaleTags, tCategory, tEffect, tElement, tGenre, tStyle, uiOf } from './site-i18n.mjs';

const REPO = 'https://github.com/open-era/OpenVFX';
const REPO_BLOB = `${REPO}/blob/main/`;
const CYCLIC = new Set(['loop', 'sustained', 'reactive']);
const DIRECTED = new Set(['slash', 'projectile', 'impact', 'dash', 'beam', 'muzzle']);

/** Primary drawing engines that get Engine x Style matrix landing pages. */
export const MATRIX_ENGINES = ['canvas', 'canvas2d', 'three', 'phaser', 'pixi', 'overlay'];

/** Rich SEO titles, search aliases and capability metadata for each host. */
const HOST_META = {
  canvas: {
    label: 'WebGL2 Canvas',
    short: 'Canvas (WebGL2)',
    title: 'WebGL2 Canvas Game Visual Effects',
    keywords: ['webgl2 vfx', 'webgl2 particle system', 'html5 canvas webgl effects', 'javascript game vfx'],
    coords: 'CSS pixels (48 per unit)', yAxis: 'down', warps: 'With scene', lights: 'No', loop: 'host.start() or own loop',
  },
  canvas2d: {
    label: 'Canvas 2D',
    short: 'Canvas 2D',
    title: 'HTML5 Canvas 2D Particle & Visual Effects',
    keywords: ['html5 canvas 2d particle effects', 'canvas2d explosion effect', '2d browser game vfx', 'javascript canvas juice'],
    coords: 'Current 2D context transform', yAxis: 'down', warps: 'Yes', lights: 'No', loop: 'fx.update(dt) + bridge.draw(ctx, fx)',
  },
  three: {
    label: 'Three.js (2D & 3D)',
    short: 'Three.js',
    title: 'Three.js 3D & 2D Visual Effects, Shaders & Particles',
    keywords: ['three.js particle effects', 'three.js vfx library', 'three.js explosion shader', 'webgl three.js game effects'],
    coords: 'World units (1 per unit)', yAxis: 'up', warps: 'Fallback', lights: 'Yes (point light pool)', loop: 'host.update(dt)',
  },
  phaser: {
    label: 'Phaser 3 & 4',
    short: 'Phaser',
    title: 'Phaser 3 & Phaser 4 Particle & Visual Effects Library',
    keywords: ['phaser 3 particle effects', 'phaser 4 vfx', 'phaser explosion effect', 'phaser game juice typescript'],
    coords: 'Phaser world coordinates', yAxis: 'down', warps: 'Fallback', lights: 'No', loop: 'Automatic (Phaser loop)',
  },
  pixi: {
    label: 'PixiJS 8',
    short: 'PixiJS 8',
    title: 'PixiJS 8 Visual Effects, Shaders & Particle System',
    keywords: ['pixijs 8 particle effects', 'pixi.js vfx library', 'pixijs explosion slash effects', 'pixijs game juice'],
    coords: 'World container coordinates', yAxis: 'down', warps: 'Fallback', lights: 'No', loop: 'Automatic (app.ticker)',
  },
  overlay: {
    label: 'Any-Canvas & Page Overlay',
    short: 'Overlay',
    title: 'Web Page & Any-Canvas Game VFX Overlay',
    keywords: ['web page particle overlay', 'html5 canvas overlay vfx', 'confetti button burst typescript', 'game overlay effects'],
    coords: 'World or page coordinates', yAxis: 'down', warps: 'Fallback', lights: 'No', loop: 'host.start() or update/render',
  },
  opengames2d: {
    label: 'OpenGames Stage2D (WebGL2)',
    short: 'OpenGames 2D',
    title: 'OpenGames Stage2D WebGL2 VFX Host',
    keywords: ['opengames 2d vfx', 'opengames stage2d effects', 'ant games vfx'],
    coords: 'Engine world units', yAxis: 'down', warps: 'Yes', lights: 'No', loop: 'fx.update(frame) + fx.draw()',
  },
  'opengames-canvas': {
    label: 'OpenGames StageCanvas2D',
    short: 'OpenGames Canvas',
    title: 'OpenGames StageCanvas2D VFX Host',
    keywords: ['opengames canvas 2d vfx', 'opengames stagecanvas2d effects'],
    coords: 'Engine world units', yAxis: 'down', warps: 'Yes', lights: 'No', loop: 'fx.update(frame) + fx.draw()',
  },
  opengames3d: {
    label: 'OpenGames Stage3D (Three.js)',
    short: 'OpenGames 3D',
    title: 'OpenGames Stage3D 3D VFX Host',
    keywords: ['opengames 3d vfx', 'opengames stage3d effects', 'three.js opengames'],
    coords: 'World units (1 per unit)', yAxis: 'up', warps: 'Fallback', lights: 'Yes (on by default)', loop: 'fx.update(frame) + fx.draw()',
  },
  sound: {
    label: 'Web Audio Synth (Zero Assets)',
    short: 'Sound Synth',
    title: 'Zero-Asset Web Audio Game Sound Effects Synthesiser',
    keywords: ['web audio api game sound effects', 'procedural sfx typescript', 'zero asset game audio synth', 'browser game explosion sound'],
    coords: 'Audio callbacks', yAxis: 'n/a', warps: 'n/a', lights: 'n/a', loop: 'Event-driven via on.sound',
  },
  feel: {
    label: 'Camera Feel (Shake, Hit-Stop, Zoom)',
    short: 'Camera Feel',
    title: 'Game Juice: Camera Shake, Hit-Stop & Zoom Punch Helper',
    keywords: ['javascript camera shake', 'hitstop freeze frame game', 'game feel zoom punch', 'browser game juice helper'],
    coords: 'Camera offset & zoom', yAxis: 'n/a', warps: 'n/a', lights: 'n/a', loop: 'feel.update(realDt)',
  },
};

const EVENT_GROUPS = [
  { name: 'Combat', test: (n) => /^(hit\.|bullet\.|attack\.|projectile\.|spell\.|strike\.|explode\.|barrel\.)/.test(n) },
  { name: 'Life & Death', test: (n) => /^(spawn|death\.|player\.|respawn|enemy\.)/.test(n) },
  { name: 'Buffs, Debuffs & States', test: (n) => /^(heal|buff\.|debuff\.|shield\.|invincible|levelup|charge\.|absorb|graze)/.test(n) },
  { name: 'Pickups & Rewards', test: (n) => /^(pickup\.|score\.|combo|chest\.|reward\.|achievement|item\.)/.test(n) },
  { name: 'Movement & Travel', test: (n) => /^(jump|land|dash|footstep|slide|teleport\.|portal\.)/.test(n) },
  { name: 'World & Environment', test: (n) => /^(weather\.|world\.|ambient\.|fire\.|water\.|break\.)/.test(n) },
  { name: 'Screen & Interface', test: (n) => /^(scene\.|level\.|game\.|victory|checkpoint|ui\.|objective)/.test(n) },
];

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const effectSlug = (id) => id.replace('.', '/');
const effectUrlPath = (id) => `effects/${effectSlug(id)}/`;
// Keep old HTML and Markdown addresses without listing the same effect twice in the sitemap.
export function formerPage(rec, from, lang) {
  const path = lang.prefix + effectUrlPath(from);
  const target = aliasTarget(rec, from);
  const href = relPrefix(effectUrlPath(from)) + target;
  const url = SITE + lang.prefix + target;
  return { file: path + 'index.html', mdFile: path + 'index.md',
    html: '<!doctype html><meta charset="utf-8"><title>' + esc(rec.title) + '</title><link rel="canonical" href="' + esc(url) +
      '"><meta http-equiv="refresh" content="0;url=' + esc(href) + '"><a href="' + esc(href) + '">' + esc(rec.title) + '</a>',
    md: '[' + from + '](' + url + ')\n' };
}

const hashOf = (id) => id.replace('.', '-');
const rgbHex = (rgb) => `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0')).join('')}`;
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

/** Relative path prefix back to site root from a canonical directory path like 'effects/explosion/blast/' or ''. */
export function relPrefix(dirPath) {
  const depth = dirPath.split('/').filter(Boolean).length;
  return depth === 0 ? '' : '../'.repeat(depth);
}

const jsonLdTag = (graph) => `<script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('</script', '<\\/script')}\n</script>`;

/** SVG favicon and crisp 1200x630 OG card, generated deterministically with zero browser dependency. */
export const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0c0e13"/><path d="M16 4l2.6 8.2L27 9l-5.6 6.6L28 20l-8.5-.6L18 28l-3.4-7.8L6 23l5.4-6.8L4 12l8.6.6z" fill="#3fd8ff"/></svg>\n`;

export function buildOgSvg({ effectCount, themeCount, elementCount, hostCount }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0c0e13"/><stop offset="100%" stop-color="#171d2c"/></linearGradient>
    <radialGradient id="glow" cx="78%" cy="32%" r="48%"><stop offset="0%" stop-color="#3fd8ff" stop-opacity="0.34"/><stop offset="55%" stop-color="#7a00ff" stop-opacity="0.14"/><stop offset="100%" stop-color="#0c0e13" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <rect x="44" y="44" width="1112" height="542" rx="22" fill="none" stroke="#262b39" stroke-width="2"/>
  <path d="M980 120l22 70 72-27-48 56 56 38-73-5-13 74-29-67-73 24 46-58-63-41 74 5z" fill="#3fd8ff" fill-opacity="0.9"/>
  <text x="96" y="182" fill="#e8ebf2" font-family="system-ui,Segoe UI,sans-serif" font-size="82" font-weight="800">Open<tspan fill="#3fd8ff">VFX</tspan></text>
  <text x="96" y="252" fill="#c5cddc" font-family="system-ui,Segoe UI,sans-serif" font-size="34" font-weight="600">Ready-made, seekable TypeScript game visual effects</text>
  <text x="96" y="302" fill="#98a1b3" font-family="system-ui,Segoe UI,sans-serif" font-size="26">WebGL2 · Canvas 2D · Three.js · Phaser · PixiJS · Overlay · Sprite Sheets</text>
  <text x="96" y="420" fill="#3fd8ff" font-family="ui-monospace,Consolas,monospace" font-size="25">${effectCount} effects · ${themeCount} styles · ${elementCount} elements · ${hostCount} hosts · zlib</text>
  <text x="96" y="478" fill="#98a1b3" font-family="ui-monospace,Consolas,monospace" font-size="22">Sound synth · Camera feel · Reduced motion · WCAG flash safe · llms.txt</text>
  <text x="96" y="546" fill="#6b7385" font-family="ui-monospace,Consolas,monospace" font-size="20">openvfx.ai</text>
</svg>\n`;
}

/** Shared top navigation bar with language switcher, consistent across every page and locale. */
function renderHeader(rel, rootRel, basePath, currentSection, hasRegistry, lang, leadHtml = '', extraHtml = '') {
  const ui = uiOf(lang.code);
  const nav = [
    ['effects/', ui.nav.effects, 'effects'],
    ['genres/', ui.nav.genres, 'genres'],
    ['matrix/', ui.nav.matrix, 'matrix'],
    ['categories/', ui.nav.categories, 'categories'],
    ['styles/', ui.nav.styles, 'styles'],
    ['elements/', ui.nav.elements, 'elements'],
    ['engines/', ui.nav.engines, 'engines'],
    ['events/', ui.nav.events, 'events'],
    ['customise/', ui.nav.customise, 'customise'],
    ['map/', ui.nav.map, 'map'],
  ];
  const links = nav.map(([href, label, key]) =>
    `<a class="top-link" href="${rel}${href}"${currentSection === key ? ' aria-current="page"' : ''}>${esc(label)}</a>`
  );
  if (hasRegistry) links.push(`<a class="top-link" href="${rootRel}llms.txt" data-local>llms.txt</a>`);
  links.push(`<a class="top-link" href="${REPO}">GitHub</a>`);
  const langItems = LANGUAGES.map((l) => {
    const href = `${rootRel}${l.prefix}${basePath}` || './';
    return `<li><a href="${href}" hreflang="${l.bcp47}"${l.code === lang.code ? ' aria-current="true"' : ''}><span>${esc(l.name)}</span><code>${l.code}</code></a></li>`;
  }).join('');
  const langMenu = `<details class="lang-menu"><summary aria-label="${esc(ui.nav.language)}">🌐 ${esc(lang.name)}</summary><ul class="lang-list">${langItems}</ul></details>`;
  const brand = currentSection === 'home'
    ? `<h1 class="masthead">Open<i>VFX</i></h1>`
    : `<div class="masthead"><a href="${rel || './'}" style="text-decoration:none">Open<i>VFX</i></a></div>`;
  return `<header class="top">
  <div class="lane">
    <div class="top-row">
      ${brand}
      <nav aria-label="Site navigation">
        ${links.join('\n        ')}
        <label class="quality">${esc(ui.quality[0])} <select id="quality">${['auto', 'lite', 'balanced', 'high', 'best'].map((value, i) => `<option value="${value}">${esc(ui.quality[i + 1])}</option>`).join('')}</select><output id="quality-level"></output></label>
        ${langMenu}
      </nav>
    </div>
    ${leadHtml}${extraHtml}
  </div>
</header>`;
}

/** Shared breadcrumb trail matching the JSON-LD BreadcrumbList. */
function renderBreadcrumbs(rel, trail) {
  const items = trail.map((step, i) => {
    const last = i === trail.length - 1;
    if (last) return `<li><span aria-current="page">${esc(step.name)}</span></li>`;
    return `<li><a href="${rel}${step.path || ''}">${esc(step.name)}</a></li>`;
  });
  return `<nav aria-label="Breadcrumb"><ol class="crumbs">${items.join('')}</ol></nav>`;
}

function breadcrumbLd(canonicalUrl, trail, langPrefix = '') {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl}#breadcrumb`,
    itemListElement: trail.map((step, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: step.name,
      item: `${SITE}${langPrefix}${step.path}`,
    })),
  };
}

/** Shared preview settings board (theme, element, backdrop, reduced motion, sound, optional search). */
function renderBoard({ search = true, elements = true, lang = LANGUAGES[0] } = {}) {
  const b = uiOf(lang.code).board;
  return `<div class="board" role="region" aria-label="Preview settings">
  <div class="lane board-row">
    <div class="field"><span id="l-theme">${esc(b.style)}</span><div class="seg" id="seg-theme" role="group" aria-labelledby="l-theme"></div></div>
    ${elements ? `<div class="field"><span id="l-element">${esc(b.element)}</span><div class="seg" id="seg-element" role="group" aria-labelledby="l-element"></div></div>` : ''}
    <div class="field"><span id="l-back">${esc(b.backdrop)}</span><div class="seg" id="seg-backdrop" role="group" aria-labelledby="l-back"></div></div>
    <label class="switch" for="sw-reduced"><input type="checkbox" id="sw-reduced">${esc(b.reduced)}</label>
    <label class="switch" for="sw-sound"><input type="checkbox" id="sw-sound">${esc(b.sound)}</label>
    ${search ? `<div class="field search"><input type="search" id="q" placeholder="${esc(b.searchPh)}" aria-label="${esc(b.searchPh)}"></div>` : ''}
  </div>
</div>`;
}

/** Shared footer with crawlable 10-language strip. Ends with exactly one `</div></footer>` so `--chrome` works on every page. */
function renderFooter(rel, rootRel, basePath, hasRegistry, lang) {
  const ui = uiOf(lang.code);
  const links = [
    `<a href="${rel || './'}">${esc(ui.nav.gallery)}</a>`,
    `<a href="${rel}effects/">${esc(ui.nav.allEffects)}</a>`,
    `<a href="${rel}genres/">${esc(ui.nav.gameGenres)}</a>`,
    `<a href="${rel}matrix/">${esc(ui.nav.effectMatrix)}</a>`,
    `<a href="${rel}categories/">${esc(ui.nav.categories)}</a>`,
    `<a href="${rel}styles/">${esc(ui.nav.artStyles)}</a>`,
    `<a href="${rel}elements/">${esc(ui.nav.elements)}</a>`,
    `<a href="${rel}engines/">${esc(ui.nav.enginesHosts)}</a>`,
    `<a href="${rel}events/">${esc(ui.nav.gameEvents)}</a>`,
    `<a href="${rel}customise/">${esc(ui.nav.customise)}</a>`,
    `<a href="${rel}map/">${esc(ui.nav.completeMap)}</a>`,
  ];
  if (hasRegistry) {
    links.push(
      `<a href="${rootRel}llms.txt">llms.txt</a>`,
      `<a href="${rootRel}llms-full.txt">llms-full.txt</a>`,
      `<a href="${rootRel}registry/index.json">registry/index.json</a>`,
      `<a href="${rootRel}sitemap.xml">sitemap.xml</a>`,
    );
  }
  links.push(`<a href="${REPO}">GitHub</a>`);
  const langLinks = LANGUAGES.map((l) => {
    const href = `${rootRel}${l.prefix}${basePath}` || './';
    return `<a href="${href}" hreflang="${l.bcp47}"${l.code === lang.code ? ' aria-current="true"' : ''}>${esc(l.name)}</a>`;
  }).join(' · ');
  return `<footer class="colophon"><div class="lane">
  <nav class="colophon-links" aria-label="Footer directory">${links.join(' ')}</nav>
  <nav class="lang-strip" aria-label="${esc(ui.nav.language)}">${langLinks}</nav>
  OpenVFX is zlib licensed. Effects are original work. Built for <a href="https://antgames.ai/">Ant Games</a> and <a href="https://github.com/open-era/OpenGames">OpenGames</a>.
</div></footer>`;
}

/** Shared Samples & Tunings inspector dialog included on gallery and collection pages. */
function renderInspectorDialog(lang = LANGUAGES[0]) {
  const b = uiOf(lang.code).board;
  return `<dialog id="insp" aria-labelledby="insp-title">
  <div class="insp" id="insp-body">
    <div class="insp-stage">
      <canvas id="stage" aria-label="Effect preview. Click to play the effect where you click."></canvas>
      <div class="transport">
        <button class="btn primary" id="b-play" type="button">Replay</button>
        <button class="btn" id="b-stop" type="button">Stop</button>
        <input type="range" id="scrub" min="0" max="1000" value="0" aria-label="Scrub through the effect">
        <output id="scrub-out" for="scrub">0.00 s</output>
      </div>
    </div>
    <div class="insp-side" id="insp-side">
      <div class="insp-head">
        <h2 id="insp-title"></h2>
        <div class="insp-head-actions">
          <a class="insp-full-link" id="insp-page-link" href="#">${esc(b.fullPage)}</a>
          <button class="close" id="b-close" type="button" aria-label="Close">×</button>
        </div>
      </div>
      <div class="id" id="insp-id"></div>
      <p id="insp-use"></p>
      <div class="chips" id="insp-tags"></div>
      <section class="samples-box" id="insp-samples" aria-label="Samples and presets"></section>
      <h3 id="play-head">Where it plays</h3>
      <div class="knobs" id="knobs"></div>
      <p class="hint">Click anywhere on the preview canvas to trigger the effect at that point.</p>
      <section class="cust" id="cust" aria-labelledby="cust-title"></section>
      <div class="code-head" id="code-head">
        <h3 id="code-title">In your game</h3>
        <div class="tabs" role="tablist" aria-labelledby="code-title">
          <button type="button" role="tab" id="t-play" aria-selected="true" aria-controls="insp-pre">One play</button>
          <button type="button" role="tab" id="t-game" aria-selected="false" aria-controls="insp-pre" tabindex="-1">Whole game</button>
        </div>
        <button class="btn small" id="b-copy" type="button">Copy code</button>
      </div>
      <pre id="insp-pre" role="tabpanel" aria-labelledby="code-title" tabindex="0"><code id="insp-code"></code></pre>
      <p class="hint" id="copy-note" aria-live="polite"></p>
      <h3>Answers these game events</h3>
      <div class="chips" id="insp-events"></div>
      <p class="hint"><a id="insp-src" href="#">Read the source file</a></p>
      <div class="cust-bar">
        <span id="c-count" aria-live="polite"></span>
        <button class="btn small" id="b-reset2" type="button">Reset all</button>
        <button class="btn small" id="b-showcode" type="button">Code</button>
        <button class="btn small primary" id="b-copy2" type="button">Copy code</button>
      </div>
    </div>
  </div>
</dialog>`;
}

/** Interactive Genre, Category & Timing filter strip for gallery walls. */
function renderFilterStrip({ genres, categories, effects, lang = LANGUAGES[0] }) {
  const b = uiOf(lang.code).board;
  const timings = ['once', 'loop', 'sustained', 'reactive', 'transition'].filter((t) => effects.some((e) => e.timing === t));
  return `<div class="filters" role="region" aria-label="Filter effects by genre, category and timing">
  <div class="lane filter-rows">
    <div class="filter-line">
      <span class="filter-label">${esc(b.genre)}</span>
      <button type="button" class="chip-btn" data-filter-genre="" aria-pressed="true">${esc(b.all)} <small>${effects.length}</small></button>
      ${genres.map((g) => {
        const n = effects.filter((e) => g.categories.includes(e.category)).length;
        return `<button type="button" class="chip-btn" data-filter-genre="${esc(g.id)}" aria-pressed="false" title="${esc(g.about)}">${esc(lang.code === 'en' ? g.short : tGenre(g.id, lang.code, g.short))} <small>${n}</small></button>`;
      }).join('')}
    </div>
    <div class="filter-line">
      <span class="filter-label">${esc(b.category)}</span>
      <button type="button" class="chip-btn" data-filter-cat="" aria-pressed="true">${esc(b.all)}</button>
      ${categories.map((c) => {
        const n = effects.filter((e) => e.category === c).length;
        return `<button type="button" class="chip-btn" data-filter-cat="${esc(c)}" aria-pressed="false">${esc(tCategory(c, lang.code, cap(c)))} <small>${n}</small></button>`;
      }).join('')}
    </div>
    <div class="filter-line">
      <span class="filter-label">${esc(b.timing)}</span>
      <button type="button" class="chip-btn" data-filter-timing="" aria-pressed="true">${esc(b.all)}</button>
      ${timings.map((t) => `<button type="button" class="chip-btn" data-filter-timing="${esc(t)}" aria-pressed="false">${esc(cap(t))}</button>`).join('')}
    </div>
  </div>
</div>`;
}

/** Keep the gallery's local search data limited to the language of this page. */
const phraseAttribute = (rec, lang) => {
  const phrases = lang.code === 'en' || lang.code === 'zh' ? [] : rec.find[lang.code] ?? [];
  return phrases.length ? ` data-phrases="${esc(phrases.join(' '))}"` : '';
};

/** Pre-rendered effect card: fully crawlable HTML with `<a href>` to the effect's page, upgraded live by gallery.js. */
function renderEffectCard(rec, rel, { inspect = true, lang = LANGUAGES[0] } = {}) {
  const b = uiOf(lang.code).board;
  const href = `${rel}${effectUrlPath(rec.id)}`;
  const kw = [...rec.find.en, ...rec.find.zh].slice(0, 6).join(', ');
  const label = tEffect(rec.id, lang.code, rec.title);
  return `<article class="card" data-effect="${esc(rec.id)}"${inspect ? ' data-inspect="1"' : ''}${phraseAttribute(rec, lang)}>
  <canvas aria-label="${esc(label)} (${esc(rec.id)}) live preview"></canvas>
  <div class="card-body">
    <h3><a class="card-link" href="${href}">${esc(label)}</a></h3>
    <div class="id">${esc(rec.id)}</div>
    <p>${esc(rec.use)}</p>
    <div class="card-meta">
      <span class="tag">${esc(rec.timing)}</span>
      ${rec.elemental ? '<span class="tag">elemental</span>' : ''}
      ${rec.variants.length ? `<span class="tag">${rec.variants.length} variants</span>` : ''}
      <a class="card-open" href="${href}" title="${esc(kw)}">${esc(b.details)}</a>
    </div>
  </div>
</article>`;
}

/** Generate tailored code snippets for every drawing engine for one effect. */
function engineSnippetsForEffect(rec, themeId = 'neon', elementId = null) {
  const id = rec.id;
  const opts = ['x', 'y'];
  if (DIRECTED.has(rec.category)) opts.push('rotation');
  if (rec.target) opts.push('target: [tx, ty]');
  if (rec.needs.includes('text')) opts.push("text: '+25'");
  if (elementId && rec.elemental) opts.push(`element: ${elementId}`);
  const cyclic = CYCLIC.has(rec.timing);
  const playLine = `${cyclic ? 'const handle = ' : ''}fx.play('${id}', { ${opts.join(', ')} });${cyclic ? '\n// later:\nhandle.stop();' : ''}`;
  const elImport = elementId && rec.elemental ? `\nimport { ${elementId} } from './vfx/elements/index.ts';` : '';
  const elFlag = elementId && rec.elemental ? ' --elements' : '';
  const firstEvent = rec.bindings[0]?.event;
  const cueComment = firstEvent ? `\n// or via game event:\nfx.cue('${firstEvent}', { ${opts.join(', ')} });` : '';
  return [
    {
      id: 'canvas2d', label: 'Canvas 2D',
      cli: `node vfx.mjs add ${id} --to . --host canvas2d --theme ${themeId} --events${elFlag}`,
      code: `import { createVfx } from './vfx/core/player.ts';
import { createCanvas2dBridge } from './vfx/hosts/canvas2d.ts';
import { ${themeId} } from './vfx/themes/${themeId}.ts';${elImport}
import { BINDINGS } from './vfx/events/bindings.ts';
import { EFFECTS } from './vfx/effects/index.ts';

const fx = createVfx({ theme: ${themeId}, effects: EFFECTS, events: BINDINGS, unit: 48, yDown: true, sceneImage: true });
const bridge = createCanvas2dBridge();
${playLine}${cueComment}

// in your render loop:
fx.update(dt);
drawWorld(ctx);
bridge.draw(ctx, fx);`,
    },
    {
      id: 'three', label: 'Three.js',
      cli: `node vfx.mjs add ${id} --to . --host three --theme ${themeId} --events${elFlag}`,
      code: `import * as THREE from 'three';
import { mountThree } from './vfx/hosts/three.ts';
import { ${themeId} } from './vfx/themes/${themeId}.ts';${elImport}
import { BINDINGS } from './vfx/events/bindings.ts';
import { EFFECTS } from './vfx/effects/index.ts';

const host = mountThree(THREE, { scene, camera, theme: ${themeId}, effects: EFFECTS, events: BINDINGS, lights: true });
const fx = host.vfx;
${cyclic ? 'const handle = ' : ''}fx.play('${id}', { x: 0, y: 1, z: 0${elementId && rec.elemental ? `, element: ${elementId}` : ''} });${cyclic ? '\nhandle.stop();' : ''}

// each frame before renderer.render(scene, camera):
host.update(dt);`,
    },
    {
      id: 'phaser', label: 'Phaser 3 & 4',
      cli: `node vfx.mjs add ${id} --to . --host phaser --theme ${themeId} --events${elFlag}`,
      code: `import { mountPhaser } from './vfx/hosts/phaser.ts';
import { ${themeId} } from './vfx/themes/${themeId}.ts';${elImport}
import { BINDINGS } from './vfx/events/bindings.ts';
import { EFFECTS } from './vfx/effects/index.ts';

const host = mountPhaser(this.game, { camera: () => this.cameras.main, theme: ${themeId}, effects: EFFECTS, events: BINDINGS });
const fx = host.vfx;
${playLine}${cueComment}`,
    },
    {
      id: 'pixi', label: 'PixiJS 8',
      cli: `node vfx.mjs add ${id} --to . --host pixi --theme ${themeId} --events${elFlag}`,
      code: `import { mountPixi } from './vfx/hosts/pixi.ts';
import { ${themeId} } from './vfx/themes/${themeId}.ts';${elImport}
import { BINDINGS } from './vfx/events/bindings.ts';
import { EFFECTS } from './vfx/effects/index.ts';

const host = mountPixi(app, { world: () => world, theme: ${themeId}, effects: EFFECTS, events: BINDINGS });
const fx = host.vfx;
${playLine}${cueComment}`,
    },
    {
      id: 'canvas', label: 'WebGL2 Canvas',
      cli: `node vfx.mjs add ${id} --to . --host canvas --theme ${themeId} --events${elFlag}`,
      code: `import { mountCanvas } from './vfx/hosts/canvas.ts';
import { ${themeId} } from './vfx/themes/${themeId}.ts';${elImport}
import { BINDINGS } from './vfx/events/bindings.ts';
import { EFFECTS } from './vfx/effects/index.ts';

const host = mountCanvas(canvas, { theme: ${themeId}, effects: EFFECTS, events: BINDINGS });
host.start();
const fx = host.vfx;
${playLine}${cueComment}`,
    },
    {
      id: 'overlay', label: 'DOM / Overlay',
      cli: `node vfx.mjs add ${id} --to . --host overlay --theme ${themeId} --events${elFlag}`,
      code: `import { mountPageOverlay } from './vfx/hosts/overlay.ts';
import { ${themeId} } from './vfx/themes/${themeId}.ts';${elImport}
import { EFFECTS } from './vfx/effects/index.ts';

const page = mountPageOverlay({ theme: ${themeId}, effects: EFFECTS });
page.start();
const fx = page.vfx;
${playLine}`,
    },
  ];
}

/** Related effects scored by category, timing, shared layers, elemental flag, and shared event prefix. */
function relatedEffects(target, all, limit = 6) {
  const tPrefixes = new Set(target.events.map((e) => e.split('.')[0]));
  return all
    .filter((e) => e.id !== target.id)
    .map((e) => {
      let score = 0;
      if (e.category === target.category) score += 6;
      if (e.timing === target.timing) score += 2;
      if (e.elemental && target.elemental) score += 2;
      for (const ev of e.events) if (tPrefixes.has(ev.split('.')[0])) score += 2;
      for (const l of e.layers) if (target.layers.includes(l)) score += 1;
      return { e, score };
    })
    .sort((a, b) => b.score - a.score || a.e.id.localeCompare(b.e.id))
    .slice(0, limit)
    .map((x) => x.e);
}

/** Prefix internal site URLs inside JSON-LD nodes with the active locale prefix so non-EN structured data matches canonical URLs. */
function localizeJsonLd(node, lang) {
  if (!lang.prefix || node === null || typeof node !== 'object') return node;
  if (Array.isArray(node)) return node.map((item) => localizeJsonLd(item, lang));
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    if ((k === 'url' || k === 'item' || k === '@id') && typeof v === 'string' && v.startsWith(SITE)) {
      const rest = v.slice(SITE.length);
      const skip = rest.startsWith(lang.prefix) || rest.startsWith('registry/') || rest.startsWith('llms') || rest.startsWith('og.') || rest.startsWith('icon.');
      out[k] = skip ? v : `${SITE}${lang.prefix}${rest}`;
    } else if (k === 'isPartOf') {
      out[k] = v;
    } else {
      out[k] = localizeJsonLd(v, lang);
    }
  }
  return out;
}

/** Trim meta descriptions cleanly to <= 160 chars at a word boundary so Google never truncates awkwardly. */
function trimDesc(text, max = 158) {
  const s = String(text).replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const sp = cut.lastIndexOf(' ');
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[.,;:—–-]+$/, '')}…`;
}

/** Render a complete HTML document wrapped cleanly in optional host chrome, with full 10-language hreflang & og:locale. */
function buildHtmlDocument({
  title, description, keywords = [], canonicalPath, basePath = canonicalPath, lang = LANGUAGES[0], mdPath, jsonPath = null, ogType = 'website',
  jsonLd = [], bodyHtml, chrome, cssHref, jsHref, hasRegistry, addClasses, headEnd, noindex = false,
}) {
  const cleanDesc = trimDesc(description);
  const rootRel = relPrefix(canonicalPath);
  const canonicalUrl = `${SITE}${canonicalPath}`;
  const suffix = esc(chrome?.titleSuffix ?? '');
  const fullTitle = `${esc(title)}${suffix}`;
  const bodyClass = chrome?.bodyClass ? ` class="${esc(chrome.bodyClass)}"` : '';
  const ogImage = `${SITE}og.svg`;
  const kwMeta = keywords.length > 0 ? `<meta name="keywords" content="${esc([...new Set(keywords)].join(', '))}">\n` : '';
  const altMd = mdPath ? `<link rel="alternate" type="text/markdown" href="${SITE}${mdPath}" title="Markdown version for LLMs and AI coding agents">\n` : '';
  const altJson = jsonPath && hasRegistry ? `<link rel="alternate" type="application/json" href="${SITE}${jsonPath}" title="Machine-readable OpenVFX JSON">\n` : '';
  const altLlms = hasRegistry ? `<link rel="alternate" type="text/plain" href="${SITE}llms.txt" title="OpenVFX llms.txt">\n` : '';
  const hreflangs = noindex ? '' : `${hreflangTags(SITE, basePath)}\n`;
  const robots = noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1';
  const enrichedLd = jsonLd.map((raw) => {
    const node = localizeJsonLd(raw, lang);
    const t = Array.isArray(node['@type']) ? node['@type'].join(',') : String(node['@type'] ?? '');
    return /BreadcrumbList|ItemList/.test(t) && !/CollectionPage/.test(t) ? node : { ...node, inLanguage: lang.bcp47 };
  });
  const ld = enrichedLd.length > 0 ? `${jsonLdTag(enrichedLd)}\n` : '';
  let content = bodyHtml;
  if (chrome) {
    content = addClasses(content, chrome.classes);
    if (chrome.footer) {
      const end = /<\/div><\/footer>/g;
      if (content.match(end)?.length === 1) content = content.replace(end, `\n${chrome.footer}\n</div></footer>`);
    }
  }
  const chromeCss = chrome?.css ? `<style>\n${chrome.css}\n</style>\n` : '';
  const scriptTag = jsHref ? `<script src="${rootRel}${jsHref}" type="module"></script>\n` : '';
  return `<!doctype html>
<html lang="${lang.bcp47}" dir="${lang.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="preload" href="${rootRel}${cssHref}" as="style">
<link rel="stylesheet" href="${rootRel}${cssHref}">
<title>${fullTitle}</title>
<meta name="description" content="${esc(cleanDesc)}">
${kwMeta}<meta name="robots" content="${robots}">
<meta name="theme-color" content="#0c0e13">
<meta property="og:site_name" content="OpenVFX">
${ogLocaleTags(lang)}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(cleanDesc)}">
<meta property="og:type" content="${ogType}">
<meta property="og:url" content="${canonicalUrl}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="OpenVFX — ${esc(uiOf(lang.code).siteTagline)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(cleanDesc)}">
<meta name="twitter:image" content="${ogImage}">
<link rel="canonical" href="${canonicalUrl}">
${hreflangs}${altMd}${altJson}${altLlms}${ld}${headEnd(chrome, rootRel)}${chromeCss}</head>
<body${bodyClass}>
${chrome?.header ? `${chrome.header}\n` : ''}${content}
${scriptTag}</body>
</html>
`;
}

/**
 * Collect all site data once and produce every HTML page, Markdown mirror, sitemap, robots.txt, and llms-full.txt.
 * With `onPage`, each page is handed to it as soon as it is made and the returned `pages` keep only each page's
 * metadata (no `html` or `md`): the whole site's text (gigabytes at a few thousand effects in 10 languages) is
 * then never held in memory at once.
 */
export async function generateSitePages({
  onlyIds = null, hasRegistry = true, chrome = null, cssHref, jsHref, addClasses, headEnd, llmsTxt = '', onPage = null,
}) {
  const data = await collect();
  const { resolveLook } = await import(pathToFileURL(join(ROOT, 'core', 'resolve.ts')).href);
  const { HOSTS } = await import(pathToFileURL(join(ROOT, 'site', 'status.ts')).href);
  const { GENRES } = await import(pathToFileURL(join(ROOT, 'site', 'genres.ts')).href);
  const allEffects = data.effects
    .map((e) => e.record)
    .filter((r) => !onlyIds || onlyIds.includes(r.id))
    .sort((a, b) => data.CATEGORIES.indexOf(a.category) - data.CATEGORIES.indexOf(b.category) || a.title.localeCompare(b.title));

  const themes = data.THEMES;
  const elements = data.ELEMENTS;
  const categories = data.CATEGORIES;
  const events = data.EVENTS;
  const bindings = data.BINDINGS;
  const activeCategories = [...new Set(allEffects.map((e) => e.category))];
  const elementalEffects = allEffects.filter((e) => e.elemental);
  const hostIds = Object.keys(data.sets).filter((k) => k.startsWith('host:')).map((k) => k.slice(5)).sort();
  const matrixEngines = MATRIX_ENGINES.filter((h) => hostIds.includes(h));
  const boundEventsCount = Object.entries(bindings).filter(([, b]) => allEffects.some((e) => e.id === b.effect)).length;
  const hostDocs = Object.fromEntries(hostIds.map((h) => {
    const file = `hosts/${h}.ts`;
    const source = readFileSync(join(ROOT, file), 'utf8');
    const hdr = headerOf(source);
    const meta = HOST_META[h] ?? { label: cap(h), short: cap(h), title: `${cap(h)} VFX Host`, keywords: [`${h} vfx`], coords: 'Host coordinates', yAxis: 'down', warps: 'Depends', lights: 'No', loop: 'Frame loop' };
    return [h, { id: h, file, ...meta, prose: hdr.prose, example: hdr.example.join('\n'), set: data.sets[`host:${h}`] }];
  }));

  const pages = [], redirects = [];
  for (const lang of LANGUAGES) {
    const ui = uiOf(lang.code);
    const langPages = [];
    const rHdr = (basePath, section, reg, lead = '', extra = '') =>
      renderHeader(relPrefix(basePath), relPrefix(lang.prefix + basePath), basePath, section, reg, lang, lead, extra);
    const rFtr = (basePath, reg) =>
      renderFooter(relPrefix(basePath), relPrefix(lang.prefix + basePath), basePath, reg, lang);
    const rBrd = (opts = {}) => renderBoard({ ...opts, lang });
    const rFlt = (opts) => renderFilterStrip({ ...opts, lang });
    const rCard = (rec, rel, opts = {}) => renderEffectCard(rec, rel, { ...opts, lang });
    const rDlg = () => renderInspectorDialog(lang);
    const rCrumbLd = (basePath, trail) => breadcrumbLd(`${SITE}${lang.prefix}${basePath}`, trail, lang.prefix);
    const addPage = (spec) => {
      const basePath = spec.canonicalPath;
      const canonicalPath = lang.prefix + basePath;
      const mdFile = spec.mdPath ?? (canonicalPath ? `${canonicalPath}index.md` : 'index.md');
      const title = lang.code === 'en' || spec.localizedTitle ? spec.title : `${spec.title.replace(/ \| OpenVFX$/, '')} (${lang.name}) | OpenVFX`;
      const rawDesc = lang.code === 'en' || spec.localizedDesc ? spec.description : `[${lang.name}] ${spec.description}`;
      const description = trimDesc(rawDesc);
      const keywords = [...(spec.keywords ?? []), ...ui.keywords];
      const html = buildHtmlDocument({
        ...spec, title, description, keywords, canonicalPath, basePath, lang, mdPath: mdFile,
        chrome, cssHref, jsHref: spec.noJs ? null : jsHref, hasRegistry, addClasses, headEnd,
      });
      let localizedMd = spec.md;
      if (lang.prefix) {
        localizedMd = localizedMd
          .replace(`Canonical URL: ${SITE}${basePath}`, `Canonical URL: ${SITE}${canonicalPath}\nLanguage: ${lang.name} (${lang.bcp47})`)
          .replace(new RegExp(`\\(${SITE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!(?:registry/|llms|${lang.prefix}))`, 'g'), `(${SITE}${lang.prefix}`);
      }
      const entry = {
        path: canonicalPath,
        basePath,
        langCode: lang.code,
        bcp47: lang.bcp47,
        file: canonicalPath ? `${canonicalPath}index.html` : 'index.html',
        mdFile,
        title,
        description,
        group: spec.group,
        html,
        md: localizedMd.endsWith('\n') ? localizedMd : `${localizedMd}\n`,
      };
      if (onPage) {
        onPage(entry);
        const { html: _html, md: _md, ...metadata } = entry;
        langPages.push(metadata);
        pages.push(metadata);
      } else {
        langPages.push(entry);
        pages.push(entry);
      }
    };

  // ================================================================ 1. HOME PAGE (/)
  {
    const basePath = '';
    const rel = '';
    const rootRel = relPrefix(lang.prefix);
    const sample = allEffects.find((e) => e.id === 'explosion.blast') ?? allEffects[0];
    const samplePart = sample?.parts[0]?.name ?? '';
    const codeSetup = `import { mountCanvas } from './vfx/hosts/canvas.ts';
import { neon } from './vfx/themes/neon.ts';
import { BINDINGS } from './vfx/events/bindings.ts';
import { EFFECTS } from './vfx/effects/index.ts';

const host = mountCanvas(canvas, {
  theme: neon, effects: EFFECTS, events: BINDINGS,
});
host.start();
const fx = host.vfx;`;
    const codeCue = `fx.cue('hit.heavy', { x, y, rotation });
fx.cue('pickup.coin', { x, y, text: '+25' });

// states run until you stop them
const rain = fx.cue('weather.rain', { x, y });
rain.stop();`;
    const codePlay = `fx.play('${sample?.id ?? 'impact.hit-spark'}', {
  x, y, intensity: 1.5,
  params: { ${Object.keys(sample?.params ?? {})[0] ?? 'sparks'}: 20 },
});

// an unknown name never throws:
// it does nothing and warns once`;
    const codeStyle = `// one play, restyled
fx.play('${sample?.id ?? 'explosion.blast'}', {
  x, y, colors: ['#ff2d95', '#7a00ff'],
  scale: 1.5, speed: 0.8,${samplePart ? `\n  parts: { ${samplePart}: { off: true } },` : ''}
});

// or every play of it, game-wide
mountCanvas(canvas, { ...,
  styles: {
    '${sample?.id ?? 'explosion.blast'}': { colors: '#39ff88' },
    '*': { glow: 0.6 },
  },
});`;

    const faqs = [
      {
        q: 'What is OpenVFX and which game engines does it work with?',
        a: `OpenVFX is a zlib-licensed TypeScript library of ${allEffects.length} ready-made, deterministic game visual effects that run in WebGL2 Canvas, HTML5 Canvas 2D, Three.js (2D & 3D), Phaser 3 & 4, PixiJS 8, any DOM or game canvas overlay, OpenGames, and can bake sprite sheets for Unity, Godot and other engines.`,
      },
      {
        q: 'How do AI coding agents install OpenVFX effects?',
        a: 'AI agents read https://openvfx.ai/llms.txt (or llms-full.txt) and copy checksummed TypeScript source files straight into the game with one zero-dependency command: node vfx.mjs add <effect ids> --to . --host <engine> --theme <style> --events. There is no runtime npm package dependency.',
      },
      {
        q: 'Can every effect be customised in colour, size, speed, sound and art style?',
        a: `Yes. Every effect accepts 46 Styling options (single colour, multi-colour palettes, colour stops over life, hue/saturation/brightness, scale, stretch, spin, gravity, wind, bouncing floor, clip mask, blend modes, custom particle images, custom audio, camera shake/hit-stop/zoom), per-part overrides, declared parameters, ready-made named variants, ${themes.length} art styles (${themes.map((t) => t.title).join(', ')}) and ${elements.length} elements.`,
      },
      {
        q: 'Are OpenVFX effects accessible and deterministic?',
        a: 'Every effect is seeded and seekable (the same seed draws the exact same frame at any time t), includes a reduced-motion mode with zero shake/flash/zoom, and enforces a WCAG 2.3.1 flash limiter capped at 3 full-screen flashes per second.',
      },
    ];

    const hubPills = [
      `<a class="hub-pill" href="effects/">${esc(ui.nav.allEffects)} <b>${allEffects.length}</b></a>`,
      `<a class="hub-pill" href="genres/">${esc(ui.nav.gameGenres)} <b>${GENRES.length}</b></a>`,
      `<a class="hub-pill" href="matrix/">${esc(ui.nav.effectMatrix)} <b>${themes.length}×${elements.length}</b></a>`,
      `<a class="hub-pill" href="categories/">${esc(ui.nav.categories)} <b>${activeCategories.length}/${categories.length}</b></a>`,
      `<a class="hub-pill" href="styles/">${esc(ui.nav.artStyles)} <b>${themes.length}</b></a>`,
      `<a class="hub-pill" href="elements/">${esc(ui.nav.elements)} <b>${elements.length}</b></a>`,
      `<a class="hub-pill" href="engines/">${esc(ui.nav.enginesHosts)} <b>${hostIds.length + 1}</b></a>`,
      `<a class="hub-pill" href="events/">${esc(ui.nav.gameEvents)} <b>${boundEventsCount}/${events.length}</b></a>`,
      `<a class="hub-pill" href="customise/">${esc(ui.nav.customise)} <b>46 opts</b></a>`,
      `<a class="hub-pill" href="map/">${esc(ui.nav.completeMap)}</a>`,
    ].join('');

    const coverageRows = [
      `<tr><td>${esc(ui.nav.effects)}</td><td class="num">${allEffects.length}</td><td>in ${activeCategories.length} of ${categories.length} <a href="categories/">${esc(ui.nav.categories)}</a></td></tr>`,
      `<tr><td>${esc(ui.nav.gameEvents)}</td><td class="num">${boundEventsCount} of ${events.length}</td><td>a game calls an <a href="events/">event</a>; the binding picks the effect</td></tr>`,
      `<tr><td>${esc(ui.nav.artStyles)}</td><td class="num">${themes.length}</td><td>${themes.map((t) => `<a href="styles/${t.id}/">${esc(tStyle(t.id, lang.code, t.title))}</a>`).join(', ')}</td></tr>`,
      `<tr><td>${esc(ui.nav.elements)}</td><td class="num">${elements.length}</td><td>${elements.map((e) => `<a href="elements/${e.id}/">${esc(tElement(e.id, lang.code, e.title))}</a>`).join(', ')}</td></tr>`,
      ...HOSTS.map((h) => `<tr><td>Runs in: ${esc(h.name)}</td><td class="num"></td><td><span class="state ${h.state}">${h.state === 'yes' ? 'working' : 'in progress'}</span> · ${esc(h.note)}</td></tr>`),
    ].join('\n');

    const homeBody = `${rHdr(
      basePath,
      'home',
      hasRegistry,
      `<p class="lead">${ui.lead1}</p>
    <p class="lead lead-more">${ui.lead2}</p>`,
      `<ul class="counts" id="counts" aria-label="Library size">
      <li><b>${allEffects.length}</b>${esc(ui.counts.effects)}</li>
      <li><b>${themes.length}</b>${esc(ui.counts.styles)}</li>
      <li><b>${elements.length}</b>${esc(ui.counts.elements)}</li>
      <li><b>${boundEventsCount}/${events.length}</b>${esc(ui.counts.events)}</li>
      <li><b>${hostIds.length}</b>${esc(ui.counts.hosts)}</li>
    </ul>
    <nav class="hub-nav" aria-label="Browse OpenVFX by dimension">${hubPills}</nav>`,
    )}
${rBrd({ search: true, elements: true })}
${rFlt({ genres: GENRES, categories: activeCategories, effects: allEffects })}
<main data-page="home" data-rel="${rel}">
  <div class="lane wall" id="wall" aria-live="polite">
    <div class="wall-bar">
      <strong id="wall-status" data-showing-tpl="${esc(ui.board.showing)}">${esc(fmt(ui.board.showing, { n: allEffects.length, total: allEffects.length }))}</strong>
      <button type="button" class="btn small" id="b-clear-filters" hidden>${esc(ui.board.clear)}</button>
      <a class="genre-link" id="wall-genre-link" href="#" hidden></a>
      <span class="hint" style="margin-left:auto">${esc(ui.board.clickHint)}</span>
    </div>
    <div class="cards">
      ${allEffects.map((r) => rCard(r, rel, { inspect: true })).join('\n      ')}
    </div>
    <p class="empty" hidden>${esc(ui.board.empty)}</p>
  </div>

  <section class="explain" id="use">
    <div class="lane">
      <h2>${esc(ui.sections.useTitle)}</h2>
      <p>${esc(ui.sections.useLead)} <a href="engines/">${esc(ui.nav.enginesHosts)} (${hostIds.length})</a> · <a href="customise/">${esc(ui.nav.customise)}</a>.</p>
      <div class="cols cols-code">
        <div><h3>1. Set it up once</h3><pre><code id="code-setup">${esc(codeSetup)}</code></pre></div>
        <div><h3>2. Say what happened</h3><pre><code id="code-cue">${esc(codeCue)}</code></pre></div>
        <div><h3>3. Or play one by name</h3><pre><code id="code-play">${esc(codePlay)}</code></pre></div>
        <div><h3>4. Customise any of them</h3><pre><code id="code-style">${esc(codeStyle)}</code></pre></div>
      </div>
    </div>
  </section>

  <section class="explain" id="matrices">
    <div class="lane">
      <h2>${esc(ui.sections.matrixTitle)}</h2>
      <p>${esc(ui.sections.matrixLead)} <a href="matrix/">${esc(ui.nav.effectMatrix)} →</a></p>
      <div class="cols">
        <div>
          <h3>${esc(ui.nav.artStyles)}</h3>
          <ul>${themes.map((t) => `<li><a href="styles/${t.id}/">${esc(tStyle(t.id, lang.code, t.title))}</a> — ${esc(t.about)}</li>`).join('')}</ul>
        </div>
        <div>
          <h3>${esc(ui.nav.enginesHosts)}</h3>
          <ul>${matrixEngines.map((h) => `<li><a href="engines/${h}/">${esc(hostDocs[h].label)}</a> — ${esc(hostDocs[h].coords)}</li>`).join('')}
          <li><a href="engines/sprite-sheets/">Baked Sprite Sheets</a> — Unity, Godot &amp; 2D engines</li></ul>
        </div>
        <div>
          <h3>${esc(ui.nav.elements)} (${elements.length})</h3>
          <p>${elements.map((e) => `<a href="elements/${e.id}/">${esc(tElement(e.id, lang.code, e.title))}</a>`).join(' · ')}</p>
          <p><a href="matrix/">${esc(ui.nav.effectMatrix)} (${themes.length * elements.length}) →</a></p>
        </div>
        <div>
          <h3>For AI Coding Agents &amp; LLMs</h3>
          <ul>
            ${hasRegistry ? `<li><a href="${rootRel}llms.txt">llms.txt</a> — concise quick-start &amp; full API instructions</li>
            <li><a href="${rootRel}llms-full.txt">llms-full.txt</a> — complete single-file Markdown knowledge base</li>
            <li><a href="${rootRel}registry/index.json">registry/index.json</a> — checksummed machine-readable index</li>` : ''}
            <li><a href="map/">${esc(ui.nav.completeMap)}</a> — every HTML page and <code>.md</code> mirror</li>
          </ul>
        </div>
      </div>
    </div>
  </section>

  <section class="explain">
    <div class="lane">
      <h2>${esc(ui.sections.shipsTitle)}</h2>
      <div class="cols">
        <div><h3>More than a picture</h3><ul><li>Timed sound, synthesised in the browser (<a href="engines/sound/">Web Audio synth</a>)</li><li>Camera shake, zoom punch and hit-stop (<a href="engines/feel/">feel helper</a>)</li><li>An optional point light, where the game has lighting</li><li>Declared parameters with safe ranges</li></ul></div>
        <div><h3>Safe by default</h3><ul><li>A reduced-motion version with no shake, flash or zoom</li><li>Full-screen flashes capped at three a second (WCAG 2.3.1)</li><li>Unknown effect or event names never throw</li><li>Particle counts scale with a density setting</li></ul></div>
        <div><h3>Repeatable</h3><ul><li>The same seed draws the same frames</li><li>Any effect can be scrubbed to any moment (try the slider)</li><li><a href="styles/">${esc(ui.nav.artStyles)}</a> &amp; <a href="elements/">${esc(ui.nav.elements)}</a> recolour and reshape the same file</li><li>Colours come from roles, never fixed values</li></ul></div>
        <div><h3>Fully customisable</h3><ul><li>One colour, a combination, colour stops, or exact colours by role</li><li>Size, stretch, speed, intensity, opacity, glow and particle count</li><li>Each named part on or off, recoloured, resized, dimmed</li><li>Its own parameters, sounds, particle shapes, gravity, wind, floor and clip</li><li>Ready-made variants, live <code>handle.style()</code>, chains and groups</li><li><a href="customise/">${esc(ui.nav.customise)} →</a></li></ul></div>
      </div>
    </div>
  </section>

  <section class="explain">
    <div class="lane">
      <h2>${esc(ui.sections.standsTitle)}</h2>
      <p>These numbers are counted from the library itself each time this site is built.</p>
      <div class="scroll-x"><table id="coverage"><thead><tr><th>Measure</th><th>Now</th><th>Detail</th></tr></thead><tbody>${coverageRows}</tbody></table></div>
    </div>
  </section>

  <section class="explain" id="faq">
    <div class="lane">
      <h2>${esc(ui.sections.faqTitle)}</h2>
      <div class="faq-list">
        ${faqs.map((f, i) => `<details class="faq-item"${i === 0 ? ' open' : ''}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('\n        ')}
      </div>
    </div>
  </section>
</main>
${rFtr(basePath, hasRegistry)}
${rDlg()}`;

    const homeMd = `# OpenVFX — Ready-Made TypeScript Game Visual Effects

> OpenVFX is a zlib-licensed library of ${allEffects.length} deterministic, seekable game visual effects for AI coding agents and browser games (WebGL2, Canvas 2D, Three.js, Phaser 3 & 4, PixiJS 8, DOM Overlay, OpenGames, and Baked Sprite Sheets).

- Canonical URL: ${SITE}
- LLM Quick-Start: ${SITE}llms.txt
- Complete LLM Knowledge Base: ${SITE}llms-full.txt
- Machine-Readable Registry: ${SITE}registry/index.json
- Complete Site & Effect Map: ${SITE}map/
- Master Effect Matrix: ${SITE}matrix/

## Effects (${allEffects.length})

${allEffects.map((e) => `- [${e.title} (\`${e.id}\`)](${SITE}${effectUrlPath(e.id)}index.md) — ${e.use} (${e.timing}, ${e.duration}s${e.elemental ? ', elemental' : ''})`).join('\n')}

## Browse by Dimension

- [Effect Matrix](${SITE}matrix/index.md): ${themes.length}×${elements.length} Style×Element and ${matrixEngines.length}×${themes.length} Engine×Style matrices
- [Categories (${activeCategories.length}/${categories.length})](${SITE}categories/index.md)
- [Art Styles (${themes.length})](${SITE}styles/index.md): ${themes.map((t) => t.title).join(', ')}
- [Elements (${elements.length})](${SITE}elements/index.md): ${elements.map((e) => e.title).join(', ')}
- [Engines & Hosts (${hostIds.length + 1})](${SITE}engines/index.md): ${hostIds.join(', ')}, sprite-sheets
- [Game Events (${boundEventsCount}/${events.length} answered)](${SITE}events/index.md)
- [Customise API Reference](${SITE}customise/index.md)
`;

    addPage({
      canonicalPath: '',
      group: 'Core',
      localizedTitle: true,
      localizedDesc: true,
      title: ui.homeTitle,
      description: fmt(ui.homeDesc, { n: allEffects.length, styles: themes.length, elements: elements.length }),
      keywords: [
        ...ui.keywords, ...allEffects.flatMap((e) => e.find.en.slice(0, 2)), ...allEffects.flatMap((e) => e.find.zh.slice(0, 1)),
      ],
      jsonPath: 'registry/index.json',
      jsonLd: [
        {
          '@type': 'WebSite',
          '@id': `${SITE}${lang.prefix}#website`,
          name: 'OpenVFX',
          url: `${SITE}${lang.prefix}`,
          description: fmt(ui.homeDesc, { n: allEffects.length, styles: themes.length, elements: elements.length }),
          potentialAction: {
            '@type': 'SearchAction',
            target: `${SITE}${lang.prefix}?q={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        },
        {
          '@type': 'SoftwareApplication',
          '@id': `${SITE}${lang.prefix}#software`,
          name: 'OpenVFX',
          applicationCategory: 'DeveloperApplication',
          operatingSystem: 'Any (WebGL2 Browser, Node 22+)',
          url: `${SITE}${lang.prefix}`,
          codeRepository: REPO,
          license: 'https://opensource.org/license/zlib',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          programmingLanguage: ['TypeScript', 'GLSL'],
        },
        {
          '@type': 'ItemList',
          '@id': `${SITE}${lang.prefix}#effects`,
          name: ui.sections.allEffectsTitle.replace('{n}', String(allEffects.length)),
          numberOfItems: allEffects.length,
          itemListElement: allEffects.map((e, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: `${tEffect(e.id, lang.code, e.title)} (${e.id})`,
            url: `${SITE}${lang.prefix}${effectUrlPath(e.id)}`,
          })),
        },
        {
          '@type': 'FAQPage',
          mainEntity: faqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ],
      bodyHtml: homeBody,
      md: homeMd,
    });
  }

  // ================================================================ 2. EFFECTS DIRECTORY (/effects/)
  {
    const path = 'effects/';
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Effects', path }];
    const tableRows = allEffects.map((e) => `<tr>
      <td><a href="${rel}${effectUrlPath(e.id)}"><strong>${esc(e.title)}</strong></a><br><span class="mono" style="color:var(--faint)">${esc(e.id)}</span></td>
      <td><a href="${rel}categories/${e.category}/">${esc(cap(e.category))}</a></td>
      <td>${esc(e.timing)}</td>
      <td class="num">${e.duration} s</td>
      <td>${e.elemental ? '<span class="yes-dot">Yes (12)</span>' : '<span class="no-dot">Themed</span>'}</td>
      <td class="num">${Object.keys(e.params).length}</td>
      <td class="num">${e.parts.length}</td>
      <td class="num">${e.variants.length}</td>
      <td class="wrap">${esc(e.use)}</td>
    </tr>`).join('\n');

    const bodyHtml = `${rHdr(
      path, 'effects', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Complete VFX Directory</p>
      <h1 class="hero-title">All ${allEffects.length} Game Visual Effects</h1>
      <p class="lead">Browse every ready-made TypeScript effect live across ${themes.length} art styles and ${elements.length} elements. Click any effect for its full interactive Customise workbench, parameters, named parts, variants and copy-paste setup for Canvas 2D, Three.js, Phaser, PixiJS and WebGL2.</p>`,
    )}
${rBrd({ search: true, elements: true })}
${rFlt({ genres: GENRES, categories: activeCategories, effects: allEffects })}
<main data-page="collection" data-rel="${rel}">
  <div class="lane wall" id="wall" aria-live="polite">
    <div class="wall-bar">
      <strong id="wall-status">Showing ${allEffects.length} of ${allEffects.length} effects</strong>
      <button type="button" class="btn small" id="b-clear-filters" hidden>Clear filters</button>
      <a class="genre-link" id="wall-genre-link" href="#" hidden></a>
      <span class="hint" style="margin-left:auto">Click any effect to pop up all samples &amp; tunings</span>
    </div>
    <div class="cards">
      ${allEffects.map((r) => rCard(r, rel)).join('\n      ')}
    </div>
    <p class="empty" hidden>No effect matches those filters.</p>
  </div>
  <section class="explain">
    <div class="lane">
      <h2>Complete effect specifications</h2>
      <div class="scroll-x"><table class="matrix-table"><thead><tr><th>Effect</th><th>Category</th><th>Timing</th><th>Duration</th><th>Elements</th><th>Params</th><th>Parts</th><th>Variants</th><th>Use</th></tr></thead><tbody>${tableRows}</tbody></table></div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}
${rDlg()}`;

    const md = `# All OpenVFX Visual Effects (${allEffects.length})

Canonical URL: ${SITE}${path}

| Effect | ID | Category | Timing | Duration | Elemental | Params | Parts | Variants | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
${allEffects.map((e) => `| [${e.title}](${SITE}${effectUrlPath(e.id)}index.md) | \`${e.id}\` | ${e.category} | ${e.timing} | ${e.duration}s | ${e.elemental ? 'Yes' : 'No'} | ${Object.keys(e.params).length} | ${e.parts.length} | ${e.variants.length} | ${e.use.replace(/\|/g, '/')} |`).join('\n')}
`;

    addPage({
      canonicalPath: path,
      group: 'Directories',
      title: `All ${allEffects.length} Game Visual Effects — TypeScript VFX Directory | OpenVFX`,
      description: `Browse all ${allEffects.length} OpenVFX game visual effects with live WebGL2 previews, specs, parameters, parts, variants and code for Canvas 2D, Three.js, Phaser and PixiJS.`,
      keywords: ['game vfx directory', 'all particle effects', 'typescript game visual effects', ...allEffects.map((e) => e.title.toLowerCase()), ...activeCategories],
      jsonPath: 'registry/index.json',
      jsonLd: [
        rCrumbLd(path, trail),
        {
          '@type': ['CollectionPage', 'ItemList'],
          '@id': `${SITE}${path}#webpage`,
          url: `${SITE}${path}`,
          name: `All ${allEffects.length} OpenVFX Game Visual Effects`,
          numberOfItems: allEffects.length,
          itemListElement: allEffects.map((e, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: {
              '@type': 'SoftwareSourceCode',
              name: e.title,
              identifier: e.id,
              description: e.use,
              programmingLanguage: 'TypeScript',
              url: `${SITE}${effectUrlPath(e.id)}`,
            },
          })),
        },
      ],
      bodyHtml,
      md,
    });
  }

  // ================================================================ 3. INDIVIDUAL EFFECT PAGES (/effects/<cat>/<name>/)
  for (const rec of allEffects) {
    for (const from of Object.keys(rec.aliasVariants ?? {})) {
      if (data.aliases.table[from] !== rec.id) continue;
      const page = formerPage(rec, from, lang);
      if (onPage) onPage(page);
      else redirects.push(page);
    }
    const path = effectUrlPath(rec.id);
    const rel = relPrefix(path);
    const trail = [
      { name: 'Home', path: '' },
      { name: 'Effects', path: 'effects/' },
      { name: cap(rec.category), path: `categories/${rec.category}/` },
      { name: rec.title, path },
    ];
    const totalBytes = rec.files.reduce((sum, f) => sum + f.bytes, 0);
    const snippets = engineSnippetsForEffect(rec);
    const related = relatedEffects(rec, allEffects, 6);
    const paramEntries = Object.entries(rec.params);
    const soundsList = [...new Set(rec.sounds.map((s) => s.name))];
    const totalShake = rec.feel.reduce((m, f) => Math.max(m, f.shake ?? 0), 0);
    const totalHitstop = rec.feel.reduce((m, f) => Math.max(m, f.hitstop ?? 0), 0);
    const totalZoom = rec.feel.reduce((m, f) => Math.max(m, f.zoom ?? 0), 0);
    const srcHref = `${REPO_BLOB}${rec.files[0]?.path ?? `effects/${effectSlug(rec.id)}.ts`}`;

    const effectFaqs = [
      {
        q: `How do I add ${rec.title} (${rec.id}) to a Three.js, Phaser, PixiJS or Canvas 2D game?`,
        a: `Run node vfx.mjs add ${rec.id} --to . --host <canvas2d|three|phaser|pixi|canvas|overlay> --theme neon --events, then call fx.play('${rec.id}', { x, y })${rec.bindings[0] ? ` or fx.cue('${rec.bindings[0].event}', { x, y })` : ''}.`,
      },
      {
        q: `How can I customise ${rec.title} colours, parts and parameters?`,
        a: `Pass colors (single hex, colour array, colour stops or roles), scale, speed, intensity, variant (${rec.variants.map((v) => `'${v.name}'`).join(', ') || 'none'}), parts (${rec.parts.map((p) => p.name).join(', ') || 'none'}) or params (${paramEntries.map(([k]) => k).join(', ')}) directly to fx.play('${rec.id}', { ... }) or handle.style({ ... }).`,
      },
      {
        q: `Does ${rec.title} support reduced motion, sound and deterministic seeding?`,
        a: `Yes. Pass seed for repeatable playback and setTime(t) to scrub to any frame. ${soundsList.length > 0 ? `It synthesises ${soundsList.join(', ')} sounds via Web Audio.` : 'It runs silently by default.'} Reduced motion removes camera shake, zoom and full-screen flashes automatically.`,
      },
    ];

    const styleMatrixHtml = rec.elemental
      ? `<div class="scroll-x"><table class="matrix-table"><thead><tr><th>Art Style</th><th>Base Style</th>${elements.map((el) => `<th><a href="${rel}elements/${el.id}/">${esc(el.title)}</a></th>`).join('')}</tr></thead><tbody>
        ${themes.map((t) => `<tr>
          <td><a href="${rel}styles/${t.id}/"><strong>${esc(t.title)}</strong></a></td>
          <td><button type="button" class="cell-btn" data-pick-theme="${t.id}" data-pick-element=""><span class="swatch-dot" style="background:${t.roles.primary}"></span>Preview</button></td>
          ${elements.map((el) => {
            const look = resolveLook(t, el, 'dark');
            const hex = rgbHex(look.rgb.primary);
            return `<td><button type="button" class="cell-btn" data-pick-theme="${t.id}" data-pick-element="${el.id}" title="Preview ${esc(rec.title)} in ${esc(t.title)} + ${esc(el.title)}"><span class="swatch-dot" style="background:${hex}"></span>${esc(el.title)}</button> <a href="${rel}matrix/${t.id}-${el.id}/" aria-label="${esc(t.title)} ${esc(el.title)} matrix" style="font-size:11px;color:var(--faint)">↗</a></td>`;
          }).join('')}
        </tr>`).join('')}
      </tbody></table></div>`
      : `<div class="matrix-grid">${themes.map((t) => `<div class="matrix-card">
        <strong><a href="${rel}styles/${t.id}/">${esc(t.title)} Style</a></strong>
        <span>${esc(t.about)}</span>
        <div style="margin-top:4px"><button type="button" class="cell-btn" data-pick-theme="${t.id}" data-pick-element=""><span class="swatch-dot" style="background:${t.roles.primary}"></span>Preview in ${esc(t.title)}</button></div>
      </div>`).join('')}</div>`;

    const localTitle = tEffect(rec.id, lang.code, rec.title);
    const localCat = tCategory(rec.category, lang.code, cap(rec.category));
    const rootRel = relPrefix(lang.prefix + path);
    const bodyHtml = `${rHdr(
      path, 'effects', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">${esc(localCat)} · <span class="mono">${esc(rec.id)}</span></p>
      <h1 class="hero-title">${esc(localTitle)} ${esc(ui.sections.effectSuffix)}</h1>
      <p class="lead">${esc(rec.use)}</p>
      <div class="hero-meta">
        <span class="tag">${esc(rec.timing)}</span>
        <span class="tag">${rec.duration} s${CYCLIC.has(rec.timing) ? ' period' : ''}</span>
        <span class="tag">${rec.elemental ? `elemental (${elements.length} elements)` : 'theme-styled'}</span>
        <span class="tag">${paramEntries.length} params</span>
        <span class="tag">${rec.parts.length} named parts</span>
        <span class="tag">${rec.variants.length} variants</span>
        <span class="tag">${kb(totalBytes)} source</span>
        ${rec.verified ? '<span class="tag" style="color:var(--ok);border-color:var(--ok)">gate verified</span>' : ''}
      </div>`,
    )}
${rBrd({ search: false, elements: rec.elemental })}
<main data-page="effect" data-rel="${rel}" data-effect-page="${esc(rec.id)}">
  <section class="inline-insp-wrap" aria-label="Interactive live preview and customiser">
    <div class="lane">
      <div class="insp inline-insp" id="insp-body">
        <div class="insp-stage">
          <canvas id="stage" aria-label="${esc(rec.title)} live interactive preview. Click to play at that point."></canvas>
          <div class="transport">
            <button class="btn primary" id="b-play" type="button">Replay</button>
            <button class="btn" id="b-stop" type="button"${CYCLIC.has(rec.timing) ? '' : ' hidden'}>Stop</button>
            <input type="range" id="scrub" min="0" max="1000" value="0" aria-label="Scrub through ${esc(rec.title)}">
            <output id="scrub-out" for="scrub">0.00 s</output>
          </div>
        </div>
        <div class="insp-side" id="insp-side">
          <div class="insp-head"><h2 id="insp-title">${esc(rec.title)}</h2></div>
          <div class="id" id="insp-id">${esc(rec.id)}</div>
          <p id="insp-use">${esc(rec.use)}</p>
          <div class="chips" id="insp-tags">
            <span>${esc(rec.timing)}</span>
            <span>${rec.duration} s${CYCLIC.has(rec.timing) ? ' period' : ''}</span>
            ${rec.elemental ? '<span>takes elements</span>' : ''}
            ${rec.needs.map((n) => `<span>uses ${esc(n)}</span>`).join('')}
          </div>
          <section class="samples-box" id="insp-samples" aria-label="Samples and presets"></section>
          <h3 id="play-head">Where it plays</h3>
          <div class="knobs" id="knobs"></div>
          <p class="hint">Click anywhere on the preview canvas to trigger ${esc(rec.title)} at that point.</p>
          <section class="cust" id="cust" aria-labelledby="cust-title"></section>
          <div class="code-head" id="code-head">
            <h3 id="code-title">In your game</h3>
            <div class="tabs" role="tablist" aria-labelledby="code-title">
              <button type="button" role="tab" id="t-play" aria-selected="true" aria-controls="insp-pre">One play</button>
              <button type="button" role="tab" id="t-game" aria-selected="false" aria-controls="insp-pre" tabindex="-1">Whole game</button>
            </div>
            <button class="btn small" id="b-copy" type="button">Copy code</button>
          </div>
          <pre id="insp-pre" role="tabpanel" aria-labelledby="code-title" tabindex="0"><code id="insp-code">${esc(rec.snippet)}</code></pre>
          <p class="hint" id="copy-note" aria-live="polite"></p>
          <h3>Answers these game events</h3>
          <div class="chips" id="insp-events">${rec.bindings.length ? rec.bindings.map((b) => `<span>${esc(b.event)}</span>`).join('') : '<span>none yet</span>'}</div>
          <p class="hint"><a id="insp-src" href="${srcHref}">Read the TypeScript source on GitHub</a> · <a href="index.md">Markdown for LLMs (.md)</a>${hasRegistry ? ` · <a href="${rootRel}registry/effects/${esc(rec.id)}.json">JSON metadata</a>` : ''}</p>
          <div class="cust-bar">
            <span id="c-count" aria-live="polite">Nothing changed</span>
            <button class="btn small" id="b-reset2" type="button">Reset all</button>
            <button class="btn small" id="b-showcode" type="button">Code</button>
            <button class="btn small primary" id="b-copy2" type="button">Copy code</button>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="explain" id="install">
    <div class="lane">
      <h2>Install &amp; use ${esc(rec.title)} in any game engine</h2>
      <p>Copy <code>${esc(rec.id)}</code> directly into your project as checksummed TypeScript source. Switch tabs for Canvas 2D, Three.js, Phaser 3 &amp; 4, PixiJS 8, WebGL2 Canvas or DOM Overlay.</p>
      <div data-engine-tabs>
        <div class="engine-tabs" role="tablist" aria-label="Choose game engine">
          ${snippets.map((s, i) => `<button type="button" role="tab" data-engine-tab="${s.id}" aria-selected="${i === 0 ? 'true' : 'false'}">${esc(s.label)}</button>`).join('')}
        </div>
        ${snippets.map((s, i) => `<div class="engine-panel" data-engine-panel="${s.id}" id="engine-${s.id}"${i === 0 ? '' : ' hidden'}>
          <div class="code-bar"><span>1. Install (${esc(s.label)})</span><button type="button" class="btn small" data-copy-target="cli-${s.id}">Copy CLI</button></div>
          <pre><code id="cli-${s.id}">${esc(s.cli)}</code></pre>
          <div class="code-bar" style="margin-top:12px"><span>2. Play in ${esc(s.label)} (<a href="${rel}engines/${s.id}/">full host guide</a>)</span><button type="button" class="btn small" data-copy-target="code-${s.id}">Copy TypeScript</button></div>
          <pre><code id="code-${s.id}">${esc(s.code)}</code></pre>
        </div>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="explain" id="style-matrix">
    <div class="lane">
      <h2>Style${rec.elemental ? ' × Element' : ''} live matrix for ${esc(rec.title)}</h2>
      <p>Click any cell below to preview <strong>${esc(rec.title)}</strong> live in that exact art style${rec.elemental ? ' and element' : ''}, or open its full matrix page.</p>
      ${styleMatrixHtml}
    </div>
  </section>

  <section class="explain" id="variants">
    <div class="lane">
      <h2>Named variants (${rec.variants.length})</h2>
      <p>Ready-made restyles built purely from OpenVFX options. Pass <code>variant: '${esc(rec.variants[0]?.name ?? 'mini')}'</code> or stack several as an array.</p>
      <div class="scroll-x"><table><thead><tr><th>Variant</th><th>Description</th><th>Overrides</th><th>Preview</th></tr></thead><tbody>
        ${rec.variants.map((v) => `<tr>
          <td><code>${esc(v.name)}</code></td>
          <td>${esc(v.about)}</td>
          <td><code>${esc(JSON.stringify(v.style))}</code></td>
          <td><button type="button" class="btn small" data-pick-variant="${esc(v.name)}">Try live</button></td>
        </tr>`).join('\n        ')}
      </tbody></table></div>
    </div>
  </section>

  <section class="explain" id="params">
    <div class="lane">
      <h2>Parameters (${paramEntries.length}) &amp; Named Parts (${rec.parts.length})</h2>
      <div class="cols">
        <div>
          <h3>Declared parameters (<code>params</code>)</h3>
          <div class="scroll-x"><table><thead><tr><th>Name</th><th>Default</th><th>Range</th><th>What it controls</th></tr></thead><tbody>
            ${paramEntries.map(([name, p]) => `<tr><td><code>${esc(name)}</code></td><td class="num">${p.default}</td><td class="num">${p.min}..${p.max}</td><td>${esc(p.about)}</td></tr>`).join('')}
          </tbody></table></div>
        </div>
        <div>
          <h3>Named parts (<code>parts</code>)</h3>
          <p style="margin:0 0 10px">Recolour, resize, dim, delay, speed up, re-blend, swap sprite or switch off any layer individually:</p>
          <div class="scroll-x"><table><thead><tr><th>Part name</th><th>Layer kinds</th><th>Example override</th></tr></thead><tbody>
            ${rec.parts.map((p) => `<tr><td><code>${esc(p.name)}</code>${p.reducedOnly ? ' <span class="tag">reduced only</span>' : ''}</td><td>${p.kinds.map((k) => `<code>${esc(k)}</code>`).join(', ')}</td><td><code>parts: { ${esc(p.name)}: { off: true } }</code></td></tr>`).join('')}
          </tbody></table></div>
        </div>
      </div>
    </div>
  </section>

  <section class="explain" id="specs">
    <div class="lane">
      <h2>Technical specifications, safety &amp; game events</h2>
      <dl class="spec-grid">
        <div class="spec-box"><dt>Timing</dt><dd>${esc(rec.timing)}</dd></div>
        <div class="spec-box"><dt>Duration</dt><dd>${rec.duration} s${rec.release ? ` (release ${rec.release} s)` : ''}</dd></div>
        <div class="spec-box"><dt>Reach (extent)</dt><dd>${rec.extent} u (max ${rec.extentMax} u)</dd></div>
        <div class="spec-box"><dt>Layer kinds</dt><dd>${esc(rec.layers.join(', '))}</dd></div>
        <div class="spec-box"><dt>Built-in sounds</dt><dd>${esc(soundsList.length ? soundsList.join(', ') : 'none')}</dd></div>
        <div class="spec-box"><dt>Camera feel</dt><dd>${rec.feel.length ? `shake ${totalShake}, hitstop ${totalHitstop}ms, zoom ${totalZoom}` : 'none'}</dd></div>
        <div class="spec-box"><dt>Full-screen flash</dt><dd>${rec.flashes > 0 ? `${rec.flashes} (WCAG capped)` : 'none'}</dd></div>
        <div class="spec-box"><dt>Scene warp</dt><dd>${rec.warps > 0 ? 'Yes (with fallback)' : 'No'}</dd></div>
        <div class="spec-box"><dt>Signals</dt><dd>${rec.signals.length ? rec.signals.map((s) => `${s.name} @ ${s.at}s`).join(', ') : 'none'}</dd></div>
        <div class="spec-box"><dt>Source files</dt><dd>${rec.files.length} file(s) · ${kb(totalBytes)}</dd></div>
      </dl>
      ${rec.bindings.length > 0 ? `<h3 style="margin-top:18px">Bound game events (<a href="${rel}events/">all ${events.length} events</a>)</h3>
      <div class="scroll-x"><table><thead><tr><th>Event</th><th>Binding overrides</th><th>Call</th></tr></thead><tbody>
        ${rec.bindings.map((b) => {
          const { event: evName, ...rest } = b;
          return `<tr><td><code>${esc(evName)}</code></td><td><code>${esc(Object.keys(rest).length ? JSON.stringify(rest) : 'default')}</code></td><td><code>fx.cue('${esc(evName)}', { x, y })</code></td></tr>`;
        }).join('')}
      </tbody></table></div>` : ''}
      <p style="margin-top:14px;color:var(--faint);font-size:13px">Search aliases: ${[...rec.find.en, ...rec.find.zh].map((k) => `<code>${esc(k)}</code>`).join(' ')}</p>
    </div>
  </section>

  <section class="explain" id="faq">
    <div class="lane">
      <h2>FAQ: ${esc(rec.title)}</h2>
      <div class="faq-list">
        ${effectFaqs.map((f, i) => `<details class="faq-item"${i === 0 ? ' open' : ''}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="explain">
    <div class="lane">
      <h2>Related visual effects</h2>
      <div class="cards">
        ${related.map((r) => rCard(r, rel)).join('\n        ')}
      </div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}`;

    const md = `# ${rec.title} (\`${rec.id}\`) — OpenVFX

> ${rec.use}

- Canonical URL: ${SITE}${path}
- Category: [${cap(rec.category)}](${SITE}categories/${rec.category}/index.md)
- Timing: \`${rec.timing}\` · Duration: ${rec.duration}s${rec.release ? ` · Release: ${rec.release}s` : ''} · Extent: ${rec.extent}u (max ${rec.extentMax}u)
- Elemental: ${rec.elemental ? `Yes (${elements.map((e) => e.id).join(', ')})` : 'No (theme-styled)'}
- Layer kinds: ${rec.layers.join(', ')} (${rec.layerCount} layers)
- Sounds: ${soundsList.length ? soundsList.join(', ') : 'none'} · Feel: ${rec.feel.length ? `shake ${totalShake}, hitstop ${totalHitstop}ms, zoom ${totalZoom}` : 'none'} · Flashes: ${rec.flashes} · Warps: ${rec.warps}
- Signals: ${rec.signals.length ? rec.signals.map((s) => `${s.name} at ${s.at}s`).join(', ') : 'none'}
- Keywords: ${[...rec.find.en, ...rec.find.zh].join(', ')}
- Source: ${srcHref} (${kb(totalBytes)})
- JSON record: ${SITE}registry/effects/${rec.id}.json

## Install

\`\`\`sh
node vfx.mjs add ${rec.id} --to . --host canvas2d --theme neon --events${rec.elemental ? ' --elements' : ''}
\`\`\`

## Quick play

\`\`\`ts
${rec.snippet}
\`\`\`

## Variants (${rec.variants.length})

${rec.variants.map((v) => `- \`${v.name}\`: ${v.about} (\`${JSON.stringify(v.style)}\`)`).join('\n')}

## Parameters (${paramEntries.length})

| Name | Default | Min | Max | About |
| --- | --- | --- | --- | --- |
${paramEntries.map(([k, p]) => `| \`${k}\` | ${p.default} | ${p.min} | ${p.max} | ${p.about.replace(/\|/g, '/')} |`).join('\n')}

## Named Parts (${rec.parts.length})

${rec.parts.map((p) => `- \`${p.name}\` (${p.kinds.join(', ')})${p.reducedOnly ? ' [reduced-motion only]' : ''}`).join('\n')}

## Game Events Answered

${rec.bindings.length ? rec.bindings.map((b) => `- \`${b.event}\`: \`fx.cue('${b.event}', { x, y })\``).join('\n') : '- None bound yet.'}
`;

    addPage({
      canonicalPath: path,
      group: 'Effects',
      localizedTitle: true,
      title: `${localTitle} (${rec.id}) ${ui.sections.effectSuffix} — WebGL2, Canvas 2D, Three.js, Phaser & PixiJS${lang.code === 'en' ? '' : ` (${lang.name})`} | OpenVFX`,
      description: `${rec.use} Live interactive ${localTitle} TypeScript effect with ${paramEntries.length} params, ${rec.parts.length} parts, ${rec.variants.length} variants, sound & camera feel.`,
      keywords: [
        rec.id, `${localTitle.toLowerCase()}`, `${rec.title.toLowerCase()} effect`, `${rec.title.toLowerCase()} vfx`, `${rec.category} game vfx`,
        `${rec.title.toLowerCase()} three.js`, `${rec.title.toLowerCase()} phaser`, `${rec.title.toLowerCase()} canvas 2d`,
        `${rec.title.toLowerCase()} pixijs`, ...rec.find.en, ...rec.find.zh, ...rec.events,
      ],
      jsonPath: `registry/effects/${rec.id}.json`,
      jsonLd: [
        rCrumbLd(path, trail),
        {
          '@type': 'SoftwareSourceCode',
          '@id': `${SITE}${lang.prefix}${path}#code`,
          name: `${localTitle} (${rec.id})`,
          alternateName: [rec.id, rec.title, ...rec.find.en.slice(0, 4)],
          identifier: rec.id,
          description: rec.use,
          url: `${SITE}${lang.prefix}${path}`,
          codeRepository: srcHref,
          programmingLanguage: ['TypeScript', 'GLSL'],
          runtimePlatform: ['WebGL2', 'HTML5 Canvas 2D', 'Three.js', 'Phaser 3', 'Phaser 4', 'PixiJS 8'],
          license: 'https://opensource.org/license/zlib',
          keywords: [...rec.find.en, ...rec.find.zh].join(', '),
          isPartOf: { '@type': 'SoftwareApplication', name: 'OpenVFX', url: SITE },
        },
        {
          '@type': 'FAQPage',
          mainEntity: effectFaqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ],
      bodyHtml,
      md,
    });
  }

  // ================================================================ 4. MASTER EFFECT MATRIX (/matrix/)
  {
    const path = 'matrix/';
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Effect Matrix', path }];

    const styleElTable = `<div class="scroll-x"><table class="matrix-table"><thead><tr><th>Style \\ Element</th>${elements.map((e) => `<th><a href="${rel}elements/${e.id}/">${esc(e.title)}</a></th>`).join('')}</tr></thead><tbody>
      ${themes.map((t) => `<tr>
        <td><a href="${rel}styles/${t.id}/"><strong>${esc(t.title)}</strong></a></td>
        ${elements.map((e) => {
          const look = resolveLook(t, e, 'dark');
          return `<td><a class="cell-btn" href="${rel}matrix/${t.id}-${e.id}/"><span class="swatch-dot" style="background:${rgbHex(look.rgb.primary)}"></span>${esc(t.title)} ${esc(e.title)}</a></td>`;
        }).join('')}
      </tr>`).join('')}
    </tbody></table></div>`;

    const engineStyleTable = `<div class="scroll-x"><table class="matrix-table"><thead><tr><th>Engine \\ Style</th>${themes.map((t) => `<th><a href="${rel}styles/${t.id}/">${esc(t.title)}</a></th>`).join('')}<th>Coordinates</th><th>Warps</th><th>Lights</th></tr></thead><tbody>
      ${matrixEngines.map((h) => `<tr>
        <td><a href="${rel}engines/${h}/"><strong>${esc(hostDocs[h].label)}</strong></a></td>
        ${themes.map((t) => `<td><a class="cell-btn" href="${rel}matrix/${h}-${t.id}/"><span class="swatch-dot" style="background:${t.roles.primary}"></span>${esc(hostDocs[h].short)} + ${esc(t.title)}</a></td>`).join('')}
        <td>${esc(hostDocs[h].coords)}</td>
        <td>${esc(hostDocs[h].warps)}</td>
        <td>${esc(hostDocs[h].lights)}</td>
      </tr>`).join('')}
    </tbody></table></div>`;

    const capHead = `<table class="matrix-table"><thead><tr><th>Effect</th><th>Category</th><th>Timing</th><th>Duration</th><th>Elemental</th><th>Layers</th><th>Params</th><th>Parts</th><th>Variants</th><th>Sounds</th><th>Feel</th><th>Warp</th><th>Flash</th><th>Size</th></tr></thead><tbody>`;
    const capTable = `<div class="scroll-x">${Array.from({ length: Math.ceil(allEffects.length / 64) }, (_, i) =>
      `<div class="cap-batch">${capHead}
      ${allEffects.slice(i * 64, (i + 1) * 64).map((e) => `<tr data-filter-row${phraseAttribute(e, lang)} data-filter-hay="${esc([e.id, e.title, e.category, e.timing, ...e.layers, ...e.find.en, ...e.find.zh].join(' '))}">
        <td><a href="${rel}${effectUrlPath(e.id)}"><strong>${esc(e.title)}</strong></a><br><span class="mono" style="color:var(--faint)">${esc(e.id)}</span></td>
        <td><a href="${rel}categories/${e.category}/">${esc(e.category)}</a></td>
        <td>${esc(e.timing)}</td>
        <td class="num">${e.duration}s</td>
        <td>${e.elemental ? `<span class="yes-dot">Yes (${elements.length})</span>` : '<span class="no-dot">No</span>'}</td>
        <td>${esc(e.layers.join(', '))}</td>
        <td class="num">${Object.keys(e.params).length}</td>
        <td class="num">${e.parts.length}</td>
        <td class="num">${e.variants.length}</td>
        <td>${esc([...new Set(e.sounds.map((s) => s.name))].join(', ') || '—')}</td>
        <td>${e.feel.length ? '<span class="yes-dot">Yes</span>' : '<span class="no-dot">—</span>'}</td>
        <td>${e.warps ? '<span class="yes-dot">Yes</span>' : '<span class="no-dot">—</span>'}</td>
        <td>${e.flashes ? '<span class="yes-dot">Capped</span>' : '<span class="no-dot">—</span>'}</td>
        <td class="num">${kb(e.files.reduce((s, f) => s + f.bytes, 0))}</td>
      </tr>`).join('')}
    </tbody></table></div>`).join('')}</div>`;

    const bodyHtml = `${rHdr(
      path, 'matrix', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Multi-Dimensional VFX Map</p>
      <h1 class="hero-title">OpenVFX Complete Effect Matrix</h1>
      <p class="lead">Every OpenVFX effect mapped across <strong>${themes.length} art styles</strong>, <strong>${elements.length} elements</strong> (${themes.length * elements.length} Style × Element combinations), <strong>${matrixEngines.length} drawing engines</strong> (${matrixEngines.length * themes.length} Engine × Style combinations), <strong>${events.length} game events</strong> and full technical capabilities.</p>`,
    )}
<main data-page="reference">
  <section class="explain" id="style-element-matrix">
    <div class="lane">
      <h2>1. Style × Element Matrix (${themes.length} × ${elements.length} = ${themes.length * elements.length} live views)</h2>
      <p>Every elemental effect renders in any Art Style combined with any Element. Open any cell for live previews, exact resolved hex palettes (dark &amp; light backdrops) and copy-paste code.</p>
      ${styleElTable}
    </div>
  </section>

  <section class="explain" id="engine-style-matrix">
    <div class="lane">
      <h2>2. Engine × Style Matrix (${matrixEngines.length} × ${themes.length} = ${matrixEngines.length * themes.length} guides)</h2>
      <p>The exact same effect source files run in every host. Pick your engine and art style for the exact CLI command, TypeScript mount snippet and live gallery.</p>
      ${engineStyleTable}
    </div>
  </section>

  <section class="explain" id="capabilities-matrix">
    <div class="lane">
      <h2>3. Effects × Capabilities &amp; Safety Matrix (${allEffects.length} effects)</h2>
      <div class="filter-bar">
        <input type="search" data-filter-input placeholder="Filter matrix by name, category, layer, timing…" aria-label="Filter capabilities matrix">
        <span class="count-out" data-filter-count>${allEffects.length} of ${allEffects.length}</span>
      </div>
      ${capTable}
    </div>
  </section>

  <section class="explain" id="coverage-links">
    <div class="lane">
      <h2>4. Full taxonomy &amp; event maps</h2>
      <div class="matrix-grid">
        <a class="matrix-card" href="${rel}categories/"><strong>Categories Map (${activeCategories.length}/${categories.length})</strong><span>Every active and planned effect category.</span></a>
        <a class="matrix-card" href="${rel}events/"><strong>Game Events Matrix (${boundEventsCount}/${events.length})</strong><span>All 105 semantic game events mapped to effects.</span></a>
        <a class="matrix-card" href="${rel}engines/"><strong>Engine Comparison Matrix</strong><span>Canvas 2D vs WebGL2 vs Three.js vs Phaser vs PixiJS vs Sprite Sheets.</span></a>
        <a class="matrix-card" href="${rel}customise/"><strong>Customisation Matrix (46 opts)</strong><span>Every Styling option, PartStyle option and richer type.</span></a>
        <a class="matrix-card" href="${rel}map/"><strong>Complete Site Map</strong><span>Every HTML page, Markdown mirror and JSON endpoint.</span></a>
      </div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}`;

    const md = `# OpenVFX Complete Effect Matrix

Canonical URL: ${SITE}${path}

## Style × Element Matrix (${themes.length * elements.length} pages)

${themes.map((t) => `- **${t.title}**: ${elements.map((e) => `[${t.title} ${e.title}](${SITE}matrix/${t.id}-${e.id}/index.md)`).join(' · ')}`).join('\n')}

## Engine × Style Matrix (${matrixEngines.length * themes.length} pages)

${matrixEngines.map((h) => `- **${hostDocs[h].label}**: ${themes.map((t) => `[${hostDocs[h].short} + ${t.title}](${SITE}matrix/${h}-${t.id}/index.md)`).join(' · ')}`).join('\n')}

## Effects × Capabilities Matrix

| Effect | Category | Timing | Duration | Elemental | Layers | Params | Parts | Variants | Sounds |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
${allEffects.map((e) => `| [${e.title} (\`${e.id}\`)](${SITE}${effectUrlPath(e.id)}index.md) | ${e.category} | ${e.timing} | ${e.duration}s | ${e.elemental ? 'Yes' : 'No'} | ${e.layers.join(', ')} | ${Object.keys(e.params).length} | ${e.parts.length} | ${e.variants.length} | ${[...new Set(e.sounds.map((s) => s.name))].join(', ') || 'none'} |`).join('\n')}
`;

    addPage({
      canonicalPath: path,
      group: 'Matrix',
      title: 'OpenVFX Effect Matrix — Every Effect × Art Style × Element × Game Engine',
      description: `Complete OpenVFX matrix mapping ${allEffects.length} game visual effects across ${themes.length} art styles, ${elements.length} elements, ${matrixEngines.length} engines (Canvas 2D, Three.js, Phaser, PixiJS, WebGL2) and ${events.length} game events.`,
      keywords: ['game vfx matrix', 'visual effects compatibility matrix', 'webgl2 vs threejs vs phaser vs pixijs vfx', 'pixel art fire ice lightning vfx matrix', 'game particle effects map'],
      jsonPath: 'registry/coverage.json',
      jsonLd: [
        rCrumbLd(path, trail),
        { '@type': 'CollectionPage', '@id': `${SITE}${path}#webpage`, url: `${SITE}${path}`, name: 'OpenVFX Complete Effect Matrix' },
      ],
      bodyHtml,
      md,
    });
  }

  // ================================================================ 5. STYLE × ELEMENT MATRIX PAGES (36 pages)
  for (const theme of themes) {
    for (const element of elements) {
      const slug = `${theme.id}-${element.id}`;
      const path = `matrix/${slug}/`;
      const rel = relPrefix(path);
      const trail = [
        { name: 'Home', path: '' },
        { name: 'Matrix', path: 'matrix/' },
        { name: `${theme.title} × ${element.title}`, path },
      ];
      const darkLook = resolveLook(theme, element, 'dark');
      const lightLook = resolveLook(theme, element, 'light');
      const roles = ['core', 'primary', 'secondary', 'accent', 'dark'];
      const cli = `node vfx.mjs add ${elementalEffects.slice(0, 3).map((e) => e.id).join(' ')} --to . --host canvas2d --theme ${theme.id} --elements --events`;
      const snippet = `import { createVfx } from './vfx/core/player.ts';
import { ${theme.id} } from './vfx/themes/${theme.id}.ts';
import { ${element.id} } from './vfx/elements/index.ts';
import { EFFECTS } from './vfx/effects/index.ts';

const fx = createVfx({
  theme: ${theme.id},
  element: ${element.id},
  effects: EFFECTS,
});

fx.play('${elementalEffects[0]?.id ?? allEffects[0]?.id ?? 'explosion.blast'}', { x, y });`;

      const bodyHtml = `${rHdr(
        path, 'matrix', hasRegistry,
        `${renderBreadcrumbs(rel, trail)}
        <p class="hero-kicker">Style × Element Matrix</p>
        <h1 class="hero-title">${esc(theme.title)} ${esc(element.title)} Game Visual Effects</h1>
        <p class="lead">Live ${esc(theme.title.toLowerCase())}-style ${esc(element.title.toLowerCase())} particle &amp; shader effects for WebGL2, Canvas 2D, Three.js, Phaser and PixiJS. Combines <a href="${rel}styles/${theme.id}/">${esc(theme.title)}</a> (${esc(theme.about)}) with <a href="${rel}elements/${element.id}/">${esc(element.title)}</a> (${esc(element.about)}).</p>`,
      )}
${rBrd({ search: true, elements: true })}
<main data-page="collection" data-rel="${rel}" data-default-theme="${esc(theme.id)}" data-default-element="${esc(element.id)}">
  <div class="lane wall" id="wall" aria-live="polite">
    <div class="cards">
      ${elementalEffects.map((r) => rCard(r, rel)).join('\n      ')}
    </div>
    <p class="empty" hidden>No effect matches that search.</p>
  </div>

  <section class="explain">
    <div class="lane">
      <h2>Resolved ${esc(theme.title)} + ${esc(element.title)} palette &amp; physics</h2>
      <p>OpenVFX computes separate calibrated colours for dark and light game backdrops, plus element motion (<code>lift: ${element.lift}</code>, <code>jitter: ${element.jitter}</code>, sound pitch <code>${element.sound?.pitch ?? 1}×</code>).</p>
      <h3>Dark backdrop roles</h3>
      <div class="swatch-row">${roles.map((r) => `<span class="swatch-chip"><span class="swatch-dot" style="background:${rgbHex(darkLook.rgb[r])}"></span>${r}: ${rgbHex(darkLook.rgb[r])}</span>`).join('')}</div>
      <h3>Light backdrop roles</h3>
      <div class="swatch-row">${roles.map((r) => `<span class="swatch-chip"><span class="swatch-dot" style="background:${rgbHex(lightLook.rgb[r])}"></span>${r}: ${rgbHex(lightLook.rgb[r])}</span>`).join('')}</div>
      <div class="cols cols-code" style="margin-top:16px">
        <div>
          <div class="code-bar"><span>Install CLI</span><button type="button" class="btn small" data-copy-target="se-cli">Copy</button></div>
          <pre><code id="se-cli">${esc(cli)}</code></pre>
        </div>
        <div>
          <div class="code-bar"><span>TypeScript setup</span><button type="button" class="btn small" data-copy-target="se-ts">Copy</button></div>
          <pre><code id="se-ts">${esc(snippet)}</code></pre>
        </div>
      </div>
    </div>
  </section>

  <section class="explain">
    <div class="lane">
      <h2>Other ${esc(theme.title)} elements &amp; ${esc(element.title)} styles</h2>
      <div class="cols">
        <div>
          <h3>${esc(theme.title)} × other elements</h3>
          <p>${elements.map((e) => e.id === element.id ? `<strong>${esc(e.title)}</strong>` : `<a href="${rel}matrix/${theme.id}-${e.id}/">${esc(e.title)}</a>`).join(' · ')}</p>
        </div>
        <div>
          <h3>${esc(element.title)} × other art styles</h3>
          <p>${themes.map((t) => t.id === theme.id ? `<strong>${esc(t.title)}</strong>` : `<a href="${rel}matrix/${t.id}-${element.id}/">${esc(t.title)}</a>`).join(' · ')}</p>
        </div>
      </div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}
${rDlg()}`;

      const md = `# ${theme.title} ${element.title} Game Visual Effects — OpenVFX Matrix

Canonical URL: ${SITE}${path}

- Art Style: [${theme.title}](${SITE}styles/${theme.id}/index.md) — ${theme.about}
- Element: [${element.title}](${SITE}elements/${element.id}/index.md) — ${element.about}
- Physics: lift ${element.lift}, jitter ${element.jitter}, sound pitch ${element.sound?.pitch ?? 1}x
- Dark palette: ${roles.map((r) => `${r} ${rgbHex(darkLook.rgb[r])}`).join(', ')}
- Light palette: ${roles.map((r) => `${r} ${rgbHex(lightLook.rgb[r])}`).join(', ')}

## Install & Setup

\`\`\`sh
${cli}
\`\`\`

\`\`\`ts
${snippet}
\`\`\`

## Elemental Effects (${elementalEffects.length})

${elementalEffects.map((e) => `- [${e.title} (\`${e.id}\`)](${SITE}${effectUrlPath(e.id)}index.md) — ${e.use}`).join('\n')}
`;

      addPage({
        canonicalPath: path,
        group: 'Style × Element Matrix',
        title: `${theme.title} ${element.title} Game Visual Effects — TypeScript & WebGL2 VFX | OpenVFX`,
        description: `Live ${theme.title.toLowerCase()} ${element.title.toLowerCase()} game visual effects (${elementalEffects.length} elemental effects) with calibrated dark/light hex palettes and TypeScript code for Canvas 2D, Three.js, Phaser and PixiJS.`,
        keywords: [
          `${theme.id} ${element.id} vfx`, `${theme.title.toLowerCase()} ${element.title.toLowerCase()} particle effects`,
          `${theme.id} art ${element.id} effect`, `${element.id} ${theme.id} shader`, `${element.id} game effects typescript`,
        ],
        jsonLd: [
          rCrumbLd(path, trail),
          {
            '@type': ['CollectionPage', 'ItemList'],
            url: `${SITE}${path}`,
            name: `${theme.title} ${element.title} Game Visual Effects`,
            numberOfItems: elementalEffects.length,
            itemListElement: elementalEffects.map((e, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: `${theme.title} ${element.title} ${e.title}`,
              url: `${SITE}${effectUrlPath(e.id)}`,
            })),
          },
        ],
        bodyHtml,
        md,
      });
    }
  }

  // ================================================================ 6. ENGINE × STYLE MATRIX PAGES (18 pages)
  for (const h of matrixEngines) {
    const hd = hostDocs[h];
    for (const theme of themes) {
      const slug = `${h}-${theme.id}`;
      const path = `matrix/${slug}/`;
      const rel = relPrefix(path);
      const trail = [
        { name: 'Home', path: '' },
        { name: 'Matrix', path: 'matrix/' },
        { name: `${hd.short} × ${theme.title}`, path },
      ];
      const cli = `node vfx.mjs add ${allEffects.slice(0, 3).map((e) => e.id).join(' ')} --to . --host ${h} --theme ${theme.id} --events`;
      const themedExample = hd.example
        .replaceAll('/themes/neon.ts', `/themes/${theme.id}.ts`)
        .replaceAll('{ neon }', `{ ${theme.id} }`)
        .replaceAll('theme: neon', `theme: ${theme.id}`);

      const bodyHtml = `${rHdr(
        path, 'matrix', hasRegistry,
        `${renderBreadcrumbs(rel, trail)}
        <p class="hero-kicker">Engine × Art Style Matrix</p>
        <h1 class="hero-title">${esc(hd.label)} ${esc(theme.title)} Game Visual Effects</h1>
        <p class="lead">Run all ${allEffects.length} OpenVFX effects in <strong>${esc(hd.label)}</strong> using the <strong>${esc(theme.title)}</strong> art style (${esc(theme.about)}). Zero runtime npm dependencies — checksummed TypeScript copied directly into your game.</p>`,
      )}
${rBrd({ search: true, elements: true })}
<main data-page="collection" data-rel="${rel}" data-default-theme="${esc(theme.id)}">
  <div class="lane wall" id="wall" aria-live="polite">
    <div class="cards">
      ${allEffects.map((r) => rCard(r, rel)).join('\n      ')}
    </div>
    <p class="empty" hidden>No effect matches that search.</p>
  </div>

  <section class="explain">
    <div class="lane">
      <h2>Install &amp; mount ${esc(theme.title)} effects in ${esc(hd.label)}</h2>
      <div class="cols cols-code">
        <div>
          <div class="code-bar"><span>1. Install CLI</span><button type="button" class="btn small" data-copy-target="es-cli">Copy</button></div>
          <pre><code id="es-cli">${esc(cli)}</code></pre>
          <dl class="spec-grid" style="margin-top:12px">
            <div class="spec-box"><dt>Coordinates</dt><dd>${esc(hd.coords)}</dd></div>
            <div class="spec-box"><dt>Y-Axis</dt><dd>${esc(hd.yAxis)}</dd></div>
            <div class="spec-box"><dt>Scene Warps</dt><dd>${esc(hd.warps)}</dd></div>
            <div class="spec-box"><dt>Lights</dt><dd>${esc(hd.lights)}</dd></div>
          </dl>
        </div>
        <div>
          <div class="code-bar"><span>2. Mount in ${esc(hd.label)}</span><button type="button" class="btn small" data-copy-target="es-ts">Copy</button></div>
          <pre><code id="es-ts">${esc(themedExample)}</code></pre>
        </div>
      </div>
    </div>
  </section>

  <section class="explain">
    <div class="lane">
      <h2>Switch style or engine</h2>
      <div class="cols">
        <div>
          <h3>${esc(hd.label)} × other styles</h3>
          <p>${themes.map((t) => t.id === theme.id ? `<strong>${esc(t.title)}</strong>` : `<a href="${rel}matrix/${h}-${t.id}/">${esc(t.title)}</a>`).join(' · ')} · <a href="${rel}engines/${h}/">Full ${esc(hd.short)} guide →</a></p>
        </div>
        <div>
          <h3>${esc(theme.title)} × other engines</h3>
          <p>${matrixEngines.map((other) => other === h ? `<strong>${esc(hostDocs[other].short)}</strong>` : `<a href="${rel}matrix/${other}-${theme.id}/">${esc(hostDocs[other].short)}</a>`).join(' · ')} · <a href="${rel}styles/${theme.id}/">Full ${esc(theme.title)} style →</a></p>
        </div>
      </div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}
${rDlg()}`;

      const md = `# ${hd.label} ${theme.title} Game Visual Effects — OpenVFX Matrix

Canonical URL: ${SITE}${path}

- Engine: [${hd.label}](${SITE}engines/${h}/index.md) (${hd.coords}, y-axis ${hd.yAxis}, warps: ${hd.warps}, lights: ${hd.lights})
- Style: [${theme.title}](${SITE}styles/${theme.id}/index.md) — ${theme.about}

## Install

\`\`\`sh
${cli}
\`\`\`

## Setup

\`\`\`ts
${themedExample}
\`\`\`

## Effects (${allEffects.length})

${allEffects.map((e) => `- [${e.title} (\`${e.id}\`)](${SITE}${effectUrlPath(e.id)}index.md) — ${e.use}`).join('\n')}
`;

      addPage({
        canonicalPath: path,
        group: 'Engine × Style Matrix',
        title: `${hd.label} ${theme.title} Visual Effects & Particles | OpenVFX`,
        description: `Ready-made ${theme.title.toLowerCase()} game visual effects for ${hd.label}. ${allEffects.length} live TypeScript VFX with exact mount code, sound synth and camera feel.`,
        keywords: [
          `${hd.short.toLowerCase()} ${theme.id} vfx`, `${hd.short.toLowerCase()} ${theme.title.toLowerCase()} particle effects`,
          ...hd.keywords, `${theme.id} game visual effects`,
        ],
        jsonLd: [
          rCrumbLd(path, trail),
          { '@type': 'CollectionPage', url: `${SITE}${path}`, name: `${hd.label} ${theme.title} Visual Effects` },
        ],
        bodyHtml,
        md,
      });
    }
  }

  // ================================================================ 7. CATEGORIES DIRECTORY & ACTIVE CATEGORY PAGES
  {
    const path = 'categories/';
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Categories', path }];
    const activeCards = activeCategories.map((c) => {
      const list = allEffects.filter((e) => e.category === c);
      return `<a class="matrix-card" href="${rel}categories/${c}/"><strong>${esc(cap(c))} (${list.length})</strong><span>${esc(list.map((e) => e.title).join(', '))}</span></a>`;
    }).join('\n');
    const planned = categories.filter((c) => !activeCategories.includes(c));

    const bodyHtml = `${rHdr(
      path, 'categories', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Effect Taxonomy</p>
      <h1 class="hero-title">All ${categories.length} OpenVFX Effect Categories</h1>
      <p class="lead">OpenVFX organises game visual effects into ${categories.length} standard categories. ${activeCategories.length} categories have live effects right now; the remaining ${planned.length} are scheduled in the library queue.</p>`,
    )}
<main data-page="reference">
  <section class="explain">
    <div class="lane">
      <h2>Live categories (${activeCategories.length})</h2>
      <div class="matrix-grid">${activeCards}</div>
    </div>
  </section>
  <section class="explain">
    <div class="lane">
      <h2>Planned taxonomy roadmap (${planned.length} upcoming categories)</h2>
      <p>Every category in <code>core/define.ts</code> is reserved for upcoming wave effects:</p>
      <div class="chips">${planned.map((c) => `<span>${esc(c)}</span>`).join('')}</div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}`;

    const md = `# OpenVFX Effect Categories (${activeCategories.length} live of ${categories.length})

Canonical URL: ${SITE}${path}

## Live Categories

${activeCategories.map((c) => {
  const list = allEffects.filter((e) => e.category === c);
  return `- [${cap(c)}](${SITE}categories/${c}/index.md) (${list.length}): ${list.map((e) => `\`${e.id}\``).join(', ')}`;
}).join('\n')}

## Planned Categories (${planned.length})

${planned.join(', ')}
`;

    addPage({
      canonicalPath: path,
      group: 'Directories',
      title: `Game Visual Effect Categories (${activeCategories.length} Live of ${categories.length}) | OpenVFX`,
      description: `Browse all ${categories.length} OpenVFX game VFX categories including ${activeCategories.join(', ')} with live previews and TypeScript code.`,
      keywords: ['game vfx categories', 'visual effects taxonomy', ...activeCategories.map((c) => `${c} vfx`), ...activeCategories.map((c) => `${c} particle effect`)],
      jsonLd: [
        rCrumbLd(path, trail),
        {
          '@type': ['CollectionPage', 'ItemList'],
          url: `${SITE}${path}`,
          name: 'OpenVFX Effect Categories',
          numberOfItems: activeCategories.length,
          itemListElement: activeCategories.map((c, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: cap(c),
            url: `${SITE}categories/${c}/`,
          })),
        },
      ],
      bodyHtml,
      md,
    });
  }

  for (const cat of activeCategories) {
    const path = `categories/${cat}/`;
    const rel = relPrefix(path);
    const list = allEffects.filter((e) => e.category === cat);
    const trail = [{ name: 'Home', path: '' }, { name: 'Categories', path: 'categories/' }, { name: cap(cat), path }];
    const catEvents = list.flatMap((e) => e.bindings.map((b) => ({ event: b.event, effect: e })));
    const otherCats = activeCategories.filter((c) => c !== cat);

    const bodyHtml = `${rHdr(
      path, 'categories', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Effect Category</p>
      <h1 class="hero-title">${esc(cap(cat))} Game Visual Effects</h1>
      <p class="lead">${list.length} ready-made TypeScript ${esc(cat)} visual effect${list.length === 1 ? '' : 's'} for WebGL2, Canvas 2D, Three.js, Phaser and PixiJS. Switch styles and elements live below.</p>`,
    )}
${rBrd({ search: false, elements: list.some((e) => e.elemental) })}
<main data-page="collection" data-rel="${rel}">
  <div class="lane wall" id="wall" aria-live="polite">
    <div class="cards">
      ${list.map((r) => rCard(r, rel)).join('\n      ')}
    </div>
  </div>
  ${catEvents.length > 0 ? `<section class="explain"><div class="lane">
    <h2>Game events answered by ${esc(cat)} effects</h2>
    <div class="scroll-x"><table><thead><tr><th>Event</th><th>Effect</th><th>Call</th></tr></thead><tbody>
      ${catEvents.map((ce) => `<tr><td><code>${esc(ce.event)}</code></td><td><a href="${rel}${effectUrlPath(ce.effect.id)}">${esc(ce.effect.title)}</a></td><td><code>fx.cue('${esc(ce.event)}', { x, y })</code></td></tr>`).join('')}
    </tbody></table></div>
  </div></section>` : ''}
  <section class="explain"><div class="lane">
    <h2>Other live categories</h2>
    <p>${otherCats.map((c) => `<a href="${rel}categories/${c}/">${esc(cap(c))}</a>`).join(' · ')} · <a href="${rel}categories/">All ${categories.length} categories →</a></p>
  </div></section>
</main>
${rFtr(path, hasRegistry)}
${rDlg()}`;

    const md = `# ${cap(cat)} Game Visual Effects — OpenVFX

Canonical URL: ${SITE}${path}

${list.map((e) => `- [${e.title} (\`${e.id}\`)](${SITE}${effectUrlPath(e.id)}index.md) — ${e.use}`).join('\n')}
`;

    addPage({
      canonicalPath: path,
      group: 'Categories',
      title: `${cap(cat)} Game Visual Effects — TypeScript & WebGL2 VFX | OpenVFX`,
      description: `Ready-made ${cat} visual effects for browser games (${list.map((e) => e.title).join(', ')}). Live interactive previews, sound synth, camera feel and TypeScript code.`,
      keywords: [`${cat} vfx`, `${cat} game visual effects`, `${cat} particle effect javascript`, `${cat} shader typescript`, ...list.flatMap((e) => e.find.en)],
      jsonLd: [
        rCrumbLd(path, trail),
        {
          '@type': ['CollectionPage', 'ItemList'],
          url: `${SITE}${path}`,
          name: `${cap(cat)} Game Visual Effects`,
          numberOfItems: list.length,
          itemListElement: list.map((e, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: e.title,
            url: `${SITE}${effectUrlPath(e.id)}`,
          })),
        },
      ],
      bodyHtml,
      md,
    });
  }

  // ================================================================ 8. ART STYLES DIRECTORY & STYLE PAGES
  {
    const path = 'styles/';
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Art Styles', path }];

    const bodyHtml = `${rHdr(
      path, 'styles', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Art Styles (Themes)</p>
      <h1 class="hero-title">${themes.length} Art Styles for Every OpenVFX Effect</h1>
      <p class="lead">Every OpenVFX effect draws in every art style with zero code edits. Switch between ${themes.map((t) => t.title).join(', ')} for a whole game or a single play.</p>`,
    )}
<main data-page="reference">
  <section class="explain">
    <div class="lane">
      <h2>Style comparison matrix</h2>
      <div class="scroll-x"><table class="matrix-table"><thead><tr><th>Style</th><th>Primary</th><th>Edge</th><th>Outline</th><th>Pixel</th><th>FPS</th><th>Glow</th><th>About</th></tr></thead><tbody>
        ${themes.map((t) => `<tr>
          <td><a href="${rel}styles/${t.id}/"><strong>${esc(t.title)}</strong></a> (<code>${esc(t.id)}</code>)</td>
          <td><span class="swatch-chip"><span class="swatch-dot" style="background:${t.roles.primary}"></span>${esc(t.roles.primary)}</span></td>
          <td class="num">${t.edge}</td>
          <td class="num">${t.outline}</td>
          <td class="num">${t.pixel}</td>
          <td class="num">${t.fps === 0 ? 'smooth' : `${t.fps} fps`}</td>
          <td class="num">${t.glow}</td>
          <td class="wrap">${esc(t.about)}</td>
        </tr>`).join('')}
      </tbody></table></div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}`;

    const md = `# OpenVFX Art Styles (${themes.length})

Canonical URL: ${SITE}${path}

${themes.map((t) => `- [${t.title} (\`${t.id}\`)](${SITE}styles/${t.id}/index.md): ${t.about} (edge ${t.edge}, outline ${t.outline}, pixel ${t.pixel}, fps ${t.fps || 'smooth'}, glow ${t.glow})`).join('\n')}
`;

    addPage({
      canonicalPath: path,
      group: 'Directories',
      title: 'Art Styles — Neon, Toon & Pixel Art Game Visual Effects | OpenVFX',
      description: `Compare OpenVFX art styles (${themes.map((t) => t.title).join(', ')}) side by side. Every TypeScript effect renders in every style with zero code edits.`,
      keywords: ['neon game vfx', 'toon cartoon vfx', 'pixel art particle effects', 'stylized game visual effects'],
      jsonLd: [rCrumbLd(path, trail), { '@type': 'CollectionPage', url: `${SITE}${path}`, name: 'OpenVFX Art Styles' }],
      bodyHtml,
      md,
    });
  }

  for (const theme of themes) {
    const path = `styles/${theme.id}/`;
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Art Styles', path: 'styles/' }, { name: theme.title, path }];
    const cli = `node vfx.mjs add explosion.blast impact.hit-spark --to . --host canvas2d --theme ${theme.id} --events`;

    const bodyHtml = `${rHdr(
      path, 'styles', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Art Style · <span class="mono">${esc(theme.id)}</span></p>
      <h1 class="hero-title">${esc(theme.title)} Game Visual Effects</h1>
      <p class="lead">${esc(theme.about)} Every effect below is rendered live in the <strong>${esc(theme.title)}</strong> style.</p>`,
    )}
${rBrd({ search: true, elements: true })}
<main data-page="collection" data-rel="${rel}" data-default-theme="${esc(theme.id)}">
  <div class="lane wall" id="wall" aria-live="polite">
    <div class="cards">
      ${allEffects.map((r) => rCard(r, rel)).join('\n      ')}
    </div>
    <p class="empty" hidden>No effect matches that search.</p>
  </div>
  <section class="explain">
    <div class="lane">
      <h2>${esc(theme.title)} theme specification &amp; palette</h2>
      <div class="swatch-row">${Object.entries(theme.roles).map(([role, hex]) => `<span class="swatch-chip"><span class="swatch-dot" style="background:${hex}"></span>${role}: ${hex}</span>`).join('')}</div>
      <dl class="spec-grid">
        <div class="spec-box"><dt>Edge softness</dt><dd>${theme.edge}</dd></div>
        <div class="spec-box"><dt>Ink outline</dt><dd>${theme.outline}</dd></div>
        <div class="spec-box"><dt>Pixel size</dt><dd>${theme.pixel}</dd></div>
        <div class="spec-box"><dt>Frame rate</dt><dd>${theme.fps === 0 ? 'Smooth' : `${theme.fps} fps`}</dd></div>
        <div class="spec-box"><dt>Glow</dt><dd>${theme.glow}</dd></div>
        <div class="spec-box"><dt>Install flag</dt><dd>--theme ${esc(theme.id)}</dd></div>
      </dl>
      <div class="code-bar" style="margin-top:12px"><span>Install with ${esc(theme.title)} style</span><button type="button" class="btn small" data-copy-target="st-cli">Copy</button></div>
      <pre><code id="st-cli">${esc(cli)}</code></pre>
    </div>
  </section>
  <section class="explain">
    <div class="lane">
      <h2>${esc(theme.title)} × Elements &amp; Engines</h2>
      <div class="cols">
        <div><h3>${esc(theme.title)} × Elements (${elements.length})</h3><p>${elements.map((e) => `<a href="${rel}matrix/${theme.id}-${e.id}/">${esc(theme.title)} ${esc(e.title)}</a>`).join(' · ')}</p></div>
        <div><h3>${esc(theme.title)} × Engines (${matrixEngines.length})</h3><p>${matrixEngines.map((h) => `<a href="${rel}matrix/${h}-${theme.id}/">${esc(hostDocs[h].short)} + ${esc(theme.title)}</a>`).join(' · ')}</p></div>
      </div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}
${rDlg()}`;

    const md = `# ${theme.title} Game Visual Effects — OpenVFX Art Style

Canonical URL: ${SITE}${path}

> ${theme.about}

- Install: \`${cli}\`
- Import: \`import { ${theme.id} } from './vfx/themes/${theme.id}.ts';\`
- Specs: edge ${theme.edge}, outline ${theme.outline}, pixel ${theme.pixel}, fps ${theme.fps || 'smooth'}, glow ${theme.glow}
- Style × Element pages: ${elements.map((e) => `[${theme.title} ${e.title}](${SITE}matrix/${theme.id}-${e.id}/index.md)`).join(' · ')}
- Engine × Style pages: ${matrixEngines.map((h) => `[${hostDocs[h].short} + ${theme.title}](${SITE}matrix/${h}-${theme.id}/index.md)`).join(' · ')}
`;

    addPage({
      canonicalPath: path,
      group: 'Styles',
      title: `${theme.title} Game Visual Effects — TypeScript & WebGL2 VFX | OpenVFX`,
      description: `${theme.about} Watch all ${allEffects.length} OpenVFX effects live in ${theme.title} style and copy code for Canvas 2D, Three.js, Phaser and PixiJS.`,
      keywords: [`${theme.id} game vfx`, `${theme.title.toLowerCase()} visual effects`, `${theme.id} particle effects javascript`, `${theme.id} shader typescript`],
      jsonLd: [rCrumbLd(path, trail), { '@type': 'CollectionPage', url: `${SITE}${path}`, name: `${theme.title} Game Visual Effects` }],
      bodyHtml,
      md,
    });
  }

  // ================================================================ 9. ELEMENTS DIRECTORY & ELEMENT PAGES (12 elements)
  {
    const path = 'elements/';
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Elements', path }];

    const bodyHtml = `${rHdr(
      path, 'elements', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Elemental Recolour &amp; Physics</p>
      <h1 class="hero-title">${elements.length} Game VFX Elements</h1>
      <p class="lead">Every elemental OpenVFX effect (${elementalEffects.length} effects) takes any of these ${elements.length} elements for calibrated dark/light palettes, particle lift, jitter, mark shapes and sound pitch.</p>`,
    )}
<main data-page="reference">
  <section class="explain">
    <div class="lane">
      <h2>All ${elements.length} elements comparison matrix</h2>
      <div class="scroll-x"><table class="matrix-table"><thead><tr><th>Element</th><th>Dark Palette</th><th>Light Palette</th><th>Lift</th><th>Jitter</th><th>Pitch</th><th>Character</th></tr></thead><tbody>
        ${elements.map((e) => `<tr>
          <td><a href="${rel}elements/${e.id}/"><strong>${esc(e.title)}</strong></a> (<code>${esc(e.id)}</code>)</td>
          <td>${['core', 'primary', 'secondary', 'accent'].map((r) => `<span class="swatch-dot" style="background:${e.roles[r]}" title="${r}: ${e.roles[r]}"></span>`).join(' ')}</td>
          <td>${['core', 'primary', 'secondary', 'accent'].map((r) => `<span class="swatch-dot" style="background:${e.onLight[r]}" title="${r}: ${e.onLight[r]}"></span>`).join(' ')}</td>
          <td class="num">${e.lift}</td>
          <td class="num">${e.jitter}</td>
          <td class="num">${e.sound?.pitch ?? 1}×</td>
          <td class="wrap">${esc(e.about)}</td>
        </tr>`).join('')}
      </tbody></table></div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}`;

    const md = `# OpenVFX Elements (${elements.length})

Canonical URL: ${SITE}${path}

${elements.map((e) => `- [${e.title} (\`${e.id}\`)](${SITE}elements/${e.id}/index.md): ${e.about} (lift ${e.lift}, jitter ${e.jitter}, pitch ${e.sound?.pitch ?? 1}x)`).join('\n')}
`;

    addPage({
      canonicalPath: path,
      group: 'Directories',
      title: `${elements.length} Elemental Game Visual Effects — Fire, Ice, Lightning, Poison, Holy & More | OpenVFX`,
      description: `Compare all ${elements.length} OpenVFX elements (${elements.map((e) => e.title).join(', ')}) with calibrated dark/light palettes, physics and live previews.`,
      keywords: ['elemental game vfx', ...elements.map((e) => `${e.id} particle effect`), ...elements.map((e) => `${e.id} vfx javascript`)],
      jsonLd: [rCrumbLd(path, trail), { '@type': 'CollectionPage', url: `${SITE}${path}`, name: 'OpenVFX Elements' }],
      bodyHtml,
      md,
    });
  }

  for (const element of elements) {
    const path = `elements/${element.id}/`;
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Elements', path: 'elements/' }, { name: element.title, path }];
    const cli = `node vfx.mjs add ${elementalEffects.slice(0, 3).map((e) => e.id).join(' ')} --to . --host canvas2d --theme neon --elements`;

    const bodyHtml = `${rHdr(
      path, 'elements', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Element · <span class="mono">${esc(element.id)}</span></p>
      <h1 class="hero-title">${esc(element.title)} Game Visual Effects</h1>
      <p class="lead">${esc(element.about)} Preview all ${elementalEffects.length} elemental OpenVFX effects live in <strong>${esc(element.title)}</strong> across Neon, Toon and Pixel styles.</p>`,
    )}
${rBrd({ search: true, elements: true })}
<main data-page="collection" data-rel="${rel}" data-default-element="${esc(element.id)}">
  <div class="lane wall" id="wall" aria-live="polite">
    <div class="cards">
      ${elementalEffects.map((r) => rCard(r, rel)).join('\n      ')}
    </div>
    <p class="empty" hidden>No effect matches that search.</p>
  </div>
  <section class="explain">
    <div class="lane">
      <h2>${esc(element.title)} palette, physics &amp; Style matrix</h2>
      <h3>Dark backdrop palette</h3>
      <div class="swatch-row">${Object.entries(element.roles).map(([r, hex]) => `<span class="swatch-chip"><span class="swatch-dot" style="background:${hex}"></span>${r}: ${hex}</span>`).join('')}</div>
      <h3>Light backdrop palette</h3>
      <div class="swatch-row">${Object.entries(element.onLight).map(([r, hex]) => `<span class="swatch-chip"><span class="swatch-dot" style="background:${hex}"></span>${r}: ${hex}</span>`).join('')}</div>
      <dl class="spec-grid">
        <div class="spec-box"><dt>Particle lift</dt><dd>${element.lift} u/s²</dd></div>
        <div class="spec-box"><dt>Jitter</dt><dd>${element.jitter}</dd></div>
        <div class="spec-box"><dt>Sound pitch</dt><dd>${element.sound?.pitch ?? 1}×</dd></div>
        <div class="spec-box"><dt>Import</dt><dd>${esc(element.id)}</dd></div>
      </dl>
      <div class="code-bar" style="margin-top:12px"><span>Install ${esc(element.title)} element</span><button type="button" class="btn small" data-copy-target="el-cli">Copy</button></div>
      <pre><code id="el-cli">${esc(cli)}</code></pre>
      <h3 style="margin-top:18px">${esc(element.title)} × Art Styles</h3>
      <p>${themes.map((t) => `<a href="${rel}matrix/${t.id}-${element.id}/">${esc(t.title)} ${esc(element.title)} VFX</a>`).join(' · ')}</p>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}
${rDlg()}`;

    const md = `# ${element.title} Game Visual Effects — OpenVFX Element

Canonical URL: ${SITE}${path}

> ${element.about}

- Install: \`${cli}\`
- Import: \`import { ${element.id} } from './vfx/elements/index.ts';\`
- Lift: ${element.lift}, Jitter: ${element.jitter}, Pitch: ${element.sound?.pitch ?? 1}x
- Style × Element pages: ${themes.map((t) => `[${t.title} ${element.title}](${SITE}matrix/${t.id}-${element.id}/index.md)`).join(' · ')}

## Elemental Effects (${elementalEffects.length})

${elementalEffects.map((e) => `- [${e.title} (\`${e.id}\`)](${SITE}${effectUrlPath(e.id)}index.md) — ${e.use}`).join('\n')}
`;

    addPage({
      canonicalPath: path,
      group: 'Elements',
      title: `${element.title} Game Visual Effects & Particle Shaders — TypeScript | OpenVFX`,
      description: `${element.about} Watch ${elementalEffects.length} live ${element.title.toLowerCase()} game visual effects in Neon, Toon and Pixel art styles with WebGL2, Canvas 2D, Three.js, Phaser and PixiJS code.`,
      keywords: [`${element.id} particle effect`, `${element.id} game vfx`, `${element.id} shader webgl`, `${element.id} effect three.js phaser canvas 2d`],
      jsonLd: [rCrumbLd(path, trail), { '@type': 'CollectionPage', url: `${SITE}${path}`, name: `${element.title} Game Visual Effects` }],
      bodyHtml,
      md,
    });
  }

  // ================================================================ 10. ENGINES & HOSTS DIRECTORY + HOST PAGES + SPRITE SHEETS
  {
    const path = 'engines/';
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Engines & Hosts', path }];

    const bodyHtml = `${rHdr(
      path, 'engines', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Game Engine Integrations</p>
      <h1 class="hero-title">Run OpenVFX in Any Browser Game Engine</h1>
      <p class="lead">One TypeScript effect file renders identically across WebGL2 Canvas, HTML5 Canvas 2D, Three.js (2D &amp; 3D), Phaser 3 &amp; 4, PixiJS 8, DOM Overlays, OpenGames, or bakes to sprite sheets for Unity and Godot.</p>`,
    )}
<main data-page="reference">
  <section class="explain">
    <div class="lane">
      <h2>Engine &amp; Host comparison matrix</h2>
      <div class="scroll-x"><table class="matrix-table"><thead><tr><th>Host</th><th>CLI Flag</th><th>Coordinates</th><th>Y-Axis</th><th>Warps</th><th>Lights</th><th>Frame Loop</th></tr></thead><tbody>
        ${hostIds.map((h) => {
          const hd = hostDocs[h];
          return `<tr>
            <td><a href="${rel}engines/${h}/"><strong>${esc(hd.label)}</strong></a></td>
            <td><code>--host ${esc(h)}</code></td>
            <td>${esc(hd.coords)}</td>
            <td>${esc(hd.yAxis)}</td>
            <td>${esc(hd.warps)}</td>
            <td>${esc(hd.lights)}</td>
            <td><code>${esc(hd.loop)}</code></td>
          </tr>`;
        }).join('')}
        <tr>
          <td><a href="${rel}engines/sprite-sheets/"><strong>Baked Sprite Sheets (Unity, Godot, Construct)</strong></a></td>
          <td><code>node tools/bake.mjs</code></td>
          <td>Sheet pixels per unit</td>
          <td>Engine native</td>
          <td>Fallback</td>
          <td>Baked</td>
          <td>Atlas playback + JSON timing</td>
        </tr>
      </tbody></table></div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}`;

    const md = `# OpenVFX Engines & Hosts (${hostIds.length + 1})

Canonical URL: ${SITE}${path}

| Host | CLI Flag | Coordinates | Y-Axis | Warps | Lights |
| --- | --- | --- | --- | --- | --- |
${hostIds.map((h) => `| [${hostDocs[h].label}](${SITE}engines/${h}/index.md) | \`--host ${h}\` | ${hostDocs[h].coords} | ${hostDocs[h].yAxis} | ${hostDocs[h].warps} | ${hostDocs[h].lights} |`).join('\n')}
| [Baked Sprite Sheets](${SITE}engines/sprite-sheets/index.md) | \`node tools/bake.mjs\` | Sheet pixels | Native | Fallback | Baked |
`;

    addPage({
      canonicalPath: path,
      group: 'Directories',
      title: 'Game Engines & Hosts — Three.js, Phaser, PixiJS, Canvas 2D, WebGL2 & Sprite Sheets | OpenVFX',
      description: 'Compare OpenVFX integrations for HTML5 Canvas 2D, WebGL2, Three.js, Phaser 3 & 4, PixiJS 8, DOM Overlays, OpenGames, Web Audio synth, Camera Feel and Unity/Godot sprite sheets.',
      keywords: ['three.js vs pixijs vs phaser vfx', 'canvas 2d vs webgl particle effects', 'browser game vfx engines', 'vfx sprite sheet generator unity godot'],
      jsonLd: [rCrumbLd(path, trail), { '@type': 'CollectionPage', url: `${SITE}${path}`, name: 'OpenVFX Game Engine Integrations' }],
      bodyHtml,
      md,
    });
  }

  for (const h of hostIds) {
    const hd = hostDocs[h];
    const path = `engines/${h}/`;
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Engines', path: 'engines/' }, { name: hd.label, path }];
    const cli = `node vfx.mjs add explosion.blast impact.hit-spark pickup.coin --to . --host ${h} --theme neon --events`;
    const isDrawingHost = h !== 'sound' && h !== 'feel';

    const bodyHtml = `${rHdr(
      path, 'engines', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Host Integration · <span class="mono">${esc(hd.file)}</span></p>
      <h1 class="hero-title">${esc(hd.title)}</h1>
      <p class="lead">${esc(hd.prose.slice(0, 320))}${hd.prose.length > 320 ? '…' : ''}</p>`,
    )}
${isDrawingHost ? rBrd({ search: true, elements: true }) : ''}
<main data-page="${isDrawingHost ? 'collection' : 'reference'}" data-rel="${rel}">
  <section class="explain">
    <div class="lane">
      <h2>Install &amp; setup for ${esc(hd.label)}</h2>
      <dl class="spec-grid">
        <div class="spec-box"><dt>Host file</dt><dd>${esc(hd.file)}</dd></div>
        <div class="spec-box"><dt>CLI flag</dt><dd>--host ${esc(h)}</dd></div>
        <div class="spec-box"><dt>Coordinates</dt><dd>${esc(hd.coords)}</dd></div>
        <div class="spec-box"><dt>Y-Axis</dt><dd>${esc(hd.yAxis)}</dd></div>
        <div class="spec-box"><dt>Scene Warps</dt><dd>${esc(hd.warps)}</dd></div>
        <div class="spec-box"><dt>Lights</dt><dd>${esc(hd.lights)}</dd></div>
        <div class="spec-box"><dt>NPM dependencies</dt><dd>${esc(hd.set.packages.length ? hd.set.packages.join(', ') : 'None (zero deps)')}</dd></div>
      </dl>
      <div class="cols cols-code" style="margin-top:16px">
        <div>
          <div class="code-bar"><span>1. Install CLI</span><button type="button" class="btn small" data-copy-target="h-cli">Copy</button></div>
          <pre><code id="h-cli">${esc(cli)}</code></pre>
          <p style="margin-top:12px">${esc(hd.prose)}</p>
          ${matrixEngines.includes(h) ? `<p style="margin-top:10px"><strong>By art style:</strong> ${themes.map((t) => `<a href="${rel}matrix/${h}-${t.id}/">${esc(hd.short)} + ${esc(t.title)}</a>`).join(' · ')}</p>` : ''}
        </div>
        <div>
          <div class="code-bar"><span>2. TypeScript setup</span><button type="button" class="btn small" data-copy-target="h-ts">Copy</button></div>
          <pre><code id="h-ts">${esc(hd.example)}</code></pre>
        </div>
      </div>
    </div>
  </section>
  ${isDrawingHost ? `<section class="explain"><div class="lane">
    <h2>Live effects compatible with ${esc(hd.label)} (${allEffects.length})</h2>
    <div class="wall" id="wall" aria-live="polite" style="padding-top:10px">
      <div class="cards">${allEffects.map((r) => rCard(r, rel)).join('\n      ')}</div>
      <p class="empty" hidden>No effect matches that search.</p>
    </div>
  </div></section>` : ''}
</main>
${rFtr(path, hasRegistry)}${isDrawingHost ? `\n${rDlg()}` : ''}`;

    const md = `# ${hd.title} — OpenVFX Host (\`${hd.file}\`)

Canonical URL: ${SITE}${path}

> ${hd.prose}

- Install: \`${cli}\`
- Coordinates: ${hd.coords} · Y-axis: ${hd.yAxis} · Warps: ${hd.warps} · Lights: ${hd.lights}
- Required npm packages: ${hd.set.packages.length ? hd.set.packages.join(', ') : 'none'}
- Source: ${REPO_BLOB}${hd.file}

## Setup Example

\`\`\`ts
${hd.example}
\`\`\`
`;

    addPage({
      canonicalPath: path,
      group: 'Engines',
      title: `${hd.title} | OpenVFX`,
      description: `${hd.prose.slice(0, 155)}`,
      keywords: [...hd.keywords, `openvfx ${h}`, `${hd.label.toLowerCase()} visual effects`],
      jsonLd: [
        rCrumbLd(path, trail),
        { '@type': 'TechArticle', headline: hd.title, url: `${SITE}${path}`, description: hd.prose.slice(0, 220), programmingLanguage: 'TypeScript' },
      ],
      bodyHtml,
      md,
    });
  }

  // Sprite sheets page (/engines/sprite-sheets/)
  {
    const path = 'engines/sprite-sheets/';
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Engines', path: 'engines/' }, { name: 'Sprite Sheets', path }];
    const bakeCli = `node tools/bake.mjs explosion.blast --theme pixel --element fire --fps 24 --cell 256 --out sheets/`;

    const bodyHtml = `${rHdr(
      path, 'engines', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Universal Engine Export</p>
      <h1 class="hero-title">Baked VFX Sprite Sheets for Unity, Godot, Construct &amp; 2D Engines</h1>
      <p class="lead">Because every OpenVFX effect is deterministic and seekable, <code>tools/bake.mjs</code> renders any effect, style, element, variant or customisation into a crisp PNG sprite sheet plus frame, sound, camera feel and signal timing JSON.</p>`,
    )}
<main data-page="reference">
  <section class="explain">
    <div class="lane">
      <h2>Bake any effect to a sprite sheet</h2>
      <div class="code-bar"><span>CLI command</span><button type="button" class="btn small" data-copy-target="bake-cli">Copy</button></div>
      <pre><code id="bake-cli">${esc(bakeCli)}</code></pre>
      <div class="cols" style="margin-top:18px">
        <div><h3>Seamless loops</h3><p>Looping and sustained effects render with <code>frame(view, true)</code> so the last frame wraps cleanly back to frame 0 with no seam.</p></div>
        <div><h3>Full style &amp; customisation</h3><p>Bake in Neon, Toon or Pixel style, any of the ${elements.length} elements, any variant, or custom JSON styling (<code>--style</code>).</p></div>
        <div><h3>Timing sidecar JSON</h3><p>Outputs frame dimensions, pivot, FPS, and exact timestamps for sound triggers, camera shake, hit-stop and signals.</p></div>
      </div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}`;

    const md = `# Baked VFX Sprite Sheets for Unity, Godot & 2D Engines — OpenVFX

Canonical URL: ${SITE}${path}

\`\`\`sh
${bakeCli}
\`\`\`

Every OpenVFX effect is deterministic and seekable, so \`tools/bake.mjs\` bakes any effect, art style, element, variant or customisation into a PNG sprite sheet plus timing JSON (frames, pivot, sound, feel, signals). Seamless loops repeat with no seam.
`;

    addPage({
      canonicalPath: path,
      group: 'Engines',
      title: 'Baked VFX Sprite Sheets for Unity, Godot & 2D Game Engines | OpenVFX',
      description: 'Bake any OpenVFX effect, art style, element or customisation into a seamless PNG sprite sheet with sound and camera feel timing JSON for Unity, Godot, Phaser and Construct.',
      keywords: ['vfx sprite sheet generator', 'pixel art explosion sprite sheet', 'unity godot vfx sprite sheet', 'seamless loop particle sprite sheet'],
      jsonLd: [rCrumbLd(path, trail), { '@type': 'TechArticle', headline: 'Baked VFX Sprite Sheets for Unity, Godot & 2D Engines', url: `${SITE}${path}` }],
      bodyHtml,
      md,
    });
  }

  // ================================================================ 11. GAME EVENTS HUB (/events/)
  {
    const path = 'events/';
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Game Events', path }];

    const rowsHtml = events.map((ev) => {
      const grp = EVENT_GROUPS.find((g) => g.test(ev.name))?.name ?? 'Other';
      const binding = bindings[ev.name];
      const eff = binding ? allEffects.find((e) => e.id === binding.effect) : null;
      const overrides = binding ? Object.fromEntries(Object.entries(binding).filter(([k]) => k !== 'effect')) : {};
      return `<tr data-filter-row data-filter-hay="${esc([ev.name, ev.kind, ev.about, grp, eff?.id ?? '', eff?.title ?? ''].join(' '))}">
        <td><code>${esc(ev.name)}</code></td>
        <td>${esc(grp)}</td>
        <td><span class="tag">${esc(ev.kind)}</span></td>
        <td class="wrap">${esc(ev.about)}</td>
        <td>${eff ? `<a href="${rel}${effectUrlPath(eff.id)}"><strong>${esc(eff.title)}</strong></a> <span class="mono" style="color:var(--faint)">${esc(eff.id)}</span>` : '<span class="no-dot">Planned</span>'}</td>
        <td>${eff ? `<code>${esc(Object.keys(overrides).length ? JSON.stringify(overrides) : 'default')}</code>` : '—'}</td>
      </tr>`;
    }).join('\n');

    const bodyHtml = `${rHdr(
      path, 'events', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Semantic Event Vocabulary</p>
      <h1 class="hero-title">All ${events.length} OpenVFX Game Events (${boundEventsCount} Bound Live)</h1>
      <p class="lead">Instead of hardcoding particle names across game logic, call <code>fx.cue('hit.heavy', { x, y })</code> and let bindings pick the right effect and settings for your game's style.</p>`,
    )}
<main data-page="reference">
  <section class="explain">
    <div class="lane">
      <h2>Complete game event vocabulary</h2>
      <div class="filter-bar">
        <input type="search" data-filter-input placeholder="Filter events: hit, explode, pickup, weather, state…" aria-label="Filter game events">
        <span class="count-out" data-filter-count>${events.length} of ${events.length}</span>
      </div>
      <div class="scroll-x"><table class="matrix-table"><thead><tr><th>Event</th><th>Group</th><th>Kind</th><th>Meaning</th><th>Bound Effect</th><th>Overrides</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}`;

    const md = `# OpenVFX Game Events (${boundEventsCount} of ${events.length} Bound)

Canonical URL: ${SITE}${path}

| Event | Kind | Meaning | Bound Effect |
| --- | --- | --- | --- |
${events.map((ev) => {
  const b = bindings[ev.name];
  const eff = b ? allEffects.find((e) => e.id === b.effect) : null;
  return `| \`${ev.name}\` | ${ev.kind} | ${ev.about.replace(/\|/g, '/')} | ${eff ? `[${eff.id}](${SITE}${effectUrlPath(eff.id)}index.md)` : 'planned'} |`;
}).join('\n')}
`;

    addPage({
      canonicalPath: path,
      group: 'Reference',
      title: `Game Event VFX Bindings — All ${events.length} Semantic Game Events | OpenVFX`,
      description: `Complete OpenVFX vocabulary of ${events.length} semantic game events (${boundEventsCount} live bindings) for combat hits, explosions, pickups, heals, shields, weather and transitions.`,
      keywords: ['game event vfx bindings', 'game juice events', 'hit.heavy explode.large pickup.coin', 'semantic game visual effects'],
      jsonLd: [rCrumbLd(path, trail), { '@type': 'CollectionPage', url: `${SITE}${path}`, name: 'OpenVFX Game Events Vocabulary' }],
      bodyHtml,
      md,
    });
  }

  // ================================================================ 12. CUSTOMISATION GUIDE (/customise/)
  {
    const path = 'customise/';
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Customise', path }];
    const typesSrc = readFileSync(join(ROOT, 'core', 'types.ts'), 'utf8');
    const optionsSrc = readFileSync(join(ROOT, 'core', 'options.ts'), 'utf8');
    const stylingMembers = Object.fromEntries(interfaceMembers(typesSrc, 'Styling').map((m) => [m.name, m]));
    const playMembers = Object.fromEntries(interfaceMembers(typesSrc, 'PlayOptions').map((m) => [m.name, m]));
    const partMembers = interfaceMembers(typesSrc, 'PartStyle');
    const ranges = optionRanges();
    const richTypes = ['Picture', 'ColorStop', 'Floor', 'Clip', 'SoundAsset', 'Step'].map((name) => ({
      name,
      fields: interfaceMembers(optionsSrc, name),
    }));

    const stylingRows = OPTION_GROUPS.flatMap(([groupName, names]) => [
      `<tr><th colspan="3" style="padding-top:16px;color:var(--accent)">${esc(groupName)}</th></tr>`,
      ...names.map((n) => {
        const m = stylingMembers[n] ?? playMembers[n];
        return `<tr><td><code>${esc(n)}</code></td><td>${esc(m?.doc ?? '')}</td><td class="num"><code>${esc(ranges.options[n] ?? '')}</code></td></tr>`;
      }),
    ]).join('\n');

    const partRows = partMembers.map((m) =>
      `<tr><td><code>${esc(m.name)}</code></td><td>${esc(m.doc)}</td><td class="num"><code>${esc(ranges.parts[m.name] ?? '')}</code></td></tr>`
    ).join('\n');

    const bodyHtml = `${rHdr(
      path, 'customise', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Full Customisation Contract</p>
      <h1 class="hero-title">Customise Every OpenVFX Effect Without Editing Its Source</h1>
      <p class="lead">Every effect supports all ${Object.keys(stylingMembers).length} <code>Styling</code> options, ${partMembers.length} per-part options, live restyling via <code>handle.style()</code>, stacked named variants, custom pictures, colour stops, bouncing floors, clip masks, custom audio, sequences and compositions.</p>`,
    )}
<main data-page="reference">
  <section class="explain">
    <div class="lane">
      <h2>All Styling options</h2>
      <div class="scroll-x"><table><thead><tr><th>Option</th><th>What it does</th><th>Range</th></tr></thead><tbody>${stylingRows}</tbody></table></div>
    </div>
  </section>
  <section class="explain">
    <div class="lane">
      <h2>Per-part options (<code>parts: { [name]: PartStyle }</code>)</h2>
      <div class="scroll-x"><table><thead><tr><th>Part option</th><th>What it does</th><th>Range</th></tr></thead><tbody>${partRows}</tbody></table></div>
    </div>
  </section>
  <section class="explain">
    <div class="lane">
      <h2>Richer option types (<code>core/options.ts</code>)</h2>
      <div class="cols">${richTypes.map((rt) => `<div><h3><code>${esc(rt.name)}</code></h3><ul>${rt.fields.map((f) => `<li><code>${esc(f.sig)}</code>${f.doc ? ` — ${esc(f.doc)}` : ''}</li>`).join('')}</ul></div>`).join('')}</div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}`;

    const md = `# Customise Any OpenVFX Effect

Canonical URL: ${SITE}${path}

Every effect accepts all ${Object.keys(stylingMembers).length} \`Styling\` options (for one play, one event binding, or game-wide \`styles\`), ${partMembers.length} per-part \`PartStyle\` options, live \`handle.style(changes)\`, stacked variants (\`variant: ['huge', 'plasma']\`), \`fx.sequence(steps, shared)\` and \`fx.compose(steps, shared)\`.

## Styling Options

${OPTION_GROUPS.map(([g, names]) => `### ${g}\n` + names.map((n) => `- \`${n}\`${ranges.options[n] ? ` (${ranges.options[n]})` : ''}: ${(stylingMembers[n] ?? playMembers[n])?.doc ?? ''}`).join('\n')).join('\n\n')}

## Per-Part Options

${partMembers.map((m) => `- \`${m.name}\`${ranges.parts[m.name] ? ` (${ranges.parts[m.name]})` : ''}: ${m.doc}`).join('\n')}
`;

    addPage({
      canonicalPath: path,
      group: 'Reference',
      title: 'Customise Any Game Visual Effect — 46 Styling Options, Parts, Variants & Chains | OpenVFX',
      description: 'Complete reference for customising OpenVFX game effects: colours, gradients, art styles, blend modes, particle pictures, floors, clip masks, custom audio, live handle.style() and sequences.',
      keywords: ['customizable particle effects', 'recolor webgl vfx', 'particle color gradient stops', 'webgl multiply screen blend vfx', 'reduced motion game vfx'],
      jsonLd: [rCrumbLd(path, trail), { '@type': 'TechArticle', headline: 'Customise Any OpenVFX Effect', url: `${SITE}${path}` }],
      bodyHtml,
      md,
    });
  }

  // ================================================================ 12b. GAME GENRES DIRECTORY & GENRE PACK PAGES
  {
    const path = 'genres/';
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Game Genres', path }];
    const cardsHtml = GENRES.map((g) => {
      const list = allEffects.filter((e) => g.categories.includes(e.category));
      return `<a class="matrix-card" href="${rel}genres/${g.id}/"><strong>${esc(g.title)} (${list.length})</strong><span>${esc(g.about)}</span></a>`;
    }).join('\n');

    const bodyHtml = `${rHdr(
      path, 'genres', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Browse by Game Genre</p>
      <h1 class="hero-title">Game Visual Effects by Genre (${GENRES.length} Genres)</h1>
      <p class="lead">Pick your game genre for a curated pack of ready-made TypeScript visual effects, pre-styled for that genre's look, with live samples, tunings and one-command install.</p>`,
    )}
<main data-page="reference">
  <section class="explain">
    <div class="lane">
      <h2>All ${GENRES.length} game genres</h2>
      <div class="matrix-grid">${cardsHtml}</div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}`;

    const md = `# OpenVFX Game Visual Effects by Genre (${GENRES.length} Genres)

Canonical URL: ${SITE}${path}

${GENRES.map((g) => {
  const list = allEffects.filter((e) => g.categories.includes(e.category));
  return `- [${g.title}](${SITE}genres/${g.id}/index.md) (${list.length} effects, default ${g.defaultTheme}${g.defaultElement ? ` + ${g.defaultElement}` : ''}): ${g.about}`;
}).join('\n')}
`;

    addPage({
      canonicalPath: path,
      group: 'Directories',
      title: `Game Visual Effects by Genre — RPG, Shooter, Platformer, Roguelike, Sci-Fi & Pixel | OpenVFX`,
      description: `Browse ready-made TypeScript game VFX packs across ${GENRES.length} game genres: Action RPG, Arcade Shooter, Platformer, Roguelike, Fantasy, Sci-Fi, Casual Puzzle, Retro Pixel and Strategy.`,
      keywords: ['game vfx by genre', ...GENRES.flatMap((g) => g.keywords.slice(0, 2))],
      jsonLd: [
        rCrumbLd(path, trail),
        {
          '@type': ['CollectionPage', 'ItemList'],
          url: `${SITE}${path}`,
          name: 'OpenVFX Game Visual Effects by Genre',
          numberOfItems: GENRES.length,
          itemListElement: GENRES.map((g, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: g.title,
            url: `${SITE}genres/${g.id}/`,
          })),
        },
      ],
      bodyHtml,
      md,
    });
  }

  for (const genre of GENRES) {
    const list = allEffects.filter((e) => genre.categories.includes(e.category));
    if (list.length === 0) continue;
    const path = `genres/${genre.id}/`;
    const rel = relPrefix(path);
    const trail = [{ name: 'Home', path: '' }, { name: 'Game Genres', path: 'genres/' }, { name: genre.title, path }];
    const cli = `node vfx.mjs add ${list.map((e) => e.id).join(' ')} --to . --host canvas2d --theme ${genre.defaultTheme}${genre.defaultElement ? ' --elements' : ''} --events`;
    const genreEvents = list.flatMap((e) => e.bindings.map((b) => ({ event: b.event, effect: e })));
    const otherGenres = GENRES.filter((g) => g.id !== genre.id);

    const bodyHtml = `${rHdr(
      path, 'genres', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">Game Genre VFX Pack · ${list.length} Effects</p>
      <h1 class="hero-title">${esc(genre.title)} Visual Effects</h1>
      <p class="lead">${esc(genre.about)} Click any preview below to pop up all samples and tunings, or install the entire ${esc(genre.short)} pack in one command.</p>`,
    )}
${rBrd({ search: true, elements: true })}
<main data-page="collection" data-rel="${rel}" data-default-theme="${esc(genre.defaultTheme)}"${genre.defaultElement ? ` data-default-element="${esc(genre.defaultElement)}"` : ''}>
  <div class="lane wall" id="wall" aria-live="polite">
    <div class="wall-bar">
      <strong id="wall-status">Showing ${list.length} of ${list.length} ${esc(genre.short)} effects</strong>
      <span class="hint" style="margin-left:auto">Click any effect to pop up all samples &amp; tunings</span>
    </div>
    <div class="cards">
      ${list.map((r) => rCard(r, rel)).join('\n      ')}
    </div>
    <p class="empty" hidden>No effect matches that search.</p>
  </div>
  <section class="explain">
    <div class="lane">
      <h2>Install the complete ${esc(genre.title)} VFX pack</h2>
      <div class="code-bar"><span>One-command install (${list.length} effects · ${esc(genre.defaultTheme)} style)</span><button type="button" class="btn small" data-copy-target="g-cli">Copy CLI</button></div>
      <pre><code id="g-cli">${esc(cli)}</code></pre>
      ${genreEvents.length > 0 ? `<h3 style="margin-top:18px">Key game events for ${esc(genre.short)}</h3>
      <div class="chips">${genreEvents.slice(0, 18).map((ge) => `<span>${esc(ge.event)} → ${esc(ge.effect.id)}</span>`).join('')}</div>` : ''}
    </div>
  </section>
  <section class="explain">
    <div class="lane">
      <h2>Other game genres</h2>
      <p>${otherGenres.map((g) => `<a href="${rel}genres/${g.id}/">${esc(g.title)}</a>`).join(' · ')}</p>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}
${rDlg()}`;

    const md = `# ${genre.title} Visual Effects — OpenVFX Genre Pack

Canonical URL: ${SITE}${path}

> ${genre.about}

- Default style: \`${genre.defaultTheme}\`${genre.defaultElement ? ` · Default element: \`${genre.defaultElement}\`` : ''}
- Install full pack: \`${cli}\`

## Included Effects (${list.length})

${list.map((e) => `- [${e.title} (\`${e.id}\`)](${SITE}${effectUrlPath(e.id)}index.md) — ${e.use}`).join('\n')}
`;

    addPage({
      canonicalPath: path,
      group: 'Genres',
      title: `${genre.title} Visual Effects & Particle Shaders — TypeScript | OpenVFX`,
      description: `${genre.about} ${list.length} live TypeScript VFX with sound synth, camera feel and copy-paste setup for Canvas 2D, Three.js, Phaser and PixiJS.`,
      keywords: [...genre.keywords, `${genre.short.toLowerCase()} game vfx`, `${genre.short.toLowerCase()} particle effects`],
      jsonLd: [
        rCrumbLd(path, trail),
        {
          '@type': ['CollectionPage', 'ItemList'],
          url: `${SITE}${path}`,
          name: `${genre.title} Visual Effects`,
          numberOfItems: list.length,
          itemListElement: list.map((e, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: e.title,
            url: `${SITE}${effectUrlPath(e.id)}`,
          })),
        },
      ],
      bodyHtml,
      md,
    });
  }

  // ================================================================ 13. COMPLETE HTML SITE & EFFECT MAP (/map/)
  {
    const path = 'map/';
    const rel = relPrefix(path);
    const rootRel = relPrefix(lang.prefix + path);
    const trail = [{ name: ui.nav.home, path: '' }, { name: ui.nav.completeMap, path }];

    const groupNames = ['Core', 'Directories', 'Effects', 'Genres', 'Matrix', 'Categories', 'Styles', 'Elements', 'Engines', 'Reference', 'Style × Element Matrix', 'Engine × Style Matrix'];
    const sectionsHtml = groupNames.map((g) => {
      const list = langPages.filter((p) => p.group === g);
      if (list.length === 0) return '';
      return `<div><h3>${esc(g)} (${list.length})</h3><ul class="map-list">${list.map((p) => `<li><a href="${rel}${p.basePath}">${esc(p.title.replace(/ \| OpenVFX$/, ''))}</a> <a href="${rel}${p.basePath}index.md" style="font-size:11.5px;color:var(--faint)">.md</a></li>`).join('')}</ul></div>`;
    }).filter(Boolean).join('\n');

    const bodyHtml = `${rHdr(
      path, 'map', hasRegistry,
      `${renderBreadcrumbs(rel, trail)}
      <p class="hero-kicker">${esc(ui.nav.completeMap)}</p>
      <h1 class="hero-title">${esc(ui.sections.mapTitle)} (${langPages.length + 1})</h1>
      <p class="lead">Every single HTML page, interactive effect workbench, genre pack, matrix combination, category, style, element, engine guide and LLM Markdown mirror (<code>.md</code>) across all ${LANGUAGES.length} languages.</p>`,
    )}
<main data-page="reference">
  <section class="explain">
    <div class="lane">
      <h2>${esc(ui.nav.language)} (${LANGUAGES.length})</h2>
      <div class="chips">
        ${LANGUAGES.map((l) => `<a class="cell-btn" href="${rootRel}${l.prefix}" hreflang="${l.bcp47}">${esc(l.name)} (<code>${l.code}</code>)</a>`).join(' ')}
      </div>
    </div>
  </section>
  <section class="explain">
    <div class="lane">
      <h2>Machine-readable &amp; LLM entry points</h2>
      <div class="chips">
        ${hasRegistry ? `<a class="cell-btn" href="${rootRel}llms.txt">llms.txt</a>
        <a class="cell-btn" href="${rootRel}llms-full.txt">llms-full.txt</a>
        <a class="cell-btn" href="${rootRel}registry/index.json">registry/index.json</a>
        <a class="cell-btn" href="${rootRel}registry/coverage.json">registry/coverage.json</a>
        <a class="cell-btn" href="${rootRel}registry/runtime.json">registry/runtime.json</a>
        <a class="cell-btn" href="${rootRel}registry/vfx.mjs">registry/vfx.mjs</a>` : ''}
        <a class="cell-btn" href="${rootRel}sitemap.xml">sitemap.xml</a>
        <a class="cell-btn" href="${rootRel}robots.txt">robots.txt</a>
      </div>
    </div>
  </section>
  <section class="explain">
    <div class="lane">
      <h2>All pages &amp; Markdown mirrors (${lang.name})</h2>
      <div class="map-grid">${sectionsHtml}</div>
    </div>
  </section>
</main>
${rFtr(path, hasRegistry)}`;

    const md = `# ${ui.sections.mapTitle} (${lang.name})

Canonical URL: ${SITE}${lang.prefix}${path}

## Languages (${LANGUAGES.length})
${LANGUAGES.map((l) => `- [${l.name} (${l.bcp47})](${SITE}${l.prefix})`).join('\n')}

## LLM & Machine-Readable Endpoints
- ${SITE}llms.txt
- ${SITE}llms-full.txt
- ${SITE}registry/index.json
- ${SITE}registry/coverage.json
- ${SITE}registry/runtime.json
- ${SITE}sitemap.xml

${groupNames.map((g) => {
  const list = langPages.filter((p) => p.group === g);
  if (list.length === 0) return '';
  return `## ${g} (${list.length})\n` + list.map((p) => `- [${p.title.replace(/ \| OpenVFX$/, '')}](${SITE}${p.path}) ([Markdown](${SITE}${p.mdFile}))`).join('\n');
}).filter(Boolean).join('\n\n')}
`;

    addPage({
      canonicalPath: path,
      group: 'Core',
      title: `${ui.sections.mapTitle} — Every Effect, Genre, Matrix & LLM Mirror | OpenVFX`,
      description: `Complete human, search-engine and LLM directory of all ${langPages.length + 1} OpenVFX pages in ${lang.name} (${LANGUAGES.length} languages total).`,
      keywords: ['openvfx site map', 'all game vfx effects list', 'effect matrix index', 'openvfx llms markdown mirrors'],
      jsonLd: [rCrumbLd(path, trail), { '@type': 'CollectionPage', url: `${SITE}${lang.prefix}${path}`, name: ui.sections.mapTitle }],
      bodyHtml,
      md,
    });
  }
  } // end for (const lang of LANGUAGES)

  // ================================================================ 14. INTERNATIONAL SITEMAP.XML, ROBOTS.TXT, LLMS-FULL.TXT
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.map((p) => `  <url>
    <loc>${SITE}${p.path}</loc>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${p.basePath}"/>
${LANGUAGES.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.bcp47}" href="${SITE}${l.prefix}${p.basePath}"/>`).join('\n')}
  </url>`).join('\n')}
</urlset>
`;

  const robotsTxt = `User-agent: *
Allow: /
Disallow: /artifact.html

# AI & LLM search and coding agents are welcomed
User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: Claude-Web
Allow: /
User-agent: anthropic-ai
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: Applebot-Extended
Allow: /

Sitemap: ${SITE}sitemap.xml
# LLM guides:
# ${SITE}llms.txt
# ${SITE}llms-full.txt
`;

  const enPages = pages.filter((p) => p.langCode === 'en');
  const llmsFullTxt = `${llmsTxt.trim()}

---

# OpenVFX Complete Site Map, 10 Languages, Matrices & Per-Page Markdown Mirrors

Every HTML page on ${SITE} is published in ${LANGUAGES.length} languages (${LANGUAGES.map((l) => `${l.name} \`/${l.prefix}\``).join(', ')}) and includes a clean Markdown mirror at \`index.md\` (linked via \`<link rel="alternate" type="text/markdown">\`).

## Languages (${LANGUAGES.length})
${LANGUAGES.map((l) => `- ${l.name} (\`${l.bcp47}\`): ${SITE}${l.prefix} · Map: ${SITE}${l.prefix}map/index.md`).join('\n')}

## Core Pages & Matrices
${enPages.filter((p) => ['Core', 'Directories', 'Matrix', 'Reference'].includes(p.group)).map((p) => `- [${p.title.replace(/ \| OpenVFX$/, '')}](${SITE}${p.path}) · Markdown: ${SITE}${p.mdFile}`).join('\n')}

## Game Genre VFX Packs (${GENRES.length})
${enPages.filter((p) => p.group === 'Genres').map((p) => `- [${p.title.replace(/ \| OpenVFX$/, '')}](${SITE}${p.path}) · Markdown: ${SITE}${p.mdFile}`).join('\n')}

## Individual Effect Pages (${allEffects.length} × ${LANGUAGES.length} languages)
${allEffects.map((e) => `- \`${e.id}\` (${e.title}): ${SITE}${effectUrlPath(e.id)} · Markdown: ${SITE}${effectUrlPath(e.id)}index.md · JSON: ${SITE}registry/effects/${e.id}.json`).join('\n')}

## Style × Element Matrix (${themes.length * elements.length} pages)
${themes.flatMap((t) => elements.map((e) => {
  const look = resolveLook(t, e, 'dark');
  return `- ${t.title} × ${e.title}: ${SITE}matrix/${t.id}-${e.id}/index.md (primary ${rgbHex(look.rgb.primary)}, core ${rgbHex(look.rgb.core)}, lift ${e.lift})`;
})).join('\n')}

## Engine × Style Matrix (${matrixEngines.length * themes.length} pages)
${matrixEngines.flatMap((h) => themes.map((t) => `- ${hostDocs[h].label} × ${t.title}: ${SITE}matrix/${h}-${t.id}/index.md (\`--host ${h} --theme ${t.id}\`)`)).join('\n')}

## Engine & Host Guides (${hostIds.length + 1} pages)
${hostIds.map((h) => `- ${hostDocs[h].label}: ${SITE}engines/${h}/index.md`).join('\n')}
- Baked Sprite Sheets (Unity, Godot, 2D engines): ${SITE}engines/sprite-sheets/index.md
`;

  const ogSvg = buildOgSvg({
    effectCount: allEffects.length,
    themeCount: themes.length,
    elementCount: elements.length,
    hostCount: hostIds.length,
  });

  for (const page of redirects) pages.push(page);
  return { pages, sitemapXml, robotsTxt, llmsFullTxt, ogSvg, effectCount: allEffects.length };
}
