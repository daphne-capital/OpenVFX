#!/usr/bin/env node
// What a judge sees of a link.
//   node tools/links.mjs cards <file> [--k <keyword ref>]     the text card of each link (keyword, effect, settings)
//   node tools/links.mjs sheets <file> [--theme neon] [--software]
//        a small strip of each link as played (4 moments, one theme, a JPEG under 60 KB) under .preview/links/,
//        many links per browser launch. Prints one path per link, in order.
// <file> is a link file ({links: [...]}), a judging job (its "in".links), or a JSON array of links.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/effects.mjs';
import { linkKey, parseRef, playable, sha256 } from './lib/links.mjs';
import { loadKinds, loadTags, readRegistry } from './lib/links-bridge.mjs';

const readJson = (p) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; } };
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

/** Words a person would use for a keyword ref, for a card. `cache` keeps domain files and lists between calls. */
export async function keywordText(k, { root = ROOT, cache = new Map() } = {}) {
  const r = parseRef(k);
  if (!r) return k;
  const once = async (key, make) => { if (!cache.has(key)) cache.set(key, await make()); return cache.get(key); };
  if (r.domain) {
    const d = await once(`d:${r.domain}`, () => readJson(join(root, 'catalog', 'domains', `${r.domain}.json`)));
    for (const f of d?.families ?? []) {
      if (r.type === 'fam' && f.id === r.id) return `${f.title}: ${f.summary ?? ''} (${d.title})`;
      const idea = r.type === 'idea' && (f.ideas ?? []).find((i) => i.id === r.id);
      if (idea) return `${idea.title}: ${idea.cue} [${idea.timing}, ${idea.scale}]`;
    }
    return k;
  }
  const m = r.member;
  if (r.set === 'cat') return `"${m}" effects: what a game means by a ${m} effect`;
  if (r.set === 'theme') return `any effect drawn in the ${m} art style`;
  if (r.set === 'cell') { const [c, t] = m.split('/'); return `a ${c} effect drawn in the ${t} art style`; }
  if (r.set === 'head') {
    const head = await once('head', () => { const h = readJson(join(root, 'keywords', 'head.json')); return Array.isArray(h) ? h : h?.terms ?? []; });
    const t = head.find((x) => x.k === m);
    return t?.also?.length ? `${m} (also: ${t.also.join(', ')})` : m;
  }
  if (r.set === 'kind') {
    const kinds = await once('kinds', () => loadKinds(root));
    const kd = kinds.find((x) => x.id === m);
    return kd ? `${kd.title}: ${kd.about.split(':').slice(1).join(':').trim() || kd.about}` : m;
  }
  if (r.set === 'element') return `an effect recoloured and reshaped as the ${m} element`;
  if (r.set === 'event') {
    const { EVENTS } = await once('events', () => import(new URL('../events/vocabulary.ts', import.meta.url)));
    const e = EVENTS.find((x) => x.name === m);
    return e ? `game event ${m}: ${e.about}` : m;
  }
  if (r.set === 'genre') {
    const { GENRES } = await once('genres', () => import(new URL('../site/genres.ts', import.meta.url)).catch(() => ({ GENRES: [] })));
    const g = GENRES.find((x) => x.id === m);
    return g ? `${g.title}: ${g.about}` : m;
  }
  return k;
}

/** One effect on one line: title, timing, use, parameters, variants and its object parts. */
export function effectCard(rec, tag) {
  if (!rec) return '(no such effect)';
  const params = Object.entries(rec.params ?? {}).map(([n, p]) => `${n} ${p.min}..${p.max}`).join(', ');
  const variants = (rec.variants ?? []).map((v) => v.name).join(', ');
  const objects = tag?.objects?.length ? ` OBJECT PARTS (hidden by "objects": false) ${tag.objects.join(', ')}` : '';
  return `${rec.id}: ${rec.title} [${rec.timing}${rec.timing === 'once' ? `, ${rec.duration} s` : ''}] ${clip(rec.use, 220)} PARAMS ${params || 'none'} VARIANTS ${variants || 'none'}${objects}`;
}

