// The work queue's commands. tools/work.mjs parses the command line and calls these; each prints its own lines and
// returns the exit code: 0 done, 1 refused or rejected, 2 usage, 3 no work.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, normalize, relative } from 'node:path';
import { effectOf, git, loadType, loadTypes, makeContext, pathsOf, tryGit } from './context.mjs';
import { mergeFile } from './merge.mjs';
import {
  ID, LEASE_MINUTES, MAX_FAILS, TYPE, allowedBy, createExclusive, idsIn, jobLock, outputHash, readJson, removeFile, subdirs, takeLock, writeJsonAtomic,
} from './state.mjs';

const SLOT_TOOL = join(import.meta.dirname, '..', 'slot.mjs');
const BRIEF_LINES = 60;
const LAND_BATCH = 50;
const now = () => new Date().toISOString();
const minutesSince = (iso) => (Date.now() - Date.parse(iso)) / 60_000;
const list = (value) => (typeof value === 'string' ? value.split(',').map((s) => s.trim()).filter(Boolean) : null);

function needState(ctx) {
  if (!ctx.paths) throw new UsageError('No work folder: pass --work <dir>, set OPENVFX_WORK, or run git config openvfx.work <dir>.');
  return ctx.paths;
}

export class UsageError extends Error {}

/** `type/id`, or a bare id that names exactly one job. */
function parseRef(ctx, ref) {
  const S = needState(ctx);
  if (typeof ref !== 'string') throw new UsageError('Name the job: <type>/<id>, as `next` printed it.');
  if (ref.includes('/')) {
    const [type, id, extra] = ref.split('/');
    if (extra !== undefined || !TYPE.test(type) || !ID.test(id ?? '') || !existsSync(S.job(type, id))) throw new UsageError(`There is no job ${ref}.`);
    return { type, id };
  }
  if (!ID.test(ref)) throw new UsageError(`There is no job ${ref}.`);
  const found = subdirs(S.dir('jobs')).filter((type) => TYPE.test(type) && existsSync(S.job(type, ref)));
  if (found.length !== 1) throw new UsageError(found.length ? `${ref} is a job of several types (${found.join(', ')}); name it as <type>/${ref}.` : `There is no job ${ref}.`);
  return { type: found[0], id: ref };
}

const stateOf = (S, type, id) =>
  existsSync(S.done(type, id)) ? 'done' : existsSync(S.failed(type, id)) ? 'failed' : existsSync(S.claim(type, id)) ? 'claimed' : 'open';

function heldBy(ctx, type, id, agent) {
  const claim = activeClaim(needState(ctx), type, id);
  if (!claim) return { error: `You do not hold ${type}/${id}: it is ${stateOf(ctx.paths, type, id)}. Run next for a job.` };
  if (claim.agent !== agent) return { error: `${type}/${id} is held by ${claim.agent}, not ${agent}.` };
  return { claim };
}

// A worker interrupted after writing done or failed may have left its claim behind. Under the job
// lock, retire that leftover before anyone can accept the same job twice or revive it with beat.
function activeClaim(S, type, id) {
  const claim = readJson(S.claim(type, id));
  if (claim && (existsSync(S.done(type, id)) || existsSync(S.failed(type, id)))) {
    removeFile(S.claim(type, id));
    return null;
  }
  return claim;
}

// ---------------------------------------------------------------------------------------------------------------- plan

export async function plan(ctx, { types: only, limit, strict = false, waitMs = 0 } = {}, lock) {
  const S = needState(ctx);
  const path = join(S.locks, 'plan.lock');
  let release = lock === ROUND ? () => {} : takeLock(path, 60);
  if (!release && waitMs > 0) {
    const deadline = Date.now() + waitMs;
    console.log('Waiting for the running plan to finish...');
    while (!release && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, Math.min(3000, deadline - Date.now())));
      release = takeLock(path, 60);
    }
  }
  if (!release) { console.log('Another plan is running; nothing was changed.'); return 1; }
  try {
    const names = list(only);
    const { types, errors } = await loadTypes(undefined, names ?? undefined);
    for (const { file, error } of errors) console.log(`type ${file}: cannot load: ${error}`);
    let failed = errors.length > 0;
    if (strict) {
      for (const name of names ?? []) {
        if (types.has(name) || errors.some((e) => e.file === `${name}.mjs`)) continue;
        console.log(`Unknown job type ${name}.`);
        failed = true;
      }
    }
    const max = limit ? Number(limit) : Infinity;
    let total = 0;
    for (const [name, mod] of types) {
      // Examples and parked lanes make jobs only when asked for by name.
      if ((mod.example || mod.parked) && !names?.includes(name)) continue;
      let wanted = [];
      try {
        wanted = (await mod.plan(ctx)) ?? [];
        if (!Array.isArray(wanted)) throw new Error('plan() must return an array');
      } catch (error) {
        console.log(`type ${name}: plan failed: ${String(error?.message ?? error).split('\n')[0]}`);
        failed = true;
        continue;
      }
      const known = ctx.known(name);
      let added = 0;
      const bad = [];
      for (const job of wanted) {
        if (added >= max) break;
        if (typeof job?.id !== 'string' || !ID.test(job.id)) { bad.push(String(job?.id)); continue; }
        if (known.has(job.id)) continue;
        known.add(job.id);
        const { id, in: input, priority = 0, ...rest } = job;
        if (createExclusive(S.job(name, id), { v: 1, ...rest, id, type: name, in: input ?? null, priority: Number(priority) || 0, at: now() })) added++;
      }
      if (bad.length) {
        failed = true;
        console.log(`type ${name}: ${bad.length} job(s) with an invalid id skipped (first: ${bad[0]})`);
      }
      writeIndex(S, name, mod);
      total += added;
      console.log(`type ${name}: ${added} new job(s)`);
    }
    console.log(`${total} new job(s) planned.`);
    return strict && failed ? 1 : 0;
  } finally {
    release();
  }
}

/** The index `next` reads: the type's jobs still open or claimed, highest priority first. */
function writeIndex(S, type, mod) {
  const closed = new Set([...idsIn(S.dir('done', type)), ...idsIn(S.dir('failed', type))]);
  const old = readJson(S.index(type));
  const before = new Map((old?.jobs ?? []).map((e) => [e[0], e]));
  const jobs = [];
  for (const id of idsIn(S.dir('jobs', type))) {
    if (closed.has(id)) continue;
    // [id, priority, avoid?]: avoid lists agents next never hands the job to (a review's author and fixers).
    let entry = before.get(id);
    if (!entry) {
      const job = readJson(S.job(type, id));
      const avoid = Array.isArray(job?.avoid) ? job.avoid.filter((a) => typeof a === 'string') : [];
      entry = [id, Number(job?.priority) || 0, ...(avoid.length ? [avoid] : [])];
    }
    jobs.push(entry);
  }
  jobs.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  writeJsonAtomic(S.index(type), { v: 1, type, tier: mod.tier, slot: !!mod.slot, example: !!mod.example, ...(mod.parked ? { parked: true } : {}), at: now(), jobs });
}

