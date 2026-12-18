// Tests for tools/review.mjs: request, verdict, the refusals (the author approving, a score under 3, source changed
// since the request), and that no verdict is lost when another reviewer or a new request replaces it.
// Every test runs on a scratch copy under .preview/review-test/: tools/review.mjs and tools/lib/ copied byte for
// byte, one made-up effect, and its gate record. tools/render.mjs is replaced there by a stand-in that keeps the real
// parseArgs and writes a small file instead of starting a browser. The real registry/review/ is never touched, and
// the last test checks that.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, test } from 'node:test';
import { ROOT } from './lib/effects.mjs';

const SCRATCH = join(ROOT, '.preview', 'review-test');
const ID = 'test.thing';
const EFFECT = 'effects/test/thing.ts';
const SCORES = 'reads=4,timing=4,style=3,distinct=4,complete=4,customisable=4';
const NOTES = 'Reads at a glance in every row; the ending is clean and the sound lands on the hit.';

/** sha256 of every file in the real registry/review/, to prove the tests leave it alone. */
function realReviews() {
  const dir = join(ROOT, 'registry', 'review');
  if (!existsSync(dir)) return {};
  return Object.fromEntries(readdirSync(dir).sort().map((n) => [n, createHash('sha256').update(readFileSync(join(dir, n))).digest('hex')]));
}
const before = realReviews();

let count = 0;
/** A fresh scratch copy with one effect that has passed the gate. */
async function scratch() {
  count += 1;
  const root = join(SCRATCH, `${process.pid}-${count}`);
  rmSync(root, { recursive: true, force: true });
  cpSync(join(ROOT, 'tools', 'review.mjs'), join(root, 'tools', 'review.mjs'));
  cpSync(join(ROOT, 'tools', 'lib'), join(root, 'tools', 'lib'), { recursive: true, filter: (src) => !/\.test\.mjs$/.test(src) });
  // tools/lib reads the list of part roles from the core.
  cpSync(join(ROOT, 'core', 'context.ts'), join(root, 'core', 'context.ts'));
  writeFileSync(join(root, 'tools', 'render.mjs'), [
    '// Stand-in for tools/render.mjs in tools/review.test.mjs: the real parseArgs, and a small file instead of a sheet.',
    "import { mkdirSync, writeFileSync } from 'node:fs';",
    "import { dirname } from 'node:path';",
    `export { parseArgs } from ${JSON.stringify(pathToFileURL(join(ROOT, 'tools', 'render.mjs')).href)};`,
    'if (import.meta.filename === process.argv[1]) {',
    "  const out = process.argv[process.argv.indexOf('--out') + 1];",
    '  mkdirSync(dirname(out), { recursive: true });',
    "  writeFileSync(out, 'stand-in sheet\\n');",
    '  console.log(out);',
    '}',
    '',
  ].join('\n'));
  const editEffect = (body) => {
    mkdirSync(join(root, 'effects', 'test'), { recursive: true });
    writeFileSync(join(root, EFFECT), `import { defineEffect } from '../../core/define.ts';\n\nexport default defineEffect({ id: '${ID}', title: 'Thing', ${body} });\n`);
  };
  editEffect('duration: 0.5');
  const records = await import(`${pathToFileURL(join(root, 'tools', 'lib', 'records.mjs')).href}?copy=${count}`);
  /** Write a gate record that says the effect passed exactly as it stands now. */
  const pass = () => {
    mkdirSync(join(root, 'registry', 'gate'), { recursive: true });
    const record = { id: ID, gate: records.GATE_VERSION, pass: true, looked: true, source: records.sourceHashes(records.effectSources(ID)) };
    writeFileSync(join(root, 'registry', 'gate', `${ID}.json`), `${JSON.stringify(record, null, 2)}\n`);
  };
  pass();
  const run = (...args) => {
    const r = spawnSync(process.execPath, [join(root, 'tools', 'review.mjs'), ...args], { encoding: 'utf8' });
    return { code: r.status, out: `${r.stdout}${r.stderr}` };
  };
  const recordPath = join(root, 'registry', 'review', `${ID}.json`);
  const record = () => JSON.parse(readFileSync(recordPath, 'utf8'));
  const raw = () => readFileSync(recordPath, 'utf8');
  return { root, run, record, raw, editEffect, pass, records };
}

after(() => {
  rmSync(SCRATCH, { recursive: true, force: true });
});

test('request writes a waiting record for the source as it stands, with an empty history', async () => {
  const s = await scratch();
  const r = s.run('request', ID, '--author', 'maker');
  assert.equal(r.code, 0, r.out);
  const rec = s.record();
  assert.equal(rec.verdict, 'requested');
  assert.equal(rec.author, 'maker');
  assert.equal(rec.reviewer, null);
  assert.deepEqual(rec.source, s.records.sourceHashes(s.records.effectSources(ID)));
  assert.deepEqual(rec.history, []);
  assert.match(s.records.reviewProblem(ID), /waiting for a reviewer/);
});

test('request is refused while the effect has no passing gate record', async () => {
  const s = await scratch();
  s.editEffect('duration: 0.7');
  const r = s.run('request', ID, '--author', 'maker');
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /changed since it passed the gate/);
  assert.equal(existsSync(join(s.root, 'registry', 'review', `${ID}.json`)), false);
});

