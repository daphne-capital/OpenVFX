// Exercise the real commands and queue in an isolated target. Only the expensive stage process is
// a fixture: it rejects a planted failure and identifies exactly which bytes and profile it saw.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strict as assert } from 'node:assert';
import { GATE_VERSION } from '../lib/records.mjs';
import { makeContext } from '../work/context.mjs';
import { done, next } from '../work/commands.mjs';
import { draft, manifest } from '../work/hero-state.mjs';
import { readJson, writeJsonAtomic } from '../work/state.mjs';
import { run } from '../hero.mjs';

export const effect = 'fire.wall';
export const file = 'effects/fire/wall.ts';
export const base = 'export default { id: "fire.wall" };\n';
export const change = i => base.replace(' };', `, strength: ${i + 1} };`);
export const ballot = { pick: 'left', confidence: 0.9, reason: 'A dark gap between the sparks keeps the core legible.' };

export async function fixture(t, n = 2) {
  const dir = mkdtempSync(join(tmpdir(), 'hero-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, 'target');
  mkdirSync(join(root, 'effects', 'fire'), { recursive: true });
  execFileSync('git', ['init', '-q', '-b', 'main', root]);
  const ctx = makeContext({ cwd: root, work: join(dir, 'work folder') });
  const log = t.mock.method(console, 'log', () => {});
  const printed = () => log.mock.calls.map(c => c.arguments.join(' ')).join('\n');
  writeFileSync(join(root, file), base);
  writeFileSync(join(root, 'package.json'), '{}');
  for (const d of ['lib', 'stage']) mkdirSync(join(root, 'tools', d), { recursive: true });
  for (const f of ['render', 'check']) writeFileSync(join(root, 'tools', `${f}.mjs`), '');
  writeFileSync(join(root, 'tools', 'hero-stage.mjs'), `
    import { readFileSync, writeFileSync } from 'node:fs';
    import { createHash } from 'node:crypto';
    const { effect, profile, gate } = JSON.parse(readFileSync(0));
    const source = readFileSync('${file}', 'utf8');
    if (gate && source.includes('broken')) throw new Error('Gate failed: planted');
    const src = createHash('sha256').update(source).digest('hex');
    const spec = profile ?? { times: [0.02, 0.12], rows: [['toon', 'mid']] };
    writeFileSync('sheet.look.jpg', JSON.stringify({ src, spec, effect }));
    console.log(JSON.stringify({ profile: spec, pass: gate && { gate: ${GATE_VERSION}, source: { '${file}': src } } }));
  `);
  const cup = () => readJson(manifest(ctx, effect));
  const cmd = (command, opts = {}) => run(ctx, [command, effect], opts);
  await cmd('open', { candidates: n });
  const ids = cup().rounds[0].ids;
  async function submit(i) {
    const agent = `maker-${i}`;
    const job = `hero/${ids[i]}`;
    assert.equal(await next(ctx, { agent, job }), 0);
    writeFileSync(draft(ctx, ids[i]), change(i));
    await run(ctx, ['preview', ids[i]], { agent });
    assert.equal(await done(ctx, job, { agent }), 0, printed());
  }
  async function batch() {
    for (let i = 0; i < n; i++) await submit(i);
    await cmd('pairs');
    return cup().rounds[0].batches[0];
  }
  async function vote(b, answers = b.key.map(() => ballot)) {
    const agent = 'judge';
    assert.equal(await next(ctx, { agent, types: 'duel' }), 0);
    writeJsonAtomic(ctx.paths.out('duel', b.id), answers);
    return done(ctx, `duel/${b.id}`, { agent });
  }
  return { ctx, ids, cup, cmd, printed, submit, batch, vote };
}
