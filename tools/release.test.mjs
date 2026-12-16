import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { HOOK_MARK, check, installHook, judgePush, runSteps, saveResult, steps } from './release.mjs';

const HERE = resolve(import.meta.dirname);
const releaseSteps = ['types', 'gate', 'compile', 'index', 'bundle', 'tests', 'coverage', 'pages', 'hygiene', 'resolve'];
const passing = (commit) => ({ v: 2, commit, endCommit: commit, ok: true, dirty: false, steps: releaseSteps.map((name) => ({ name, state: 'pass' })) });
const line = (sha, ref = 'refs/heads/main') => `refs/heads/x ${sha} ${ref} ${'0'.repeat(40)}`;

test('steps: a missing tool is "not present", a failure only with --strict; the drawn step only reports', () => {
  const list = [
    { name: 'a', cmd: ['ok'], present: true },
    { name: 'b', cmd: ['x'], present: false, tool: 'tools/b.mjs' },
    { name: 'drawn', cmd: ['bad'], present: true, report: true },
  ];
  const run = (cmd) => ({ status: cmd[0] === 'ok' ? 0 : 1, stdout: 'fire.wall changed (neon)\n', stderr: '' });
  assert.equal(runSteps(list, { run }).ok, true);
  assert.equal(runSteps(list, { run, strict: true }).ok, false);
  assert.deepEqual(runSteps(list, { run }).steps.map((s) => s.state), ['pass', 'absent', 'report']);
  assert.equal(runSteps([{ name: 'a', cmd: ['no'], present: true }], { run }).ok, false);
  assert.equal(runSteps([{ name: 'a', cmd: ['no'], present: true }], { run, skip: ['a'] }).ok, true);
  const plan = steps(resolve(HERE, '..'), { since: 'main' });
  assert.deepEqual(plan.map((s) => s.name), [...releaseSteps, 'drawn']);
  assert.deepEqual(plan.find((s) => s.name === 'compile').cmd.slice(1), ['tools/presets.mjs', 'compile']);
  assert.deepEqual(plan.find((s) => s.name === 'gate').cmd.slice(1), ['tools/registry.mjs', '--verify']);
  assert.deepEqual(plan.find((s) => s.name === 'index').cmd.slice(1), ['tools/keywords.mjs']);
  assert.deepEqual(plan.find((s) => s.name === 'bundle').cmd.slice(1), ['tools/prebuilt.mjs']);
});

