// Job type `screen`: a quick look at one effect's matrix sheet. A score, never an approval.
//
// Input: the effect's card and the path of its matrix sheet's small copy (.look.jpg). The sheets are rendered
// beforehand, in batches, so the judge never launches a browser:
//   node tools/work/types/screen.mjs prepare [--limit n] [--work <dir>]
// renders, one effect after another, the matrix sheet of every effect that has no current sheet yet, into
// <work>/screen/sheets/<id>.<file hash>.png (and its .look.jpg). `plan` makes a job for each effect whose sheet for
// its current file is there and whose tags record has no screen for that file yet.
// Output: { g: 'y'|'c'|'n', themes: { neon, toon, pixel: 'y'|'c'|'n' }, seen: [short defects], by: 'look:<model>' }.
// collect merges `themes` and `screen: { g, by, at, seen, src }` into registry/tags/<id>.json, leaving its other
// fields as they are (a missing record is started with id and src).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const GRADES = ['y', 'c', 'n'];
const THEMES = ['neon', 'toon', 'pixel'];

export const fileHash = (root, file) => createHash('sha256').update(readFileSync(join(root, file))).digest('hex');
export const sheetDir = (work) => join(work, 'screen', 'sheets');
export const sheetOf = (work, id, hash) => join(sheetDir(work), `${id}.${hash.slice(0, 12)}.png`);
export const lookOf = (png) => png.replace(/\.png$/, '.look.jpg');

/** A short card from the registry record: what the judge needs to know about the effect. */
export function card(rec) {
  if (!rec) return null;
  return {
    id: rec.id, title: rec.title, category: rec.category, use: rec.use, timing: rec.timing, duration: rec.duration,
    elemental: !!rec.elemental,
    parts: (rec.parts ?? []).map((p) => (typeof p === 'string' ? p : p.name)),
    params: Array.isArray(rec.params) ? rec.params.map((p) => p.name ?? p.id) : Object.keys(rec.params ?? {}),
    variants: (rec.variants ?? []).map((v) => (typeof v === 'string' ? v : v.name ?? v.id)),
  };
}

const screened = (tags, hash) => tags?.screen?.src === hash;

/** Render the missing sheets (the prepare step). Returns { rendered, failed }. */
export function prepare(ctx, { limit = Infinity, log = console.log } = {}) {
  if (!ctx.work) throw new Error('prepare needs a work folder (--work, OPENVFX_WORK or git config openvfx.work)');
  mkdirSync(sheetDir(ctx.work), { recursive: true });
  let rendered = 0, failed = 0;
  for (const e of ctx.effects()) {
    if (rendered + failed >= limit) break;
    const hash = fileHash(ctx.root, e.file);
    const png = sheetOf(ctx.work, e.id, hash);
    if (existsSync(lookOf(png)) || screened(ctx.tags(e.id), hash)) continue;
    try {
      execFileSync(process.execPath, [join(ctx.root, 'tools', 'render.mjs'), e.id, '--matrix', '--out', png], { cwd: ctx.root, stdio: ['ignore', 'ignore', 'pipe'] });
      rendered += 1;
    } catch (error) {
      failed += 1;
      log(`${e.id}: render failed: ${String(error.stderr || error.message).trim().split('\n')[0]}`);
    }
  }
  return { rendered, failed };
}

