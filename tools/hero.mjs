#!/usr/bin/env node
// Coordinator: open <effect> --candidates N [--round 2], status [effect], pairs <effect>,
// rank <effect>, promote <effect> <candidate> [--yes]. Author: preview <candidate> --agent <name>.
// Every command accepts --work <dir>. See docs/PIPELINE.md, Hero effects.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { choosePairs, forecast, rate } from './lib/hero-rating.mjs';
import { GATE_VERSION } from './lib/records.mjs';
import { makeContext } from './work/context.mjs';
import { plan } from './work/commands.mjs';
import { accepted, baseHash, draft, hash, manifest, picture, sheet, stage, tournaments } from './work/hero-state.mjs';
import { ID, LEASE_MINUTES, jobLock, readJson, removeFile, takeLock, writeJsonAtomic } from './work/state.mjs';
import { makeBatch } from './work/types/duel.mjs';

function results(ctx, round) {
  const ids = round.ids.filter(id => accepted(ctx, 'hero', id));
  const waiting = round.ids.filter(id => !ids.includes(id) && !existsSync(ctx.paths.failed('hero', id)));
  const votes = [];
  const pendingBatches = [];
  for (const batch of round.batches) {
    const record = accepted(ctx, 'duel', batch.id);
    if (!record) {
      if (!existsSync(ctx.paths.failed('duel', batch.id))) pendingBatches.push(batch);
      continue;
    }
    record.output.forEach(({ pick, confidence, reason }, i) => {
      const [left, right] = batch.key[i];
      votes.push({ winner: pick === 'left' ? left : right, loser: pick === 'left' ? right : left, confidence, reason });
    });
  }
  const pending = pendingBatches.reduce((n, batch) => n + batch.key.length, 0);
  return { ids, waiting, votes, pending, pendingBatches };
}

function ranking(ctx, cup) {
  const { ids, votes } = results(ctx, cup.rounds.at(-1));
  const { rows, margin, settled } = rate(ids, votes);
  console.log(`${cup.effect} round ${cup.rounds.length}: ${votes.length} duels; rating ± standard error, games, sheet`);
  for (const row of rows) console.log(`${row.id} ${row.score.toFixed(3)} ± ${row.sd.toFixed(3)}  ${row.games}  ${sheet(ctx, row.id)}`);
  if (ids.length < 2) return console.log('Need at least two passing candidates.');
  const more = forecast(ids, votes);
  console.log(`${settled ? 'Settled' : 'Unsettled'}: weakest lead ${margin.toFixed(2)} standard errors (goal 1.645). ` +
    `${Number.isFinite(more) ? more : '>200'} more duels if the leader keeps winning at confidence 0.8.`);
}

function finalists(ctx, round, count) {
  const { ids, votes, waiting, pending } = results(ctx, round);
  if (waiting.length || pending || ids.length < 2 || !ids.every(id => votes.some(v => v.winner === id || v.loser === id))) {
    throw new Error('Finish round one and compare every passing candidate first');
  }
  // Two groups never compared with each other have no order between them, whatever each group's own ratings say.
  const group = new Map(ids.map(id => [id, id]));
  const top = (id) => { while (group.get(id) !== id) id = group.get(id); return id; };
  for (const v of votes) if (group.has(v.winner) && group.has(v.loser)) group.set(top(v.winner), top(v.loser));
  if (new Set(ids.map(top)).size > 1) throw new Error('Some candidates were never compared with the rest, even indirectly: run pairs again first');
  const { rows } = rate(ids, votes);
  return rows.slice(0, Math.min(count, 3)).map(({ id }) => ({
    sheet: sheet(ctx, id), reasons: votes.filter(v => v.winner === id || v.loser === id).map(v => `${v.winner === id ? 'Won' : 'Lost'}: ${v.reason}`),
  }));
}

