// Job type `names`: which unusual catalogue words are names that may never be served (brands, games, studios,
// franchises, named fictional characters). The words come from `tools/hygiene.mjs vocab`: written with a capital in
// the middle of a sentence and rarely in lower case.
//
// Every word is asked twice, in two different batches (pass a: by frequency; pass b: a fixed shuffle), so two
// judges see it independently. collect keeps a single flag in `pending` ({word: [job ids]}); a word enters `names`
// only when two different jobs flagged it. Planted control words (certainly not names) sit among the words; which
// ones is kept under the work folder (<state>/controls/names/<job>.json), never in the job.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { blockList, catalogue, vocabulary } from '../../hygiene.mjs';

export const UNIT = 400;
export const CONTROLS = ['Lantern', 'Copper', 'River', 'Thunder', 'Meadow', 'Harbor', 'Velvet', 'Granite', 'Ember', 'Willow'];
const PER_JOB = 2;

const h = (s) => createHash('sha256').update(s).digest('hex');
const controlsPath = (ctx, id) => (ctx.state ? join(ctx.state, 'controls', 'names', `${id}.json`) : null);
export function readControls(ctx, id) {
  const p = controlsPath(ctx, id);
  try { return p ? JSON.parse(readFileSync(p, 'utf8')).words ?? [] : []; } catch { return []; }
}

/** The two passes over the words: lists of batches. */
export function batches(words) {
  const size = UNIT - PER_JOB;
  const chunk = (list) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
  const shuffled = [...words].sort((a, b) => (h(`b|${a}`) < h(`b|${b}`) ? -1 : 1));
  return { a: chunk(words), b: chunk(shuffled) };
}

export default {
  type: 'names',
  tier: 'cheap',
  slot: false,

  plan(ctx) {
    const block = blockList(ctx.root);
    const blocked = new Set(block.names.map((n) => n.toLowerCase()));
    // The whole vocabulary, so batches (and job ids) stay the same from one plan to the next.
    const words = vocabulary(catalogue(ctx.root)).map((x) => x.w);
    const known = ctx.known('names');
    const jobs = [];
    for (const [pass, list] of Object.entries(batches(words))) {
      list.forEach((chunk, i) => {
        const id = `n${pass}-${h(chunk.join('\n')).slice(0, 12)}`;
        if (known.has(id) || chunk.every((w) => blocked.has(w.toLowerCase()))) return;
        const k = (i * 3 + (pass === 'b' ? 1 : 0)) % CONTROLS.length;
        const controls = ctx.state ? [CONTROLS[k], CONTROLS[(k + 5) % CONTROLS.length]] : [];
        const p = controlsPath(ctx, id);
        if (p && controls.length) { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, `${JSON.stringify({ words: controls })}\n`); }
        const all = [...chunk, ...controls].sort((x, y) => (x.toLowerCase() < y.toLowerCase() ? -1 : 1));
        jobs.push({ id, in: { words: all } });
      });
    }
    return jobs;
  },

  brief(job) {
    return [
      `Below are ${job.in.words.length} words from a catalogue of visual-effect ideas for games. Most are ordinary words or`,
      'invented names. List only the words that are real names an open library must not use:',
      '- a brand, company or product name;',
      '- a video game or game series, or a game studio or publisher;',
      '- a film, television, book or comic franchise;',
      '- a named fictional character from any of those.',
      'NOT blocked, leave them out: real places (cities, roads, seas, mountains), peoples and languages, myths, gods and',
      'folklore, historical figures and events, and generic technology or everyday words (wifi, laser, radar).',
      'Invented fantasy names that belong to no real work are not names here. When unsure, leave the word out.',
      '',
      'Write the output file as JSON: {"names": ["Word", ...]} using the words exactly as written below ([] if none).',
      '',
      'Words:',
      job.in.words.join(', '),
    ].join('\n');
  },

  accept(job, out, ctx) {
    const errors = [];
    if (!out || !Array.isArray(out.names)) return { ok: false, errors: ['the output needs "names": a list of words'] };
    const given = new Set(job.in.words);
    const unknown = out.names.filter((n) => !given.has(n));
    if (unknown.length) errors.push(`these are not words from the list: ${unknown.slice(0, 5).join(', ')}`);
    const controls = readControls(ctx, job.id);
    if (ctx.state && (!Array.isArray(controls) || new Set(controls).size !== PER_JOB || controls.some((w) => !CONTROLS.includes(w) || !given.has(w)))) {
      return { ok: false, errors: ['the name controls are missing or incomplete'] };
    }
    if (out.names.some((n) => controls.includes(n))) errors.push('an ordinary word was listed as a name: list only real brands, games, studios, franchises and characters');
    if (out.names.length > job.in.words.length / 4) errors.push('more than a quarter of the words are listed as names: list only real names');
    return { ok: errors.length === 0, errors, stats: { names: out.names.length } };
  },

  collect(job, out, ctx) {
    const block = blockList(ctx.root);
    const names = new Set(block.names);
    const pending = { ...(block.pending ?? {}) };
    for (const n of out.names) {
      if (names.has(n)) continue;
      const by = new Set([...(pending[n] ?? []), job.id]);
      if (by.size >= 2) { names.add(n); delete pending[n]; } else pending[n] = [...by];
    }
    const sortedPending = Object.fromEntries(Object.entries(pending).sort(([a], [b]) => a.localeCompare(b)));
    return [{ path: 'keywords/block.json', json: { v: 1, names: [...names].sort((a, b) => a.localeCompare(b)), pending: sortedPending } }];
  },
};
