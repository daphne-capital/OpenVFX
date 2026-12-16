// Exercise the real coordinator on a small checkout. Stand-ins for the catalogue-wide commands
// record their inputs and outputs, so a round here needs neither a browser nor a generated registry.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { makeState, outputHash, readJson, takeLock, writeJsonAtomic } from './state.mjs';

const tool = join(import.meta.dirname, '..', 'work.mjs');
const stages = ['registry', 'presets', 'keywords', 'coverage'];
const stage = `
  import assert from 'node:assert/strict';
  import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
  import { basename, dirname, join } from 'node:path';
  const name = basename(import.meta.filename, '.mjs');
  const work = process.env.TEST_WORK;
  const fault = process.env.TEST_FAULT;
  for (const lock of ['plan', 'repo']) assert.ok(existsSync(join(work, 'swarm/work/locks', lock + '.lock')));
  appendFileSync(join(work, 'steps'), name + '\\n');
  if (fault === name) { console.error('failed ' + name); process.exit(17); }
  const write = (file, value) => {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(value));
  };
  if (name === 'registry') write('registry/index.json', JSON.parse(readFileSync('source.json', 'utf8')));
  if (name === 'presets') assert.deepEqual(process.argv.slice(2), ['compile']);
  if (name === 'keywords') write('registry/k/v1/manifest.json', { registry: fault === 'index' ? 'old' : 'new' });
  if (name === 'coverage') {
    assert.deepEqual(process.argv.slice(2), ['gaps', '--work', work, '--check']);
    write(join(process.env.OPENVFX_COMPILED, 'gaps.json'), { gaps: [{ k: 'cat:judge' }] });
    if (fault !== 'report') write(join(work, 'swarm/gaps.json'), { gaps: [{ k: 'head:build' }] });
    if (fault === 'changed') write('source.json', { revision: 'another change' });
    console.log('uncovered cat: 1');
  }
`;

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'openvfx-round-'));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 3 }));
  const repo = join(dir, 'repo');
  const work = join(dir, 'work folder');
  const types = join(dir, 'types');
  const state = makeState(join(work, 'swarm', 'work'));
  mkdirSync(join(repo, 'tools'), { recursive: true });
  mkdirSync(types);
  mkdirSync(work);
  writeFileSync(join(repo, '.gitignore'), '/registry/\n');
  writeJsonAtomic(join(repo, 'source.json'), { revision: 'new' });
  writeJsonAtomic(join(repo, 'registry/index.json'), { revision: 'old' });
  for (const name of stages) writeFileSync(join(repo, 'tools', name + '.mjs'), stage);
  writeFileSync(join(types, 'probe.mjs'), `
    import { join, resolve } from 'node:path';
    export default {
      type: 'probe', tier: 'cheap', brief() {}, accept() {},
      collect(job, out, ctx) {
        if (ctx.registry().revision !== 'old') throw new Error('expected the previous registry');
        return [{ path: 'source.json', json: out }];
      },
      plan(ctx) {
        if (process.env.TEST_FAULT === 'plan') throw new Error('planner failed');
        if (ctx.registry().revision !== 'new') throw new Error('planning with stale registry');
        const compiled = process.env.OPENVFX_COMPILED ? resolve(process.env.OPENVFX_COMPILED) : 'registry/compiled';
        const judge = ctx.readJson(join(compiled, 'gaps.json')).gaps[0].k;
        const build = ctx.readJson(join(ctx.work, 'swarm/gaps.json')).gaps[0].k;
        return [{ id: 'queued', in: { judge, build } }];
      }
    };
  `);
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { stdio: 'pipe' });
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'core.autocrlf', 'false');
  git('add', '-A');
  git('commit', '-qm', 'start');
  const run = (fault = '', compiled = '') => {
    const env = { ...process.env, OPENVFX_WORK_TYPES: types, OPENVFX_WORK: join(dir, 'unused'), OPENVFX_COMPILED: compiled, TEST_WORK: work, TEST_FAULT: fault };
    const r = spawnSync(process.execPath, [tool, 'round', '--work', work], { cwd: join(repo, 'tools'), env, encoding: 'utf8' });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const steps = () => existsSync(join(work, 'steps')) ? readFileSync(join(work, 'steps'), 'utf8').trim().split('\n') : [];
  return { repo, state, run, steps };
}