// ---------------------------------------------------------------------------------------------------------------- next

function claimsOf(S) {
  const out = [];
  for (const type of subdirs(S.dir('claims'))) {
    for (const id of idsIn(S.dir('claims', type))) {
      const claim = readJson(S.claim(type, id));
      if (claim) out.push({ type, id, ...claim });
    }
  }
  return out;
}

const refused = (message) => { console.log(message); return 1; };
const avoided = (avoid, agent) => Array.isArray(avoid) && avoid.some((a) => String(a).trim().toLowerCase() === agent.toLowerCase());
const busy = (type, id) => refused(`${type}/${id} is being updated. Try again shortly.`);
const ineligible = (type, id, agent) => refused(`${type}/${id} may not go to ${agent}: its author and fixers never take it.`);

function excluded(S, job, agent) {
  if (avoided(job.avoid, agent)) return true;
  const entry = readJson(S.index(job.type))?.jobs.find(([id]) => id === job.id);
  return avoided(entry?.[2], agent);
}

// A single slot job may edit an effect at a time, even if several types offer it. The short lock
// closes the gap between looking up other claims and making this one visible to the next process.
function claimJob(S, job, claim) {
  const path = S.claim(claim.type, claim.id);
  const effect = claim.slot && effectOf(job);
  if (!effect) return createExclusive(path, claim);
  const release = takeLock(join(S.locks, 'effects', `${effect}.lock`), Infinity);
  if (!release) return false;
  try {
    const held = claimsOf(S).some((c) => c.slot && (c.effect ?? effectOf(readJson(S.job(c.type, c.id)) ?? {})) === effect);
    if (held) return false;
    claim.effect = effect;
    return createExclusive(path, claim);
  } finally {
    release();
  }
}

export async function next(ctx, { agent, slot, tier, types: only, job: wanted, noRegistry } = {}) {
  const S = needState(ctx);
  if (!agent || typeof agent !== 'string' || !ID.test(agent)) throw new UsageError('next needs --agent <name> (letters, digits, dot, dash, underscore).');
  if (slot !== undefined && !/^[a-z0-9][a-z0-9-]{0,40}$/i.test(String(slot))) throw new UsageError('--slot is letters, digits and hyphens.');
  const tiers = list(tier);
  const names = list(only);
  if (tiers && (!tiers.length || tiers.some((t) => !['cheap', 'standard', 'strong', 'tool'].includes(t)))) throw new UsageError('--tier is cheap, standard, strong or tool.');
  if (names && (!names.length || names.some((n) => !TYPE.test(n)))) throw new UsageError('--types needs job types separated by commas.');
  const requested = wanted === undefined ? null : parseRef(ctx, wanted);
  const matches = (type, level, parked) => (!names || names.includes(type)) && (tiers ? tiers.includes(level) : level !== 'tool')
    && (!parked || names?.includes(type) || requested?.type === type);

  // Lock only the agent and its slot during selection. Unrelated workers can open slots in parallel.
  const release = takeLock(join(S.locks, 'agents', `${agent.toLowerCase()}.lock`), Infinity);
  if (!release) return refused(`Another next for ${agent} is running. Try again shortly.`);
  let releaseSlot;
  try {
    if (slot !== undefined) {
      releaseSlot = takeLock(join(S.locks, 'slots', `${String(slot).toLowerCase()}.lock`), Infinity);
      if (!releaseSlot) return refused(`Slot ${slot} is being assigned. Try again shortly.`);
    }
    return await choose(ctx, { agent, slot, requested, matches, noRegistry: noRegistry === true });
  } finally {
    releaseSlot?.();
    release();
  }
}

async function choose(ctx, { agent, slot, requested, matches, noRegistry }) {
  const S = ctx.paths;
  const claims = claimsOf(S);
  const mine = claims.find((c) => c.agent.toLowerCase() === agent.toLowerCase());
  const left = slot === undefined ? null : claims.find((c) => c.slot !== undefined && String(c.slot).toLowerCase() === String(slot).toLowerCase());

  // Resume a held job first. A different agent can inherit an abandoned slot only after the lease.
  if (mine || left) {
    const { type, id } = mine ?? left;
    const release = jobLock(S, type, id);
    if (!release) return busy(type, id);
    try {
      const held = activeClaim(S, type, id);
      if (held) {
        const takeover = held.agent !== agent;
        if (takeover && (mine || !(minutesSince(held.beat ?? held.at) > LEASE_MINUTES))) {
          return refused(`${type}/${id} is held by ${held.agent}${held.slot ? ` in slot ${held.slot}` : ''}. Its lease is still active.`);
        }
        const mod = await loadType(type);
        if ((requested && (requested.type !== type || requested.id !== id)) || !matches(type, mod.tier, mod.parked)) {
          return refused(`${type}/${id} is still assigned and does not match this request. Finish it first.`);
        }
        const job = readJson(S.job(type, id));
        if (excluded(S, job, agent)) return ineligible(type, id, agent);
        if (takeover && mod.ready && !(await mod.ready(job, ctx, agent))) return refused(`${type}/${id} is not ready for ${agent} yet.`);
        const claim = { ...held, agent, beat: now(), ...(takeover ? { from: held.agent } : {}) };
        // A crash between reserving the slot and finishing its checkout leaves an incomplete claim.
        if (mod.slot && (!held.branch || !held.base || !held.dir)) {
          const opened = openSlotJob(ctx, type, id, held.slot, claim, { noRegistry });
          if (!opened.ok) return refused(`Could not resume ${type}/${id} in slot ${held.slot}.\n${opened.error}`);
          Object.assign(claim, opened.fields);
        }
        writeJsonAtomic(S.claim(type, id), claim);
        if (takeover) S.event({ ev: 'takeover', type, id, agent, from: held.agent, slot: held.slot });
        const heading = takeover ? `Slot ${held.slot} already holds this job (taken over from ${held.agent}); finish it first.` : 'You already hold this job.';
        return await show(ctx, type, id, claim, heading);
      }
    } finally {
      release();
    }
  }

  // Keep all eligible candidates. A large group of simultaneous workers may take an entire prefix.
  const candidates = [];
  if (requested) {
    const { type, id } = requested;
    const state = stateOf(S, type, id);
    if (state !== 'open') return refused(`${type}/${id} is ${state}, not open.`);
    candidates.push({ type, id, priority: 0 });
  } else {
    for (const file of idsIn(S.dir('jobs')).filter((n) => n.endsWith('.index')).map((n) => n.slice(0, -6))) {
      const index = readJson(S.index(file));
      if (!index || !Array.isArray(index.jobs) || !matches(index.type, index.tier, index.parked)) continue;
      if (index.slot && slot === undefined) continue;
      const taken = new Set([...idsIn(S.dir('claims', index.type)), ...idsIn(S.dir('done', index.type)), ...idsIn(S.dir('failed', index.type))]);
      for (const [id, priority, avoid] of index.jobs) {
        if (taken.has(id) || avoided(avoid, agent)) continue;
        candidates.push({ type: index.type, id, priority });
      }
    }
  }
  candidates.sort((a, b) => b.priority - a.priority || (a.id < b.id ? -1 : a.id > b.id ? 1 : a.type < b.type ? -1 : 1));
  const modules = new Map();
  for (const { type, id } of candidates) {
    if (existsSync(S.claim(type, id))) continue;
    if (!modules.has(type)) modules.set(type, await loadType(type));
    const mod = modules.get(type);
    if (!matches(type, mod.tier, mod.parked)) {
      if (requested) return refused(`${type}/${id} does not match the requested types or tiers (tier ${mod.tier}).`);
      continue;
    }
    if (mod.slot && slot === undefined) {
      if (requested) return refused(`${type}/${id} is a slot job: pass --slot <n>.`);
      continue;
    }
    const release = jobLock(S, type, id);
    if (!release) continue;
    try {
      if (stateOf(S, type, id) !== 'open') continue;
      const job = readJson(S.job(type, id));
      if (!job) continue;
      if (requested ? excluded(S, job, agent) : avoided(job.avoid, agent)) {
        if (requested) return ineligible(type, id, agent);
        continue;
      }
      if (mod.ready && !(await mod.ready(job, ctx, agent))) {
        if (requested) return refused(`${type}/${id} is not ready for ${agent} yet.`);
        continue;
      }
      const claim = { v: 1, id, type, agent, at: now(), beat: now(), ...(mod.slot ? { slot: String(slot) } : {}) };
      if (!claimJob(S, job, claim)) continue;
      if (mod.slot) {
        const opened = openSlotJob(ctx, type, id, String(slot), claim, { noRegistry });
        if (!opened.ok) {
          removeFile(S.claim(type, id));
          return refused(`Could not open ${type}/${id} in slot ${slot}; the job stays open.\n${opened.error}`);
        }
        Object.assign(claim, opened.fields);
        writeJsonAtomic(S.claim(type, id), claim);
      }
      S.event({ ev: 'claim', type, id, agent, ...(mod.slot ? { slot: String(slot) } : {}) });
      return await show(ctx, type, id, claim, null);
    } finally {
      release();
    }
  }
  if (requested) return refused(`${requested.type}/${requested.id} or its effect is already in use. Try again later.`);
  console.log('NO WORK');
  return 3;
}

