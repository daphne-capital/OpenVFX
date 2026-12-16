// The work queue on a throwaway repository and a throwaway work folder in the OS temp folder.
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { acquireBrowserSlot } from './lib/browser.mjs';
import { globRegExp } from './work/state.mjs';

const TOOL = join(import.meta.dirname, 'work.mjs');
const TYPES = join(import.meta.dirname, 'work', 'types');
const temps = [];
after(() => {
  for (const dir of temps) {
    // Worktrees first, through git, so nothing is deleted through a link.
    try { execFileSync('git', ['-C', join(dir, 'repo'), 'worktree', 'prune'], { stdio: 'ignore' }); } catch {}
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
});

const ENV = { ...process.env, OPENVFX_WORK: '', OPENVFX_SLOTS: '', OPENVFX_WORK_TYPES: '', OPENVFX_BROWSER_HELD: '' };
const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

/** A throwaway repository on main with demo inputs, and an empty work folder. */
function sandbox({ items = [], slotItems = [], types } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'openvfx-work-'));
  temps.push(dir);
  const repo = join(dir, 'repo');
  const work = join(dir, 'work');
  mkdirSync(join(repo, 'demo', 'files'), { recursive: true });
  mkdirSync(work);
  writeFileSync(join(repo, '.gitignore'), '/node_modules/\n');
  writeFileSync(join(repo, 'demo', 'items.json'), JSON.stringify(items));
  writeFileSync(join(repo, 'demo', 'slot-items.json'), JSON.stringify(slotItems));
  for (const name of slotItems) writeFileSync(join(repo, 'demo', 'files', `${name}.txt`), 'todo\n');
  writeFileSync(join(repo, 'README.md'), 'test\n');
  git(dir, 'init', '--quiet', '-b', 'main', repo);
  git(repo, 'config', 'user.name', 'Test');
  git(repo, 'config', 'user.email', 'test@example.invalid');
  git(repo, 'config', 'core.autocrlf', 'false');
  git(repo, 'add', '-A');
  git(repo, 'commit', '--quiet', '-m', 'start');
  const env = { ...ENV, ...(types ? { OPENVFX_WORK_TYPES: types } : {}) };
  const run = (...args) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [TOOL, ...args, '--work', work], { cwd: repo, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) };
    } catch (error) {
      return { code: error.status, out: `${error.stdout ?? ''}${error.stderr ?? ''}` };
    }
  };
  const runAsync = (...args) => new Promise((resolve) => {
    execFile(process.execPath, [TOOL, ...args, '--work', work], { cwd: repo, env }, (error, stdout, stderr) => resolve({ code: error ? error.code : 0, out: `${stdout}${stderr}` }));
  });
  const state = join(work, 'swarm', 'work');
  return { dir, repo, work, state, run, runAsync };
}

const jobOf = (out) => out.match(/^JOB (\S+)/m)?.[1];

