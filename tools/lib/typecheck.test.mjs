// The gate's `types` check (tools/lib/typecheck.mjs): an effect file that runs can still break the type check of
// the whole library, so each effect is checked on its own, under the repository's tsconfig.json.
// Run: node --test tools/lib/typecheck.test.mjs
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { typeProblems } from './typecheck.mjs';

const REPO = join(import.meta.dirname, '..', '..');
// Inside the repository, so the compiler and the Node types resolve as they do for the real tree.
const ROOT = join(REPO, '.preview', `typecheck-test-${process.pid}`);
const CORE = '../../../../core/index.ts';

const write = (name, lines) => {
  mkdirSync(join(ROOT, 'effects', 'trial'), { recursive: true });
  writeFileSync(join(ROOT, 'effects', 'trial', `${name}.ts`), lines.join('\n'));
  return `effects/trial/${name}.ts`;
};

describe('typeProblems', () => {
  let bad;
  let good;
  before(() => {
    rmSync(ROOT, { recursive: true, force: true });
    bad = write('bad', [
      `import type { Fx, Origin } from '${CORE}';`,
      'export function helper(fx: Fx): number { const { size } = fx.p; return size * 2; }',
      "export const from: Origin = { kind: 'point', at: [0, 0] };",
      'const spots = [[0, 1, 2]];',
      'export function first(i: number): number { const [x] = spots[i]; return x; }',
    ]);
    good = write('good', [
      `import type { Fx, Origin } from '${CORE}';`,
      "export function helper(fx: Fx): number { const { size } = fx.p as Record<'size', number>; return size * 2; }",
      "export const from: Origin = { shape: 'point', at: [0, 0] };",
      'const spots = [[0, 1, 2]];',
      'export function first(i: number): number { const [x] = spots[i] as [number, number, number]; return x; }',
    ]);
  });
  after(() => rmSync(ROOT, { recursive: true, force: true }));

  test('a tree with no tsconfig.json is not checked: null, never a guess', async () => {
    assert.equal(await typeProblems([bad], ROOT), null);
  });

  test('with the repository rules, each usual mistake is reported with its file, place and code; the fixed file is clean', async () => {
    copyFileSync(join(REPO, 'tsconfig.json'), join(ROOT, 'tsconfig.json'));
    const problems = await typeProblems([bad], ROOT);
    assert.ok(Array.isArray(problems));
    const text = problems.join('\n');
    assert.match(text, /^effects\/trial\/bad\.ts\(2,\d+\): TS18048: 'size' is possibly 'undefined'/m, text);
    assert.match(text, /effects\/trial\/bad\.ts\(3,\d+\): TS2353: .*'kind' does not exist in type/, text);
    assert.match(text, /effects\/trial\/bad\.ts\(5,\d+\): TS2488: /, text);
    assert.deepEqual(await typeProblems([good], ROOT), []);
    // Only the files asked about are reported: the bad neighbour does not show up in the good file's answer.
    assert.deepEqual((await typeProblems([good, bad], ROOT)).filter((line) => line.startsWith('effects/trial/good.ts')), []);
  });

  test('a real effect of the library type-checks', async () => {
    assert.deepEqual(await typeProblems(['effects/explosion/blast.ts']), []);
  });
});
