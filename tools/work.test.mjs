// The work queue on a throwaway repository and a throwaway work folder in the OS temp folder.
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { acquireBrowserSlot } from './lib/browser.mjs';
import { mergeFile, mergeJson } from './work/merge.mjs';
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
    const followup = first.out.split(/\r?\n/).filter((s) => /^(DONE|GIVE BACK|LONG JOB) /.test(s));
    const folder = `--work "${s.work}"`;
    assert.equal(followup[0], `DONE  node tools/work.mjs done demo/d-alpha --agent a1 ${folder}`);
    assert.equal(followup.length, 3);
    assert.ok(followup.every((s) => s.includes(folder)));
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
    assert.equal(s.run('next', '--agent', 'a1', '--job', 'demo/d-alpha').code, 1);
    assert.equal(jobOf(s.run('next', '--agent', 'a2').out), 'demo/d-alpha');
  });

  test('concurrent calls by one agent claim at most one job, and a direct request respects eligibility', async () => {
    const s = sandbox({ items: ['x', 'y', 'z'] });
    assert.equal(s.run('plan', '--types', 'demo').code, 0);
    const args = ['next', '--agent', 'one'];
    for (const bad of ['demo/d-x/extra', '../demo/d-x', 'demo\\d-x', 'demo/../d-x']) {
      assert.equal(s.run(...args, '--job', bad).code, 2, bad);
    }
    assert.equal(s.run(...args, '--tier', 'invalid').code, 2);
    assert.equal(s.run(...args, '--job', 'demo/d-x', '--tier', 'standard').code, 1);
    assert.equal(s.run(...args, '--job', 'demo/d-x', '--types', 'demo-slot').code, 1);
    const calls = await Promise.all(Array.from({ length: 6 }, () => s.runAsync(...args)));
    const jobs = new Set(calls.filter((r) => r.code === 0).map((r) => jobOf(r.out)));
    assert.deepEqual([...jobs], ['demo/d-z'], calls.map((r) => r.out).join('\n'));
    assert.deepEqual(readdirSync(join(s.state, 'claims', 'demo')), ['d-z.json']);
    assert.equal(s.run(...args, '--job', 'demo/d-x').code, 1);
    assert.equal(jobOf(s.run(...args, '--job', 'demo/d-z').out), 'demo/d-z');
    const job = join(s.state, 'jobs', 'demo', 'd-z.json');
    writeFileSync(job, JSON.stringify({ ...JSON.parse(readFileSync(job)), avoid: [' ONE '] }));
    writeFileSync(join(s.state, 'out', 'demo', 'd-z.json'), '{"upper":"Z"}');
    assert.equal(s.run('done', 'demo/d-z', '--agent', 'one').code, 1, 'done checks late author exclusions too');
    assert.equal(s.run('fail', 'demo/d-z', '--agent', 'one', '--why', 'own work').code, 0);
    assert.equal(jobOf(s.run(...args).out), 'demo/d-y', 'next consults job exclusions even if its index is out of date');
  });

  test('a slot has one active worker and stale handoffs enforce filters and author exclusions', async () => {
    const s = sandbox({ slotItems: ['a', 'b'] });
    s.run('plan', '--types', 'demo-slot');
    for (const id of ['s-a', 's-b']) {
      const file = join(s.state, 'jobs', 'demo-slot', `${id}.json`);
      writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file)), effect: 'demo.example', avoid: ['AUTHOR'] }));
    }
    const args = ['next', '--slot', '1', '--agent'];
    const calls = await Promise.all(['first', 'second'].map((agent) => s.runAsync(...args, agent)));
    assert.deepEqual(calls.map((r) => r.code).sort(), [0, 1], calls.map((r) => r.out).join('\n'));
    const path = join(s.state, 'claims', 'demo-slot', 's-a.json');
    const held = JSON.parse(readFileSync(path));
    assert.equal(held.effect, 'demo.example');
    assert.equal(s.run(...args, 'later').code, 1);
    assert.equal(s.run('next', '--agent', 'other', '--slot', '2', '--job', 'demo-slot/s-b').code, 1, 'same effect');
    // A worker interrupted between opening the slot and saving its branch left only a reservation.
    writeFileSync(path, JSON.stringify({ ...held, branch: undefined, dir: undefined, base: undefined, beat: new Date(Date.now() - 91 * 60_000).toISOString() }));
    assert.equal(s.run(...args, 'author').code, 1);
    assert.equal(s.run(...args, 'later', '--tier', 'cheap').code, 1);
    assert.equal(s.run(...args, 'later', '--types', 'demo').code, 1);
    assert.equal(s.run(...args, 'later', '--job', 'demo-slot/s-b').code, 1);
    assert.equal(JSON.parse(readFileSync(path)).agent, held.agent);
    const taken = s.run(...args, 'later', '--job', 'demo-slot/s-a', '--tier', 'standard');
    assert.equal(jobOf(taken.out), 'demo-slot/s-a', taken.out);
    assert.equal(JSON.parse(readFileSync(path)).from, held.agent);
    assert.equal(JSON.parse(readFileSync(path)).branch, held.branch);
    assert.equal(JSON.parse(readFileSync(path)).dir, held.dir);
    assert.equal(s.run('beat', 'demo-slot/s-a', '--agent', held.agent).code, 1);
    assert.equal(s.run('beat', 'demo-slot/s-a', '--agent', 'later').code, 0);
    assert.equal(s.run('beat', 'demo-slot/s-a').code, 0);
  });

  test('strict planning reports broken types and workers pass over deferred jobs to find work', () => {
    const types = mkdtempSync(join(tmpdir(), 'openvfx-types-'));
    temps.push(types);
    writeFileSync(join(types, 'broken.mjs'), 'throw new Error("bad type");');
    writeFileSync(join(types, 'auto.mjs'), `
      export default { type: 'auto', tier: 'tool', slot: false,
        plan() { return Array.from({ length: 70 }, (_, i) => ({ id: 'x' + i, priority: 70 - i })); },
        async ready(job, ctx, agent) { return job.id === 'x69' && agent === 'a'; },
        brief() { return ''; }, accept(job, out, ctx) { return { ok: ctx.agent === 'a' }; }, collect() { return []; }
      };`);
    const s = sandbox({ types });
    const planned = s.run('plan', '--strict');
    assert.equal(planned.code, 1, planned.out);
    assert.match(planned.out, /type auto: 70 new job/);
    assert.equal(s.run('plan', '--strict', '--types', 'typo').code, 1);
    const args = ['next', '--agent', 'a'];
    assert.equal(s.run(...args).code, 3);
    assert.equal(s.run(...args, '--job', 'auto/x69').code, 1, 'a tool job needs --tier tool');
    assert.equal(s.run(...args, '--tier', 'tool', '--job', 'auto/x0').code, 1);
    const result = s.run(...args, '--tier', 'tool');
    assert.equal(jobOf(result.out), 'auto/x69', result.out);
    writeFileSync(join(s.state, 'out', 'auto', 'x69.json'), '{}');
    assert.equal(s.run('done', 'auto/x69', '--agent', 'a').code, 0);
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
    const claim = join(s.state, 'claims', 'demo', 'd-beta.json');
    const held = readFileSync(claim);
    writeFileSync(out, JSON.stringify({ upper: 'BETA' }));
    assert.equal(s.run('done', ref, '--agent', 'a1').code, 0);
    assert.ok(!existsSync(join(s.state, 'claims', 'demo', 'd-beta.json')));
    const record = JSON.parse(readFileSync(join(s.state, 'done', 'demo', 'd-beta.json')));
    assert.match(record.outputHash, /^[a-f0-9]{64}$/);
    writeFileSync(claim, held); // a crash just after writing the accepted record
    assert.equal(s.run('beat', ref).code, 1);
    assert.equal(existsSync(claim), false);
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

  test('busy jobs cannot be reaped, beaten, accepted or given back under another command', async () => {
    const { takeLock } = await import('./work/state.mjs');
    const s = sandbox({ items: ['a'] });
    s.run('plan', '--types', 'demo');
    s.run('next', '--agent', 'holder');
    for (const minutes of ['nope', '-1', 'Infinity', '0']) assert.equal(s.run('reap', '--minutes', minutes).code, 2);
    const claim = join(s.state, 'claims', 'demo', 'd-a.json');
    const stale = { ...JSON.parse(readFileSync(claim)), beat: '2000-01-01T00:00:00.000Z' };
    writeFileSync(claim, JSON.stringify(stale));
    writeFileSync(join(s.state, 'out', 'demo', 'd-a.json'), '{"upper":"A"}');
    const path = join(s.state, 'locks', 'jobs', 'demo', 'd-a.lock');
    const listeners = process.listenerCount('exit');
    writeFileSync(path, JSON.stringify({ pid: 0, at: stale.beat, untilExit: true }));
    const release = takeLock(path, Infinity);
    assert.equal(typeof release, 'function', 'a dead process does not block the next worker');
    try {
      assert.equal(takeLock(path, 0), null, 'a live long-running command keeps its lock');
      assert.match(s.run('reap').out, /Freed 0 stale claim/);
      assert.equal(s.run('beat', 'demo/d-a').code, 1);
      assert.equal(s.run('done', 'demo/d-a', '--agent', 'holder').code, 1);
      assert.equal(s.run('fail', 'demo/d-a', '--agent', 'holder', '--why', 'busy').code, 1);
      assert.deepEqual(JSON.parse(readFileSync(claim)), stale);
    } finally {
      release();
    }
    assert.equal(process.listenerCount('exit'), listeners, 'repeated commands release their exit listeners');
    assert.equal(s.run('done', 'demo/d-a', '--agent', 'holder').code, 0);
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

  test('collect uses the accepted copy, whatever happens to the out file later', () => {
    const s = sandbox({ items: ['alpha'] });
    s.run('plan', '--types', 'demo');
    const ref = jobOf(s.run('next', '--agent', 'a').out);
    const out = join(s.state, 'out', `${ref}.json`);
    writeFileSync(out, '{"upper":"ALPHA"}');
    assert.equal(s.run('done', ref, '--agent', 'a').code, 0);
    writeFileSync(out, '{"upper":"wrong","extra":1}');
    const collected = s.run('collect');
    assert.equal(collected.code, 0, collected.out);
    assert.equal(JSON.parse(readFileSync(join(s.repo, 'demo', 'out', 'd-alpha.json'), 'utf8')).upper, 'ALPHA');
  });

  test('collect checks the accepted content and revalidates older records without a hash', () => {
    const s = sandbox({ items: ['alpha'] });
    s.run('plan', '--types', 'demo');
    const ref = jobOf(s.run('next', '--agent', 'a').out);
    const out = join(s.state, 'out', `${ref}.json`);
    const done = join(s.state, 'done', `${ref}.json`);
    writeFileSync(out, '{"upper":"ALPHA"}');
    assert.equal(s.run('done', ref, '--agent', 'a').code, 0);
    const record = JSON.parse(readFileSync(done, 'utf8'));
    assert.match(record.outputHash, /^[0-9a-f]{64}$/);
    assert.deepEqual(record.output, { upper: 'ALPHA' });
    // A record without its own copy checks the out file against the hash it recorded.
    delete record.output;
    writeFileSync(done, JSON.stringify(record));
    // Even content which would pass accept is not the same output that the queue recorded.
    writeFileSync(out, '{"upper":"ALPHA","extra":1}');
    const edited = s.run('collect');
    assert.equal(edited.code, 1, edited.out);
    assert.match(edited.out, /output changed after acceptance/);
    assert.equal(git(s.repo, 'status', '--porcelain'), '');
    assert.deepEqual(JSON.parse(readFileSync(done, 'utf8')), record);
    delete record.outputHash;
    writeFileSync(done, JSON.stringify(record));
    writeFileSync(out, '{"upper":"wrong"}');
    assert.equal(s.run('collect').code, 1);
    assert.equal(existsSync(join(s.repo, 'demo', 'out', 'd-alpha.json')), false);
    writeFileSync(out, '{ "upper": "ALPHA" }\n');
    assert.equal(s.run('collect').code, 0);
    assert.ok(JSON.parse(readFileSync(done, 'utf8')).collected.commit);
  });

  test('a rejecting commit hook leaves the job uncollected', () => {
    const s = sandbox({ items: ['one'] });
    s.run('plan', '--types', 'demo');
    const ref = jobOf(s.run('next', '--agent', 'a').out);
    writeFileSync(join(s.state, 'out', `${ref}.json`), '{"upper":"ONE"}');
    assert.equal(s.run('done', ref, '--agent', 'a').code, 0);
    const hooks = join(s.dir, 'hooks');
    mkdirSync(hooks);
    writeFileSync(join(hooks, 'pre-commit'), '#!/bin/sh\necho refused-by-hook >&2\nexit 1\n', { mode: 0o755 });
    git(s.repo, 'config', 'core.hooksPath', hooks.replaceAll('\\', '/'));
    const before = git(s.repo, 'rev-parse', 'HEAD');
    const result = s.run('collect');
    assert.equal(result.code, 1, result.out);
    assert.match(result.out, /refused-by-hook/);
    assert.equal(git(s.repo, 'rev-parse', 'HEAD'), before);
    assert.equal(JSON.parse(readFileSync(join(s.state, 'done', `${ref}.json`), 'utf8')).collected, undefined);
  });

  test('collect rejects a bad path before writing any of its job and stages large batches through stdin', () => {
    const types = mkdtempSync(join(tmpdir(), 'openvfx-types-'));
    temps.push(types);
    writeFileSync(join(types, 'bundle.mjs'), [
      "export default { type: 'bundle', tier: 'standard', slot: false,",
      "  plan() { return [{ id: 'bad' }, { id: 'many' }]; }, brief() { return 'Write a bundle.'; },",
      "  accept() { return { ok: true }; },",
      "  collect(job) { if (job.id === 'bad') return [{ path: 'demo/partial.txt' }, { path: '../outside.txt' }];",
      "    return Array.from({ length: 440 }, (_, i) => ({ path: 'demo/' + 'x'.repeat(72) + i + '.txt', text: String(i) })); } };",
    ].join('\n'));
    const s = sandbox({ types });
    assert.equal(s.run('plan').code, 0);
    for (const id of ['bad', 'many']) {
      const ref = jobOf(s.run('next', '--agent', 'a', '--job', `bundle/${id}`).out);
      writeFileSync(join(s.state, 'out', `${ref}.json`), '{}');
      assert.equal(s.run('done', ref, '--agent', 'a').code, 0);
    }
    const result = s.run('collect');
    assert.equal(result.code, 1, result.out);
    assert.match(result.out, /refuses the path \.\.\/outside\.txt/);
    assert.equal(existsSync(join(s.repo, 'demo', 'partial.txt')), false);
    assert.equal(existsSync(join(s.dir, 'outside.txt')), false);
    assert.equal(git(s.repo, 'diff', '--name-only', 'HEAD~', 'HEAD').split('\n').length, 440);
    assert.equal(git(s.repo, 'status', '--porcelain'), '');
    assert.equal(JSON.parse(readFileSync(join(s.state, 'done', 'bundle', 'bad.json'), 'utf8')).collected, undefined);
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

    // A second job, from another slot, whose file is then changed on the target: its work cannot land.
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
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /land: 1 job\(s\)/);
    assert.match(r.out, /reopen demo-slot\/s-b: changed on main since the branch was cut: demo\/files\/b\.txt: changed on both sides/);
    assert.match(r.out, /Landed 1, reopened 1, skipped 0, waiting 0\./);
    assert.match(r.out, /branch work\/demo-slot\/s-a kept for now/);
    assert.equal(readFileSync(join(s.repo, 'demo', 'files', 'a.txt'), 'utf8'), 'done\n');
    assert.match(git(s.repo, 'log', '-1', '--format=%B'), /^Land 1 job\(s\)\n\ndemo-slot\/s-a$/);
    assert.equal(git(s.repo, 'status', '--porcelain'), '');

    // The job that could not land is open again, never left accepted and stuck: its old branch is set aside, and
    // the next taker reads why and starts from main as it is now.
    assert.equal(existsSync(join(s.state, 'done', 'demo-slot', 's-b.json')), false);
    assert.equal(git(s.repo, 'branch', '--list', 'work/demo-slot/s-b'), '');
    assert.equal(git(slot2, 'branch', '--show-current'), 'stale/demo-slot/s-b', 'the slot follows its branch aside');
    const again = s.run('next', '--agent', 'x2', '--slot', '2');
    assert.equal(jobOf(again.out), 'demo-slot/s-b');
    assert.match(again.out, /NOTE from land \(.*\): Accepted work on this job could not land \(changed on main since the branch was cut/);
    assert.equal(git(slot2, 'branch', '--show-current'), 'work/demo-slot/s-b');
    assert.equal(readFileSync(join(slot2, 'demo', 'files', 'b.txt'), 'utf8'), 'edited on main\n', 'cut from main as it is now');

    // The slot takes its next job; the landed branch and the branch set aside are then deleted by the next land.
    const third = s.run('next', '--agent', 'x1', '--slot', '1');
    assert.equal(jobOf(third.out), 'demo-slot/s-c');
    r = s.run('land');
    assert.equal(git(s.repo, 'branch', '--list', 'work/demo-slot/s-a'), '');
    assert.equal(git(s.repo, 'branch', '--list', 'stale/demo-slot/s-b'), '');

    // The slot keeps its uncommitted work: fail refuses until it is committed or restored.
    writeFileSync(join(slot, 'demo', 'files', 'c.txt'), 'half\n');
    r = s.run('fail', 'demo-slot/s-c', '--agent', 'x1', '--why', 'stuck');
    assert.equal(r.code, 1);
    git(slot, 'checkout', '--quiet', '--', 'demo/files/c.txt');
    assert.equal(s.run('fail', 'demo-slot/s-c', '--agent', 'x1', '--why', 'stuck').code, 0);
    assert.equal(readFileSync(join(s.repo, 'node_modules', 'keep.txt'), 'utf8'), 'shared');
  });

  test('land drops the branch of a job set aside as failed, unless it has commits of its own', () => {
    const s = sandbox({ slotItems: ['a', 'b'] });
    s.run('plan', '--types', 'demo-slot');
    // Three give-backs set a job aside. s-a: nothing committed. s-b: its first taker committed half the work.
    const setAside = (id, slot, first) => {
      for (let n = 1; n <= 3; n++) {
        const got = s.run('next', '--agent', `${id}-${n}`, '--slot', slot, '--job', `demo-slot/${id}`);
        assert.equal(got.code, 0, got.out);
        if (n === 1 && first) first();
        const r = s.run('fail', `demo-slot/${id}`, '--agent', `${id}-${n}`, '--why', 'cannot');
        if (n === 3) assert.match(r.out, /set aside as failed/);
      }
    };
    setAside('s-a', '1');
    setAside('s-b', '2', () => {
      const slot2 = join(s.work, 'slots', 'slot-2');
      writeFileSync(join(slot2, 'demo', 'files', 'b.txt'), 'half done\n');
      git(slot2, 'commit', '-qam', 'half done');
    });
    assert.notEqual(git(s.repo, 'branch', '--list', 'work/demo-slot/s-a'), '');
    const r = s.run('land');
    assert.match(r.out, /dropped 1 branch\(es\) of jobs set aside as failed/);
    assert.equal(git(s.repo, 'branch', '--list', 'work/demo-slot/s-a'), '');
    assert.notEqual(git(s.repo, 'branch', '--list', 'work/demo-slot/s-b'), '', 'its own commit is kept');
  });

  test('a conflict cannot move or delete unrelated branches or discard later commits in a slot', () => {
    const s = sandbox({ slotItems: ['a', 'b'] });
    s.run('plan', '--types', 'demo-slot');
    const kept = 'stale/demo-slot/s-a';
    const original = git(s.repo, 'rev-parse', 'HEAD');
    git(s.repo, 'branch', kept, original);
    const slot = (n) => join(s.work, 'slots', `slot-${n}`);
    for (const key of ['a', 'b']) {
      const ref = jobOf(s.run('next', '--agent', key, '--slot', key).out);
      writeFileSync(join(slot(key), 'demo', 'files', `${key}.txt`), 'done\n');
      git(slot(key), 'commit', '--quiet', '-am', key);
      assert.equal(s.run('done', ref, '--agent', key).code, 0);
      writeFileSync(join(s.repo, 'demo', 'files', `${key}.txt`), 'edited\n');
    }
    git(s.repo, 'commit', '--quiet', '-am', 'overlap');
    git(slot('b'), 'commit', '--quiet', '--allow-empty', '-m', 'later work');
    const moved = git(slot('b'), 'rev-parse', 'HEAD');
    const first = s.run('land');
    assert.equal(first.code, 1, first.out);
    assert.match(first.out, /reopen demo-slot\/s-a/);
    assert.match(first.out, /skip demo-slot\/s-b/);
    assert.equal(git(s.repo, 'rev-parse', kept), original);
    assert.equal(git(s.repo, 'rev-parse', 'work/demo-slot/s-b'), moved);
    assert.equal(git(slot('a'), 'branch', '--show-current'), `${kept}.2`);
    // A new commit on the branch set aside by the queue ends its eligibility for deletion.
    git(slot('a'), 'commit', '--quiet', '--allow-empty', '-m', 'more work');
    const extra = git(slot('a'), 'rev-parse', 'HEAD');
    git(slot('a'), 'switch', '--quiet', '--detach');
    assert.match(s.run('land').out, /branch stale\/demo-slot\/s-a\.2 kept/);
    assert.equal(git(s.repo, 'rev-parse', kept), original);
    assert.equal(git(s.repo, 'rev-parse', `${kept}.2`), extra);
    assert.equal(git(s.repo, 'rev-parse', 'work/demo-slot/s-b'), moved);
  });
});

describe('landing record files', () => {
  test('mergeJson keeps a change made on one side, and names what both sides changed', () => {
    const base = { v: 1, src: { f: 'old' }, flags: [] };
    assert.deepEqual(mergeJson(base, { ...base, screen: { g: 'y' } }, { ...base, src: { f: 'new' } }), { ok: true, value: { v: 1, src: { f: 'new' }, flags: [], screen: { g: 'y' } } });
    assert.deepEqual(mergeJson(base, { v: 1, src: { f: 'old' } }, { ...base, v: 2 }), { ok: true, value: { v: 2, src: { f: 'old' } } }, 'a key removed on one side stays removed');
    assert.deepEqual(mergeJson(base, { ...base, src: { f: 'a' } }, { ...base, src: { f: 'b' } }), { ok: false, conflicts: ['src.f'] });
    assert.deepEqual(mergeJson(base, { ...base, flags: ['x'] }, { ...base, flags: ['y'] }), { ok: false, conflicts: ['flags'] }, 'a list is one value');
    assert.deepEqual(mergeJson(undefined, { a: 1 }, { b: 2 }), { ok: true, value: { a: 1, b: 2 } }, 'both sides made the file');
    assert.deepEqual(mergeJson(base, { ...base, n: 1 }, { ...base, n: 1 }), { ok: true, value: { ...base, n: 1 } });
    assert.equal(mergeFile('a.ts', 'x', 'y', 'z').ok, false, 'only JSON files are merged');
    assert.deepEqual(mergeFile('a.ts', 'x', 'y', 'y'), { ok: true, text: 'y' });
    assert.deepEqual(mergeFile('a.ts', 'x', null, null), { ok: true, text: null });
    assert.deepEqual(mergeFile('a.json', '{}', '{ "a": 1, "b": 2 }', '{"a":1}'), { ok: true, text: '{ "a": 1, "b": 2 }' });
    assert.deepEqual(mergeJson({ x: 1 }, { x: { a: 1 } }, { x: { b: 2 } }), { ok: false, conflicts: ['x'] });
    const special = JSON.parse('{"__proto__":{"a":1}}');
    assert.deepEqual(mergeJson({}, special, { b: 2 }), { ok: true, value: { ...special, b: 2 } });
    assert.equal(mergeFile('a.json', '{}', '{"a":1}', 'not json').ok, false);
    assert.deepEqual(mergeFile('a.json', '{\n "a": 1\n}\n', '{\n "a": 1,\n "b": 2\n}\n', '{\n "a": 3\n}\n'), { ok: true, text: '{\n "a": 3,\n "b": 2\n}\n' }, 'the text keeps the file\'s own indent');
  });

  test('land rechecks already present edits, avoids empty commits and restores rejected additions and deletions', () => {
    const types = mkdtempSync(join(tmpdir(), 'openvfx-types-'));
    temps.push(types);
    writeFileSync(join(types, 'rec.mjs'), [
      "export default { type: 'rec', tier: 'standard', slot: true,",
      "  plan() { return ['ready', 'stale', 'mixed'].map(id => ({ id })); },",
      "  brief() { return 'Edit a record.'; }, paths() { return ['demo/*']; },",
      "  accept() { return { ok: true }; },",
      "  verify(job, ctx, accepted) { return { ok: job.id === 'ready' && accepted?.id === job.id, errors: ['stale evidence'] }; } };",
    ].join('\n'));
    const s = sandbox({ types });
    const slot = join(s.work, 'slots', 'slot-1');
    const json = (root) => join(root, 'demo', 'record.json');
    const txt = (root) => join(root, 'demo', 'record.txt');
    const added = (root) => join(root, 'demo', 'added.txt');
    writeFileSync(json(s.repo), '{"a":1}');
    writeFileSync(txt(s.repo), 'one');
    git(s.repo, 'add', '-A');
    git(s.repo, 'commit', '--quiet', '-m', 'initial');
    assert.equal(s.run('plan').code, 0);
    function work(id, edit) {
      const ref = `rec/${id}`;
      const start = s.run('next', '--agent', 'a', '--slot', '1', '--job', ref);
      assert.equal(jobOf(start.out), ref, start.out);
      edit();
      git(slot, 'add', '-A');
      git(slot, 'commit', '--quiet', '-m', id);
      assert.equal(s.run('done', ref, '--agent', 'a').code, 0);
    }

    work('ready', () => { writeFileSync(json(slot), '{"a":2}'); writeFileSync(txt(slot), 'two'); });
    writeFileSync(json(s.repo), '{ "a": 2, "extra": 1 }');
    writeFileSync(txt(s.repo), 'two');
    git(s.repo, 'commit', '--quiet', '-am', 'already includes the accepted changes');
    const before = git(s.repo, 'rev-parse', 'HEAD');
    assert.match(s.run('land').out, /Landed 1, reopened 0/);
    assert.equal(git(s.repo, 'rev-parse', 'HEAD'), before);
    assert.equal(readFileSync(json(s.repo), 'utf8'), '{ "a": 2, "extra": 1 }');

    work('stale', () => writeFileSync(txt(slot), 'three'));
    git(s.repo, 'cherry-pick', 'work/rec/stale');
    assert.match(s.run('land').out, /reopen rec\/stale: its check failed on main: stale evidence/);
    assert.equal(readFileSync(txt(s.repo), 'utf8'), 'three');

    work('mixed', () => { rmSync(txt(slot)); writeFileSync(added(slot), 'new'); writeFileSync(json(slot), '{}'); });
    assert.match(s.run('land').out, /reopen rec\/mixed: its check failed on main: stale evidence/);
    assert.equal(readFileSync(txt(s.repo), 'utf8'), 'three');
    assert.equal(existsSync(added(s.repo)), false);
    assert.equal(git(s.repo, 'status', '--porcelain'), '');
  });

  test('land merges a record both sides changed, never overwrites inside a batch, and reopens what cannot land', () => {
    const types = mkdtempSync(join(tmpdir(), 'openvfx-types-'));
    temps.push(types);
    writeFileSync(join(types, 'rec.mjs'), [
      "export default { type: 'rec', tier: 'standard', slot: true,",
      "  plan(ctx) { return (ctx.readJson('rec/jobs.json') ?? []).map((j) => ({ id: j.id, in: j })); },",
      "  brief() { return 'Edit the record.'; },",
      '  paths(job) { return job.in.paths; },',
      '  accept() { return { ok: true, errors: [] }; } };',
      '',
    ].join('\n'));
    const s = sandbox({ types });
    const text = (value) => `${JSON.stringify(value, null, 2)}\n`;
    const start = { v: 1, src: 'old', flags: [] };
    mkdirSync(join(s.repo, 'rec'));
    writeFileSync(join(s.repo, 'rec', 'a.json'), text(start));
    writeFileSync(join(s.repo, 'rec', 'a.txt'), 'one\n');
    writeFileSync(join(s.repo, 'rec', 'jobs.json'), JSON.stringify(['j1', 'j2', 'j3'].map((id) => ({ id, paths: ['rec/a.json', 'rec/a.txt'] }))));
    git(s.repo, 'add', '-A');
    git(s.repo, 'commit', '--quiet', '-m', 'records');
    assert.equal(s.run('plan', '--types', 'rec').code, 0);

    // --job hands out exactly one named job; a slot job needs a slot, and only an open job can be taken.
    let r = s.run('next', '--agent', 'x3', '--job', 'rec/j3');
    assert.equal(r.code, 1);
    assert.match(r.out, /rec\/j3 is a slot job: pass --slot/);
    const work = (n, change) => {
      const got = s.run('next', '--agent', `x${n}`, '--slot', String(n), '--job', `rec/j${n}`);
      assert.equal(jobOf(got.out), `rec/j${n}`, got.out);
      const slot = join(s.work, 'slots', `slot-${n}`);
      change(slot);
      git(slot, 'add', '-A');
      git(slot, 'commit', '--quiet', '-m', `j${n}`);
      assert.equal(s.run('done', `rec/j${n}`, '--agent', `x${n}`).code, 0);
    };
    work(1, (slot) => writeFileSync(join(slot, 'rec', 'a.json'), text({ ...start, src: 'new' })));
    r = s.run('next', '--agent', 'late', '--slot', '9', '--job', 'rec/j1');
    assert.equal(r.code, 1);
    assert.match(r.out, /rec\/j1 is done, not open/);
    work(2, (slot) => writeFileSync(join(slot, 'rec', 'a.json'), text({ ...start, themes: { neon: 'y' } })));
    work(3, (slot) => { writeFileSync(join(slot, 'rec', 'a.json'), text({ ...start, src: 'other' })); writeFileSync(join(slot, 'rec', 'a.txt'), 'three\n'); });
    // Meanwhile a data job's output is collected into the same record on main.
    writeFileSync(join(s.repo, 'rec', 'a.json'), text({ ...start, screen: { g: 'y' } }));
    git(s.repo, 'commit', '--quiet', '-am', 'a screen grade');

    r = s.run('land');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /merge rec\/j1: rec\/a\.json changed on main too; both changes kept/);
    assert.match(r.out, /wait rec\/j2: another job in this batch changes rec\/a\.json/);
    assert.match(r.out, /Landed 1, reopened 0, skipped 0, waiting 2\./);
    assert.equal(readFileSync(join(s.repo, 'rec', 'a.json'), 'utf8'), text({ ...start, src: 'new', screen: { g: 'y' } }));
    assert.equal(git(s.repo, 'status', '--porcelain'), '');

    r = s.run('land');
    assert.match(r.out, /Landed 1, reopened 0, skipped 0, waiting 1\./);
    assert.equal(readFileSync(join(s.repo, 'rec', 'a.json'), 'utf8'), text({ ...start, src: 'new', screen: { g: 'y' }, themes: { neon: 'y' } }), 'j2 added to what j1 landed');

    // j3 set the same value j1 did, differently: its work cannot land, so the job is open again with the reason.
    r = s.run('land');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /reopen rec\/j3: changed on main since the branch was cut: rec\/a\.json: both sides changed src/);
    assert.equal(readFileSync(join(s.repo, 'rec', 'a.txt'), 'utf8'), 'one\n', 'none of it landed');
    assert.equal(git(s.repo, 'status', '--porcelain'), '');
    assert.equal(existsSync(join(s.state, 'done', 'rec', 'j3.json')), false);

    // The note land wrote is not a give-back: the job is set aside only after three agents gave it back.
    for (const [n, said] of [[1, /is open again/], [2, /is open again/], [3, /given back 3 times; it is set aside as failed/]]) {
      const got = s.run('next', '--agent', `y${n}`, '--slot', '3');
      assert.equal(jobOf(got.out), 'rec/j3', got.out);
      assert.match(got.out, /NOTE from land/);
      r = s.run('fail', 'rec/j3', '--agent', `y${n}`, '--why', 'cannot');
      assert.match(r.out, said);
    }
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
