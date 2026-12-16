import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import accept from './accept.mjs';

test('accept jobs select the public guide for their host, including jobs planned earlier', () => {
  const root = mkdtempSync(join(tmpdir(), 'accept-guide-'));
  try {
    mkdirSync(join(root, 'keywords'));
    writeFileSync(join(root, 'keywords', 'head.json'), JSON.stringify([{ k: 'rain' }, { k: 'snow' }]));
    const ctx = { root, known: () => new Set() };
    const jobs = accept.plan(ctx);
    for (const [host, file] of [['node', join(root, 'registry', 'llms.txt')], ['page', join(root, 'docs', 'KEYWORDS.md')]]) {
      const job = jobs.find((j) => j.in.host === host);
      assert.equal(job.in.llms, file);
      const old = { ...job, in: { ...job.in, llms: 'old/registry/llms.txt' } };
      const brief = accept.brief(old, ctx);
      assert.ok(brief.includes(file));
      assert.ok(!brief.includes(old.in.llms));
    }
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('an unavailable page runtime leaves the job unscored for retry', async () => {
  const root = mkdtempSync(join(tmpdir(), 'accept-empty-'));
  try {
    const result = await accept.accept({ in: { host: 'page' } }, { code: '<canvas></canvas>' }, { root });
    assert.equal(result.ok, false);
    assert.match(result.errors[0], /tools\/prebuilt\.mjs/);
    assert.equal(result.stats, undefined);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
