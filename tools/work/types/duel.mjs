import { randomUUID } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { accepted, folder, hash, manifest, sheet, tournaments } from '../hero-state.mjs';
import { readJson } from '../state.mjs';

// Keep the randomized key in the coordinator's manifest, never in the judge's input.
export function makeBatch(ctx, pairs) {
  const id = randomUUID();
  const dir = join(folder(ctx), 'blind', id);
  mkdirSync(dir, { recursive: true });
  const seed = randomUUID();
  const key = pairs.map((pair, i) => {
    // Canonical order makes the draw replayable from the batch alone.
    const sorted = [...pair].sort();
    return parseInt(hash(`${seed}:${i}`)[0], 16) & 1 ? sorted.reverse() : sorted;
  });
  const views = key.map((pair, i) => pair.map((candidate, j) => {
    const path = join(dir, `${i + 1}-${j ? 'right' : 'left'}.look.jpg`);
    copyFileSync(sheet(ctx, candidate), path);
    return path;
  }));
  return { id, seed, key, views };
}

function authors(ctx, batch) {
  return [...new Set(batch.key.flat().map(id => accepted(ctx, 'hero', id).agent))];
}

export default {
  type: 'duel', tier: 'strong', slot: false, parked: true, blind: true,
  plan(ctx) {
    return tournaments(ctx).flatMap(cup => cup.rounds.flatMap((round, r) => round.batches.map(batch => ({
      id: batch.id, avoid: authors(ctx, batch), in: { effect: cup.effect, round: r + 1, views: batch.views },
    }))));
  },
  brief({ in: { effect, views } }) {
    return [
      `Judge ${effect} against docs/QUALITY.md. Compare each pair side by side at matching times and themes.`,
      'Read only that standard and these pictures. Do not inspect source, jobs, results or authors.',
      ...views.flatMap(([l, r], i) => [`${i + 1} left: ${l}`, `${i + 1} right: ${r}`]),
      'Write a JSON array in that order, one item per pair. Pick left or right even when close.',
      'confidence is a number from 0 (guess) to 1 (certain); reason is one sentence citing visible evidence.',
      'Example item: {"pick":"right","confidence":0.8,"reason":"The rim breaks up first so the contact point stays clear."}',
    ].join('\n');
  },
  accept(job, out, ctx) {
    const { effect, round, views } = job.in;
    const field = readJson(manifest(ctx, effect)).rounds[round - 1];
    const batch = field.batches.find(b => b.id === job.id);
    const errors = [];
    if (!batch || !Array.isArray(out) || !out.length || out.length !== batch.key.length) return { ok: false, errors: ['Expected one answer per pair'] };
    if (!ctx.agent || authors(ctx, batch).some(a => a.toLowerCase() === ctx.agent.toLowerCase())) errors.push('Authors cannot judge');
    for (const [i, pair] of batch.key.entries()) {
      if (pair[0] === pair[1] || pair.some((id, j) => !field.ids.includes(id) ||
          hash(readFileSync(views[i][j])) !== accepted(ctx, 'hero', id).stats.sheet)) errors.push(`Pair ${i + 1}: invalid or changed sheet`);
      const { pick, confidence, reason } = out[i] ?? {};
      if (!['left', 'right'].includes(pick) || !Number.isFinite(confidence) || confidence < 0 || confidence > 1 ||
          typeof reason !== 'string' || reason.trim().length < 12 || reason.length > 300 || /[\r\n]|[.!?]\s+\S/.test(reason) || !/[.!?]$/.test(reason.trim())) {
        errors.push(`Pair ${i + 1}: pick left/right, confidence 0..1 and one sentence of evidence required`);
      }
    }
    return { ok: !errors.length, errors };
  },
  collect() { return []; },
};
