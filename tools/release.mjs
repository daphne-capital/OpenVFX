#!/usr/bin/env node
// One command that says whether a commit may be released, and a pre-push hook that asks for it.
//
//   node tools/release.mjs check [--since <ref>] [--skip a,b] [--strict] [--json] [--logs] [--work <dir>]
//   node tools/release.mjs hook [--remove]          install (or remove) the pre-push hook of this checkout
//   node tools/release.mjs verify-push              what the hook runs: git passes the pushed refs on stdin
//
// Run after npm install. Prepare the index and browser bundle before any tests use them, including the
// public quickstart on a fresh checkout. With --since <ref>, also report which effects draw differently.
// --logs keeps full output under .work/release/<commit>/. The summary lives under <work>/release/<commit>.json
// or in the git folder. Partial checks are useful diagnostics. Only a complete, clean check of the exact commit
// permits a push of the target branch (git config openvfx.target, default main).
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
    { name: 'gate', cmd: [node, 'tools/registry.mjs', '--verify'], tool: 'tools/registry.mjs' },
    { name: 'compile', cmd: [node, 'tools/presets.mjs', 'compile'], tool: 'tools/presets.mjs' },
    // Both inputs of the browser acceptance trial must describe the registry verified above.
    { name: 'index', cmd: [node, 'tools/keywords.mjs'], tool: 'tools/keywords.mjs' },
    { name: 'bundle', cmd: [node, 'tools/prebuilt.mjs'], tool: 'tools/prebuilt.mjs' },
    { name: 'tests', cmd: [npm, 'test', '--silent'], tool: 'package.json' },
    { name: 'coverage', cmd: [node, 'tools/coverage.mjs', 'check'], tool: 'tools/coverage.mjs' },
    { name: 'pages', cmd: [node, 'tools/pages.mjs', 'check'], tool: 'tools/pages.mjs' },
    { name: 'hygiene', cmd: [node, 'tools/hygiene.mjs', 'check'], tool: 'tools/hygiene.mjs' },
    { name: 'resolve', cmd: [node, 'tools/resolve-check.mjs'], tool: 'tools/resolve-check.mjs' },
  ];
  // Not a failure: what it lists is what a reviewer should look at before the release.
  if (since) list.push({ name: 'drawn', cmd: [node, 'tools/digest.mjs', 'diff', since], tool: 'tools/digest.mjs', report: true });
  return list.map((s) => ({ ...s, present: existsSync(join(root, s.tool)) }));
}

function summary(text, state) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (state === 'report') return lines.slice(-40);
  if (state === 'pass') return lines.slice(-6);
  // The last lines of TAP are only counts. Keep the failing names and their errors in the small summary too.
  const errors = [];
  for (const [i, line] of lines.entries()) {
    if (/^\s*(?:not ok |\u2716 |error:|FATAL ERROR:)/.test(line)) {
      errors.push(line);
      if (/error:\s*\|\s*$/.test(line) && lines[i + 1]) errors.push(lines[i + 1]);
    }
    if (errors.length >= 24) break;
  }
  return [...new Set([...(errors.length ? errors : lines.slice(0, 3)), ...lines.slice(-10)])].map((line) => line.slice(0, 500));
}

/** Run the steps; returns { ok, steps: [{ name, state: pass|fail|absent|skipped|report, ms, tail }] }. */
export function runSteps(list, { root, strict = false, skip = [], run = defaultRun, logDir, onStart } = {}) {
  const out = [];
  if (logDir) mkdirSync(logDir, { recursive: true });
  for (const s of list) {
    if (skip.includes(s.name)) { out.push({ name: s.name, state: 'skipped', ms: 0, tail: [] }); continue; }
    if (!s.present) { out.push({ name: s.name, state: 'absent', ms: 0, tail: [`${s.tool} is not present`] }); continue; }
    onStart?.(s.name);
    const t0 = performance.now();
    const r = run(s.cmd, root);
    const text = `${r.stdout ?? ''}\n${r.stderr ?? ''}`;
    if (logDir) writeFileSync(join(logDir, `${s.name}.log`), text);
    const state = s.report ? 'report' : r.status === 0 ? 'pass' : 'fail';
    out.push({ name: s.name, state, ms: Math.round(performance.now() - t0), tail: summary(text, state) });
  }
  const ok = out.every((s) => s.state === 'pass' || s.state === 'report' || s.state === 'skipped' || (s.state === 'absent' && !strict));
  return { ok, steps: out };
}

function defaultRun(cmd, cwd) {
  const r = spawnSync(cmd[0], cmd.slice(1), { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: process.platform === 'win32' && /\.cmd$/.test(cmd[0]) });
  const error = r.error?.message ?? (r.signal ? `Terminated by ${r.signal}` : '');
  return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: [r.stderr, error].filter(Boolean).join('\n') };
}

const git = (cwd, ...args) => {
  const r = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
};

// An untracked effect participates in generation and tests. Count it, and treat a failed status query as dirty.
const isDirty = (root) => git(root, 'status', '--porcelain', '--untracked-files=normal') !== '';