describe('data jobs', () => {
  test('20 agents at once on 10 jobs get 10 distinct jobs and 10 NO WORK', async () => {
    const words = Array.from({ length: 10 }, (_, i) => `w${i}`);
    const s = sandbox({ items: words });
    assert.equal(s.run('plan', '--types', 'demo').code, 0);
    const results = await Promise.all(Array.from({ length: 20 }, (_, i) => s.runAsync('next', '--agent', `a${i}`)));
    const got = results.filter((r) => r.code === 0).map((r) => jobOf(r.out));
    const none = results.filter((r) => r.code === 3);
    assert.equal(got.length, 10, results.map((r) => r.out).join('\n'));
    assert.equal(new Set(got).size, 10);
    assert.equal(none.length, 10);
    for (const r of none) assert.equal(r.out.trim(), 'NO WORK');
    assert.equal(readdirSync(join(s.state, 'claims', 'demo')).length, 10);
  });

  test('next prints the job, input, output and done command; again for the holder; never a slot job without --slot', () => {
    const s = sandbox({ items: ['alpha'], slotItems: ['x'] });
    s.run('plan', '--types', 'demo,demo-slot');
    const first = s.run('next', '--agent', 'a1');
    assert.equal(first.code, 0);
    assert.equal(jobOf(first.out), 'demo/d-alpha');
    assert.match(first.out, /^INPUT .+d-alpha\.json/m);
    assert.match(first.out, /^OUTPUT .+out[\\/]demo[\\/]d-alpha\.json/m);
    assert.match(first.out, /^DONE  node tools\/work\.mjs done demo\/d-alpha --agent a1$/m);
    assert.ok(first.out.split('\n').length < 80);
    assert.equal(jobOf(s.run('next', '--agent', 'a1').out), 'demo/d-alpha');
    assert.equal(s.run('next', '--agent', 'a2').code, 3);
    assert.equal(s.run('next', '--agent', 'a2', '--tier', 'cheap').code, 3);
  });

  test('next never hands a job to an agent its index entry lists to avoid', () => {
    const s = sandbox({ items: ['alpha'] });
    s.run('plan', '--types', 'demo');
    const at = join(s.state, 'jobs', 'demo.index.json');
    const index = JSON.parse(readFileSync(at, 'utf8'));
    index.jobs = index.jobs.map(([id, p]) => [id, p, ['A1']]);
    writeFileSync(at, JSON.stringify(index));
    assert.equal(s.run('next', '--agent', 'a1').code, 3);
    assert.equal(jobOf(s.run('next', '--agent', 'a2').out), 'demo/d-alpha');
  });

  test('a rejected done keeps the claim; a good output is accepted', () => {
    const s = sandbox({ items: ['=beta'] });
    s.run('plan', '--types', 'demo');
    const ref = jobOf(s.run('next', '--agent', 'a1').out);
    const out = join(s.state, 'out', 'demo', 'd-beta.json');
    mkdirSync(join(s.state, 'out', 'demo'), { recursive: true });
    assert.equal(s.run('done', ref, '--agent', 'a1').code, 1, 'no output yet');
    writeFileSync(out, JSON.stringify({ upper: 'BETTA' }));
    const rejected = s.run('done', ref, '--agent', 'a1');
    assert.equal(rejected.code, 1);
    assert.match(rejected.out, /REJECTED[\s\S]*control/);
    assert.ok(existsSync(join(s.state, 'claims', 'demo', 'd-beta.json')));
    assert.equal(s.run('done', ref, '--agent', 'a2').code, 1, 'another agent cannot finish it');
    writeFileSync(out, JSON.stringify({ upper: 'BETA' }));
    assert.equal(s.run('done', ref, '--agent', 'a1').code, 0);
    assert.ok(!existsSync(join(s.state, 'claims', 'demo', 'd-beta.json')));
    assert.ok(existsSync(join(s.state, 'done', 'demo', 'd-beta.json')));
    assert.equal(s.run('next', '--agent', 'a1').code, 3);
  });

  test('fail reopens the job with the note shown to the next taker; three fails set it aside', () => {
    const s = sandbox({ items: ['gamma'] });
    s.run('plan', '--types', 'demo');
    const ref = jobOf(s.run('next', '--agent', 'a1').out);
    assert.equal(s.run('fail', ref, '--agent', 'a1').code, 2, '--why is required');
    assert.equal(s.run('fail', ref, '--agent', 'a1', '--why', 'the input was unclear').code, 0);
    const again = s.run('next', '--agent', 'a2');
    assert.equal(jobOf(again.out), ref);
    assert.match(again.out, /NOTE from a1 .*the input was unclear/);
    s.run('fail', ref, '--agent', 'a2', '--why', 'second');
    s.run('next', '--agent', 'a3');
    s.run('fail', ref, '--agent', 'a3', '--why', 'third');
    assert.equal(s.run('next', '--agent', 'a4').code, 3);
    assert.match(s.run('status').out, /demo\s+0\s+0\s+0\s+1/);
  });

  test('reap frees stale data claims only; status shows the stuck ones', () => {
    const s = sandbox({ items: ['delta', 'eps'], slotItems: ['p'] });
    s.run('plan', '--types', 'demo,demo-slot');
    s.run('next', '--agent', 'a1');
    s.run('next', '--agent', 'a2');
    const slotted = s.run('next', '--agent', 'a3', '--slot', '1');
    assert.equal(slotted.code, 0, slotted.out);
    const old = new Date(Date.now() - 120 * 60_000).toISOString();
    for (const [type, id] of [['demo', 'd-delta'], ['demo-slot', 's-p']]) {
      const path = join(s.state, 'claims', type, `${id}.json`);
      writeFileSync(path, JSON.stringify({ ...JSON.parse(readFileSync(path, 'utf8')), beat: old }));
    }
    const st = s.run('status');
    assert.match(st.out, /Claims older than 90 min: 2/);
    assert.match(st.out, /demo-slot\/s-p\s+a3\s+slot 1/);
    assert.ok(st.out.split('\n').length <= 30);
    const reaped = s.run('reap', '--minutes', '90');
    assert.match(reaped.out, /Freed 1 stale claim/);
    assert.match(reaped.out, /slot job kept: demo-slot\/s-p/);
    assert.ok(!existsSync(join(s.state, 'claims', 'demo', 'd-delta.json')));
    assert.ok(existsSync(join(s.state, 'claims', 'demo', 'd-eps.json')));
    assert.ok(existsSync(join(s.state, 'claims', 'demo-slot', 's-p.json')));
    // Only the next agent in slot 1 gets the slot job.
    assert.equal(s.run('next', '--agent', 'b1', '--slot', '2', '--types', 'demo-slot').code, 3);
    const taken = s.run('next', '--agent', 'b2', '--slot', '1');
    assert.equal(jobOf(taken.out), 'demo-slot/s-p');
    assert.match(taken.out, /taken over from a3/);
  });

  test('collect writes and commits accepted outputs once', () => {
    const s = sandbox({ items: ['zeta', 'eta'] });
    s.run('plan', '--types', 'demo');
    for (const agent of ['a1', 'a2']) {
      const ref = jobOf(s.run('next', '--agent', agent).out);
      const id = ref.split('/')[1];
      mkdirSync(join(s.state, 'out', 'demo'), { recursive: true });
      writeFileSync(join(s.state, 'out', 'demo', `${id}.json`), JSON.stringify({ upper: id.slice(2).toUpperCase() }));
      assert.equal(s.run('done', ref, '--agent', agent).code, 0);
    }
    const before = git(s.repo, 'rev-list', '--count', 'HEAD');
    const first = s.run('collect');
    assert.equal(first.code, 0, first.out);
    assert.equal(Number(git(s.repo, 'rev-list', '--count', 'HEAD')), Number(before) + 1);
    assert.match(git(s.repo, 'log', '-1', '--format=%B'), /Collect 2 demo job\(s\)[\s\S]*d-eta\n/);
    assert.equal(JSON.parse(readFileSync(join(s.repo, 'demo', 'out', 'd-zeta.json'), 'utf8')).upper, 'ZETA');
    assert.equal(s.run('collect').code, 0);
    assert.equal(Number(git(s.repo, 'rev-list', '--count', 'HEAD')), Number(before) + 1, 'a second collect changes nothing');
    assert.equal(git(s.repo, 'status', '--porcelain'), '');
  });

  test('plan is idempotent and carries on past a type that throws', () => {
    const types = mkdtempSync(join(tmpdir(), 'openvfx-types-'));
    temps.push(types);
    writeFileSync(join(types, 'demo.mjs'), readFileSync(join(TYPES, 'demo.mjs')));
    writeFileSync(join(types, 'broken.mjs'), "export default { type: 'broken', tier: 'cheap', slot: false, plan() { throw new Error('boom'); }, brief() { return ''; }, accept() { return { ok: true, errors: [] }; }, collect() { return []; } };\n");
    writeFileSync(join(types, 'bad-load.mjs'), 'throw new Error("cannot even load");\n');
    const s = sandbox({ items: ['one', 'two'], types });
    const first = s.run('plan', '--types', 'broken,demo,bad-load');
    assert.equal(first.code, 0, first.out);
    assert.match(first.out, /type broken: plan failed: boom/);
    assert.match(first.out, /type bad-load\.mjs: cannot load/);
    assert.match(first.out, /type demo: 2 new job/);
    assert.match(s.run('plan', '--types', 'demo').out, /type demo: 0 new job/);
    assert.match(s.run('plan').out, /0 new job\(s\) planned/, 'example types plan only when named');
  });
});

