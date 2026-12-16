// What a job type module receives: `ctx`, and the loader that finds the type modules.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, isAbsolute, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { workRoot } from '../lib/workroot.mjs';
import { TYPE, idsIn, makeState } from './state.mjs';

export const TYPES_DIR = join(import.meta.dirname, 'types');

export function git(cwd, ...args) {
  return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024 }).trimEnd();
}

export function tryGit(cwd, ...args) {
  try { return git(cwd, ...args); } catch { return null; }
}

/** The worktree that has `branch` checked out, or null. */
export function worktreeOf(cwd, branch) {
  const list = tryGit(cwd, 'worktree', 'list', '--porcelain');
  if (!list) return null;
  let dir = null;
  for (const line of list.split(/\r?\n/)) {
    if (line.startsWith('worktree ')) dir = resolve(line.slice(9));
    else if (line === `branch refs/heads/${branch}`) return dir;
  }
  return null;
}

/**
 * Everything the commands and the type modules share.
 * ctx = { root, work, state, target, here, readJson(path), effects(), kinds(), tags(id), registry(), git(...args), known(type) }
 *   root    the worktree with the target branch checked out (else the checkout the command runs in)
 *   here    the checkout the command runs in
 */
export function makeContext({ work, cwd = process.cwd() } = {}) {
  const roots = workRoot({ work, cwd });
  const here = tryGit(cwd, 'rev-parse', '--show-toplevel');
  const targetDir = here ? worktreeOf(here, roots.target) : null;
  const root = targetDir ?? (here ? resolve(here) : null);
  const paths = roots.state ? makeState(roots.state) : null;
  const memo = new Map();
  const once = (key, make) => { if (!memo.has(key)) memo.set(key, make()); return memo.get(key); };
  const abs = (p) => (isAbsolute(p) ? p : join(root, p));
  const readJsonAt = (p) => { try { return JSON.parse(readFileSync(abs(p), 'utf8')); } catch (error) { if (error.code === 'ENOENT') return null; throw error; } };
  return {
    root,
    here: here ? resolve(here) : null,
    targetDir,
    work: roots.work,
    explicitWork: !!work,
    state: roots.state,
    target: roots.target,
    paths,
    readJson: readJsonAt,
    /** Effect files of the target checkout: [{ id, category, file }]. */
    effects: () => once('effects', () => {
      const out = [];
      const dir = join(root, 'effects');
      for (const category of existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : []) {
        if (!category.isDirectory()) continue;
        for (const name of readdirSync(join(dir, category.name))) {
          if (!name.endsWith('.ts') || name === 'index.ts' || name.endsWith('.test.ts')) continue;
          out.push({ id: `${category.name}.${name.slice(0, -3)}`, category: category.name, file: `effects/${category.name}/${name}` });
        }
      }
      return out.sort((a, b) => (a.id < b.id ? -1 : 1));
    }),
    /** kinds/<kind>.json records, [] before the kinds exist. */
    kinds: () => once('kinds', () => {
      const dir = join(root, 'kinds');
      if (!existsSync(dir)) return [];
      return readdirSync(dir).filter((n) => n.endsWith('.json') && n !== 'kinds.json').sort().map((n) => readJsonAt(join(dir, n))).filter(Boolean);
    }),
    tags: (id) => readJsonAt(`registry/tags/${id}.json`),
    registry: () => once('registry', () => readJsonAt('registry/index.json')),
    git: (...args) => git(root, ...args),
    /** Ids of a type's jobs in any state. */
    known: (type) => new Set(paths ? idsIn(paths.dir('jobs', type)) : []),
  };
}

/** The job type modules, by file name. Returns { types: Map<type, module>, errors: [{ file, error }] }. */
export async function loadTypes(dir = process.env.OPENVFX_WORK_TYPES || TYPES_DIR, only) {
  const types = new Map();
  const errors = [];
  const files = existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.mjs') && !n.endsWith('.test.mjs')).sort() : [];
  for (const file of files) {
    const name = basename(file, '.mjs');
    if (only && !only.includes(name)) continue;
    try {
      if (!TYPE.test(name)) throw new Error('a type file name is lower-case letters, digits and hyphens');
      const mod = (await import(pathToFileURL(join(dir, file)).href)).default;
      if (!mod || mod.type !== name) throw new Error(`its default export must have type: '${name}'`);
      for (const hook of ['plan', 'brief', 'accept']) if (typeof mod[hook] !== 'function') throw new Error(`it has no ${hook}() hook`);
      if (!mod.slot && typeof mod.collect !== 'function') throw new Error('a data type (slot: false) needs a collect() hook');
      // 'tool': run by a script, never handed to an agent unless --tier tool is asked for.
      if (!['cheap', 'standard', 'strong', 'tool'].includes(mod.tier)) throw new Error('tier must be cheap, standard, strong or tool');
      types.set(name, mod);
    } catch (error) {
      errors.push({ file, error: String(error?.message ?? error).split('\n')[0] });
    }
  }
  return { types, errors };
}

export async function loadType(name) {
  const { types, errors } = await loadTypes(undefined, [name]);
  if (types.has(name)) return types.get(name);
  throw new Error(errors[0] ? `Job type ${name}: ${errors[0].error}` : `There is no job type "${name}".`);
}

/** The effect a job is about, when it names one: job.effect, job.in.effect, or job.in.id. */
export const effectOf = (job) => {
  const id = job.effect ?? job.in?.effect ?? job.in?.id;
  return typeof id === 'string' && /^[a-z0-9-]+\.[a-z0-9-]+$/.test(id) ? id : null;
};

/**
 * The paths a slot job may change. A type's own paths(job, ctx) wins; without one, the job's effect file and its
 * records (gate, review, tags).
 */
export function pathsOf(mod, job, ctx) {
  if (typeof mod.paths === 'function') return mod.paths(job, ctx);
  const id = effectOf(job);
  if (!id) return [];
  const [category, name] = id.split('.');
  return [`effects/${category}/${name}.ts`, `registry/gate/${id}.json`, `registry/review/${id}.json`, `registry/tags/${id}.json`];
}
