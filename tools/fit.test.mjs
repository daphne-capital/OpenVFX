import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { ROOT, effectFile, fileHash } from './lib/evidence.mjs';
import { checkFit, fitFile, grades, inputs, problem, sheetOf, spread, validFit } from './lib/fit.mjs';
import fit from './work/types/fit.mjs';

function readings() {
  const row = { peak: 0.1, active: 0.75, coverage: 0.08, contrast: 100 };
  return {
    dark: { ...row, short: 100 }, light: { ...row },
    side: { ...row, short: 45, spill: 0 }, top: { ...row, short: 100, spill: 0 },
    tiny: { ...row }, huge: { ...row, steps: 0, spill: 0 },
    slow: { ...row, visibleFrames: 60, change: 0.05 }, fast: { ...row, visibleFrames: 15, change: 0.3 },
  };
}

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'openvfx-fit-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const save = (path, x) => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, typeof x === 'string' ? x : JSON.stringify(x));
  };
  const id = 'impact.test';
  const file = effectFile(id);
  save(file, 'fixture');
  const src = { [file]: fileHash(root, file) };
  const metrics = readings();
  const record = { v: 1, id, src, fit: grades(metrics), by: 'measure', metrics };
  const ctx = {
    root, work: join(root, 'work'), effects: () => [{ id, file }], known: () => new Set(),
    readJson: (path) => existsSync(join(root, path)) ? JSON.parse(readFileSync(join(root, path), 'utf8')) : null,
  };
  return { root, id, file, save, ctx, record };
}

test('category sample is stable, nested, exhaustive and contains no duplicates', () => {
  const ids = ['a.one', 'a.two', 'a.three', 'b.one', 'c.one', 'c.two'];
  const selection = spread(ids);
  assert.deepEqual(selection, spread(ids.toReversed()));
  assert.deepEqual(selection.slice(0, 3).map((x) => x[0]), ['a', 'b', 'c']);
  assert.deepEqual(selection.toSorted(), ids.toSorted());
});

test('grades distinguish contrast, disappearing or flattened views, sustained detail and motion', () => {
  const m = readings();
  assert.deepEqual(Object.values(grades(m)).flatMap(Object.values), Array(8).fill('y'));
  m.light.contrast = 49;
  m.side.short = 11;
  m.top.spill = 0.07;
  m.tiny.coverage = 0.018;
  m.huge.steps = 0.7;
  m.slow.change = 0.71;
  m.fast.visibleFrames = 2;
  assert.deepEqual(grades(m), {
    backdrop: { dark: 'y', light: 'c' }, view: { side: 'n', top: 'c' },
    size: { tiny: 'c', huge: 'n' }, speed: { slow: 'c', fast: 'n' },
  });
  m.huge.steps = 0;
  m.huge.coverage = 0.03;
  m.tiny.peak = 0.004;
  m.tiny.coverage = 0.001;
  assert.deepEqual(grades(m).size, { tiny: 'n', huge: 'c' });
  assert.equal(grades({ ...m, light: { ...m.light, active: 0 } }).backdrop.light, 'n');
});

test('a dim baseline does not lower view, size or speed, but losing visibility relative to it does', () => {
  const m = readings();
  for (const row of Object.values(m)) row.contrast = 47;
  assert.deepEqual(grades(m), {
    backdrop: { dark: 'c', light: 'c' }, view: { side: 'y', top: 'y' },
    size: { tiny: 'y', huge: 'y' }, speed: { slow: 'y', fast: 'y' },
  });
  m.top.contrast = 30;
  m.tiny.contrast = 30;
  m.fast.active = 0;
  assert.equal(grades(m).view.top, 'c');
  assert.equal(grades(m).size.tiny, 'c');
  assert.equal(grades(m).speed.fast, 'n');
});

