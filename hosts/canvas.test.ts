// The canvas host's `background` option, checked in Node: the colours it reads and the ones it refuses. What it draws
// (the effects laid over that background in one buffer, so multiply and screen are exact) is checked in a browser by
// tools/compare3.mjs --custom.
//   node --test hosts/canvas.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backgroundColor } from './canvas.ts';

test('background colours read the way the rest of the library reads colours, to the exact byte', () => {
  const bytes = (c: [number, number, number]): number[] => c.map((v) => Math.round(v * 255));
  assert.deepEqual(bytes(backgroundColor('#e9ecef')), [233, 236, 239]);
  assert.deepEqual(bytes(backgroundColor('#fff')), [255, 255, 255]);
  assert.deepEqual(bytes(backgroundColor(0x11131b)), [17, 19, 27]);
  assert.deepEqual(bytes(backgroundColor('rgb(109, 117, 128)')), [109, 117, 128]);
});

test('a background the library cannot read is an error that names it, never a silent black', () => {
  assert.throws(() => backgroundColor('not a colour'), /background "not a colour" is not a colour/);
  assert.throws(() => backgroundColor(-1), /is not a colour/);
});
