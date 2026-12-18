// Only the tournament manifest and pictures live here. The queue's immutable done records are the
// source of truth for both accepted TypeScript and ballots; no second append or collect race.
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { idsIn, outputHash, readJson } from './state.mjs';

export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
export const folder = ctx => join(ctx.work, 'hero');
export const manifest = (ctx, effect) => join(folder(ctx), `${effect}.json`);
export const tournaments = ctx => idsIn(folder(ctx)).sort().map(id => readJson(manifest(ctx, id)));
export const picture = (ctx, id) => join(folder(ctx), 'sheets', `${id}.look.jpg`);
export const draft = (ctx, id) => join(folder(ctx), 'drafts', `${id}.ts`);
export const baseHash = (ctx, cup) => hash(readFileSync(join(ctx.root, cup.file)));

export function accepted(ctx, type, id) {
  const record = readJson(ctx.paths.done(type, id));
  if (record && (record.id !== id || record.type !== type || record.outputHash !== outputHash(record.output))) {
    throw new Error(`Damaged acceptance record: ${type}/${id}`);
  }
  return record;
}

export function sheet(ctx, id) {
  const record = accepted(ctx, 'hero', id);
  const path = picture(ctx, id);
  if (!record || hash(readFileSync(path)) !== record.stats.sheet) throw new Error(`Missing or changed sheet for ${id}`);
  return path;
}

// The gate, behaviour worker and bundler all resolve files relative to their own modules. Copy only
// tool code and the single candidate, link shared inputs for reading, and discard this tree even on failure.
export function stage(ctx, cup, source, id, gate = false) {
  mkdirSync(folder(ctx), { recursive: true });
  const dir = mkdtempSync(join(folder(ctx), 'stage-'));
  try {
    const target = join(dir, cup.file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, source);
    for (const name of ['core', 'themes', 'elements', 'events', 'shapes', 'blocks', 'paths', 'sheets', 'render', 'hosts', 'catalog', 'kinds', 'registry', 'node_modules']) {
      const from = join(ctx.root, name);
      if (existsSync(from)) symlinkSync(from, join(dir, name), 'junction');
    }
    for (const name of ['package.json', 'tools/lib', 'tools/stage', 'tools/render.mjs', 'tools/check.mjs', 'tools/hero-stage.mjs']) {
      cpSync(join(ctx.root, name), join(dir, name), { recursive: true });
    }
    const run = spawnSync(process.execPath, ['tools/hero-stage.mjs'], {
      cwd: dir, encoding: 'utf8', windowsHide: true, env: { ...process.env, OPENVFX_WORK: ctx.work },
      input: JSON.stringify({ effect: cup.effect, profile: cup.profile, gate, live: ctx.effects().map(e => e.id),
        original: cup.profile && !cup.profile.center ? join(ctx.root, cup.file) : undefined }),
    });
    if (run.error) throw run.error;
    if (run.status !== 0) throw new Error(run.stderr.trim().split('\n').find(l => /^\w*Error:/.test(l)) ?? run.stderr.trim().slice(0, 800));
    const report = JSON.parse(run.stdout.trim().split('\n').at(-1));
    const path = picture(ctx, id);
    mkdirSync(dirname(path), { recursive: true });
    copyFileSync(join(dir, 'sheet.look.jpg'), path);
    return { ...report, sheet: hash(readFileSync(path)) };
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}