function open(ctx, effect, cup, count, round) {
  if (!Number.isInteger(count) || count < 2 || count > 12 || ![1, 2].includes(round)) throw new Error('Use --candidates 2..12 and --round 1 or 2');
  if ((cup?.rounds.length ?? 0) !== round - 1) throw new Error('Open each round once, in order');
  if (!cup) {
    const target = ctx.effects().find(e => e.id === effect);
    if (!target) throw new Error(`Unknown effect ${effect}`);
    const source = readFileSync(join(ctx.root, target.file), 'utf8');
    cup = { effect, file: target.file, base: hash(source), rounds: [] };
    cup.profile = stage(ctx, cup, source, cup.base).profile;
  }
  const ids = Array.from({ length: count }, (_, i) => `${effect}-r${round}-${i + 1}`);
  if (!ids.every(id => ID.test(id))) throw new Error('Effect id too long for a queue job');
  const seeds = round === 2 ? finalists(ctx, cup.rounds[0], count) : undefined;
  cup.rounds.push({ ids, seeds, batches: [] });
  return queue(ctx, cup, 'hero');
}

async function queue(ctx, cup, type) {
  writeJsonAtomic(manifest(ctx, cup.effect), cup);
  const code = await plan(ctx, { types: type, strict: true, waitMs: type === 'duel' ? 180_000 : 0 });
  if (code) throw new Error(`Saved; retry node tools/work.mjs plan --types ${type} --strict --work "${ctx.work}"`);
}

// Follow work reap's lease rule, but never release jobs from another tournament.
function pendingDuel(S, id) {
  const release = jobLock(S, 'duel', id);
  if (!release) return `duel/${id} busy`;
  try {
    if (existsSync(S.done('duel', id)) || existsSync(S.failed('duel', id))) return `duel/${id} just closed`;
    const path = S.claim('duel', id);
    const claim = readJson(path);
    if (!claim) return existsSync(S.job('duel', id)) ? `duel/${id} unclaimed` : null;
    const beat = claim.beat ?? claim.at;
    if (claim.slot === undefined && Date.now() - Date.parse(beat) > LEASE_MINUTES * 60_000 && removeFile(path)) {
      S.event({ ev: 'reap', type: 'duel', id, agent: claim.agent });
      console.log(`Released duel/${id} held by ${claim.agent} since ${claim.at} (last beat ${beat}).`);
      return null;
    }
    return `duel/${id} held by ${claim.agent} since ${claim.at} (last beat ${beat})`;
  } finally { release(); }
}

function pairs(ctx, cup) {
  const round = cup.rounds.at(-1);
  const { ids, votes, waiting, pending, pendingBatches } = results(ctx, round);
  if (waiting.length || pending) {
    const details = pendingBatches.map(({ id }) => pendingDuel(ctx.paths, id)).filter(Boolean);
    // Resume the same batch after a stale claim or an interrupted plan, never draw it twice.
    if (!waiting.length && !details.length) return queue(ctx, cup, 'duel');
    throw new Error([`Finish ${waiting.length} candidates and ${pending} pending comparisons first`, ...details].join('; '));
  }
  if (ids.length < 2) throw new Error('Need at least two passing candidates');
  const next = choosePairs(ids, votes);
  if (!next.length) return console.log('Settled; no more duels queued.');
  round.batches.push(makeBatch(ctx, next));
  console.log(`Next comparisons (unordered): ${next.map(pair => pair.join(' vs ')).join(', ')}`);
  return queue(ctx, cup, 'duel');
}

function preview(ctx, id, agent) {
  if (!ID.test(id) || !agent) throw new Error('Preview requires an active hero claim and --agent');
  const release = jobLock(ctx.paths, 'hero', id);
  if (!release) throw new Error(`hero/${id} is busy`);
  try {
    if (readJson(ctx.paths.claim('hero', id))?.agent !== agent || existsSync(ctx.paths.done('hero', id)) ||
        existsSync(ctx.paths.failed('hero', id))) throw new Error(`You do not hold hero/${id}`);
    const job = readJson(ctx.paths.job('hero', id));
    const cup = readJson(manifest(ctx, job.in.effect));
    const source = readFileSync(draft(ctx, id), 'utf8');
    stage(ctx, cup, source, `preview-${id}`);
    writeJsonAtomic(ctx.paths.out('hero', id), { source });
    console.log(picture(ctx, `preview-${id}`));
  } finally { release(); }
}

