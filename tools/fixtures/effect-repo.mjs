// Test helper for the effect job types: a throwaway git repository holding the fixture effect
// tools/fixtures/effects/ambient/fx-migrate-lamp.ts with its records, and a queue context over it.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GATE_VERSION } from '../lib/records.mjs';
import { ROOT, sha256 } from '../lib/evidence.mjs';

export const ID = 'ambient.fx-migrate-lamp';
export const FILE = 'effects/ambient/fx-migrate-lamp.ts';

export function makeRepo() {
  const dir = mkdtempSync(join(tmpdir(), 'effect-repo-'));
  const root = join(dir, 'repo');
  const work = join(dir, 'work');
  mkdirSync(join(root, 'effects', 'ambient'), { recursive: true });
  for (const d of ['gate', 'review', 'tags']) mkdirSync(join(root, 'registry', d), { recursive: true });
  copyFileSync(join(ROOT, 'tools', 'fixtures', FILE), join(root, FILE));
  // The real gate records the imported shape as well as the effect. Keep the dependency
  // in this git fixture so a change on the target can invalidate a queued review.
  for (const file of ['shapes/basic.ts', 'core/define.ts', 'core/role-data.ts']) {
    mkdirSync(join(root, file, '..'), { recursive: true });
    copyFileSync(join(ROOT, file), join(root, file));
  }
  const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'test');
  git('config', 'user.email', 'test@example.org');
  git('config', 'core.autocrlf', 'false');
  const write = (path, text) => { mkdirSync(join(root, path, '..'), { recursive: true }); writeFileSync(join(root, path), text); };
  const json = (path, v) => write(path, `${JSON.stringify(v, null, 2)}\n`);
  const hash = (path) => sha256(readFileSync(join(root, path)));
  /** Gate and review records that match the files as they are now. */
  const records = (id = ID, file = FILE, verdict = 'requested') => {
    const source = { [file]: hash(file), 'shapes/basic.ts': hash('shapes/basic.ts') };
    json(`registry/gate/${id}.json`, { id, gate: GATE_VERSION, pass: true, looked: true, source });
    json(`registry/review/${id}.json`, { id, author: 'someone', verdict, reviewer: null, scores: null, source });
  };
  const commit = (msg) => { git('add', '-A'); git('commit', '-q', '-m', msg); return git('rev-parse', 'HEAD'); };
  const ctx = {
    root, work, state: join(work, 'state'), target: 'main',
    paths: { dir: (kind, type) => join(work, 'state', kind, type) },
    effects: () => [{ id: ID, category: 'ambient', file: FILE }],
    kinds: () => [],
    git: (...a) => git(...a),
  };
  return { dir, root, work, git, write, json, hash, records, commit, ctx, done: () => rmSync(dir, { recursive: true, force: true }) };
}
