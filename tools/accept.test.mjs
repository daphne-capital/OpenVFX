import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { makeTrials, runNode, runPages, score } from './accept.mjs';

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

test('node host: a temporary game inside the checkout can import the installed ./vfx files', () => {
  const scratch = resolve(import.meta.dirname, '..', '.work');
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'accept-test-'));
  try {
    const game = join(dir, 'game.mjs');
    writeFileSync(game, GOOD.replaceAll('.ts', '.js'));
    const result = spawnSync(process.execPath, [join(import.meta.dirname, 'accept.mjs'), 'run', game], {
      encoding: 'utf8', env: { ...process.env, TMPDIR: dir, TMP: dir, TEMP: dir },
    });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /PASS host node: 1 play\(s\), drew/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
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

test('page host: missing or incompatible build outputs block a trial before it runs', async () => {
  const root = mkdtempSync(join(tmpdir(), 'accept-build-'));
  try {
    const dist = join(root, 'dist', 'prebuilt', 'v0');
    const index = join(root, 'registry', 'k', 'v1');
    const attempt = () => runPages(['<canvas></canvas>'], { root });
    await assert.rejects(attempt, /tools\/prebuilt\.mjs/);
    mkdirSync(dist, { recursive: true });
    const script = 'window.OpenVFX = {};';
    const files = [{ path: 'openvfx.js', sha256: createHash('sha256').update(script).digest('hex') }];
    writeFileSync(join(dist, 'manifest.json'), JSON.stringify({ revision: 'one', files }));
    await assert.rejects(attempt, /openvfx\.js/);
    writeFileSync(join(dist, 'openvfx.js'), script);
    await assert.rejects(attempt, /tools\/registry\.mjs --keywords/);
    mkdirSync(index, { recursive: true });
    writeFileSync(join(index, 'manifest.json'), JSON.stringify({ registry: 'two', effects: 1, files: {} }));
    await assert.rejects(attempt, /different registry revisions/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// The example page is the public guide a page trial receives.
test('page host: a script-tag page that plays passes, one that plays nothing fails', { skip: process.env.OPENVFX_ACCEPT_BROWSER !== '1' }, async () => {
  const guide = readFileSync(resolve(import.meta.dirname, '..', 'docs', 'KEYWORDS.md'), 'utf8');
  const example = guide.match(/`{3}html\r?\n([\s\S]*?)`{3}/)?.[1];
  assert.match(example, /OpenVFX\.play\(/);
  const head = '<canvas width="640" height="360"></canvas>\n<script src="https://openvfx.ai/registry/dist/v0/openvfx.js"></script>\n';
  const mount = "const host = OpenVFX.mountCanvas(document.querySelector('canvas'), { theme: OpenVFX.neon, effects: OpenVFX.EFFECTS }); host.start();";
  const [byWords, none] = await runPages([
    example,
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