test('round collects, refreshes the index, reports gaps and plans against the new registry', (t) => {
  const { repo, state, run, steps } = fixture(t);
  writeJsonAtomic(join(repo, 'source.json'), { revision: 'old' });
  execFileSync('git', ['-C', repo, 'commit', '-qam', 'start from old source']);
  const out = { revision: 'new' };
  writeJsonAtomic(state.out('probe', 'previous'), out);
  writeJsonAtomic(state.job('probe', 'previous'), { type: 'probe', id: 'previous' });
  writeJsonAtomic(state.done('probe', 'previous'), { type: 'probe', id: 'previous', outputHash: outputHash(out) });
  const first = run('', join('..', '..', 'compiled candidates'));
  assert.equal(first.code, 0, first.out);
  assert.match(first.out, /uncovered cat: 1/);
  assert.ok(readJson(state.done('probe', 'previous')).collected.commit);
  assert.deepEqual(steps(), stages);
  assert.ok(existsSync(join(repo, '..', 'compiled candidates', 'gaps.json')));
  assert.deepEqual(readJson(state.job('probe', 'queued')).in, { judge: 'cat:judge', build: 'head:build' });
  const again = run();
  assert.equal(again.code, 0, again.out);
  assert.match(again.out, /0 new job\(s\) planned/);
});

test('a failed stage, mismatched index, missing gap report or broken planner stops a round', (t) => {
  const { state, run, steps } = fixture(t);
  for (const fault of [...stages, 'report', 'index', 'plan', 'changed']) {
    const offset = steps().length;
    const failed = run(fault);
    assert.equal(failed.code, 1, failed.out);
    if (stages.includes(fault)) {
      assert.deepEqual(steps().slice(offset), stages.slice(0, stages.indexOf(fault) + 1));
      assert.match(failed.out, new RegExp('failed ' + fault));
    } else assert.match(failed.out, {
      index: /does not match/, report: /invalid gap report/, plan: /planner failed/, changed: /target changed during generation/,
    }[fault]);
    assert.equal(existsSync(state.job('probe', 'queued')), false);
    for (const lock of ['repo', 'plan']) assert.equal(existsSync(join(state.locks, lock + '.lock')), false);
  }
});

test('a competing coordinator, a dirty target or a missing tool prevents generation', (t) => {
  const { repo, state, run, steps } = fixture(t);
  for (const lock of ['repo', 'plan']) {
    const path = join(state.locks, lock + '.lock');
    const release = takeLock(path, Infinity);
    try {
      const blocked = run();
      assert.equal(blocked.code, 1, blocked.out);
      assert.match(blocked.out, /running/);
      assert.equal(readJson(path).pid, process.pid);
    } finally { release(); }
  }
  const file = join(repo, 'tools', 'keywords.mjs');
  rmSync(file);
  assert.match(run().out, /uncommitted/);
  execFileSync('git', ['-C', repo, 'commit', '-qam', 'remove a required tool']);
  const missing = run();
  assert.equal(missing.code, 1, missing.out);
  assert.match(missing.out, /without tools\/keywords.mjs/);
  assert.deepEqual(steps(), []);
});

test('invalid queue options are refused before any work starts', (t) => {
  const { repo, state, steps } = fixture(t);
  const env = { ...process.env, OPENVFX_WORK: join(repo, '..', 'work folder') };
  for (const args of [
    ['round', '--wrok', 'typo'], ['plan', '--limit', '-1'], ['land', '--limit', '0'],
    ['round', '--work', 'first', '--work', 'second'], ['round', 'unexpected'],
    ['next', '--agent', 'a', '--noRegistry', 'true'], ['fail', 'probe/job', '--permanent', 'true'],
  ]) {
    const r = spawnSync(process.execPath, [tool, ...args], { cwd: repo, env, encoding: 'utf8' });
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stderr, /Unknown option|needs a positive integer|only once|Unexpected argument/);
  }
  assert.equal(existsSync(state.root), false);
  assert.deepEqual(steps(), []);
});
