import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ROOT } from './lib/effects.mjs';
import { copiedFiles, main, sample, textSize } from './tokens.mjs';

test('sample is stable, with fifteen head terms and fifteen game requests', () => {
  const list = sample(ROOT);
  assert.deepEqual(list, sample(ROOT));
  assert.equal(new Set(list).size, 30);
  for (const file of ['head', 'agent']) {
    const { queries } = JSON.parse(readFileSync(join(ROOT, 'keywords', 'bench', 'queries', `${file}.json`), 'utf8'));
    const terms = new Set(queries.filter((r) => r.from.startsWith(`${file}:`)).map((r) => r.q));
    assert.equal(list.filter((q) => terms.has(q)).length, 15);
  }
});

test('characters include the trailing newline and token estimates round up', () => {
  assert.deepEqual(textSize('abcd'), { chars: 4, tokens: 1 });
  assert.deepEqual(textSize('aé火𝄞\n'), { chars: 5, tokens: 2 });
});

test('fresh add follows default runtime dependencies and counts copied paths once', () => {
  const file = (path, bytes, sha256 = path) => ({ path, bytes, sha256 });
  const shared = file('core/shared.ts', 5);
  const defaults = { host: 'canvas', theme: 'neon' };
  const sets = {
    core: { requires: [], files: [shared, file('core/role-data.ts', 2)] },
    'host:canvas': { requires: ['render:gl2'], files: [file('hosts/canvas.ts', 10)] },
    'render:gl2': { requires: ['core'], files: [file('render/gl2.ts', 40)] },
    'theme:neon': { requires: ['core'], files: [file('themes/neon.ts', 3)] },
    'theme:other': { requires: [], files: [file('themes/other.ts', 100)] },
  };
  const files = [shared, file('effects/fire/ball.ts', 7)];
  assert.deepEqual(copiedFiles(defaults, sets, { files }), { files: 6, bytes: 67 });
  assert.deepEqual(copiedFiles(defaults, sets, { files, roles: { hot: 'core' } }), { files: 5, bytes: 65 });
  assert.throws(() => copiedFiles(defaults, sets, { files: [file(shared.path, 2, 'other')] }), /conflicting checksums/);
});

test('guide budget fails only above the limit and JSON remains readable', async () => {
  const result = { guide: textSize('12345') };
  let text;
  const run = (limit) => main(['--json', '--max-guide', limit], (s) => { text = s; }, async () => result);
  assert.equal(await run('1'), 1);
  assert.deepEqual(JSON.parse(text), result);
  assert.equal(await run('2'), 0);
  await assert.rejects(run('bad'), /nonnegative integer/);
});
