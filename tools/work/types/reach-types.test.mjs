// Tests for the job types screen, names, translate and accept, on small fixtures (no browser, no model).
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import screen, { fileHash, lookOf, sheetOf } from './screen.mjs';

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'reach-types-'));
  const work = join(root, 'work');
  mkdirSync(join(root, 'effects', 'fire'), { recursive: true });
  mkdirSync(join(root, 'registry', 'tags'), { recursive: true });
  writeFileSync(join(root, 'effects', 'fire', 'wall.ts'), 'export default {};\n');
  writeFileSync(join(root, 'effects', 'fire', 'ring.ts'), 'export default { ring: 1 };\n');
  const tags = {};
  const ctx = {
    root, work,
    effects: () => [{ id: 'fire.ring', category: 'fire', file: 'effects/fire/ring.ts' }, { id: 'fire.wall', category: 'fire', file: 'effects/fire/wall.ts' }],
    registry: () => ({ effects: [{ id: 'fire.wall', title: 'Wall', category: 'fire', use: 'a wall of fire', parts: [{ name: 'flames' }] }] }),
    tags: (id) => tags[id] ?? null,
    known: () => new Set(),
  };
  return { root, work, ctx, tags, done: () => rmSync(root, { recursive: true, force: true }) };
}

test('screen: jobs only for effects with a current sheet and no screen yet; output checked; collect merges', () => {
  const f = fixture();
  try {
    const hash = fileHash(f.root, 'effects/fire/wall.ts');
    const look = lookOf(sheetOf(f.work, 'fire.wall', hash));
    assert.deepEqual(screen.plan(f.ctx), []);
    mkdirSync(join(f.work, 'screen', 'sheets'), { recursive: true });
    writeFileSync(look, 'jpg');
    const jobs = screen.plan(f.ctx);
    assert.deepEqual(jobs.map((j) => j.id), [`s-fire.wall-${hash.slice(0, 8)}`]);
    assert.equal(jobs[0].in.card.title, 'Wall');
    const brief = screen.brief(jobs[0]);
    assert.match(brief, /never an approval/);
    assert.ok(brief.split('\n').length <= 60);

    const good = { g: 'c', themes: { neon: 'y', toon: 'c', pixel: 'n' }, seen: ['flat blob in pixel'], by: 'look:model-a' };
    assert.equal(screen.accept(jobs[0], good).ok, true);
    assert.equal(screen.accept(jobs[0], { ...good, g: 'y' }).ok, false);
    assert.equal(screen.accept(jobs[0], { ...good, themes: { neon: 'y', toon: 'y' } }).ok, false);
    assert.equal(screen.accept(jobs[0], { ...good, by: 'model-a' }).ok, false);

    const fresh = screen.collect(jobs[0], good, f.ctx)[0];
    assert.equal(fresh.path, 'registry/tags/fire.wall.json');
    assert.deepEqual(fresh.json.src, { 'effects/fire/wall.ts': hash });
    f.tags['fire.wall'] = { v: 1, id: 'fire.wall', src: { x: 1 }, kind: 'wall', cats: { y: ['fire'] }, themes: { neon: 'c' } };
    const merged = screen.collect(jobs[0], good, f.ctx)[0].json;
    assert.equal(merged.kind, 'wall');
    assert.deepEqual(merged.cats, { y: ['fire'] });
    assert.deepEqual(merged.themes, { neon: 'y', toon: 'c', pixel: 'n' });
    assert.equal(merged.screen.g, 'c');
    assert.equal(merged.screen.src, hash);
    f.tags['fire.wall'] = merged;
    assert.deepEqual(screen.plan(f.ctx), []);
  } finally { f.done(); }
});
