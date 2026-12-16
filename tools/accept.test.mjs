import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeTrials, runNode, score } from './accept.mjs';

const GOOD = `
import { createVfx } from './vfx/core/player.ts';
import { neon } from './vfx/themes/neon.ts';
import wall from './vfx/effects/fire/wall.ts';
const fx = createVfx({ theme: neon, effects: [wall] });
fx.play('fire.wall', { x: 0, y: 0 });
`;

test('trials: same seed, same trials; spread over hosts and sources', () => {
  const pool = { head: ['explosion', 'coin pickup'], required: ['fire', 'neon'], catalogue: ['Moth Circle Lamp'] };
  const a = makeTrials(pool, { n: 5, hosts: ['node', 'page'], seed: 3 });
  assert.deepEqual(a, makeTrials(pool, { n: 5, hosts: ['node', 'page'], seed: 3 }));
  assert.equal(a.length, 5);
  assert.deepEqual(a.map((t) => t.host), ['node', 'page', 'node', 'page', 'node']);
  assert.ok(a.some((t) => t.keyword === 'Moth Circle Lamp'));
  assert.match(a[0].id, /^a-node-[0-9a-f]{10}$/);
});

test('node host: a snippet that plays and draws passes', () => {
  const r = runNode(GOOD);
  assert.equal(r.pass, true, JSON.stringify(r));
  assert.equal(r.plays, 1);
});

test('node host: nothing played, a network import, or an endless loop all fail', () => {
  assert.equal(runNode(GOOD.replace("fx.play('fire.wall', { x: 0, y: 0 });", '')).pass, false);
  const net = runNode("import x from 'https://openvfx.ai/registry/dist/v0/openvfx.js';\n");
  assert.equal(net.pass, false);
  assert.ok(net.errors.some((e) => /network/.test(e)), JSON.stringify(net));
  const loop = runNode('while (true) {}\n', { limit: 3000 });
  assert.equal(loop.pass, false);
  assert.equal(loop.timedOut, true);
});

test('node host: a player kept busy by a game loop is judged after a few seconds', () => {
  const r = runNode(`${GOOD}\nsetInterval(() => { fx.update(1 / 60); fx.frame(); }, 16);\n`);
  assert.equal(r.pass, true, JSON.stringify(r));
});

test('score: pass rate per host', () => {
  assert.deepEqual(score([{ stats: { host: 'node', pass: true } }, { stats: { host: 'node', pass: false } }, { stats: { host: 'page', pass: true } }]),
    [{ host: 'node', trials: 2, passed: 1, rate: 0.5 }, { host: 'page', trials: 1, passed: 1, rate: 1 }]);
});

import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runPages } from './accept.mjs';

// One headless browser: only when asked (OPENVFX_ACCEPT_BROWSER=1) and the prebuilt runtime exists.
const DIST = join(resolve(import.meta.dirname, '..'), 'dist', 'prebuilt', 'v0');
test('page host: a script-tag page that plays passes, one that plays nothing fails', { skip: process.env.OPENVFX_ACCEPT_BROWSER !== '1' || !existsSync(DIST) }, async () => {
  const head = '<canvas width="640" height="360"></canvas>\n<script src="https://openvfx.ai/registry/dist/v0/openvfx.js"></script>\n';
  const mount = "const host = OpenVFX.mountCanvas(document.querySelector('canvas'), { theme: OpenVFX.neon, effects: OpenVFX.EFFECTS }); host.start();";
  const [byWords, none] = await runPages([
    `${head}<script>${mount} OpenVFX.play(host.vfx, 'red explosion', { x: 320, y: 180 });</script>`,
    `${head}<script>${mount}</script>`,
  ], { limit: 12000 });
  assert.equal(byWords.pass, true, JSON.stringify(byWords));
  assert.equal(none.pass, false);
});

test('node host: a player made inside a host (the probe host) is watched too', () => {
  const r = runNode(`import { createProbe } from './vfx/hosts/probe.ts';
import { neon } from './vfx/themes/neon.ts';
import wall from './vfx/effects/fire/wall.ts';
const probe = createProbe({ theme: neon, effects: [wall] });
probe.vfx.play('fire.wall', { x: 320, y: 180 });
probe.advance(0.1);
`);
  assert.equal(r.pass, true, JSON.stringify(r));
});
