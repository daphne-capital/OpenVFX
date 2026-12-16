// The `fix` job type: planned for a current rejection with the reviewer's notes; accept wants a changed file, a
// current gate and a new review request, and names CRLF line endings; the next review avoids the fixer.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { setFields } from '../../migrate.mjs';
import { FILE, ID, makeRepo } from '../../fixtures/effect-repo.mjs';
import fix from './fix.mjs';
import review from './review.mjs';

const r = makeRepo();
after(r.done);

test('plan, brief and accept a fix job; the next review avoids author and fixer', async () => {
  r.records();
  const reject = { id: ID, author: 'maker', verdict: 'reject', reviewer: 'critic-1', scores: { reads: 2, style: 4 }, notes: 'The glow pool is lost on the light rows.', source: { [FILE]: r.hash(FILE) }, at: '2026-12-16T10:00:00Z', history: [] };
  r.json(`registry/review/${ID}.json`, reject);
  const base = r.commit('rejected');
  r.ctx.kinds = () => [{ id: 'glow', lead: ID }];
  const [job] = fix.plan(r.ctx);
  assert.equal(fix.ready(job, r.ctx), true);
  assert.equal(job.id, `fix-${ID}`);
  assert.equal(job.priority, 1000, 'a kind\'s lead first');
  assert.deepEqual([job.in.notes, job.in.scores, job.in.reviewer, job.in.author], [reject.notes, reject.scores, 'critic-1', 'maker']);
  const brief = fix.brief(job);
  assert.match(brief, /lost on the light rows/);
  assert.match(brief, /Keep LF line endings/);
  assert.ok(brief.split('\n').length <= 60);
  mkdirSync(join(r.work, 'swarm'), { recursive: true });
  writeFileSync(join(r.work, 'swarm', 'defects.json'), JSON.stringify({ notes: [{ id: ID, text: 'Check the reflected light' }] }));
  assert.match(fix.brief(job, r.ctx), /Check the reflected light/);
  assert.deepEqual(fix.paths(job), [FILE, `registry/gate/${ID}.json`, `registry/review/${ID}.json`, `registry/tags/${ID}.json`]);

  // Nothing changed: refused.
  const same = await fix.accept(job, { base, head: base, changed: [] }, r.ctx);
  assert.ok(same.errors.some((e) => /nothing changed/.test(e)));
  assert.ok(same.errors.some((e) => /review record is reject/.test(e)));

  // Edited with CRLF on disk, gate and request hashed that, git stored LF: the cause is named.
  const text = `${readFileSync(join(r.root, FILE), 'utf8')}// The glow pool now reads on light rows.\n`;
  writeFileSync(join(r.root, FILE), text.replace(/\n/g, '\r\n'));
  r.records(); r.json(`registry/review/${ID}.json`, { ...JSON.parse(readFileSync(join(r.root, 'registry', 'review', `${ID}.json`), 'utf8')), author: 'fixer', at: '2026-12-16T11:00:00Z', history: [reject] });
  writeFileSync(join(r.root, '.gitattributes'), '*.ts text eol=lf\n');
  const crlf = r.commit('fixed with CRLF');
  const bad = await fix.accept(job, { base, head: crlf, changed: [] }, r.ctx);
  assert.ok(bad.errors.some((e) => /CRLF line endings; convert to LF/.test(e)), bad.errors.join('\n'));

  // LF, gate and request again: accepted.
  writeFileSync(join(r.root, FILE), text);
  r.records(); r.json(`registry/review/${ID}.json`, { ...JSON.parse(readFileSync(join(r.root, 'registry', 'review', `${ID}.json`), 'utf8')), author: 'fixer', at: '2026-12-16T11:00:00Z', history: [reject] });
  const head = r.commit('fixed');
  assert.deepEqual((await fix.accept(job, { base, head, changed: [] }, r.ctx)).errors, []);
  assert.deepEqual(fix.verify(job, r.ctx, { base }).errors, []);
  r.records();
  r.git('add', '--', `registry/review/${ID}.json`);
  assert.match(fix.verify(job, r.ctx, { base }).errors.join(' '), /preserve the rejection/);
  assert.equal(fix.plan(r.ctx).length, 0, 'a fixed effect is not planned again');
  assert.equal(fix.ready(job, r.ctx), false, 'a stale fix cannot be offered again');

  // The re-review: a new job (an old one exists), never for the maker or the fixer.
  writeFileSync(join(r.root, FILE), setFields(text, { kind: 'glow', objects: ['lamp'] }).src);
  r.records(); r.json(`registry/review/${ID}.json`, { ...JSON.parse(readFileSync(join(r.root, 'registry', 'review', `${ID}.json`), 'utf8')), author: 'fixer', at: '2026-12-16T11:00:00Z', history: [reject] });
  r.commit('migrated');
  const dir = join(r.ctx.state, 'jobs', 'review');
  r.ctx.paths.dir = (kind, type) => join(r.ctx.state, kind, type);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `review-${ID}.json`), JSON.stringify({ id: `review-${ID}`, in: { id: ID, author: 'maker' } }));
  const [again] = review.plan(r.ctx);
  assert.match(again.id, new RegExp(`^review-${ID.replace('.', '\\.')}-[0-9a-f]{8}$`));
  assert.deepEqual(again.avoid.sort(), ['fixer', 'maker']);
  assert.match(review.brief(again), /two flat themes on a light backdrop/);
});

test('an effect that fails the gate becomes a gate-mode fix job with the failing checks as notes', () => {
  const g = makeRepo();
  try {
    // No gate record: the effect fails the gate as it is now.
    mkdirSync(join(g.root, '.preview', 'check'), { recursive: true });
    writeFileSync(join(g.root, '.preview', 'check', `${ID}.json`), JSON.stringify({ id: ID, checks: [
      { id: 'colours-all-seen', level: 'fail', detail: 'the accent is never drawn' },
      { id: 'reach', level: 'pass', detail: 'ok' },
    ] }));
    const job = fix.plan(g.ctx).find((j) => j.in.gate);
    assert.equal(job.id, `fix-gate-${ID}`);
    assert.equal(job.in.notes, 'colours-all-seen: the accent is never drawn');
    assert.equal(fix.ready(job, g.ctx), true);
    const brief = fix.brief(job, g.ctx);
    assert.match(brief, /fails the gate/);
    assert.match(brief, /the accent is never drawn/);
    assert.ok(brief.split('\n').length <= 60);
    // Once it passes the gate, the job is no longer ready and nothing new is planned.
    g.records();
    assert.equal(fix.ready(job, g.ctx), false);
    assert.equal(fix.plan(g.ctx).filter((j) => j.in.gate).length, 0);
  } finally { g.done(); }
});