test('a failed test run names the test and error before the TAP totals, with its full log available', () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-log-'));
  try {
    const stdout = `    not ok 7 - test the heat\n      error: |\n        too cold\n${'noise\n'.repeat(20)}# fail 1\n`;
    const run = () => ({ status: 1, stdout, stderr: 'process failed' });
    const res = runSteps([{ name: 'tests', cmd: ['tests'], present: true }], { run, logDir: dir });
    assert.equal(res.ok, false);
    assert.match(res.steps[0].tail.join('\n'), /test the heat[\s\S]*too cold[\s\S]*# fail 1/);
    assert.equal(readFileSync(join(dir, 'tests.log'), 'utf8'), `${stdout}\nprocess failed`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('judgePush: only the target branch needs a passing, clean check of that exact commit', () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-'));
  try {
    const a = 'a'.repeat(40), b = 'b'.repeat(40), c = 'c'.repeat(40);
    saveResult(dir, passing(a));
    saveResult(dir, { ...passing(b), ok: false, steps: [{ name: 'pages', state: 'fail' }] });
    saveResult(dir, { ...passing(c), dirty: true });
    assert.deepEqual(judgePush(line(a), { target: 'main', dir }), []);
    assert.match(judgePush(line(b), { target: 'main', dir })[0], /failed \(pages\)/);
    assert.match(judgePush(line(c), { target: 'main', dir })[0], /uncommitted/);
    assert.match(judgePush(line('d'.repeat(40)), { target: 'main', dir })[0], /no release check/);
    assert.deepEqual(judgePush(line('d'.repeat(40), 'refs/heads/feature'), { target: 'main', dir }), []);
    assert.deepEqual(judgePush(line('0'.repeat(40)), { target: 'main', dir }), []);
    assert.equal(judgePush([line(a), line(b)].join('\n'), { target: 'main', dir }).length, 1);
    const full = passing(a);
    for (const changes of [
      { v: 1 }, { dirty: undefined }, { ok: undefined }, { commit: b }, { endCommit: c },
      { steps: null }, { steps: [] }, { steps: full.steps.slice(1) },
      { steps: full.steps.filter((s) => s.name !== 'bundle') },
      { steps: [...full.steps, full.steps[0]] }, { since: 'main' },
      ...['skipped', 'absent', 'fail', 'report'].map((state) => ({
        steps: full.steps.map((s) => s.name === 'tests' ? { ...s, state } : s),
      })),
    ]) {
      writeFileSync(join(dir, `${a}.json`), JSON.stringify({ ...full, ...changes }));
      assert.equal(judgePush(line(a), { target: 'main', dir }).length, 1, JSON.stringify(changes));
    }
    writeFileSync(join(dir, `${a}.json`), '{');
    assert.match(judgePush(line(a), { target: 'main', dir })[0], /unreadable/);
    saveResult(dir, { ...full, since: 'main', steps: [...full.steps, { name: 'drawn', state: 'report' }] });
    assert.deepEqual(judgePush(line(a), { target: 'main', dir }), []);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('check observes untracked files at either end and refuses a new commit halfway through', () => {
  const root = mkdtempSync(join(tmpdir(), 'release-state-'));
  const g = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  try {
    g('init', '-q', '-b', 'main');
    g('config', 'user.email', 'test@example.invalid');
    g('config', 'user.name', 'test');
    for (const { tool } of steps(root)) {
      mkdirSync(dirname(join(root, tool)), { recursive: true });
      writeFileSync(join(root, tool), '');
    }
    g('add', '-A');
    g('commit', '-q', '-m', 'one');
    const head = g('rev-parse', 'HEAD');
    const run = () => ({ status: 0 });
    const clean = check(root, { strict: true, run });
    assert.equal(clean.ok, true);
    assert.equal(clean.endCommit, head);
    const file = join(root, 'new-effect.ts');
    writeFileSync(file, 'new');
    const before = check(root, { run, onStart: (s) => { if (s === 'tests') rmSync(file); } });
    assert.equal(before.dirty, true);
    assert.equal(before.ok, false);
    const after = check(root, { run, onStart: (s) => { if (s === 'resolve') writeFileSync(file, 'new'); } });
    assert.equal(after.dirty, true);
    assert.equal(after.ok, false);
    rmSync(file);
    const changed = check(root, { run, onStart: (s) => { if (s === 'tests') g('commit', '-q', '--allow-empty', '-m', 'two'); } });
    assert.equal(changed.commit, head);
    assert.notEqual(changed.endCommit, head);
    assert.equal(changed.dirty, false);
    assert.equal(changed.ok, false);
    const dir = join(root, '.git', 'release');
    const partial = check(root, { run, skip: ['tests'] });
    assert.equal(partial.ok, true);
    saveResult(dir, partial);
    assert.match(judgePush(line(partial.commit), { target: 'main', dir })[0], /incomplete \(tests\)/);
    saveResult(dir, clean);
    assert.deepEqual(judgePush(line(head), { target: 'main', dir }), []);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('hook: install, refuse a push without a check, allow it with one, remove (throwaway repository)', () => {
  const base = mkdtempSync(join(tmpdir(), 'release-hook-'));
  const g = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  try {
    const repo = join(base, 'repo'), remote = join(base, 'remote.git'), work = join(base, 'work');
    mkdirSync(join(repo, 'tools', 'lib'), { recursive: true });
    g(base, 'init', '-q', '--bare', remote);
    g(base, 'init', '-q', '-b', 'main', repo);
    g(repo, 'config', 'user.email', 'test@example.invalid');
    g(repo, 'config', 'user.name', 'test');
    g(repo, 'config', 'openvfx.work', work);
    cpSync(join(HERE, 'release.mjs'), join(repo, 'tools', 'release.mjs'));
    cpSync(join(HERE, 'lib', 'workroot.mjs'), join(repo, 'tools', 'lib', 'workroot.mjs'));
    writeFileSync(join(repo, 'package.json'), '{"type":"module"}\n');
    writeFileSync(join(repo, '.gitignore'), '/.work/\n');
    for (const { tool } of steps(repo)) {
      if (tool.startsWith('tools/')) writeFileSync(join(repo, tool), 'console.log(process.argv.slice(2).join(" "));\n');
    }
    g(repo, 'add', '-A');
    g(repo, 'commit', '-q', '-m', 'one');
    g(repo, 'remote', 'add', 'origin', remote);

    assert.match(installHook(repo), /installed/);
    const hook = g(repo, 'rev-parse', '--path-format=absolute', '--git-path', 'hooks/pre-push');
    assert.ok(readFileSync(hook, 'utf8').includes(HOOK_MARK));

    const env = { ...process.env, OPENVFX_WORK: work };
    const push = (ref) => spawnSync('git', ['-C', repo, 'push', '-q', 'origin', ref], { encoding: 'utf8', env });
    const refused = push('main');
    assert.notEqual(refused.status, 0);
    assert.match(refused.stderr, /no release check/);
    assert.equal(push('main:other').status, 0); // another branch is not a release

    // A diagnostic command can pass all selected tools without authorizing a release.
    const partial = JSON.parse(execFileSync(process.execPath, ['tools/release.mjs', 'check', '--strict', '--json', '--logs', '--skip', 'types,tests'], { cwd: repo, encoding: 'utf8', env }));
    assert.equal(partial.ok, true);
    assert.equal(readFileSync(join(repo, '.work', 'release', partial.commit, 'compile.log'), 'utf8').trim(), 'compile');
    const incomplete = push('main');
    assert.notEqual(incomplete.status, 0);
    assert.match(incomplete.stderr, /incomplete/);

    saveResult(join(work, 'release'), passing(g(repo, 'rev-parse', 'HEAD')));
    assert.equal(push('main').status, 0);

    writeFileSync(hook, '#!/bin/sh\nexit 0\n');
    assert.throws(() => installHook(repo), /not this tool's hook/);
    assert.throws(() => installHook(repo, { remove: true }), /not this tool's hook/);
    rmSync(hook);
    installHook(repo);
    assert.match(installHook(repo, { remove: true }), /removed/);
    assert.equal(existsSync(hook), false);
  } finally { rmSync(base, { recursive: true, force: true }); }
});
