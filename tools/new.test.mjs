// tools/new.mjs: a new effect file names its kind and its objects, loads, and fails the gate's scan until the
// placeholder kind is chosen.
//   node --test tools/new.test.mjs
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, test } from 'node:test';
import { ROOT } from './lib/effects.mjs';
import { scaffold } from './new.mjs';

// Two folders below the root, so the scaffold's '../../core' imports resolve as they do from effects/<category>/.
const DIR = join(ROOT, '.preview', `new-test-${process.pid}`);
after(() => rmSync(DIR, { recursive: true, force: true }));

test('every timing writes kind and objects; a given kind is written as is, else a placeholder marked REPLACE', async () => {
  mkdirSync(DIR, { recursive: true });
  for (const timing of ['once', 'loop', 'sustained', 'reactive', 'transition']) {
    const open = scaffold({ id: `fire.new-${timing}`, title: 'New', timing, events: [] });
    assert.match(open, /kind: 'glow', \/\/ REPLACE/);
    assert.match(open, /objects: \[\], \/\/ REPLACE/);
    const chosen = scaffold({ id: `fire.new-${timing}`, title: 'New', timing, events: [], kind: 'flame' });
    assert.match(chosen, /kind: 'flame',\n/);
    const file = join(DIR, `${timing}.ts`);
    writeFileSync(file, chosen);
    const { default: def } = await import(pathToFileURL(file).href);
    assert.equal(def.kind, 'flame');
    assert.deepEqual(def.objects, []);
  }
});
