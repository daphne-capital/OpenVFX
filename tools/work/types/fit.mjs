// Optional second opinion on deliberately prepared grids, never an approval. The judge cannot submit paths or metrics.
import { existsSync } from 'node:fs';
import { adjudicate, critic, fingerprint, fitFile, problem, sheetOf, validFit } from '../../lib/fit.mjs';

export default {
  type: 'fit', tier: 'standard', slot: false,
  example: true, // The planner's explicit-only switch: no jobs without --types fit.

  plan(ctx) {
    if (!ctx.work) return [];
    const known = ctx.known('fit');
    const jobs = [];
    for (const { id: effect } of ctx.effects()) {
      const r = ctx.readJson(fitFile(effect));
      if (r?.by !== 'measure' || problem(r, effect, ctx.root)) continue;
      const key = fingerprint(r);
      const id = `fit-${effect}-${key}`;
      const look = sheetOf(ctx.work, r);
      if (known.has(id) || !existsSync(look)) continue;
      const rec = ctx.readJson(`registry/effects/${effect}.json`);
      const priority = r.fit.look || Object.values(r.fit).some((pair) => Object.values(pair).includes('c')) ? 1 : 0;
      jobs.push({ id, priority, in: { effect, key, look, use: rec?.use, roles: !!r.fit.look, screenOnly: !r.fit.view } });
    }
    return jobs;
  },

  brief({ in: input }) {
    const fit = { backdrop: { dark: '?', light: '?' } };
    if (!input.screenOnly) Object.assign(fit, { view: { side: '?', top: '?' }, size: { tiny: '?', huge: '?' }, speed: { slow: '?', fast: '?' } });
    if (input.roles) fit.look = { game: '?', real: '?' };
    return [
      `Judge the context fit of ${input.effect}. ${input.use ?? ''}`,
      `Open only this contact sheet: ${input.look}`,
      'Each row is one play, six moments across the duration printed in seconds. Do not render or edit records.',
      'Check contrast on dark and light.',
      ...(input.screenOnly ? [] : ['Compare with dark: check drift or collapse from side and top, readability at 24 px,',
        'clipping and detail in the scaled-down 600 px row, and pacing at 0.5x and 2x.']),
      input.roles ? 'For game use the dark row; for real, judge what remains without cues and ornaments, not just brightness.' : 'No roles: do not grade look.',
      'Replace every ? with y (works as shown), c (would work with options such as scale or intensity) or n (does not work).',
      'This grades contexts only, not approval. Write the output file as JSON, using your own critic name:',
      JSON.stringify({ by: 'critic:<name>', fit }),
    ].join('\n');
  },

  accept(job, out) {
    const errors = [];
    if (!critic(out?.by)) errors.push('expected by: critic:<name>');
    if (!validFit(out?.fit, job.in.roles, job.in.screenOnly)) errors.push('grade exactly the requested contexts y, c or n');
    if (Object.keys(out ?? {}).some((k) => k !== 'by' && k !== 'fit')) errors.push('only by and fit may be supplied');
    return { ok: !errors.length, errors };
  },

  collect(job, out, ctx) {
    const path = fitFile(job.in.effect);
    const current = ctx.readJson(path);
    if (current?.id !== job.in.effect) return [];
    const json = adjudicate(current, job.in.key, out, ctx.root);
    return json ? [{ path, json }] : [];
  },
};
