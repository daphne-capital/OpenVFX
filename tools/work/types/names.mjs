// Job type `names`: which of 400 unusual catalogue words are names that may never be served (brands, games,
// studios, franchises, named characters). The words come from `tools/hygiene.mjs vocab`: written with a capital in
// the middle of a sentence and rarely in lower case. The answer is the list of names only.
// collect adds the names to keywords/block.json and every asked word to its `checked` list, so no word is asked twice.
import { blockList, catalogue, vocabulary } from '../../hygiene.mjs';
import { createHash } from 'node:crypto';

export const UNIT = 400;
// Planted words that are certainly not names: an answer that lists one is refused.
export const CONTROLS = ['Lantern', 'Copper', 'River', 'Thunder', 'Meadow', 'Harbor', 'Velvet', 'Granite'];

export default {
  type: 'names',
  tier: 'cheap',
  slot: false,

  plan(ctx) {
    const block = blockList(ctx.root);
    const decided = new Set([...block.names, ...(block.checked ?? [])].map((n) => n.toLowerCase()));
    const words = vocabulary(catalogue(ctx.root), { decided }).map((x) => x.w);
    const known = ctx.known('names');
    const jobs = [];
    for (let i = 0; i < words.length; i += UNIT - 2) {
      const chunk = words.slice(i, i + UNIT - 2);
      const id = `n-${createHash('sha256').update(chunk.join('\n')).digest('hex').slice(0, 12)}`;
      if (known.has(id)) continue;
      const k = (i / (UNIT - 2)) % CONTROLS.length;
      const controls = [CONTROLS[k], CONTROLS[(k + 3) % CONTROLS.length]];
      const all = [...chunk, ...controls].sort((a, b) => (a.toLowerCase() < b.toLowerCase() ? -1 : 1));
      jobs.push({ id, in: { words: all, controls } });
    }
    return jobs;
  },

  brief(job) {
    return [
      `Below are ${job.in.words.length} words from a catalogue of visual-effect ideas for games. Most are ordinary words or`,
      'invented place and creature names. List only the ones that are real names that must not appear in an open',
      'library: a brand or company, a game or game series, a game studio, a film, book or comic franchise, or a named',
      'character from any of those. Invented fantasy names that belong to no real work are not names here.',
      'When unsure, leave the word out.',
      '',
      'Write the output file as JSON: {"names": ["Word", ...]} using the words exactly as written below ([] if none).',
      '',
      'Words:',
      job.in.words.join(', '),
    ].join('\n');
  },

  accept(job, out) {
    const errors = [];
    if (!out || !Array.isArray(out.names)) return { ok: false, errors: ['the output needs "names": a list of words'] };
    const given = new Set(job.in.words);
    const unknown = out.names.filter((n) => !given.has(n));
    if (unknown.length) errors.push(`these are not words from the list: ${unknown.slice(0, 5).join(', ')}`);
    if (out.names.some((n) => job.in.controls.includes(n))) errors.push('a control word was answered wrongly');
    if (out.names.length > job.in.words.length / 2) errors.push('more than half the words are listed as names: list only real names');
    return { ok: errors.length === 0, errors, stats: { names: out.names.length } };
  },

  collect(job, out, ctx) {
    const block = blockList(ctx.root);
    const names = [...new Set([...block.names, ...out.names])].sort((a, b) => a.localeCompare(b));
    const asked = job.in.words.filter((w) => !job.in.controls.includes(w)).map((w) => w.toLowerCase());
    const checked = [...new Set([...(block.checked ?? []), ...asked])].sort();
    return [{ path: 'keywords/block.json', json: { ...block, v: 1, names, checked } }];
  },
};
