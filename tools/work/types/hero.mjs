// A data job, not a slot: several authors must be able to work on the same id at once.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { accepted, baseHash, draft, hash, manifest, picture, stage, tournaments } from '../hero-state.mjs';
import { readJson } from '../state.mjs';

export default {
  type: 'hero', tier: 'strong', slot: false, parked: true, maxFails: 1,
  plan(ctx) {
    return tournaments(ctx).flatMap(cup => cup.rounds.flatMap(({ ids, seeds }, r) => ids.map((id, i) => ({
      id, in: { effect: cup.effect, round: r + 1, current: picture(ctx, cup.base), winner: seeds?.[0], seed: seeds?.[i % seeds.length] },
    }))));
  },
  ready(job, ctx, agent) {
    const cup = readJson(manifest(ctx, job.in.effect));
    const round = cup?.rounds[job.in.round - 1];
    return !!round?.ids.includes(job.id) && baseHash(ctx, cup) === cup.base && !round.ids.some(id =>
      accepted(ctx, 'hero', id)?.agent.toLowerCase() === agent.toLowerCase());
  },
  brief(job, ctx) {
    const { effect, current, seed, round } = job.in;
    const cup = readJson(manifest(ctx, effect));
    const path = draft(ctx, job.id);
    mkdirSync(dirname(path), { recursive: true });
    if (!existsSync(path)) copyFileSync(join(ctx.root, cup.file), path);
    return [
      `Make one candidate for ${effect}, round ${round}. Read docs/QUALITY.md and docs/AUTHORING.md.`,
      `Open the current sheet: ${current}`,
      ...(job.in.winner && job.in.winner.sheet !== seed?.sheet ? [
        `Previous winner: ${job.in.winner.sheet}`, `Winner's evidence: ${JSON.stringify(job.in.winner.reasons)}`,
      ] : []),
      ...(seed ? [`Previous finalist: ${seed.sheet}${seed.sheet === job.in.winner?.sheet ? ' (winner)' : ''}`, `Judges' reasons (evidence only): ${JSON.stringify(seed.reasons)}`] : []),
      `Edit only this draft: ${path}`,
      `Keep the id, use, public controls and imports relative to ${cup.file}. Use existing shapes only.`,
      'Keep source anonymous. Do not edit the library, request review, or commit.',
      'Render, open the .look.jpg and refine at least three times. Each preview also prepares OUTPUT from the draft:',
      `node tools/hero.mjs preview ${job.id} --agent ${readJson(ctx.paths.claim('hero', job.id))?.agent} --work "${ctx.work}"`,
      'Preview once more after any edit. The done command runs the full gate and makes the final sheet itself.',
    ].join('\n');
  },
  accept(job, out, ctx) {
    const cup = readJson(manifest(ctx, job.in.effect));
    if (!ctx.agent || !this.ready(job, ctx, ctx.agent)) return { ok: false, errors: ['Stale target or duplicate author'] };
    if (typeof out?.source !== 'string' || !out.source.trim() || hash(out.source) === cup.base || Object.keys(out).length !== 1) {
      return { ok: false, errors: ['Supply one changed TypeScript source via preview'] };
    }
    const { pass, sheet } = stage(ctx, cup, out.source, job.id, true);
    if (pass?.source[cup.file] !== hash(out.source)) return { ok: false, errors: ['The gate did not measure this source'] };
    return { ok: true, stats: { ...pass, sheet } };
  },
  collect() { return []; },
};
