// The work queue's files under <work>/swarm/work/, and the few primitives every command builds on.
//
//   jobs/<type>/<id>.json      a job, written once by `plan` (only `fail` adds notes to it)
//   jobs/<type>.index.json     the type's open jobs in priority order, rewritten by `plan` (what `next` reads)
//   claims/<type>/<id>.json    who holds the job; created with the exclusive flag, so two agents never share one
//   out/<type>/<id>.json       a data job's output, written by the agent
//   done/<type>/<id>.json      who, when, stats and the accepted data hash, or for slot jobs the branch, base and head
//   failed/<type>/<id>.json    a job given back too often; no longer offered
//   log.jsonl                  one line per event (claim, accept, reject, fail, reap, collect, land)
//   locks/                     plan.lock, repo.lock, agent, slot, effect, job and browser locks
import { createHash, randomUUID } from 'node:crypto';
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, renameSync, unlinkSync, writeSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;
export const TYPE = /^[a-z][a-z0-9-]{0,40}$/;
export const MAX_FAILS = 3;
export const LEASE_MINUTES = 90;

/** Bind collection to the exact JSON value that passed the data job's checks. */
export const outputHash = (out) => createHash('sha256').update(JSON.stringify(out)).digest('hex');

export function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

export function readJson(path) {
  for (let attempt = 0; ; attempt++) {
    try {
      return JSON.parse(readFileSync(path, 'utf8'));
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      // A file being created with the exclusive flag can be read empty for a moment; a rename can hold it briefly.
      if (attempt >= 5) throw new Error(`Cannot read ${path}: ${error.message}`);
      sleepSync(20 + attempt * 20);
    }
  }
}

/** Write a JSON file so that readers see the old or the new content, never half of it. */
export function writeJsonAtomic(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = join(dirname(path), `.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`);
  const fd = openSync(tmp, 'wx');
  try { writeSync(fd, `${JSON.stringify(value, null, 2)}\n`); } finally { closeSync(fd); }
  for (let attempt = 0; ; attempt++) {
    try {
      renameSync(tmp, path);
      return;
    } catch (error) {
      // Windows refuses to replace a file another process has open for a moment.
      if (attempt >= 20 || !['EPERM', 'EACCES', 'EBUSY'].includes(error.code)) {
        try { unlinkSync(tmp); } catch {}
        throw error;
      }
      sleepSync(10 + attempt * 10);
    }
  }
}

/** Create a file only if it does not exist. Returns false when someone else made it first. */
export function createExclusive(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  let fd;
  try {
    fd = openSync(path, 'wx');
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  }
  try { writeSync(fd, `${JSON.stringify(value, null, 2)}\n`); } finally { closeSync(fd); }
  return true;
}

export function removeFile(path) {
  try { unlinkSync(path); return true; } catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

/** Job ids in a state folder, from file names only. */
export function idsIn(dir) {
  try {
    return readdirSync(dir).filter((n) => n.endsWith('.json') && !n.startsWith('.')).map((n) => n.slice(0, -5));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

export function subdirs(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

export function makeState(state) {
  const p = {
    root: state,
    job: (type, id) => join(state, 'jobs', type, `${id}.json`),
    index: (type) => join(state, 'jobs', `${type}.index.json`),
    claim: (type, id) => join(state, 'claims', type, `${id}.json`),
    out: (type, id) => join(state, 'out', type, `${id}.json`),
    done: (type, id) => join(state, 'done', type, `${id}.json`),
    failed: (type, id) => join(state, 'failed', type, `${id}.json`),
    dir: (kind, type) => (type ? join(state, kind, type) : join(state, kind)),
    log: join(state, 'log.jsonl'),
    locks: join(state, 'locks'),
  };
  p.event = (event) => {
    mkdirSync(state, { recursive: true });
    appendFileSync(p.log, `${JSON.stringify({ at: new Date().toISOString(), ...event })}\n`);
  };
  p.events = () => {
    let text = '';
    try { text = readFileSync(p.log, 'utf8'); } catch {}
    const out = [];
    for (const line of text.split('\n')) {
      if (!line) continue;
      try { out.push(JSON.parse(line)); } catch {}
    }
    return out;
  };
  return p;
}

/**
 * A lock held across a command. Pass Infinity for work that must finish before another process can take over.
 * Returns a release function, or null when another live process holds it.
 */
export function takeLock(path, staleMinutes = 30) {
  const mine = { pid: process.pid, at: new Date().toISOString(), token: randomUUID(), ...(staleMinutes === Infinity ? { untilExit: true } : {}) };
  for (let attempt = 0; attempt < 2; attempt++) {
    if (createExclusive(path, mine)) {
      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        process.off('exit', release);
        if (readJson(path)?.token === mine.token) removeFile(path);
      };
      process.once('exit', release);
      return release;
    }
    const held = readJson(path);
    if (!held) continue; // The holder released it while we looked. Never unlink a successor's lock.
    if (alive(held.pid) && (held.untilExit || Date.now() - Date.parse(held.at) < staleMinutes * 60_000)) return null;
    // Two workers may spot the same dead process. Only one may remove its lock. Re-read after
    // acquiring the recovery lock, since the first worker may already have installed a successor.
    const release = takeLock(`${path}.recover`, Infinity);
    if (!release) return null;
    try {
      const current = readJson(path);
      if (current && current.pid === held.pid && current.at === held.at && current.token === held.token) removeFile(path);
    } finally {
      release();
    }
  }
  return null;
}

/** Serialize changes to one job, including the claim, give-back, acceptance and lease checks. */
export const jobLock = (S, type, id) => takeLock(join(S.locks, 'jobs', type, `${id.toLowerCase()}.lock`), Infinity);

export function alive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; }
}

/** Glob to a regular expression over forward-slash paths: **, *, ? and {a,b}. */
export function globRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      if (glob[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i += 1; }
    } else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else if (c === '{') {
      const end = glob.indexOf('}', i);
      if (end < 0) { re += '\\{'; continue; }
      re += `(?:${glob.slice(i + 1, end).split(',').map((s) => s.replace(/[.+^$()|[\]\\]/g, '\\$&').replaceAll('*', '[^/]*')).join('|')})`;
      i = end;
    } else re += c.replace(/[.+^$()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

export const allowedBy = (globs) => {
  const res = globs.map(globRegExp);
  return (path) => res.some((r) => r.test(path));
};
