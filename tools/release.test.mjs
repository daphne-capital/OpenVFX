import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { HOOK_MARK, installHook, judgePush, runSteps, saveResult, steps } from './release.mjs';

const HERE = resolve(import.meta.dirname);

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
  assert.deepEqual(steps(resolve(HERE, '..'), { since: 'main' }).map((s) => s.name), ['types', 'tests', 'gate', 'coverage', 'pages', 'hygiene', 'index', 'resolve', 'drawn']);
});

test('judgePush: only the target branch needs a passing, clean check of that exact commit', () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-'));
  try {
    const a = 'a'.repeat(40), b = 'b'.repeat(40), c = 'c'.repeat(40);
    saveResult(dir, { commit: a, ok: true, dirty: false, steps: [] });
    saveResult(dir, { commit: b, ok: false, dirty: false, steps: [{ name: 'pages', state: 'fail' }] });
    saveResult(dir, { commit: c, ok: true, dirty: true, steps: [] });
    const line = (sha, ref = 'refs/heads/main') => `refs/heads/x ${sha} ${ref} ${'0'.repeat(40)}`;
    assert.deepEqual(judgePush(line(a), { target: 'main', dir }), []);
    assert.match(judgePush(line(b), { target: 'main', dir })[0], /failed \(pages\)/);
    assert.match(judgePush(line(c), { target: 'main', dir })[0], /uncommitted/);
    assert.match(judgePush(line('d'.repeat(40)), { target: 'main', dir })[0], /no release check/);
    assert.deepEqual(judgePush(line('d'.repeat(40), 'refs/heads/feature'), { target: 'main', dir }), []);
  } finally { rmSync(dir, { recursive: true, force: true }); }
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
    g(repo, 'add', '-A');
    g(repo, 'commit', '-q', '-m', 'one');
    g(repo, 'remote', 'add', 'origin', remote);

    assert.match(installHook(repo), /installed/);
    const hook = g(repo, 'rev-parse', '--path-format=absolute', '--git-path', 'hooks/pre-push');
    assert.ok(readFileSync(hook, 'utf8').includes(HOOK_MARK));

    const push = (ref) => spawnSync('git', ['-C', repo, 'push', '-q', 'origin', ref], { encoding: 'utf8' });
    const refused = push('main');
    assert.notEqual(refused.status, 0);
    assert.match(refused.stderr, /no release check/);
    assert.equal(push('main:other').status, 0); // another branch is not a release

    saveResult(join(work, 'release'), { commit: g(repo, 'rev-parse', 'HEAD'), ok: true, dirty: false, steps: [] });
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
