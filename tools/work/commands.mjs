// The work queue's commands. tools/work.mjs parses the command line and calls these; each prints its own lines and
// returns the exit code: 0 done, 1 refused or rejected, 2 usage, 3 no work.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, normalize, relative } from 'node:path';
import { effectOf, git, loadType, loadTypes, pathsOf, tryGit } from './context.mjs';
import {
  ID, LEASE_MINUTES, MAX_FAILS, allowedBy, createExclusive, idsIn, readJson, removeFile, subdirs, takeLock, writeJsonAtomic,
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
    const [type, id] = ref.split('/');
    if (!ID.test(id ?? '') || !existsSync(S.job(type, id))) throw new UsageError(`There is no job ${ref}.`);
    return { type, id };
  }
  const found = subdirs(S.dir('jobs')).filter((type) => existsSync(S.job(type, ref)));
  if (found.length !== 1) throw new UsageError(found.length ? `${ref} is a job of several types (${found.join(', ')}); name it as <type>/${ref}.` : `There is no job ${ref}.`);
  return { type: found[0], id: ref };
}

const stateOf = (S, type, id) =>
  existsSync(S.done(type, id)) ? 'done' : existsSync(S.failed(type, id)) ? 'failed' : existsSync(S.claim(type, id)) ? 'claimed' : 'open';

function heldBy(ctx, type, id, agent) {
  const claim = readJson(needState(ctx).claim(type, id));
  if (!claim) return { error: `You do not hold ${type}/${id}: it is ${stateOf(ctx.paths, type, id)}. Run next for a job.` };
  if (claim.agent !== agent) return { error: `${type}/${id} is held by ${claim.agent}, not ${agent}.` };
  return { claim };
}

// ---------------------------------------------------------------------------------------------------------------- plan