describe('slot jobs', () => {
  test('open, refused done cases, accept, land, conflicts and a dirty target', () => {
    const s = sandbox({ slotItems: ['a', 'b', 'c'] });
    mkdirSync(join(s.repo, 'node_modules'));
    writeFileSync(join(s.repo, 'node_modules', 'keep.txt'), 'shared');
    s.run('plan', '--types', 'demo-slot');
    const got = s.run('next', '--agent', 'x1', '--slot', '1');
    assert.equal(got.code, 0, got.out);
    const ref = jobOf(got.out);
    assert.equal(ref, 'demo-slot/s-a');
    const slot = join(s.work, 'slots', 'slot-1');
    assert.match(got.out, /on branch work\/demo-slot\/s-a/);
    assert.equal(git(slot, 'branch', '--show-current'), 'work/demo-slot/s-a');
    assert.equal(readFileSync(join(slot, 'node_modules', 'keep.txt'), 'utf8'), 'shared');

    let r = s.run('done', ref, '--agent', 'x1');
    assert.equal(r.code, 1);
    assert.match(r.out, /no commits beyond its base/);
    writeFileSync(join(slot, 'demo', 'files', 'a.txt'), 'done\n');
    r = s.run('done', ref, '--agent', 'x1');
    assert.match(r.out, /uncommitted changes/);
    writeFileSync(join(slot, 'README.md'), 'changed\n');
    git(slot, 'commit', '--quiet', '-am', 'work');
    r = s.run('done', ref, '--agent', 'x1');
    assert.equal(r.code, 1);
    assert.match(r.out, /may not change: README\.md/);
    git(slot, 'checkout', '--quiet', 'HEAD~1', '--', 'README.md');
    git(slot, 'commit', '--quiet', '-m', 'put the readme back');
    r = s.run('done', ref, '--agent', 'x1');
    assert.equal(r.code, 0, r.out);

    // A second job, from another slot, whose file is then changed on the target: land skips it.
    const second = s.run('next', '--agent', 'x2', '--slot', '2');
    const slot2 = join(s.work, 'slots', 'slot-2');
    writeFileSync(join(slot2, 'demo', 'files', 'b.txt'), 'done\n');
    git(slot2, 'commit', '--quiet', '-am', 'b');
    assert.equal(s.run('done', jobOf(second.out), '--agent', 'x2').code, 0);
    writeFileSync(join(s.repo, 'demo', 'files', 'b.txt'), 'edited on main\n');
    git(s.repo, 'commit', '--quiet', '-am', 'edit b on main');

    // A dirty target refuses to land.
    writeFileSync(join(s.repo, 'stray.txt'), 'x');
    r = s.run('land');
    assert.equal(r.code, 1);
    assert.match(r.out, /uncommitted changes; nothing was changed/);
    rmSync(join(s.repo, 'stray.txt'));

    r = s.run('land');
    assert.equal(r.code, 1, 'one job skipped');
    assert.match(r.out, /land: 1 job\(s\)/);
    assert.match(r.out, /skip demo-slot\/s-b: changed on main since the branch was cut: demo\/files\/b\.txt/);
    assert.match(r.out, /branch work\/demo-slot\/s-a kept for now/);
    assert.equal(readFileSync(join(s.repo, 'demo', 'files', 'a.txt'), 'utf8'), 'done\n');
    assert.match(git(s.repo, 'log', '-1', '--format=%B'), /^Land 1 job\(s\)\n\ndemo-slot\/s-a$/);
    assert.equal(git(s.repo, 'status', '--porcelain'), '');

    // The slot takes its next job; the landed branch is then deleted by the next land.
    const third = s.run('next', '--agent', 'x1', '--slot', '1');
    assert.equal(jobOf(third.out), 'demo-slot/s-c');
    r = s.run('land');
    assert.equal(git(s.repo, 'branch', '--list', 'work/demo-slot/s-a'), '');
    assert.notEqual(git(s.repo, 'branch', '--list', 'work/demo-slot/s-b'), '', 'the skipped branch stays');

    // The slot keeps its uncommitted work: fail refuses until it is committed or restored.
    writeFileSync(join(slot, 'demo', 'files', 'c.txt'), 'half\n');
    r = s.run('fail', 'demo-slot/s-c', '--agent', 'x1', '--why', 'stuck');
    assert.equal(r.code, 1);
    git(slot, 'checkout', '--quiet', '--', 'demo/files/c.txt');
    assert.equal(s.run('fail', 'demo-slot/s-c', '--agent', 'x1', '--why', 'stuck').code, 0);
    assert.equal(readFileSync(join(s.repo, 'node_modules', 'keep.txt'), 'utf8'), 'shared');
  });
});