test('screen-only rows omit spatial and timing grades, including in picture judgements', (t) => {
  const { root, id, save, ctx, record: r } = fixture(t);
  const { dark, light } = r.metrics;
  const full = r.fit;
  r.metrics = { dark, light };
  r.fit = grades(r.metrics);
  assert.deepEqual(r.fit, { backdrop: full.backdrop });
  assert.equal(problem(r, id, root), '');
  assert.match(problem({ ...r, fit: full }, id, root), /grades/);
  assert.match(problem({ ...r, metrics: { dark, light, slow: readings().slow } }, id, root), /metrics/);
  save(fitFile(id), r);
  const sheet = sheetOf(ctx.work, r);
  mkdirSync(dirname(sheet), { recursive: true });
  writeFileSync(sheet, 'fixture');
  const [job] = fit.plan(ctx);
  assert.doesNotMatch(fit.brief(job), /"view"|"size"|"speed"/);
  const answer = { by: 'critic:test', fit: r.fit };
  assert.equal(fit.accept(job, { ...answer, fit: full }).ok, false);
  assert.equal(fit.accept(job, answer).ok, true);
  assert.deepEqual(fit.collect(job, answer, ctx)[0].json, { ...r, ...answer });
});

test('no roles means no look; only cues and ornaments are removed; changed role or effect sources invalidate look', (t) => {
  const { root, id, file, save, record: r } = fixture(t);
  assert.deepEqual(inputs(root, id), { src: r.src });
  assert.equal(r.fit.look, undefined);
  const roles = `registry/roles/${id}.json`;
  const roleRecord = { v: 1, id, src: r.src, roles: { burst: 'cue', glyph: 'ornament', fire: 'physical', glow: 'light' } };
  save(roles, roleRecord);
  const { src, off } = inputs(root, id);
  assert.deepEqual(off, ['burst', 'glyph']);
  assert.equal(problem(r, id, root), ''); // New roles do not invalidate an older measurement without look.
  r.src = src;
  r.metrics.real = { ...r.metrics.light, coverage: 0.02 };
  r.fit = grades(r.metrics);
  assert.deepEqual(r.fit.look, { game: 'y', real: 'c' });
  assert.equal(problem(r, id, root), '');
  r.metrics.real.coverage = 0;
  assert.equal(grades(r.metrics).look.real, 'n');
  save(roles, { ...roleRecord, roles: { fire: 'physical' } });
  assert.match(problem(r, id, root), /stale: registry\/roles/);
  save(file, 'changed');
  assert.throws(() => inputs(root, id), /stale/);
});

test('check tolerates missing records but rejects stale sources, mismatched grades, bad metrics and malformed files', (t) => {
  const { root, id, file, save, record: r } = fixture(t);
  assert.deepEqual(checkFit(root), { count: 0, bad: [] });
  save(fitFile(id), r);
  assert.deepEqual(checkFit(root), { count: 1, bad: [] });
  for (const patch of [{ id: 'wrong' }, { v: 2 }, { by: 'unknown' }, { src: {} }, { fit: [] }, { metrics: {} }]) {
    assert.ok(problem({ ...r, ...patch }, id, root));
  }
  const invalid = structuredClone(r);
  invalid.metrics.top.spill = -1;
  assert.match(problem(invalid, id, root), /metrics/);
  invalid.metrics.top.spill = 0;
  invalid.fit.speed.fast = 'n';
  assert.match(problem(invalid, id, root), /disagrees/);
  save(file, 'different');
  assert.match(checkFit(root).bad[0], /stale/);
  save('registry/fit/gone.old.json', '{');
  assert.equal(checkFit(root).bad.length, 2);
  assert.equal(checkFit(root, [id]).bad.length, 1);
});