export default {
  type: 'screen',
  tier: 'standard',
  slot: false,

  plan(ctx) {
    if (!ctx.work) return [];
    const known = ctx.known('screen');
    const records = new Map((ctx.registry()?.effects ?? []).map((r) => [r.id, r]));
    const jobs = [];
    for (const e of ctx.effects()) {
      const hash = fileHash(ctx.root, e.file);
      const look = lookOf(sheetOf(ctx.work, e.id, hash));
      const id = `s-${e.id}-${hash.slice(0, 8)}`;
      if (known.has(id) || !existsSync(look) || screened(ctx.tags(e.id), hash)) continue;
      jobs.push({ id, in: { effect: e.id, src: hash, look, card: card(records.get(e.id)) ?? { id: e.id } } });
    }
    return jobs;
  },

  brief(job) {
    const c = job.in.card ?? {};
    return [
      `Screen one effect from its picture: ${c.id}${c.title ? ` ("${c.title}")` : ''}. This is a quick score, never an approval:`,
      'it does not replace a review, and it approves nothing.',
      '',
      `Open the picture: ${job.in.look}`,
      'It is a contact sheet: rows are the three art styles (neon, toon, pixel) and elements over a light background,',
      'columns are moments of the effect from start to end.',
      '',
      `What the effect is for: ${c.use ?? '(no description)'} (category ${c.category ?? '?'}, ${c.timing ?? '?'}, ${c.duration ?? '?'} s).`,
      c.parts?.length ? `Its named parts: ${c.parts.join(', ')}.` : '',
      '',
      'Answer three things.',
      '1. g: would a strict reviewer approve it as it stands? y = yes, c = close (small fixes), n = no.',
      '2. themes: does it read well in each style? neon, toon, pixel, each y, c or n.',
      '3. seen: the defects you can see, each a few words (for example "flat blob in toon", "ring clipped at edge",',
      '   "nothing visible after mid-life", "colours fight in pixel"). An empty list when you see none.',
      '',
      'Judge only what the picture shows. Do not open other files, render, or run the effect.',
      '',
      'Write the output file as JSON:',
      '{"g": "y|c|n", "themes": {"neon": "y|c|n", "toon": "y|c|n", "pixel": "y|c|n"}, "seen": ["…"], "by": "look:<your model>"}',
    ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
  },

  accept(job, out) {
    const errors = [];
    if (!out || typeof out !== 'object') return { ok: false, errors: ['the output must be a JSON object'] };
    if (!GRADES.includes(out.g)) errors.push('"g" must be "y", "c" or "n"');
    const themes = out.themes;
    if (!themes || typeof themes !== 'object') errors.push('"themes" must be an object with neon, toon and pixel');
    else {
      for (const t of THEMES) if (!GRADES.includes(themes[t])) errors.push(`"themes.${t}" must be "y", "c" or "n"`);
      for (const k of Object.keys(themes)) if (!THEMES.includes(k)) errors.push(`"themes" has an unknown style "${k}"`);
    }
    if (!Array.isArray(out.seen) || out.seen.some((s) => typeof s !== 'string' || !s.trim() || s.length > 120)) errors.push('"seen" must be a list of short texts (at most 120 characters each)');
    else if (out.seen.length > 12) errors.push('"seen" lists at most 12 defects');
    if (typeof out.by !== 'string' || !/^look:[\w.-]+$/.test(out.by)) errors.push('"by" must be "look:<model>"');
    if (out.g === 'y' && themes && THEMES.some((t) => themes[t] === 'n')) errors.push('"g" is y but a style reads badly (n): a strict reviewer would not approve that');
    if (out.g === 'y' && Array.isArray(out.seen) && out.seen.length > 3) errors.push('"g" is y but more than three defects are listed');
    return { ok: errors.length === 0, errors, stats: { g: out.g } };
  },

  collect(job, out, ctx) {
    const id = job.in.effect;
    const file = `effects/${id.replace('.', '/')}.ts`;
    // Keep the old submission in the queue history. Its next sheet and job will use the
    // changed file's hash. A quick look never overwrites a critic's current theme grades.
    if (!existsSync(join(ctx.root, file)) || fileHash(ctx.root, file) !== job.in.src) return [];
    const tags = ctx.tags(id) ?? { v: 1, id, src: { [file]: job.in.src } };
    if (screened(tags, job.in.src)) return [];
    const critic = tags.src?.[file] === job.in.src && tags.themesBy?.startsWith('critic:');
    const merged = {
      ...tags,
      ...(critic ? {} : { themes: { ...out.themes }, themesBy: out.by }),
      screen: { g: out.g, by: out.by, at: new Date().toISOString(), seen: out.seen, src: job.in.src },
    };
    return [{ path: `registry/tags/${id}.json`, json: merged }];
  },
};

// The prepare step, run by a coordinator: node tools/work/types/screen.mjs prepare [--limit n] [--work dir]
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const flag = (n) => { const i = argv.indexOf(n); return i === -1 ? undefined : argv[i + 1]; };
  if (argv[0] !== 'prepare') { console.error('usage: node tools/work/types/screen.mjs prepare [--limit n] [--work dir]'); process.exitCode = 2; }
  else {
    const { makeContext } = await import('../context.mjs');
    const r = prepare(makeContext({ work: flag('--work') }), { limit: flag('--limit') ? Number(flag('--limit')) : Infinity });
    console.log(`${r.rendered} sheets rendered, ${r.failed} failed`);
    process.exitCode = r.failed ? 1 : 0;
  }
}
