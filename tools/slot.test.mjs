// tools/slot.mjs on a throwaway repository in the OS temp folder.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

const TOOL = join(import.meta.dirname, 'slot.mjs');
const temps = [];
after(() => {
  for (const dir of temps) {
    try { execFileSync('git', ['-C', join(dir, 'repo'), 'worktree', 'prune'], { stdio: 'ignore' }); } catch {}
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
});

const ENV = { ...process.env, OPENVFX_WORK: '', OPENVFX_SLOTS: '' };
const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'openvfx-slot-'));
  temps.push(dir);
  const repo = join(dir, 'repo');
  mkdirSync(join(repo, 'catalog', 'domains'), { recursive: true });
  mkdirSync(join(repo, 'node_modules'));
  writeFileSync(join(repo, 'node_modules', 'keep.txt'), 'shared');
  writeFileSync(join(repo, '.gitignore'), '/node_modules/\n');
  writeFileSync(join(repo, 'catalog', 'domains', 'ember.json'), '{}\n');
  writeFileSync(join(repo, 'catalog', 'domains', 'other.json'), '{}\n');
  writeFileSync(join(repo, 'README.md'), 'test\n');
  git(dir, 'init', '--quiet', '-b', 'main', repo);
  git(repo, 'config', 'user.name', 'Test');
  git(repo, 'config', 'user.email', 'test@example.invalid');
  git(repo, 'add', '-A');
  git(repo, 'commit', '--quiet', '-m', 'start');
  const home = join(dir, 'slots');
  const run = (...args) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [TOOL, ...args, '--home', home], { cwd: repo, env: ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) };
    } catch (error) {
      return { code: error.status, out: `${error.stdout ?? ''}${error.stderr ?? ''}` };
    }
  };
  return { dir, repo, home, run };
}

test('open needs a claimed branch, keeps only the own domain file, and links node_modules', () => {
  const s = sandbox();
  let r = s.run('open', '1', 'fire.ember');
  assert.equal(r.code, 1);
  assert.match(r.out, /There is no branch effect\/fire\.ember/);
  git(s.repo, 'branch', 'effect/fire.ember');
  r = s.run('open', '1', 'fire.ember');
  assert.equal(r.code, 0, r.out);
  const slot = join(s.home, 'slot-1');
  assert.equal(git(slot, 'branch', '--show-current'), 'effect/fire.ember');
  assert.ok(existsSync(join(slot, 'catalog', 'domains', 'ember.json')));
  assert.ok(!existsSync(join(slot, 'catalog', 'domains', 'other.json')));
  assert.equal(readFileSync(join(slot, 'node_modules', 'keep.txt'), 'utf8'), 'shared');
  assert.equal(git(slot, 'status', '--porcelain'), '', 'the link is not uncommitted work');
});

test('open --branch: refused without the branch or --base, made from --base, refused on a dirty slot', () => {
  const s = sandbox();
  let r = s.run('open', '2', '--branch', 'work/demo/x');
  assert.equal(r.code, 1);
  assert.match(r.out, /There is no branch work\/demo\/x\. Pass --base/);
  r = s.run('open', '2', '--branch', 'work/demo/x', '--base', 'main', '--effect', 'fire.ember');
  assert.equal(r.code, 0, r.out);
  const slot = join(s.home, 'slot-2');
  assert.equal(git(slot, 'branch', '--show-current'), 'work/demo/x');
  assert.ok(existsSync(join(slot, 'catalog', 'domains', 'ember.json')));
  writeFileSync(join(slot, 'README.md'), 'half done\n');
  git(s.repo, 'branch', 'work/demo/y');
  r = s.run('open', '2', '--branch', 'work/demo/y');
  assert.equal(r.code, 1);
  assert.match(r.out, /uncommitted work on work\/demo\/x/);
  assert.equal(readFileSync(join(slot, 'README.md'), 'utf8'), 'half done\n', 'nothing was changed');
  git(slot, 'commit', '--quiet', '-am', 'finish');
  r = s.run('open', '2', '--branch', 'work/demo/y');
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /moved from work\/demo\/x to work\/demo\/y/);
  assert.equal(s.run('open', '2', '--branch', 'bad..name', '--base', 'main').code, 2);
});

test('status lists slots; close refuses a dirty slot, then removes it through git and keeps the shared folder', () => {
  const s = sandbox();
  assert.equal(s.run('open', '3', '--branch', 'work/demo/z', '--base', 'main').code, 0);
  const slot = join(s.home, 'slot-3');
  assert.match(s.run('status').out, /work\/demo\/z/);
  writeFileSync(join(slot, 'new.txt'), 'x');
  let r = s.run('close', '3');
  assert.equal(r.code, 1);
  assert.ok(existsSync(slot));
  rmSync(join(slot, 'new.txt'));
  r = s.run('close', '3');
  assert.equal(r.code, 0, r.out);
  assert.ok(!existsSync(slot));
  assert.equal(readFileSync(join(s.repo, 'node_modules', 'keep.txt'), 'utf8'), 'shared');
  assert.notEqual(git(s.repo, 'branch', '--list', 'work/demo/z'), '', 'the branch stays');
});

test('the default home is <work>/slots when a work folder is configured', () => {
  const s = sandbox();
  const work = join(s.dir, 'work');
  git(s.repo, 'config', 'openvfx.work', work);
  const r = execFileSync(process.execPath, [TOOL, 'open', '4', '--branch', 'work/demo/w', '--base', 'main'], { cwd: s.repo, env: ENV, encoding: 'utf8' });
  assert.match(r, /Made slot 4/);
  assert.ok(existsSync(join(work, 'slots', 'slot-4', 'README.md')));
});