describe('the browser limit', () => {
  test('globs', () => {
    assert.ok(globRegExp('effects/**/*.ts').test('effects/a/b.ts'));
    assert.ok(globRegExp('registry/{gate,review}/x.json').test('registry/review/x.json'));
    assert.ok(!globRegExp('demo/*.txt').test('demo/a/b.txt'));
  });

  test('at most N holders; the next waits, saying so once, and gets the freed lock', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'openvfx-locks-'));
    temps.push(dir);
    const said = [];
    const a = await acquireBrowserSlot({ dir, max: 2, say: (l) => said.push(l) });
    const b = await acquireBrowserSlot({ dir, max: 2, say: (l) => said.push(l) });
    assert.equal(readdirSync(dir).length, 2);
    let got = false;
    const waiting = acquireBrowserSlot({ dir, max: 2, pollMs: 10, say: (l) => said.push(l) }).then((release) => { got = true; return release; });
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(got, false);
    assert.equal(said.length, 1);
    a();
    a();
    const c = await waiting;
    assert.equal(got, true);
    assert.equal(said.length, 1);
    b();
    c();
    assert.equal(readdirSync(dir).length, 0);
  });

  test('a lock of a dead process, or an old one, is taken over', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'openvfx-locks-'));
    temps.push(dir);
    writeFileSync(join(dir, '0.lock'), JSON.stringify({ pid: 999999, at: new Date().toISOString(), nonce: 'dead' }));
    writeFileSync(join(dir, '1.lock'), JSON.stringify({ pid: process.pid, at: new Date(Date.now() - 31 * 60_000).toISOString(), nonce: 'old' }));
    const alive = (pid) => pid === process.pid;
    const r1 = await acquireBrowserSlot({ dir, max: 2, alive, say: () => assert.fail('must not wait') });
    const r2 = await acquireBrowserSlot({ dir, max: 2, alive, say: () => assert.fail('must not wait') });
    assert.deepEqual(readdirSync(dir).sort(), ['0.lock', '1.lock']);
    for (const name of ['0.lock', '1.lock']) assert.equal(JSON.parse(readFileSync(join(dir, name), 'utf8')).pid, process.pid);
    r1();
    r2();
    // A live, fresh lock is respected.
    writeFileSync(join(dir, '0.lock'), JSON.stringify({ pid: process.pid, at: new Date().toISOString(), nonce: 'live' }));
    const r3 = await acquireBrowserSlot({ dir, max: 2, alive });
    assert.equal(JSON.parse(readFileSync(join(dir, '0.lock'), 'utf8')).nonce, 'live');
    r3();
    // An unreadable lock is taken over once its file is old.
    writeFileSync(join(dir, '1.lock'), '');
    const old = new Date(Date.now() - 31 * 60_000);
    utimesSync(join(dir, '1.lock'), old, old);
    const r4 = await acquireBrowserSlot({ dir, max: 2, alive, say: () => assert.fail('must not wait') });
    r4();
  });
});