function promote(ctx, cup, id, yes) {
  if (!cup.rounds.some(r => r.ids.includes(id))) throw new Error('Not a candidate for this effect');
  const record = accepted(ctx, 'hero', id);
  if (!record) throw new Error('Candidate has not passed');
  const { source } = record.output;
  const { source: hashes, gate } = record.stats;
  if (gate !== GATE_VERSION) throw new Error('The gate has changed since acceptance');
  if (hash(source) !== hashes[cup.file] || Object.entries(hashes).some(([file, digest]) => file !== cup.file && hash(readFileSync(join(ctx.root, file))) !== digest)) {
    throw new Error('Candidate or shape changed since the gate');
  }
  const diff = spawnSync('git', ['diff', '--no-index', '--no-ext-diff', '--', cup.file, '-'], { cwd: ctx.root, input: source, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  if (diff.status !== 1) throw new Error(diff.stderr || 'No difference or unable to show diff');
  console.log(`${yes ? 'Promote' : 'Dry run:'} ${id} (gate ${gate}) replaces only ${join(ctx.root, cup.file)}.\n${diff.stdout}`);
  console.log(`This edit voids any existing approval. Rerun node tools/check.mjs ${cup.effect} and request independent review. No records, staging or commits.`);
  if (!yes) return console.log('No changes. Pass --yes to apply.');
  if (ctx.here !== ctx.root || baseHash(ctx, cup) !== cup.base) throw new Error('Run in the unchanged target checkout');
  const target = join(ctx.root, cup.file);
  // Keep what is replaced (it may never have been committed), then swap the new file in whole.
  const kept = join(dirname(manifest(ctx, cup.effect)), 'replaced', `${cup.effect}.${cup.base.slice(0, 12)}.ts`);
  mkdirSync(dirname(kept), { recursive: true });
  copyFileSync(target, kept);
  const fresh = `${target}.promote.tmp`;
  writeFileSync(fresh, source);
  renameSync(fresh, target);
  console.log(`Applied. The file it replaced is kept at ${kept}`);
}

export async function run(ctx, [cmd, effect, candidate, ...extra], opts = {}) {
  if (!ctx.paths || !ctx.root) throw new Error('Run in a checkout with a work folder');
  if (extra.length || (cmd === 'promote') !== (candidate !== undefined) || (cmd !== 'promote' && opts.yes) ||
      (cmd !== 'preview' && opts.agent !== undefined) ||
      (cmd !== 'open' && (opts.round !== undefined || opts.candidates !== undefined))) throw new Error('Unexpected arguments');
  if (cmd === 'preview' && effect) return preview(ctx, effect, opts.agent);
  if (cmd === 'status' && !effect) {
    for (const cup of tournaments(ctx)) await run(ctx, ['status', cup.effect]);
    return;
  }
  if (!effect || !/^[a-z0-9-]+\.[a-z0-9-]+$/.test(effect)) throw new Error('Name an existing effect id');
  const release = takeLock(join(ctx.paths.locks, `hero-${effect}.lock`), Infinity);
  if (!release) throw new Error('Another coordinator is updating this tournament');
  try {
    const cup = readJson(manifest(ctx, effect));
    if (cup && !['rank', 'status'].includes(cmd) && baseHash(ctx, cup) !== cup.base) throw new Error('Target changed since open');
    if (cmd === 'open') return await open(ctx, effect, cup, Number(opts.candidates), Number(opts.round ?? 1));
    if (!cup) throw new Error(`No tournament for ${effect}`);
    if (cmd === 'status') {
      cup.rounds.forEach((round, r) => {
        const { ids, waiting, votes, pending } = results(ctx, round);
        console.log(`${effect} round ${r + 1}: ${ids.length}/${round.ids.length} passed, ${waiting.length} waiting, ` +
          `${round.ids.length - ids.length - waiting.length} failed; ${votes.length} duels, ${pending} pending`);
      });
    } else if (cmd === 'rank') ranking(ctx, cup);
    else if (cmd === 'pairs') await pairs(ctx, cup);
    else if (cmd === 'promote') promote(ctx, cup, candidate, opts.yes);
    else throw new Error('Use open, preview, status, rank, pairs or promote');
  } finally { release(); }
}

if (import.meta.filename === process.argv[1]) {
  try {
    const { positionals, values } = parseArgs({ allowPositionals: true, options: {
      agent: { type: 'string' }, work: { type: 'string' }, round: { type: 'string' }, candidates: { type: 'string' }, yes: { type: 'boolean' },
    } });
    if (values.work !== undefined && !values.work.trim()) throw new Error('--work needs a directory');
    await run(makeContext({ work: values.work }), positionals, values);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
