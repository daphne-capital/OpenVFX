#!/usr/bin/env node
// One command that says whether a commit may be released, and a pre-push hook that asks for it.
//
//   node tools/release.mjs check [--since <ref>] [--skip a,b] [--strict] [--json] [--work <dir>]
//   node tools/release.mjs hook [--remove]          install (or remove) the pre-push hook of this checkout
//   node tools/release.mjs verify-push              what the hook runs: git passes the pushed refs on stdin
//
// check runs, in order: types, tests, gate (the registry matches the sources and their gate records), coverage,
// pages, hygiene, index (builds the generated keyword index), resolve; with --since <ref>, also "drawn": which effects draw differently since <ref>. A step whose
// tool is not in this checkout is reported "not present" (a failure only with --strict). The result is stored under
// the work folder (release/<commit>.json; without a work folder, in the git folder), never committed.
// verify-push refuses a push of the target branch (git config openvfx.target, default main) unless a passing check
// is stored for exactly the commit being pushed, made on a clean checkout.
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { workRoot } from './lib/workroot.mjs';

const ROOT = resolve(import.meta.dirname, '..');
export const HOOK_MARK = '# openvfx release hook';

const node = process.execPath;
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

/** The steps of a check. `tool` is the file that must exist for the step to run. */
export function steps(root, { since } = {}) {
  const list = [
    { name: 'types', cmd: [npx, 'tsc', '--noEmit', '-p', 'tsconfig.json'], tool: 'tsconfig.json' },
    { name: 'tests', cmd: [npm, 'test', '--silent'], tool: 'package.json' },
    { name: 'gate', cmd: [node, 'tools/registry.mjs', '--verify'], tool: 'tools/registry.mjs' },
    { name: 'coverage', cmd: [node, 'tools/coverage.mjs', 'check'], tool: 'tools/coverage.mjs' },
    { name: 'pages', cmd: [node, 'tools/pages.mjs', 'check'], tool: 'tools/pages.mjs' },
    { name: 'hygiene', cmd: [node, 'tools/hygiene.mjs', 'check'], tool: 'tools/hygiene.mjs' },
    // The keyword index is generated, never committed: build it from this commit's sources, then resolve through it.
    { name: 'index', cmd: [node, 'tools/keywords.mjs'], tool: 'tools/keywords.mjs' },
    { name: 'resolve', cmd: [node, 'tools/resolve-check.mjs'], tool: 'tools/resolve-check.mjs' },
  ];
  // Not a failure: what it lists is what a reviewer should look at before the release.
  if (since) list.push({ name: 'drawn', cmd: [node, 'tools/digest.mjs', 'diff', since], tool: 'tools/digest.mjs', report: true });
  return list.map((s) => ({ ...s, present: existsSync(join(root, s.tool)) }));
}

const lastLines = (text, n) => text.trim().split(/\r?\n/).filter(Boolean).slice(-n);

/** Run the steps; returns { ok, steps: [{ name, state: pass|fail|absent|skipped|report, ms, tail }] }. */
export function runSteps(list, { root, strict = false, skip = [], run = defaultRun } = {}) {
  const out = [];
  for (const s of list) {
    if (skip.includes(s.name)) { out.push({ name: s.name, state: 'skipped', ms: 0, tail: [] }); continue; }
    if (!s.present) { out.push({ name: s.name, state: 'absent', ms: 0, tail: [`${s.tool} is not present`] }); continue; }
    const t0 = performance.now();
    const r = run(s.cmd, root);
    const tail = lastLines(`${r.stdout ?? ''}\n${r.stderr ?? ''}`, s.report ? 40 : 6);
    const state = s.report ? 'report' : r.status === 0 ? 'pass' : 'fail';
    out.push({ name: s.name, state, ms: Math.round(performance.now() - t0), tail });
  }
  const ok = out.every((s) => s.state === 'pass' || s.state === 'report' || s.state === 'skipped' || (s.state === 'absent' && !strict));
  return { ok, steps: out };
}

function defaultRun(cmd, cwd) {
  const r = spawnSync(cmd[0], cmd.slice(1), { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: process.platform === 'win32' && /\.cmd$/.test(cmd[0]) });
  return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? (r.error ? String(r.error.message) : '') };
}

const git = (cwd, ...args) => {
  const r = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
};

/** Where results are kept: <work>/release, else <git common dir>/openvfx-release. */
export function resultDir(root, work) {
  const w = workRoot({ work, cwd: root }).work;
  if (w) return join(w, 'release');
  const common = git(root, 'rev-parse', '--path-format=absolute', '--git-common-dir');
  return join(common ?? join(root, '.git'), 'openvfx-release');
}