export function check(root, { since = null, strict = false, skip = [], logs = false, run, onStart } = {}) {
  const commit = git(root, 'rev-parse', 'HEAD');
  const dirtyBefore = isDirty(root);
  const logDir = logs && commit ? join(root, '.work', 'release', commit) : undefined;
  const res = runSteps(steps(root, { since }), { root, strict, skip, run, onStart, logDir });
  const dirtyAfter = isDirty(root);
  const endCommit = git(root, 'rev-parse', 'HEAD');
  const dirty = dirtyBefore || dirtyAfter;
  const ok = res.ok && !!commit && commit === endCommit && !dirty;
  return { v: 2, commit, endCommit, dirty, ok, strict, since, at: new Date().toISOString(), steps: res.steps };
}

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

// Reconstruct the complete plan here. A successful diagnostic run, or a summary from before a new required
// step was introduced, must never serve as proof that all the checks passed.
function releaseProblem(result, sha) {
  if (!result || result.commit !== sha) return 'the release check is for a different commit';
  if (result.dirty !== false) return 'the check ran with uncommitted changes';
  if (result.v !== 2 || !Array.isArray(result.steps)) return 'the release check is incomplete or out of date';
  if (result.endCommit !== sha) return 'HEAD changed during the release check';
  const failed = result.steps.filter((s) => s?.state === 'fail').map((s) => s.name);
  if (result.ok !== true || failed.length) return `the release check failed${failed.length ? ` (${failed.join(', ')})` : ''}`;
  const required = steps(ROOT, { since: result.since });
  for (const [i, s] of required.entries()) {
    if (result.steps[i]?.name !== s.name || result.steps[i].state !== (s.report ? 'report' : 'pass')) {
      return `the release check is incomplete (${s.name})`;
    }
  }
  if (result.steps.length !== required.length) return 'the release check has unexpected steps';
  return null;
}

/**
 * Decide a push from git's pre-push stdin ("<local ref> <local sha> <remote ref> <remote sha>" per line).
 * Returns [] when allowed, else the reasons.
 */
export function judgePush(stdin, { target, dir }) {
  const reasons = [];
  for (const line of stdin.split(/\r?\n/)) {
    const [, sha, remoteRef] = line.trim().split(/\s+/);
    if (!remoteRef || remoteRef !== `refs/heads/${target}`) continue;
    if (/^0+$/.test(sha)) continue; // deleting the branch: not a release
    if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(sha)) { reasons.push(`${target}: invalid commit id.`); continue; }
    const file = join(dir, `${sha}.json`);
    let problem;
    try {
      problem = releaseProblem(JSON.parse(readFileSync(file, 'utf8')), sha);
    } catch (error) {
      problem = error.code === 'ENOENT' ? 'no release check for this commit' : 'unreadable release check';
    }
    if (problem) reasons.push(`${target} at ${sha.slice(0, 10)}: ${problem}. Run node tools/release.mjs check --strict on a clean checkout.`);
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
    const since = o.since ?? null;
    const skip = typeof o.skip === 'string' ? o.skip.split(',').map((s) => s.trim()) : [];
    if (o.skip === true || o.work === true || since === true) { console.error('--skip, --work and --since need a value.'); return 2; }
    const names = steps(ROOT, { since }).map((s) => s.name);
    const unknown = skip.filter((name) => !names.includes(name));
    if (unknown.length) { console.error(`Unknown release step(s) ${unknown.join(', ')}`); return 2; }
    if (since && !git(ROOT, 'rev-parse', '--verify', '--quiet', '--end-of-options', `${since}^{commit}`)) {
      console.error(`Unknown --since commit ${since}`); return 2;
    }
    const result = check(ROOT, { since, skip, strict: !!o.strict, logs: !!o.logs, onStart: o.json ? undefined : (name) => console.log(`Running ${name}...`) });
    const { commit, dirty, ok } = result;
    if (commit) saveResult(resultDir(ROOT, o.work), result);
    if (o.json) { console.log(JSON.stringify(result)); return ok ? 0 : 1; }
    for (const s of result.steps) {
      const label = { pass: 'pass', fail: 'FAIL', absent: 'not present', skipped: 'skipped', report: 'report' }[s.state];
      console.log(`${s.name.padEnd(9)} ${label.padEnd(12)} ${s.ms ? `${(s.ms / 1000).toFixed(1)} s` : ''}`);
      if (s.state === 'fail' || s.state === 'absent') for (const l of s.tail) console.log(`          ${l}`);
      if (s.state === 'report') {
        const changed = s.tail.filter((l) => / (changed|added|removed)/.test(l));
        console.log(changed.length ? `          nothing drawn changed since ${o.since} except these effects:` : `          nothing drawn changed since ${o.since}`);
        for (const l of changed) console.log(`            ${l}`);
      }
    }
    if (o.logs && commit) console.log(`Full logs under .work/release/${commit}/`);
    if (!commit) console.log('Cannot identify the commit to check.');
    else if (result.endCommit !== commit) console.log('HEAD changed during the check. Run again on the new commit.');
    if (dirty) console.log('Uncommitted or untracked files were present. Run again on a clean checkout.');
    const label = ok && releaseProblem(result, commit) ? 'diagnostic check (incomplete for release)' : 'release check';
    console.log(`${label} ${ok ? 'passed' : 'failed'} for ${commit?.slice(0, 10) ?? 'unknown commit'}`);
    return ok ? 0 : 1;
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
  console.error('usage: node tools/release.mjs check [--since <ref>] [--skip a,b] [--strict] [--json] [--logs] [--work <dir>] | hook [--remove] | verify-push');
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