function openSlotJob(ctx, type, id, slot, claim, { noRegistry = false } = {}) {
  const branch = `work/${type}/${id}`;
  const job = readJson(ctx.paths.job(type, id));
  try {
    let base;
    if (tryGit(ctx.root, 'rev-parse', '--verify', '--quiet', `refs/heads/${branch}`)) {
      // A branch left by an earlier taker keeps its commits; the base is where it left the target.
      base = git(ctx.root, 'merge-base', branch, ctx.target);
    } else {
      base = git(ctx.root, 'rev-parse', `refs/heads/${ctx.target}`);
      git(ctx.root, 'branch', branch, base);
    }
    const args = [SLOT_TOOL, 'open', slot, '--branch', branch];
    const effect = effectOf(job);
    if (effect) args.push('--effect', effect);
    if (ctx.work) args.push('--work', ctx.work);
    if (noRegistry) args.push('--no-registry');
    const printed = execFileSync(process.execPath, args, { cwd: ctx.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const dir = printed.match(/^Work in (.+)$/m)?.[1]?.trim();
    return { ok: true, fields: { branch, base, dir } };
  } catch (error) {
    return { ok: false, error: String(error.stderr || error.message).trim().split('\n').slice(0, 12).join('\n') };
  }
}

async function show(ctx, type, id, claim, heading) {
  const S = ctx.paths;
  const job = readJson(S.job(type, id));
  const mod = await loadType(type);
  const ref = `${type}/${id}`;
  const agent = claim.agent;
  const lines = [`JOB ${ref}`];
  if (heading) lines.push(heading);
  lines.push(`TYPE ${type} (${mod.tier}${mod.slot ? ', slot' : ''})`);
  // A blind brief includes all of its inputs. The job file can reveal authors via avoid and notes.
  if (!mod.blind) lines.push(`INPUT ${S.job(type, id)} (field "in")`);
  if (mod.slot) {
    lines.push(`SLOT ${claim.slot}: work in ${claim.dir ?? '(see tools/slot.mjs status)'} on branch ${claim.branch}; commit your work there`);
    lines.push(`MAY CHANGE ${pathsOf(mod, job, ctx).join(', ') || '(nothing: the type names no paths)'}`);
  } else {
    mkdirSync(dirname(S.out(type, id)), { recursive: true }); // the agent writes one file there: the folder must exist
    lines.push(`OUTPUT ${S.out(type, id)}`);
  }
  if (!mod.blind) for (const note of job.notes ?? []) lines.push(`NOTE from ${note.agent} (${note.at.slice(0, 16)}): ${note.why}`);
  lines.push('---');
  let brief;
  try { brief = String(await mod.brief(job, ctx)); } catch (error) { brief = `(The brief for ${type} failed: ${String(error?.message ?? error).split('\n')[0]}. Give the job back with fail.)`; }
  const body = brief.replace(/\s+$/, '').split(/\r?\n/);
  lines.push(...body.slice(0, BRIEF_LINES));
  if (body.length > BRIEF_LINES) lines.push(`(brief cut at ${BRIEF_LINES} lines)`);
  lines.push('---');
  // A one-command override must also reach the commands a worker copies from the brief.
  const folder = ctx.explicitWork ? ` --work "${ctx.work}"` : '';
  lines.push(`DONE  node tools/work.mjs done ${ref} --agent ${agent}${folder}`);
  lines.push(`GIVE BACK  node tools/work.mjs fail ${ref} --agent ${agent}${folder} --why "<what stopped you>"`);
  lines.push(`LONG JOB  node tools/work.mjs beat ${ref} --agent ${agent}${folder}   (at least every ${LEASE_MINUTES / 2} minutes)`);
  console.log(lines.join('\n'));
  return 0;
}

// ---------------------------------------------------------------------------------------------------------------- done

/** What a slot job's branch holds, checked by git. Returns { errors, out }. */
function slotCheck(ctx, mod, job, claim) {
  const errors = [];
  const { branch, base, dir } = claim;
  const head = tryGit(ctx.root, 'rev-parse', '--verify', '--quiet', `refs/heads/${branch}`);
  if (!head) return { errors: [`The branch ${branch} is gone.`] };
  const ahead = Number(tryGit(ctx.root, 'rev-list', '--count', `${base}..${head}`) ?? 0);
  if (ahead === 0) errors.push(`The branch ${branch} has no commits beyond its base: commit your work in the slot.`);
  if (dir && existsSync(dir)) {
    const left = git(dir, 'status', '--porcelain', '--untracked-files=all').split(/\r?\n/).filter(Boolean);
    if (left.length) errors.push(`The slot has uncommitted changes (${left.length}): commit them or restore them.\n  ${left.slice(0, 8).join('\n  ')}`);
    const on = tryGit(dir, 'branch', '--show-current');
    if (on !== branch) errors.push(`The slot is on ${on || 'a detached HEAD'}, not ${branch}.`);
  }
  const changed = diffNames(ctx.root, base, head);
  const allowed = allowedBy(pathsOf(mod, job, ctx));
  const outside = changed.filter((c) => !allowed(c.path));
  if (outside.length) errors.push(`Paths this job may not change: ${outside.slice(0, 10).map((c) => c.path).join(', ')}${outside.length > 10 ? ` and ${outside.length - 10} more` : ''}`);
  return { errors, out: { branch, base, head, dir, changed } };
}

function diffNames(cwd, base, head) {
  const text = git(cwd, 'diff', '--no-renames', '--name-status', base, head);
  return text.split(/\r?\n/).filter(Boolean).map((line) => {
    const [status, path] = line.split('\t');
    return { status: status[0], path };
  });
}

export async function done(ctx, ref, { agent } = {}) {
  if (!agent) throw new UsageError('done needs --agent <name>.');
  const { type, id } = parseRef(ctx, ref);
  const release = jobLock(ctx.paths, type, id);
  if (!release) return busy(type, id);
  try {
    return await accept(ctx, type, id, agent);
  } finally {
    release();
  }
}

async function accept(ctx, type, id, agent) {
  const S = ctx.paths;
  const held = heldBy(ctx, type, id, agent);
  if (held.error) { console.log(held.error); return 1; }
  const mod = await loadType(type);
  const job = readJson(S.job(type, id));
  if (excluded(S, job, agent)) return ineligible(type, id, agent);
  let out;
  let hash;
  let errors = [];
  if (mod.slot) {
    const checked = slotCheck(ctx, mod, job, held.claim);
    errors = checked.errors;
    out = checked.out;
  } else {
    try {
      out = readJson(S.out(type, id));
      if (out === null) errors.push(`No output at ${S.out(type, id)}.`);
      else hash = outputHash(out);
    } catch (error) {
      errors.push(`The output is not valid JSON: ${error.message.split('\n')[0]}`);
    }
  }
  let stats;
  if (errors.length === 0) {
    try {
      const verdict = (await mod.accept(job, out, { ...ctx, agent })) ?? {};
      if (!verdict.ok) errors.push(...(verdict.errors?.length ? verdict.errors.map(String) : ['rejected (no reason given)']));
      stats = verdict.stats;
    } catch (error) {
      errors.push(`The check failed: ${String(error?.message ?? error).split('\n')[0]}`);
    }
  }
  if (errors.length) {
    S.event({ ev: 'reject', type, id, agent, n: errors.length });
    console.log(`REJECTED ${type}/${id}: fix these, then run done again (the job stays yours).`);
    for (const e of errors.slice(0, 20)) console.log(`- ${e}`);
    if (errors.length > 20) console.log(`- ... and ${errors.length - 20} more`);
    return 1;
  }
  const record = { v: 1, id, type, agent, at: now(), ...(stats ? { stats } : {}) };
  if (mod.slot) Object.assign(record, { slot: held.claim.slot, branch: out.branch, base: out.base, head: out.head, paths: out.changed.map((c) => c.path) });
  // Keep the accepted output itself: collect uses this copy, so a later rewrite of the out file cannot block a round.
  else Object.assign(record, { outputHash: hash, output: out });
  writeJsonAtomic(S.done(type, id), record);
  removeFile(S.claim(type, id));
  S.event({ ev: 'accept', type, id, agent });
  console.log(`ACCEPTED ${type}/${id}.${mod.slot ? ' Its branch lands with the next land.' : ''} Run next for another job.`);
  return 0;
}

// ---------------------------------------------------------------------------------------------------------- fail, beat

export async function fail(ctx, ref, { agent, why, permanent } = {}) {
  if (!agent) throw new UsageError('fail needs --agent <name>.');
  if (!why || typeof why !== 'string' || !why.trim()) throw new UsageError('fail needs --why "<what stopped you>"; the next taker reads it.');
  const { type, id } = parseRef(ctx, ref);
  const release = jobLock(ctx.paths, type, id);
  if (!release) return busy(type, id);
  try {
    // A type may set its jobs aside after fewer give-backs (maxFails), when the next taker would hit the same wall.
    const mod = await loadType(type).catch(() => null);
    const limit = Number.isInteger(mod?.maxFails) && mod.maxFails > 0 ? mod.maxFails : MAX_FAILS;
    return giveBack(ctx, type, id, agent, why, permanent === true, limit);
  } finally {
    release();
  }
}

function giveBack(ctx, type, id, agent, why, permanent, limit = MAX_FAILS) {
  const S = ctx.paths;
  const held = heldBy(ctx, type, id, agent);
  if (held.error) { console.log(held.error); return 1; }
  const claim = held.claim;
  if (claim.branch && claim.dir && existsSync(claim.dir)) {
    const left = git(claim.dir, 'status', '--porcelain', '--untracked-files=all').split(/\r?\n/).filter(Boolean);
    if (left.length) {
      console.log(`The slot has uncommitted changes. Commit them on ${claim.branch} (the branch is kept for the next taker) or restore them, then fail again.`);
      return 1;
    }
    // Free the branch so the next taker can open it in another slot.
    tryGit(claim.dir, 'switch', '--quiet', '--detach');
  }
  const job = readJson(S.job(type, id));
  const notes = [...(job.notes ?? []), { agent, why: why.trim().slice(0, 500), at: now() }];
  writeJsonAtomic(S.job(type, id), { ...job, notes });
  // A note that land wrote when it reopened the job is not a give-back.
  const given = notes.filter((n) => !n.system).length;
  const failed = permanent || given >= limit;
  if (failed) writeJsonAtomic(S.failed(type, id), { v: 1, id, type, at: now(), notes });
  removeFile(S.claim(type, id));
  S.event({ ev: 'fail', type, id, agent });
  if (permanent) console.log(`${type}/${id} is set aside as failed.`);
  else console.log(failed ? `${type}/${id} was given back ${given === 1 ? 'once' : `${given} times`}; it is set aside as failed.` : `${type}/${id} is open again with your note.`);
  return 0;
}

export function beat(ctx, ref, { agent } = {}) {
  const S = needState(ctx);
  const { type, id } = parseRef(ctx, ref);
  const release = jobLock(S, type, id);
  if (!release) return busy(type, id);
  try {
    const claim = activeClaim(S, type, id);
    if (!claim) return refused(`${type}/${id} is not claimed.`);
    if (agent !== undefined && claim.agent !== agent) return refused(`${type}/${id} is held by ${claim.agent}, not ${agent}.`);
    writeJsonAtomic(S.claim(type, id), { ...claim, beat: now() });
    console.log(`${type}/${id}: claim kept alive for ${claim.agent}.`);
    return 0;
  } finally {
    release();
  }
}

// ---------------------------------------------------------------------------------------------------------------- reap

function leaseMinutes(minutes) {
  const lease = Number(minutes);
  if (!Number.isFinite(lease) || lease <= 0) throw new UsageError('--minutes must be a positive number.');
  return lease;
}

export function reap(ctx, { minutes = LEASE_MINUTES } = {}) {
  const S = needState(ctx);
  const lease = leaseMinutes(minutes);
  let freed = 0;
  const kept = [];
  for (const c of claimsOf(S)) {
    if (!(minutesSince(c.beat ?? c.at) > lease)) continue;
    if (c.slot !== undefined) { kept.push(c); continue; }
    const release = jobLock(S, c.type, c.id);
    if (!release) continue;
    try {
      // A beat or a new claim may have arrived between reading the list and taking the lock.
      const path = S.claim(c.type, c.id);
      const current = readJson(path);
      if (current && current.slot === undefined && minutesSince(current.beat ?? current.at) > lease && removeFile(path)) {
        freed++;
        S.event({ ev: 'reap', type: c.type, id: c.id, agent: current.agent });
      }
    } finally {
      release();
    }
  }
  console.log(`Freed ${freed} stale claim(s).`);
  for (const c of kept.slice(0, 20)) console.log(`slot job kept: ${c.type}/${c.id} (${c.agent}, slot ${c.slot}, ${Math.round(minutesSince(c.beat ?? c.at))} min): only the next agent in slot ${c.slot} takes it`);
  return 0;
}

// -------------------------------------------------------------------------------------------------------------- status

export function status(ctx, { json, minutes = LEASE_MINUTES } = {}) {
  const S = needState(ctx);
  const lease = leaseMinutes(minutes);
  const types = [];
  for (const type of subdirs(S.dir('jobs'))) {
    const jobs = idsIn(S.dir('jobs', type)).length;
    const claimed = idsIn(S.dir('claims', type)).length;
    const doneN = idsIn(S.dir('done', type)).length;
    const failed = idsIn(S.dir('failed', type)).length;
    types.push({ type, open: Math.max(0, jobs - claimed - doneN - failed), claimed, done: doneN, failed });
  }
  const events = S.events();
  const hourAgo = Date.now() - 3_600_000;
  const lastHour = events.filter((e) => e.ev === 'accept' && Date.parse(e.at) >= hourAgo).length;
  const stale = claimsOf(S).filter((c) => minutesSince(c.beat ?? c.at) > lease)
    .map((c) => ({ job: `${c.type}/${c.id}`, agent: c.agent, slot: c.slot ?? null, minutes: Math.round(minutesSince(c.beat ?? c.at)) }))
    .sort((a, b) => b.minutes - a.minutes);
  const per = new Map();
  for (const e of events) {
    if (e.ev !== 'accept' && e.ev !== 'reject') continue;
    const row = per.get(e.agent) ?? { agent: e.agent, accepted: 0, rejected: 0 };
    row[e.ev === 'accept' ? 'accepted' : 'rejected']++;
    per.set(e.agent, row);
  }
  const rejecting = [...per.values()].map((r) => ({ ...r, rate: r.rejected / (r.accepted + r.rejected) }))
    .filter((r) => r.rate > 0.2 && r.accepted + r.rejected >= 3).sort((a, b) => b.rate - a.rate);
  const result = { types, doneLastHour: lastHour, staleClaims: stale, rejecting, leaseMinutes: lease };
  if (json) { console.log(JSON.stringify(result, null, 2)); return 0; }
  const pad = (s, n) => String(s).padEnd(n);
  console.log(`${pad('type', 12)}${pad('open', 8)}${pad('claimed', 9)}${pad('done', 8)}failed`);
  for (const t of types.slice(0, 14)) console.log(`${pad(t.type, 12)}${pad(t.open, 8)}${pad(t.claimed, 9)}${pad(t.done, 8)}${t.failed}`);
  if (types.length > 14) console.log(`... and ${types.length - 14} more types (--json for all)`);
  console.log(`Done in the last hour: ${lastHour}`);
  console.log(`Claims older than ${lease} min: ${stale.length}`);
  for (const s of stale.slice(0, 5)) console.log(`  ${s.job}  ${s.agent}${s.slot !== null ? `  slot ${s.slot}` : ''}  ${s.minutes} min`);
  if (stale.length > 5) console.log(`  ... and ${stale.length - 5} more`);
  console.log(`Agents rejected over 20% (3+ checks): ${rejecting.length}`);
  for (const r of rejecting.slice(0, 4)) console.log(`  ${r.agent}  ${Math.round(r.rate * 100)}% of ${r.accepted + r.rejected}`);
  return 0;
}

// ------------------------------------------------------------------------------------------------------- collect, land

function targetWorktree(ctx) {
  if (!ctx.targetDir) {
    throw new UsageError(`The target branch ${ctx.target} is not checked out in any worktree; check it out somewhere (git worktree add <dir> ${ctx.target}) and run this again.`);
  }
  if (git(ctx.targetDir, 'branch', '--show-current') !== ctx.target) {
    console.log(`The target worktree is no longer on ${ctx.target}; nothing was changed.`);
    return null;
  }
  const left = git(ctx.targetDir, 'status', '--porcelain', '--untracked-files=all').split(/\r?\n/).filter(Boolean);
  if (left.length) {
    console.log(`The target worktree ${ctx.targetDir} (${ctx.target}) has uncommitted changes; nothing was changed.\n  ${left.slice(0, 8).join('\n  ')}`);
    return null;
  }
  return ctx.targetDir;
}

function safePath(root, path) {
  if (typeof path !== 'string' || !path || isAbsolute(path) || /[:\0\r\n]/.test(path)) return null;
  const clean = normalize(path).replaceAll('\\', '/');
  if (path !== clean || relative(root, join(root, clean)).replaceAll('\\', '/') !== clean) return null;
  let at = root;
  const parts = clean.split('/');
  for (const [i, part] of parts.entries()) {
    if (!part || /[. ]$/.test(part) || /^\.git$/i.test(part)) return null;
    at = join(at, part);
    const entry = lstatSync(at, { throwIfNoEntry: false });
    // Never write through a symlink, directory junction or hard link outside the target.
    if (entry && !(i + 1 === parts.length ? entry.isFile() && entry.nlink === 1 : entry.isDirectory())) return null;
  }
  return clean;
}

function commit(dir, paths, message) {
  const staged = git(dir, 'diff', '--cached', '--no-renames', '--name-only', '-z').split('\0').filter(Boolean);
  if (!staged.length) return null;
  const other = staged.find((p) => !paths.has(p));
  if (other) throw new Error(`A file outside the batch was staged during the run: ${other}. Nothing was committed.`);
  execFileSync('git', ['-C', dir, 'commit', '--quiet', '-F', '-'], { input: message, stdio: ['pipe', 'ignore', 'pipe'] });
  return git(dir, 'rev-parse', 'HEAD');
}

/** Validate and serialise the whole output before changing a file. Other jobs in this batch may
 * have already written to the same record, so roll a failed write back to its immediate predecessor. */
function writeOutput(dir, files, touched) {
  const planned = files.map((f) => {
    const path = safePath(dir, f.path);
    if (!path) throw new Error(`refuses the path ${f.path}`);
    const text = f.json !== undefined ? `${JSON.stringify(f.json, null, 2)}\n` : String(f.text ?? '');
    return { path, text };
  });
  const originals = new Map();
  try {
    for (const { path, text } of planned) {
      const file = join(dir, path);
      mkdirSync(dirname(file), { recursive: true });
      if (!originals.has(file)) originals.set(file, existsSync(file) ? readFileSync(file) : null);
      writeFileSync(file, text);
    }
  } catch (error) {
    for (const [file, original] of originals) {
      if (original !== null) writeFileSync(file, original);
      else if (existsSync(file)) unlinkSync(file);
    }
    throw error;
  }
  for (const { path } of planned) touched.add(path);
}

export async function collect(ctx, { types: only } = {}, lock) {
  const S = needState(ctx);
  const release = lock === ROUND ? () => {} : takeLock(join(S.locks, 'repo.lock'));
  if (!release) { console.log('Another collect or land is running; nothing was changed.'); return 1; }
  try {
    const dir = targetWorktree(ctx);
    if (!dir) return 1;
    const { types, errors } = await loadTypes(undefined, list(only) ?? undefined);
    for (const { file, error } of errors) console.log(`type ${file}: cannot load: ${error}`);
    let code = errors.length ? 1 : 0;
    for (const [name, mod] of types) {
      if (mod.slot) continue;
      const records = idsIn(S.dir('done', name)).sort().map((id) => readJson(S.done(name, id))).filter((r) => r && !r.collected);
      if (!records.length) continue;
      const touched = new Set();
      const used = [];
      for (const record of records) {
        try {
          const job = readJson(S.job(name, record.id));
          const out = record.output !== undefined ? record.output : readJson(S.out(name, record.id));
          if (!job || out === null) throw new Error('missing job or accepted output');
          if (record.outputHash === undefined) {
            // Jobs accepted before the queue began recording hashes still need a valid output.
            if (!(await mod.accept(job, out, ctx))?.ok) throw new Error('the output no longer passes acceptance');
          } else if (record.outputHash !== outputHash(out)) {
            throw new Error('the output changed after acceptance; restore the accepted output');
          }
          writeOutput(dir, (await mod.collect(job, out, ctx)) ?? [], touched);
          used.push(record);
        } catch (error) {
          code = 1;
          console.log(`${name}/${record.id}: collect failed: ${String(error?.message ?? error).split('\n')[0]}`);
        }
      }
      let sha = null;
      if (touched.size) {
        // A batch of thousands of records can exceed the OS command-line limit.
        execFileSync('git', ['-C', dir, '--literal-pathspecs', 'add', '--pathspec-from-file=-', '--pathspec-file-nul'],
          { input: `${[...touched].join('\0')}\0`, stdio: ['pipe', 'ignore', 'pipe'] });
        sha = commit(dir, touched, `Collect ${used.length} ${name} job(s)\n\n${used.map((r) => r.id).join('\n')}\n`);
      }
      for (const record of used) writeJsonAtomic(S.done(name, record.id), { ...record, collected: { at: now(), commit: sha } });
      S.event({ ev: 'collect', type: name, n: used.length, commit: sha });
      console.log(`collect ${name}: ${used.length} job(s), ${touched.size} file(s), ${sha ? `commit ${sha.slice(0, 10)}` : 'no change to commit'}`);
    }
    return code;
  } finally {
    release();
  }
}

/** A file's exact text at a revision, or null when it is not there. */
function textAt(cwd, rev, path) {
  const entry = git(cwd, '--literal-pathspecs', 'ls-tree', '-z', rev, '--', path);
  if (!entry) return null;
  if (!/^100[0-7]{3} blob /.test(entry)) throw new Error(`${path} is not a regular file at ${rev}`);
  return execFileSync('git', ['-C', cwd, 'show', `${rev}:${path}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024 });
}

/**
 * An accepted slot job that cannot land goes back to open, with the reason as a note for the next taker. Its branch
 * is moved aside (stale/<type>/<id>), so the next taker starts from the target as it is now, not from old commits
 * that would fail to land again. Returns false when the branch could not be moved; the job then stays as it was.
 */
function reopen(ctx, S, mod, record, why) {
  const { type, id } = record;
  const job = readJson(S.job(type, id));
  if (!job || record.branch !== `work/${type}/${id}`) return false;
  const tip = tryGit(ctx.root, 'rev-parse', '--verify', '--quiet', `refs/heads/${record.branch}`);
  let aside;
  if (tip) {
    if (tip !== record.head) return false;
    let name = id;
    for (let n = 2; tryGit(ctx.root, 'rev-parse', '--verify', '--quiet', `refs/heads/stale/${type}/${name}`); n++) {
      name = `${id}.${n}`;
    }
    aside = `stale/${type}/${name}`;
    // Never force a rename over a branch left by a person or an earlier attempt.
    if (tryGit(ctx.root, 'branch', '--quiet', '-m', record.branch, aside) === null) return false;
    writeJsonAtomic(join(S.dir('stale', type), `${name}.json`), { branch: aside, head: record.head });
  }
  const note = { agent: 'land', system: true, at: now(), why: `Accepted work on this job could not land (${why}) and was set aside. Do the job again from the start.`.slice(0, 500) };
  writeJsonAtomic(S.job(type, id), { ...job, notes: [...(job.notes ?? []), note] });
  removeFile(S.done(type, id));
  writeIndex(S, type, mod);
  S.event({ ev: 'reopen', type, id, agent: record.agent, head: record.head, aside, why });
  return true;
}

/** Only clean up a queue branch once no worktree uses it. Passing the accepted commit to
 * update-ref protects even a tip that changes between inspecting the branch and deleting it.
 * Return true if a later land should retry. */
function pendingCleanup(root, { branch, head }) {
  const ref = `refs/heads/${branch}`;
  const fields = '--format=%(refname)%00%(objectname)%00%(symref)%00%(worktreepath)';
  const [name, tip, symbolic, checkedOut] = git(root, 'for-each-ref', fields, ref).split('\0');
  if (name !== ref) return false;
  if (symbolic || tip !== head) {
    console.log(`branch ${branch} kept: it moved past the accepted commit`);
    return false;
  }
  if (checkedOut) return true;
  return tryGit(root, 'update-ref', '--no-deref', '-d', ref, head) === null;
}

/** Only branches recorded by reopen belong to the queue. An extra commit ends that ownership. */
function dropStale(ctx, S) {
  for (const type of subdirs(S.dir('stale'))) {
    for (const name of idsIn(S.dir('stale', type))) {
      const marker = join(S.dir('stale', type), `${name}.json`);
      const record = readJson(marker);
      if (!record?.head || record.branch !== `stale/${type}/${name}`) continue;
      if (!pendingCleanup(ctx.root, record)) removeFile(marker);
    }
  }
}

/** A job set aside as failed has no next taker, so the branch fail kept for one goes. Only when no slot has it checked
 * out and the target already holds every commit on it: a branch with commits of its own is kept for a person to read. */
function dropFailed(ctx, S, types) {
  const failed = new Set();
  for (const [name, mod] of types) if (mod.slot) for (const id of idsIn(S.dir('failed', name))) failed.add(`refs/heads/work/${name}/${id}`);
  if (!failed.size) return;
  let dropped = 0;
  const refs = git(ctx.root, 'for-each-ref', '--format=%(refname)%00%(objectname)%00%(worktreepath)', 'refs/heads/work/');
  for (const line of refs.split('\n').filter(Boolean)) {
    const [ref, tip, checkedOut] = line.split('\0');
    if (!failed.has(ref) || checkedOut) continue;
    if (tryGit(ctx.root, 'merge-base', '--is-ancestor', tip, ctx.target) === null) continue;
    if (tryGit(ctx.root, 'update-ref', '--no-deref', '-d', ref, tip) !== null) dropped++;
  }
  if (dropped) console.log(`dropped ${dropped} branch(es) of jobs set aside as failed`);
}

export async function land(ctx, { limit } = {}, lock) {
  const S = needState(ctx);
  if (limit !== undefined && (!Number.isSafeInteger(Number(limit)) || Number(limit) < 1)) throw new UsageError('--limit must be a positive integer.');
  const release = lock === ROUND ? () => {} : takeLock(join(S.locks, 'repo.lock'));
  if (!release) { console.log('Another collect or land is running; nothing was changed.'); return 1; }
  try {
    const dir = targetWorktree(ctx);
    if (!dir) return 1;
    const { types, errors } = await loadTypes();
    for (const { file, error } of errors) console.log(`type ${file}: cannot load: ${error}`);
    const pending = [];
    const leftBranches = [];
    for (const [name, mod] of types) {
      if (!mod.slot) continue;
      for (const id of idsIn(S.dir('done', name))) {
        const record = readJson(S.done(name, id));
        if (!record) continue;
        if (record.type !== name || record.id !== id || record.branch !== `work/${name}/${id}`) {
          throw new Error(`${name}/${id}: inconsistent accepted job or branch`);
        }
        if (!record.landed) pending.push({ mod, record });
        else if (record.landed.branchKept) leftBranches.push(record);
      }
    }
    for (const record of leftBranches) dropBranch(ctx, S, record, record.landed);
    dropStale(ctx, S);
    dropFailed(ctx, S, types);
    pending.sort((a, b) => (a.record.at < b.record.at ? -1 : 1));
    const todo = pending.slice(0, limit ? Number(limit) : Infinity);
    let landed = 0;
    let skipped = 0;
    let reopened = 0;
    let waiting = pending.length - todo.length;
    // Work that cannot land is never left accepted and stuck: the job goes back to open with the reason.
    const back = (mod, record, why) => {
      const ref = `${record.type}/${record.id}`;
      if (reopen(ctx, S, mod, record, why)) { reopened++; console.log(`reopen ${ref}: ${why}`); } else { skipped++; console.log(`skip ${ref}: ${why}; its branch could not be moved aside, so the job stays accepted`); }
    };
    for (let i = 0; i < todo.length; i += LAND_BATCH) {
      const batch = [];
      // Paths this batch has already put in the worktree. Until the batch is committed git cannot tell that a later
      // job changes one of them too, and applying it would silently overwrite the earlier job's work.
      const written = new Set();
      for (const { mod, record } of todo.slice(i, i + LAND_BATCH)) {
        const ref = `${record.type}/${record.id}`;
        const job = readJson(S.job(record.type, record.id));
        if (tryGit(dir, 'cat-file', '-e', `${record.head}^{commit}`) === null) { back(mod, record, `its commit ${record.head.slice(0, 10)} is gone`); continue; }
        const accepted = diffNames(dir, record.base, record.head);
        const paths = accepted.map((c) => c.path);
        const allowed = allowedBy(pathsOf(mod, job, ctx));
        const outside = paths.filter((p) => !allowed(p) || !safePath(dir, p));
        if (outside.length) { skipped++; console.log(`skip ${ref}: paths it may not change: ${outside.slice(0, 5).join(', ')}`); continue; }
        const shared = paths.filter((p) => written.has(p));
        if (shared.length) { waiting++; console.log(`wait ${ref}: another job in this batch changes ${shared.slice(0, 3).join(', ')}; it is looked at again by the next land`); continue; }
        // One or all files may already be on the target after an interrupted land or a parallel
        // job that made the same edit. Still verify the final records against the target.
        const different = new Set(paths.length ? git(dir, '--literal-pathspecs', 'diff', '--no-renames', '--name-only', '-z', 'HEAD', record.head, '--', ...paths).split('\0') : []);
        const changes = accepted.filter((c) => different.has(c.path));
        const changed = changes.map((c) => c.path);
        if (changed.length && git(dir, '--literal-pathspecs', 'ls-tree', '-z', record.head, '--', ...changed).split('\0').some((e) => e && !/^100[0-7]{3} blob /.test(e))) {
          skipped++; console.log(`skip ${ref}: a changed path is not a regular file`); continue;
        }
        // Paths the target changed too since the branch was cut. A record file (JSON) is merged key by key: a data
        // job often adds to registry/tags/<id>.json while a slot job renews another field of it. Anything else, or
        // two different changes to one value, cannot land.
        const moved = changed.length ? git(dir, '--literal-pathspecs', 'diff', '--no-renames', '--name-only', '-z', record.base, 'HEAD', '--', ...changed).split('\0').filter(Boolean) : [];
        const merged = new Map();
        let conflict = null;
        try {
          for (const path of moved) {
            const m = mergeFile(path, textAt(dir, record.base, path), textAt(dir, 'HEAD', path), textAt(dir, record.head, path));
            if (!m.ok) { conflict = `${path}: ${m.why}`; break; }
            merged.set(path, m.text);
          }
        } catch (error) {
          skipped++;
          console.log(`skip ${ref}: could not read the versions to merge: ${String(error.message).split('\n')[0]}`);
          continue;
        }
        if (conflict) { back(mod, record, `changed on ${ctx.target} since the branch was cut: ${conflict}`); continue; }
        const put = changes.filter((c) => c.status !== 'D' && !merged.has(c.path)).map((c) => c.path);
        const gone = changes.filter((c) => c.status === 'D' && !merged.has(c.path)).map((c) => c.path);
        if (put.length) git(dir, '--literal-pathspecs', 'checkout', record.head, '--', ...put);
        if (gone.length) git(dir, '--literal-pathspecs', 'rm', '--quiet', '--ignore-unmatch', '--', ...gone);
        for (const [path, text] of merged) {
          if (text === null) git(dir, '--literal-pathspecs', 'rm', '--quiet', '--ignore-unmatch', '--', path);
          else {
            mkdirSync(dirname(join(dir, path)), { recursive: true });
            writeFileSync(join(dir, path), text);
            git(dir, '--literal-pathspecs', 'add', '--', path);
          }
        }
        let verdict = { ok: true, errors: [] };
        if (typeof mod.verify === 'function') {
          try { verdict = (await mod.verify(job, { ...ctx, root: dir }, record)) ?? { ok: false, errors: ['verify returned no verdict'] }; } catch (error) { verdict = { ok: false, errors: [String(error?.message ?? error)] }; }
        }
        if (!verdict.ok) {
          revert(dir, changed);
          back(mod, record, `its check failed on ${ctx.target}: ${(verdict.errors ?? []).slice(0, 3).join('; ')}`);
          continue;
        }
        if (merged.size) console.log(`merge ${ref}: ${[...merged.keys()].slice(0, 3).join(', ')} changed on ${ctx.target} too; both changes kept`);
        if (!changed.length || (merged.size && !git(dir, '--literal-pathspecs', 'diff', '--cached', '--name-only', '--', ...changed))) {
          // A three-way merge can be a no-op when the target already contains every requested field.
          markLanded(ctx, S, record, null);
          landed++;
          continue;
        }
        for (const p of paths) written.add(p);
        batch.push(record);
      }
      if (!batch.length) continue;
      const sha = commit(dir, written, `Land ${batch.length} job(s)\n\n${batch.map((r) => `${r.type}/${r.id}`).join('\n')}\n`);
      for (const record of batch) markLanded(ctx, S, record, sha);
      landed += batch.length;
      S.event({ ev: 'land', n: batch.length, commit: sha });
      console.log(`land: ${batch.length} job(s) ${sha ? `in commit ${sha.slice(0, 10)}` : 'already on target'}`);
    }
    console.log(`Landed ${landed}, reopened ${reopened}, skipped ${skipped}, waiting ${waiting}.`);
    return skipped || errors.length ? 1 : 0;
  } finally {
    release();
  }
}

function revert(dir, paths) {
  if (paths.length) git(dir, '--literal-pathspecs', 'restore', '--source=HEAD', '--staged', '--worktree', '--', ...paths);
}

function markLanded(ctx, S, record, sha) {
  const landed = { at: now(), commit: sha };
  writeJsonAtomic(S.done(record.type, record.id), { ...record, landed });
  dropBranch(ctx, S, { ...record, landed }, landed);
}

/** Delete a landed branch when it still points at the accepted commit and no slot has it checked out. */
function dropBranch(ctx, S, record, landed) {
  const kept = pendingCleanup(ctx.root, record);
  if (kept) console.log(`branch ${record.branch} kept for now: the next land retries cleanup after slot ${record.slot} moves on`);
  if (kept !== !!landed.branchKept) writeJsonAtomic(S.done(record.type, record.id), { ...record, landed: { ...landed, branchKept: kept } });
}

// --------------------------------------------------------------------------------------------------------------- round

// Only this coordinator holds the repository and planning locks together across the whole round.
const ROUND = Symbol('round');

// Keep the compiler, index and coverage heaps separate. The registry may print thousands of paths.
function runRoundStage(dir, args, compiled) {
  const name = args[0];
  console.log(`Running ${name}`);
  const env = { ...process.env, OPENVFX_COMPILED: compiled };
  const r = spawnSync(process.execPath, args, { cwd: dir, env, windowsHide: true, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  for (const text of [r.stdout, r.stderr]) {
    if (!text?.trim()) continue;
    const lines = text.trim().split(/\r?\n/);
    for (const line of lines.slice(0, 12)) console.log(line.length > 320 ? `${line.slice(0, 320)}...` : line);
    if (lines.length > 12) console.log(`... ${lines.length - 12} more lines`);
  }
  if (r.status === 0 && !r.error) return true;
  console.error(`${name} failed (${r.error?.message ?? r.signal ?? `exit ${r.status}`}). Stopped before planning.`);
  return false;
}

export async function round(ctx) {
  const S = needState(ctx);
  const releaseRepo = takeLock(join(S.locks, 'repo.lock'), Infinity);
  if (!releaseRepo) { console.log('Another round, collect or land is running.'); return 1; }
  let releasePlan;
  try {
    releasePlan = takeLock(join(S.locks, 'plan.lock'), Infinity);
    if (!releasePlan) { console.log('Another plan is running.'); return 1; }
    const dir = targetWorktree(ctx);
    if (!dir) return 1;
    const stages = [
      ['tools/registry.mjs'],
      ['tools/presets.mjs', 'compile'],
      ['tools/keywords.mjs'],
      // The same measurement reports coverage shortfalls and writes the judge and build queues'
      // inputs. Shortfalls are expected here. The release check still requires full coverage.
      ['tools/coverage.mjs', 'gaps', '--work', ctx.work, '--check'],
    ];
    for (const [file] of stages) {
      if (!existsSync(join(dir, file))) { console.error(`Cannot run a round without ${file}.`); return 1; }
    }
    if (await collect(ctx, {}, ROUND)) return 1;
    if (await land(ctx, {}, ROUND)) return 1;
    const head = git(dir, 'rev-parse', 'HEAD');
    // A relative OPENVFX_COMPILED must resolve to the same folder in the target checkout and here.
    const { compiledDir } = await import('../lib/links.mjs');
    const compiled = compiledDir(dir);
    for (const args of stages) if (!runRoundStage(dir, args, compiled)) return 1;

    // A collector can have cached the previous registry, effects or kinds before the landing.
    const fresh = makeContext({ cwd: dir, work: ctx.work });
    if (fresh.target !== ctx.target || fresh.targetDir !== dir || git(dir, 'rev-parse', 'HEAD') !== head || !targetWorktree(fresh)) {
      console.error('The target changed during generation. Run another round before planning.');
      return 1;
    }
    const revision = fresh.registry()?.revision;
    if (!revision || fresh.readJson('registry/k/v1/manifest.json')?.registry !== revision) {
      console.error('The keyword index does not match the generated registry. Stopped before planning.');
      return 1;
    }
    for (const report of [join(compiled, 'gaps.json'), join(ctx.work, 'swarm', 'gaps.json')]) {
      if (!Array.isArray(fresh.readJson(report)?.gaps)) { console.error(`Missing or invalid gap report ${report}.`); return 1; }
    }
    const result = await plan(fresh, { strict: true }, ROUND);
    status(fresh);
    return result;
  } finally {
    releasePlan?.();
    releaseRepo();
  }
}