export function saveResult(dir, result) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${result.commit}.json`), `${JSON.stringify(result, null, 1)}\n`);
}

/**
 * Decide a push from git's pre-push stdin ("<local ref> <local sha> <remote ref> <remote sha>" per line).
 * Returns [] when allowed, else the reasons.
 */
export function judgePush(stdin, { target, dir }) {
  const reasons = [];
  for (const line of stdin.split(/\r?\n/)) {
    const [localRef, sha, remoteRef] = line.trim().split(/\s+/);
    if (!remoteRef || remoteRef !== `refs/heads/${target}`) continue;
    if (/^0+$/.test(sha)) continue; // deleting the branch: not a release
    const file = join(dir, `${sha}.json`);
    if (!existsSync(file)) { reasons.push(`${target} at ${sha.slice(0, 10)}: no release check for this commit. Run: node tools/release.mjs check`); continue; }
    const r = JSON.parse(readFileSync(file, 'utf8'));
    if (r.dirty) reasons.push(`${target} at ${sha.slice(0, 10)}: the check ran with uncommitted changes. Commit, then run it again.`);
    else if (!r.ok) reasons.push(`${target} at ${sha.slice(0, 10)}: the release check failed (${r.steps.filter((s) => s.state === 'fail' || s.state === 'absent').map((s) => s.name).join(', ')}).`);
    void localRef;
  }
  return reasons;
}

export function hookScript() {
  return `#!/bin/sh\n${HOOK_MARK}: refuses a push of the target branch without a passing release check.\n` +
    'exec node "$(git rev-parse --show-toplevel)/tools/release.mjs" verify-push "$@"\n';
}

/** Install or remove the hook in the checkout at `root`. Returns a message; throws when it would overwrite. */
export function installHook(root, { remove = false } = {}) {
  const hooks = git(root, 'rev-parse', '--path-format=absolute', '--git-path', 'hooks');
  if (!hooks) throw new Error('not a git checkout');
  const file = join(hooks, 'pre-push');
  const ours = existsSync(file) && readFileSync(file, 'utf8').includes(HOOK_MARK);
  if (remove) {
    if (!existsSync(file)) return 'no pre-push hook installed';
    if (!ours) throw new Error(`${file} is not this tool's hook: left as it is`);
    rmSync(file);
    return `removed ${file}`;
  }
  if (existsSync(file) && !ours) throw new Error(`${file} exists and is not this tool's hook: remove it first or merge it by hand`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, hookScript());
  try { chmodSync(file, 0o755); } catch {}
  return `installed ${file}`;
}

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!a.startsWith('--')) o._.push(a);
    else if (argv[i + 1] && !argv[i + 1].startsWith('--')) o[a.slice(2)] = argv[(i += 1)];
    else o[a.slice(2)] = true;
  }
  return o;
}

async function main(argv) {
  const o = args(argv);
  const cmd = o._[0];
  if (cmd === 'check') {
    const commit = git(ROOT, 'rev-parse', 'HEAD');
    const dirty = (git(ROOT, 'status', '--porcelain', '--untracked-files=no') ?? '') !== '';
    const list = steps(ROOT, { since: typeof o.since === 'string' ? o.since : null });
    const res = runSteps(list, { root: ROOT, strict: !!o.strict, skip: typeof o.skip === 'string' ? o.skip.split(',') : [] });
    const result = { v: 1, commit, dirty, ok: res.ok, strict: !!o.strict, since: o.since ?? null, at: new Date().toISOString(), steps: res.steps };
    if (commit) saveResult(resultDir(ROOT, o.work), result);
    if (o.json) { console.log(JSON.stringify(result)); return res.ok ? 0 : 1; }
    for (const s of res.steps) {
      const label = { pass: 'pass', fail: 'FAIL', absent: 'not present', skipped: 'skipped', report: 'report' }[s.state];
      console.log(`${s.name.padEnd(9)} ${label.padEnd(12)} ${s.ms ? `${(s.ms / 1000).toFixed(1)} s` : ''}`);
      if (s.state === 'fail' || s.state === 'absent') for (const l of s.tail) console.log(`          ${l}`);
      if (s.state === 'report') {
        const changed = s.tail.filter((l) => / (changed|added|removed)/.test(l));
        console.log(changed.length ? `          nothing drawn changed since ${o.since} except these effects:` : `          nothing drawn changed since ${o.since}`);
        for (const l of changed) console.log(`            ${l}`);
      }
    }
    console.log(`release check ${res.ok ? 'passed' : 'failed'} for ${commit?.slice(0, 10)}${dirty ? ' (uncommitted changes: a push will not accept this result)' : ''}`);
    return res.ok ? 0 : 1;
  }
  if (cmd === 'hook') {
    try { console.log(installHook(ROOT, { remove: !!o.remove })); return 0; } catch (error) { console.error(error.message); return 1; }
  }
  if (cmd === 'verify-push') {
    const stdin = readFileSync(0, 'utf8');
    const { target } = workRoot({ cwd: ROOT });
    const reasons = judgePush(stdin, { target, dir: resultDir(ROOT, o.work) });
    for (const r of reasons) console.error(`push refused: ${r}`);
    return reasons.length ? 1 : 0;
  }
  console.error('usage: node tools/release.mjs check [--since <ref>] [--skip a,b] [--strict] [--json] | hook [--remove] | verify-push');
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