/** Cards for a list of links: { keywords: [{i, k, text}], effects: {id: card}, links: [{i, k, e, o}] }. */
export async function cardsOf(links, { root = ROOT, reg, tagOf, cache = new Map() } = {}) {
  reg ??= readRegistry(root);
  const byId = reg.byId ?? new Map(reg.effects.map((e) => [e.id, e]));
  tagOf ??= loadTags(root, reg);
  const effects = {};
  const out = [];
  for (const [i, l] of links.entries()) {
    for (const id of [l.e].flat()) effects[id] ??= effectCard(byId.get(id), tagOf(id));
    out.push({ i: l.i ?? i + 1, k: l.k, text: await keywordText(l.k, { root, cache }), e: l.e, o: l.o ?? {}, shown: shownOf(l) });
  }
  return { links: out, effects };
}

/** The backdrop every strip is drawn over. */
export const BACKDROP = 'dark';
/** What a strip of the link shows it in: "neon theme on dark backdrop" (pairs: each row's theme, joined). */
export function shownOf(link, theme = 'neon') {
  const os = Array.isArray(link.e) ? link.o ?? [] : [link.o ?? {}];
  const themes = [...new Set(os.map((o) => (typeof o?.theme === 'string' ? o.theme : theme)))];
  return `${themes.join('+')} theme on ${BACKDROP} backdrop`;
}

/** Where the strip of a link goes. */
export const sheetOf = (link, root = ROOT) => join(root, '.preview', 'links', `${sha256(linkKey(link)).slice(0, 16)}.look.jpg`);

/** Render the strips of many links with one browser. Returns [{ link, out, bytes }]. */
export async function sheets(links, { root = ROOT, theme = 'neon', software = false } = {}) {
  const { renderStrips } = await import('./render.mjs');
  const reg = readRegistry(root);
  const tagOf = loadTags(root, reg);
  const items = links.map((l) => {
    const ids = [l.e].flat();
    const os = Array.isArray(l.e) ? l.o : [l.o];
    return {
      out: sheetOf(l, root),
      rows: ids.map((id, n) => {
        const style = playable(os[n] ?? {}, tagOf(id)?.objects ?? []);
        return { effect: id, style, theme: style.theme ?? theme, bg: BACKDROP, label: `${id}${style.variant ? ` (${[style.variant].flat().join('+')})` : ''}` };
      }),
    };
  });
  const done = await renderStrips(items, { software });
  return done.map((d, i) => ({ link: links[i], shown: shownOf(links[i], theme), ...d }));
}

/** Links from a link file, a job file or an array. */
export function linksIn(file) {
  const j = readJson(file);
  if (!j) throw new Error(`cannot read ${file}`);
  return Array.isArray(j) ? j : j.in?.links ?? j.links ?? [];
}

if (import.meta.filename === process.argv[1]) {
  const argv = process.argv.slice(2);
  const flag = (n) => { const i = argv.indexOf(`--${n}`); return i === -1 ? undefined : argv[i + 1]; };
  const [cmd, file] = argv;
  if (!['cards', 'sheets'].includes(cmd) || !file) {
    console.error('usage: node tools/links.mjs cards|sheets <links or job file> [--k ref] [--theme neon] [--software]');
    process.exit(2);
  }
  let links = linksIn(file);
  if (flag('k')) links = links.filter((l) => l.k === flag('k'));
  if (cmd === 'cards') {
    const c = await cardsOf(links);
    for (const l of c.links) console.log(`#${l.i} ${l.k}\n  KEYWORD ${l.text}\n  EFFECT ${[l.e].flat().join(' + ')}  SETTINGS ${JSON.stringify(l.o)}  STRIP ${l.shown}`);
    console.log('CARDS');
    for (const [id, card] of Object.entries(c.effects)) console.log(`  ${card}`);
  } else {
    const t0 = performance.now();
    const done = await sheets(links, { theme: flag('theme') ?? 'neon', software: argv.includes('--software') });
    for (const d of done) console.log(`#${d.link.i ?? ''} ${d.out} (${d.shown}, ${Math.round(d.bytes / 1024)} KB)${d.warnings.length ? ` warning ${d.warnings.join(' | ')}` : ''}`);
    console.log(`${done.length} strip(s) in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  }
}