test('explicit-only fit jobs need the exact grid, accept only grades and cannot overwrite a later decision', (t) => {
  const { root, id, file, save, ctx, record: r } = fixture(t);
  save(fitFile(id), r);
  assert.equal(fit.example, true);
  assert.deepEqual(fit.plan(ctx), []);
  const path = sheetOf(ctx.work, r);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, 'fixture');
  const [job] = fit.plan(ctx);
  assert.ok(fit.brief(job).includes(path));
  assert.ok(fit.brief(job).split('\n').length <= 60);
  assert.deepEqual(fit.plan({ ...ctx, known: () => new Set([job.id]) }), []);
  const answer = { by: 'critic:test', fit: { ...r.fit, speed: { slow: 'c', fast: 'n' } } };
  assert.equal(fit.accept(job, answer).ok, true);
  assert.equal(validFit(answer.fit, true), false);
  assert.equal(fit.accept({ in: { roles: true } }, { ...answer, fit: { ...answer.fit, look: { game: 'y', real: 'c' } } }).ok, true);
  for (const bad of [null, {}, { ...answer, by: 'measure' }, { ...answer, metrics: {} },
    { ...answer, fit: { ...answer.fit, speed: { slow: 'x', fast: 'n' } } }, { ...answer, fit: { ...answer.fit, look: {} } }]) {
    assert.equal(fit.accept(job, bad).ok, false);
  }
  const [write] = fit.collect(job, answer, ctx);
  assert.deepEqual(write, { path: fitFile(id), json: { ...r, ...answer } });
  assert.equal(problem(write.json, id, root), '');
  save(write.path, write.json);
  assert.deepEqual(fit.plan(ctx), []);
  assert.deepEqual(fit.collect(job, answer, ctx), []);
  const newer = structuredClone(r);
  newer.metrics.light.contrast++;
  save(write.path, newer);
  assert.deepEqual(fit.collect(job, answer, ctx), []);
  save(write.path, r);
  save(file, 'changed');
  assert.deepEqual(fit.collect(job, answer, ctx), []);
});

// Run the real bundler and browser without putting broken sources in the checkout.
test('a build error or a browser load error isolates only that id and still prints the summary', (t) => {
  const { root, save, ctx } = fixture(t);
  for (const dir of ['node_modules', 'core', 'elements', 'themes', 'events', 'hosts', 'render', 'shapes']) {
    symlinkSync(join(ROOT, dir), join(root, dir), 'junction');
  }
  for (const path of ['package.json', 'tools/lib', 'tools/stage', 'tools/fit.mjs', 'tools/render.mjs', effectFile('impact.hit-spark')]) {
    cpSync(join(ROOT, path), join(root, path), { recursive: true });
  }
  save(effectFile('impact.syntax'), 'export default { broken: ;');
  save(effectFile('impact.load'), 'if (typeof window !== "undefined") throw new Error("fixture load failure"); export default {};');
  const unbounded = spawnSync(process.execPath, ['tools/fit.mjs', 'measure', '--all'], { cwd: root, encoding: 'utf8' });
  assert.equal(unbounded.status, 2, unbounded.stderr);
  assert.match(unbounded.stderr, /--limit n .*--yes/);
  for (const [id, why] of [['impact.syntax', /Build failed/], ['impact.load', /fixture load failure/]]) {
    save(fitFile('impact.hit-spark'), id === 'impact.syntax' ? '{bad' : { by: 42 });
    const result = spawnSync(process.execPath, ['tools/fit.mjs', 'measure', id, 'impact.hit-spark', '--software', '--pictures'], {
      cwd: root, encoding: 'utf8', env: { ...process.env, OPENVFX_WORK: ctx.work },
    });
    assert.equal(result.status, 1, result.stderr);
    assert.ok(result.stderr.includes(id + ':'), result.stderr);
    assert.match(result.stderr, why);
    assert.match(result.stdout, /1 measured, 0 critic records kept, 1 failed in/);
    const measured = ctx.readJson(fitFile('impact.hit-spark'));
    assert.equal(problem(measured, 'impact.hit-spark', root), '');
    assert.ok(existsSync(sheetOf(ctx.work, measured)));
    assert.equal(existsSync(join(root, '.work', 'context-fit')), false);
    assert.equal(ctx.readJson(fitFile(id)), null);
    rmSync(join(root, fitFile('impact.hit-spark')));
  }
});