export async function plan(ctx, { types: only, limit } = {}) {
  const S = needState(ctx);
  const release = takeLock(join(S.locks, 'plan.lock'), 60);
  if (!release) { console.log('Another plan is running; nothing was changed.'); return 1; }
  try {
    const names = list(only);
    const { types, errors } = await loadTypes(undefined, names ?? undefined);
    for (const { file, error } of errors) console.log(`type ${file}: cannot load: ${error}`);
    const max = limit ? Number(limit) : Infinity;
    let total = 0;
    for (const [name, mod] of types) {
      // Example types make jobs only when asked for by name.
      if (mod.example && !names?.includes(name)) continue;
      let wanted = [];
      try {
        wanted = (await mod.plan(ctx)) ?? [];
        if (!Array.isArray(wanted)) throw new Error('plan() must return an array');
      } catch (error) {
        console.log(`type ${name}: plan failed: ${String(error?.message ?? error).split('\n')[0]}`);
        continue;
      }
      const known = ctx.known(name);
      let added = 0;
      const bad = [];
      for (const job of wanted) {
        if (added >= max) break;
        if (!job || !ID.test(String(job.id ?? ''))) { bad.push(String(job?.id)); continue; }
        if (known.has(job.id)) continue;
        known.add(job.id);
        const { id, in: input, priority = 0, ...rest } = job;
        if (createExclusive(S.job(name, id), { v: 1, ...rest, id, type: name, in: input ?? null, priority: Number(priority) || 0, at: now() })) added++;
      }
      if (bad.length) console.log(`type ${name}: ${bad.length} job(s) with an invalid id skipped (first: ${bad[0]})`);
      writeIndex(S, name, mod);
      total += added;
      console.log(`type ${name}: ${added} new job(s)`);
    }
    console.log(`${total} new job(s) planned.`);
    return 0;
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
  writeJsonAtomic(S.index(type), { v: 1, type, tier: mod.tier, slot: !!mod.slot, example: !!mod.example, at: now(), jobs });
}

// ---------------------------------------------------------------------------------------------------------------- next

function claimsOf(S) {
  const out = [];
  for (const type of subdirs(S.dir('claims'))) {
    for (const id of idsIn(S.dir('claims', type))) {
      let claim = null;
      try { claim = readJson(S.claim(type, id)); } catch {}
      if (claim) out.push({ type, id, ...claim });
    }
  }
  return out;
}

export async function next(ctx, { agent, slot, tier, types: only, noRegistry } = {}) {
  const S = needState(ctx);
  if (!agent || typeof agent !== 'string' || !ID.test(agent)) throw new UsageError('next needs --agent <name> (letters, digits, dot, dash, underscore).');
  if (slot !== undefined && !/^[a-z0-9][a-z0-9-]{0,40}$/i.test(String(slot))) throw new UsageError('--slot is letters, digits and hyphens.');
  const claims = claimsOf(S);

  // 1. A job this agent already holds.
  const mine = claims.find((c) => c.agent === agent);
  if (mine) return show(ctx, mine.type, mine.id, mine, 'You already hold this job.');

  // 2. A slot job left open in this agent's slot: only the agent in that slot may take it.
  if (slot !== undefined) {
    const left = claims.find((c) => c.slot !== undefined && String(c.slot) === String(slot));
    if (left) {
      const claim = { ...left, agent, beat: now(), from: left.agent };
      writeJsonAtomic(S.claim(left.type, left.id), claim);
      S.event({ ev: 'takeover', type: left.type, id: left.id, agent, from: left.agent, slot: String(slot) });
      return show(ctx, left.type, left.id, claim, `Slot ${slot} already holds this job (taken over from ${left.agent}); finish it first.`);
    }
  }

  // 3. The highest-priority open job of the types this agent may take.
  const tiers = list(tier);
  const names = list(only);
  const candidates = [];
  for (const file of idsIn(S.dir('jobs')).filter((n) => n.endsWith('.index')).map((n) => n.slice(0, -6))) {
    const index = readJson(S.index(file));
    if (!index || !Array.isArray(index.jobs)) continue;
    if (index.slot && slot === undefined) continue;
    if (tiers && !tiers.includes(index.tier)) continue;
    if (index.tier === 'tool' && !tiers?.includes('tool')) continue;
    if (names && !names.includes(index.type)) continue;
    const taken = new Set([...idsIn(S.dir('claims', index.type)), ...idsIn(S.dir('done', index.type)), ...idsIn(S.dir('failed', index.type))]);
    let n = 0;
    for (const [id, priority, avoid] of index.jobs) {
      if (taken.has(id)) continue;
      if (Array.isArray(avoid) && avoid.some((a) => String(a).trim().toLowerCase() === agent.toLowerCase())) continue;
      candidates.push({ type: index.type, id, priority, slot: index.slot });
      if (++n >= 64) break;
    }
  }
  candidates.sort((a, b) => b.priority - a.priority || (a.id < b.id ? -1 : a.id > b.id ? 1 : a.type < b.type ? -1 : 1));
  for (const c of candidates) {
    const claim = { v: 1, id: c.id, type: c.type, agent, at: now(), beat: now(), ...(c.slot ? { slot: String(slot) } : {}) };
    if (!createExclusive(S.claim(c.type, c.id), claim)) continue;
    // A job finished between reading the folders and claiming it is not taken twice.
    if (existsSync(S.done(c.type, c.id)) || existsSync(S.failed(c.type, c.id)) || !existsSync(S.job(c.type, c.id))) {
      removeFile(S.claim(c.type, c.id));
      continue;
    }
    if (c.slot) {
      const opened = openSlotJob(ctx, c.type, c.id, String(slot), claim, { noRegistry });
      if (!opened.ok) {
        removeFile(S.claim(c.type, c.id));
        console.log(`Could not open ${c.type}/${c.id} in slot ${slot}; the job stays open.\n${opened.error}`);
        return 1;
      }
      Object.assign(claim, opened.fields);
      writeJsonAtomic(S.claim(c.type, c.id), claim);
    }
    S.event({ ev: 'claim', type: c.type, id: c.id, agent, ...(c.slot ? { slot: String(slot) } : {}) });
    return show(ctx, c.type, c.id, claim, null);
  }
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
  lines.push(`INPUT ${S.job(type, id)} (field "in")`);
  if (mod.slot) {
    lines.push(`SLOT ${claim.slot}: work in ${claim.dir ?? '(see tools/slot.mjs status)'} on branch ${claim.branch}; commit your work there`);
    lines.push(`MAY CHANGE ${pathsOf(mod, job, ctx).join(', ') || '(nothing: the type names no paths)'}`);
  } else {
    mkdirSync(dirname(S.out(type, id)), { recursive: true }); // the agent writes one file there: the folder must exist
    lines.push(`OUTPUT ${S.out(type, id)}`);
  }
  for (const note of job.notes ?? []) lines.push(`NOTE from ${note.agent} (${note.at.slice(0, 16)}): ${note.why}`);
  lines.push('---');
  let brief;
  try { brief = String(await mod.brief(job, ctx)); } catch (error) { brief = `(The brief for ${type} failed: ${String(error?.message ?? error).split('\n')[0]}. Give the job back with fail.)`; }
  const body = brief.replace(/\s+$/, '').split(/\r?\n/);
  lines.push(...body.slice(0, BRIEF_LINES));
  if (body.length > BRIEF_LINES) lines.push(`(brief cut at ${BRIEF_LINES} lines)`);
  lines.push('---');
  lines.push(`DONE  node tools/work.mjs done ${ref} --agent ${agent}`);
  lines.push(`GIVE BACK  node tools/work.mjs fail ${ref} --agent ${agent} --why "<what stopped you>"`);
  lines.push(`LONG JOB  node tools/work.mjs beat ${ref}   (at least every ${LEASE_MINUTES / 2} minutes)`);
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
  const S = needState(ctx);
  if (!agent) throw new UsageError('done needs --agent <name>.');
  const { type, id } = parseRef(ctx, ref);
  const held = heldBy(ctx, type, id, agent);
  if (held.error) { console.log(held.error); return 1; }
  const mod = await loadType(type);
  const job = readJson(S.job(type, id));
  let out;
  let errors = [];
  if (mod.slot) {
    const checked = slotCheck(ctx, mod, job, held.claim);
    errors = checked.errors;
    out = checked.out;
  } else {
    try {
      out = readJson(S.out(type, id));
      if (out === null) errors.push(`No output at ${S.out(type, id)}.`);
    } catch (error) {
      errors.push(`The output is not valid JSON: ${error.message.split('\n')[0]}`);
    }
  }
  let stats;
  if (errors.length === 0) {
    try {
      const verdict = (await mod.accept(job, out, ctx)) ?? {};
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
  writeJsonAtomic(S.done(type, id), record);
  removeFile(S.claim(type, id));
  S.event({ ev: 'accept', type, id, agent });
  console.log(`ACCEPTED ${type}/${id}.${mod.slot ? ' Its branch lands with the next land.' : ''} Run next for another job.`);
  return 0;
}

// ---------------------------------------------------------------------------------------------------------- fail, beat

export async function fail(ctx, ref, { agent, why } = {}) {
  const S = needState(ctx);
  if (!agent) throw new UsageError('fail needs --agent <name>.');
  if (!why || typeof why !== 'string' || !why.trim()) throw new UsageError('fail needs --why "<what stopped you>"; the next taker reads it.');
  const { type, id } = parseRef(ctx, ref);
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
  if (notes.length >= MAX_FAILS) writeJsonAtomic(S.failed(type, id), { v: 1, id, type, at: now(), notes });
  removeFile(S.claim(type, id));
  S.event({ ev: 'fail', type, id, agent });
  console.log(notes.length >= MAX_FAILS ? `${type}/${id} was given back ${notes.length} times; it is set aside as failed.` : `${type}/${id} is open again with your note.`);
  return 0;
}

export function beat(ctx, ref) {
  const S = needState(ctx);
  const { type, id } = parseRef(ctx, ref);
  const claim = readJson(S.claim(type, id));
  if (!claim) { console.log(`${type}/${id} is not claimed.`); return 1; }
  writeJsonAtomic(S.claim(type, id), { ...claim, beat: now() });
  console.log(`${type}/${id}: claim kept alive for ${claim.agent}.`);
  return 0;
}

// ---------------------------------------------------------------------------------------------------------------- reap

export function reap(ctx, { minutes = LEASE_MINUTES } = {}) {
  const S = needState(ctx);
  const lease = Number(minutes);
  let freed = 0;
  const kept = [];
  for (const c of claimsOf(S)) {
    if (minutesSince(c.beat ?? c.at) <= lease) continue;
    if (c.slot !== undefined) { kept.push(c); continue; }
    if (removeFile(S.claim(c.type, c.id))) {
      freed++;
      S.event({ ev: 'reap', type: c.type, id: c.id, agent: c.agent });
    }
  }
  console.log(`Freed ${freed} stale claim(s).`);
  for (const c of kept.slice(0, 20)) console.log(`slot job kept: ${c.type}/${c.id} (${c.agent}, slot ${c.slot}, ${Math.round(minutesSince(c.beat ?? c.at))} min): only the next agent in slot ${c.slot} takes it`);
  return 0;
}

// -------------------------------------------------------------------------------------------------------------- status

export function status(ctx, { json, minutes = LEASE_MINUTES } = {}) {
  const S = needState(ctx);
  const lease = Number(minutes);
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
  const left = git(ctx.targetDir, 'status', '--porcelain', '--untracked-files=all').split(/\r?\n/).filter(Boolean);
  if (left.length) {
    console.log(`The target worktree ${ctx.targetDir} (${ctx.target}) has uncommitted changes; nothing was changed.\n  ${left.slice(0, 8).join('\n  ')}`);
    return null;
  }
  return ctx.targetDir;
}

function safePath(root, path) {
  if (typeof path !== 'string' || !path || isAbsolute(path)) return null;
  const clean = normalize(path).replaceAll('\\', '/');
  if (clean.startsWith('../') || clean === '..' || clean.startsWith('.git/')) return null;
  return relative(root, join(root, clean)).replaceAll('\\', '/') === clean ? clean : null;
}

function commit(dir, message) {
  execFileSync('git', ['-C', dir, 'commit', '--quiet', '--no-verify', '-F', '-'], { input: message, stdio: ['pipe', 'ignore', 'pipe'] });
  return git(dir, 'rev-parse', 'HEAD');
}

export async function collect(ctx, { types: only } = {}) {
  const S = needState(ctx);
  const dir = targetWorktree(ctx);
  if (!dir) return 1;
  const release = takeLock(join(S.locks, 'repo.lock'));
  if (!release) { console.log('Another collect or land is running; nothing was changed.'); return 1; }
  try {
    const { types, errors } = await loadTypes(undefined, list(only) ?? undefined);
    for (const { file, error } of errors) console.log(`type ${file}: cannot load: ${error}`);
    let code = 0;
    for (const [name, mod] of types) {
      if (mod.slot) continue;
      const records = idsIn(S.dir('done', name)).sort().map((id) => readJson(S.done(name, id))).filter((r) => r && !r.collected);
      if (!records.length) continue;
      const touched = new Set();
      const used = [];
      for (const record of records) {
        const job = readJson(S.job(name, record.id));
        const out = readJson(S.out(name, record.id));
        try {
          const files = (await mod.collect(job, out, ctx)) ?? [];
          for (const f of files) {
            const path = safePath(dir, f.path);
            if (!path) throw new Error(`refuses the path ${f.path}`);
            const text = f.json !== undefined ? `${JSON.stringify(f.json, null, 2)}\n` : String(f.text ?? '');
            mkdirSync(dirname(join(dir, path)), { recursive: true });
            writeFileSync(join(dir, path), text);
            touched.add(path);
          }
          used.push(record);
        } catch (error) {
          code = 1;
          console.log(`${name}/${record.id}: collect failed: ${String(error?.message ?? error).split('\n')[0]}`);
        }
      }
      let sha = null;
      if (touched.size) {
        git(dir, 'add', '--', ...touched);
        if (tryGit(dir, 'diff', '--cached', '--quiet') === null) {
          sha = commit(dir, `Collect ${used.length} ${name} job(s)\n\n${used.map((r) => r.id).join('\n')}\n`);
        }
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

export async function land(ctx, { limit } = {}) {
  const S = needState(ctx);
  const dir = targetWorktree(ctx);
  if (!dir) return 1;
  const release = takeLock(join(S.locks, 'repo.lock'));
  if (!release) { console.log('Another collect or land is running; nothing was changed.'); return 1; }
  try {
    const { types } = await loadTypes();
    const pending = [];
    const leftBranches = [];
    for (const [name, mod] of types) {
      if (!mod.slot) continue;
      for (const id of idsIn(S.dir('done', name))) {
        const record = readJson(S.done(name, id));
        if (!record) continue;
        if (!record.landed) pending.push({ mod, record });
        else if (record.landed.branchKept) leftBranches.push(record);
      }
    }
    for (const record of leftBranches) dropBranch(ctx, S, record, record.landed);
    pending.sort((a, b) => (a.record.at < b.record.at ? -1 : 1));
    const todo = pending.slice(0, limit ? Number(limit) : Infinity);
    let landed = 0;
    let skipped = 0;
    for (let i = 0; i < todo.length; i += LAND_BATCH) {
      const batch = [];
      for (const { mod, record } of todo.slice(i, i + LAND_BATCH)) {
        const ref = `${record.type}/${record.id}`;
        const job = readJson(S.job(record.type, record.id));
        if (tryGit(dir, 'cat-file', '-e', `${record.head}^{commit}`) === null) { skipped++; console.log(`skip ${ref}: its commit ${record.head.slice(0, 10)} is gone`); continue; }
        const changes = diffNames(dir, record.base, record.head);
        const paths = changes.map((c) => c.path);
        const allowed = allowedBy(pathsOf(mod, job, ctx));
        const outside = paths.filter((p) => !allowed(p));
        if (outside.length) { skipped++; console.log(`skip ${ref}: paths it may not change: ${outside.slice(0, 5).join(', ')}`); continue; }
        if (!paths.length || tryGit(dir, 'diff', '--quiet', 'HEAD', record.head, '--', ...paths) !== null) {
          // Already on the target (an earlier land stopped before recording it).
          markLanded(ctx, S, record, null);
          landed++;
          continue;
        }
        const moved = git(dir, 'diff', '--name-only', record.base, 'HEAD', '--', ...paths).split(/\r?\n/).filter(Boolean);
        if (moved.length) { skipped++; console.log(`skip ${ref}: changed on ${ctx.target} since the branch was cut: ${moved.slice(0, 5).join(', ')}`); continue; }
        const put = changes.filter((c) => c.status !== 'D').map((c) => c.path);
        const gone = changes.filter((c) => c.status === 'D').map((c) => c.path);
        if (put.length) git(dir, 'checkout', record.head, '--', ...put);
        if (gone.length) git(dir, 'rm', '--quiet', '--ignore-unmatch', '--', ...gone);
        let verdict = { ok: true, errors: [] };
        if (typeof mod.verify === 'function') {
          try { verdict = (await mod.verify(job, { ...ctx, root: dir })) ?? verdict; } catch (error) { verdict = { ok: false, errors: [String(error?.message ?? error)] }; }
        }
        if (!verdict.ok) {
          revert(dir, paths);
          skipped++;
          console.log(`skip ${ref}: its check failed on ${ctx.target}: ${(verdict.errors ?? []).slice(0, 3).join('; ')}`);
          continue;
        }
        batch.push(record);
      }
      if (!batch.length) continue;
      const sha = commit(dir, `Land ${batch.length} job(s)\n\n${batch.map((r) => `${r.type}/${r.id}`).join('\n')}\n`);
      for (const record of batch) markLanded(ctx, S, record, sha);
      landed += batch.length;
      S.event({ ev: 'land', n: batch.length, commit: sha });
      console.log(`land: ${batch.length} job(s) in commit ${sha.slice(0, 10)}`);
    }
    console.log(`Landed ${landed}, skipped ${skipped}, waiting ${pending.length - todo.length}.`);
    return skipped ? 1 : 0;
  } finally {
    release();
  }
}

function revert(dir, paths) {
  for (const path of paths) {
    if (tryGit(dir, 'cat-file', '-e', `HEAD:${path}`) !== null) git(dir, 'checkout', 'HEAD', '--', path);
    else {
      tryGit(dir, 'rm', '--quiet', '--cached', '--force', '--ignore-unmatch', '--', path);
      try { unlinkSync(join(dir, path)); } catch {}
    }
  }
}

function markLanded(ctx, S, record, sha) {
  const landed = { at: now(), commit: sha };
  writeJsonAtomic(S.done(record.type, record.id), { ...record, landed });
  dropBranch(ctx, S, { ...record, landed }, landed);
}

/** Delete a landed branch when it still points at the accepted commit and no slot has it checked out. */
function dropBranch(ctx, S, record, landed) {
  const tip = tryGit(ctx.root, 'rev-parse', '--verify', '--quiet', `refs/heads/${record.branch}`);
  let kept = false;
  if (tip && tip === record.head) kept = tryGit(ctx.root, 'branch', '--quiet', '-D', record.branch) === null;
  else if (tip) console.log(`branch ${record.branch} kept: it moved past the accepted commit`);
  if (kept) console.log(`branch ${record.branch} kept for now: it is checked out (in slot ${record.slot}); the next land deletes it`);
  if (kept !== !!landed.branchKept) writeJsonAtomic(S.done(record.type, record.id), { ...record, landed: { ...landed, branchKept: kept } });
}

// --------------------------------------------------------------------------------------------------------------- round

export async function round(ctx) {
  const results = {};
  results.collect = await collect(ctx, {});
  results.land = await land(ctx, {});
  const dir = ctx.targetDir ?? ctx.root;
  for (const [name, args] of [['registry', ['tools/registry.mjs']], ['coverage', ['tools/coverage.mjs', 'check']]]) {
    if (!existsSync(join(dir, args[0]))) { console.log(`${name}: ${args[0]} not here, skipped`); continue; }
    try {
      const text = execFileSync(process.execPath, args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      console.log(`${name}: ${text.trim().split('\n').slice(-3).join(' | ')}`);
      results[name] = 0;
    } catch (error) {
      console.log(`${name}: exit ${error.status}: ${String(error.stdout || error.stderr || error.message).trim().split('\n').slice(-3).join(' | ')}`);
      results[name] = error.status ?? 1;
    }
  }
  results.plan = await plan(ctx, {});
  status(ctx, {});
  // Coverage gaps are expected (plan turns them into jobs); a refused collect or land, or a failed plan, is not.
  return [results.collect, results.land, results.plan].some((c) => c !== 0) ? 1 : 0;
}