test('a verdict by someone else approves it, and status and verify read it', async () => {
  const s = await scratch();
  assert.equal(s.run('request', ID, '--author', 'maker').code, 0);
  const r = s.run('verdict', ID, '--by', 'critic-a', '--approve', '--scores', SCORES, '--notes', NOTES);
  assert.equal(r.code, 0, r.out);
  const rec = s.record();
  assert.equal(rec.verdict, 'approve');
  assert.equal(rec.reviewer, 'critic-a');
  assert.equal(rec.author, 'maker');
  assert.equal(rec.scores.style, 3);
  assert.deepEqual(rec.history, []);
  assert.equal(s.records.reviewProblem(ID), '');
  assert.match(s.run('status', ID).out, /approved by critic-a/);
  assert.equal(s.run('verify').code, 0);
});

test('the author cannot judge their own effect, whatever the case of the name', async () => {
  const s = await scratch();
  assert.equal(s.run('request', ID, '--author', 'maker').code, 0);
  const kept = s.raw();
  const r = s.run('verdict', ID, '--by', ' Maker ', '--approve', '--scores', SCORES, '--notes', NOTES);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /cannot judge it/);
  assert.equal(s.raw(), kept);
});

test('an approval with any score under 3 is refused; a rejection with it is recorded', async () => {
  const s = await scratch();
  assert.equal(s.run('request', ID, '--author', 'maker').code, 0);
  const kept = s.raw();
  const low = 'reads=4,timing=2,style=3,distinct=4,complete=4,customisable=4';
  const r = s.run('verdict', ID, '--by', 'critic-a', '--approve', '--scores', low, '--notes', NOTES);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /Cannot approve with a score under 3 \(timing\)/);
  assert.equal(s.raw(), kept);
  assert.equal(s.run('verdict', ID, '--by', 'critic-a', '--reject', '--scores', low, '--notes', NOTES).code, 0);
  assert.equal(s.record().verdict, 'reject');
  assert.match(s.records.reviewProblem(ID), /was rejected by critic-a/);
});

test('a verdict is refused when the source changed since the request', async () => {
  const s = await scratch();
  assert.equal(s.run('request', ID, '--author', 'maker').code, 0);
  s.editEffect('duration: 0.6');
  s.pass();
  const kept = s.raw();
  const r = s.run('verdict', ID, '--by', 'critic-a', '--approve', '--scores', SCORES, '--notes', NOTES);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /changed since the review was requested \(effects\/test\/thing\.ts\)/);
  assert.equal(s.raw(), kept);
});

test('a second reviewer keeps the first verdict in history, and log prints both oldest first', async () => {
  const s = await scratch();
  assert.equal(s.run('request', ID, '--author', 'maker').code, 0);
  const first = 'The pixel row turns to mush at the start and the toon embers sit like bubbles in the middle.';
  assert.equal(s.run('verdict', ID, '--by', 'critic-a', '--reject', '--scores', 'reads=2,timing=4,style=3,distinct=4,complete=3,customisable=3', '--notes', first).code, 0);
  const r = s.run('verdict', ID, '--by', 'critic-b', '--approve', '--scores', SCORES, '--notes', NOTES);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /1 earlier verdict\(s\) kept/);
  const rec = s.record();
  assert.equal(rec.verdict, 'approve');
  assert.equal(rec.reviewer, 'critic-b');
  assert.equal(rec.history.length, 1);
  assert.equal(rec.history[0].verdict, 'reject');
  assert.equal(rec.history[0].reviewer, 'critic-a');
  assert.equal(rec.history[0].notes, first);
  assert.equal(rec.history[0].scores.reads, 2);
  assert.equal('history' in rec.history[0], false);
  assert.equal(s.records.reviewProblem(ID), '');
  const log = s.run('log', ID);
  assert.equal(log.code, 0, log.out);
  assert.match(log.out, /2 verdict\(s\), oldest first/);
  assert.ok(log.out.indexOf('reject by critic-a') < log.out.indexOf('approve by critic-b'), log.out);
  assert.match(log.out, /Now: approved by critic-b/);
});

test('a new request after a source change keeps every earlier verdict', async () => {
  const s = await scratch();
  assert.equal(s.run('request', ID, '--author', 'maker').code, 0);
  assert.equal(s.run('verdict', ID, '--by', 'critic-a', '--reject', '--scores', 'reads=2,timing=4,style=3,distinct=4,complete=3,customisable=3', '--notes', NOTES).code, 0);
  assert.equal(s.run('verdict', ID, '--by', 'critic-b', '--approve', '--scores', SCORES, '--notes', NOTES).code, 0);
  s.editEffect('duration: 0.8');
  s.pass();
  assert.match(s.records.reviewProblem(ID), /changed since it was approved/);
  assert.equal(s.run('request', ID, '--author', 'maker').code, 0);
  const rec = s.record();
  assert.equal(rec.verdict, 'requested');
  assert.deepEqual(rec.history.map((h) => `${h.verdict} ${h.reviewer}`), ['reject critic-a', 'approve critic-b']);
  assert.deepEqual(rec.source, s.records.sourceHashes(s.records.effectSources(ID)));
  assert.equal(s.run('verdict', ID, '--by', 'critic-c', '--approve', '--scores', SCORES, '--notes', NOTES).code, 0);
  assert.deepEqual(s.record().history.map((h) => h.reviewer), ['critic-a', 'critic-b']);
  assert.match(s.run('log', ID).out, /on an earlier version of the source/);
});

test('the real registry/review/ is unchanged', () => {
  assert.deepEqual(realReviews(), before);
});
