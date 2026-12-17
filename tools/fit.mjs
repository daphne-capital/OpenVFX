#!/usr/bin/env node
// node tools/fit.mjs measure (<id>... | --all (--limit n | --yes)) [--pictures] [--software]
// node tools/fit.mjs check [<id> ...]
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { ROOT, effectFile, effectIds, isEffectId, recordText } from './lib/evidence.mjs';
import { workRoot } from './lib/workroot.mjs';
import { checkFit, critic, fitFile, grades, inputs, problem, sheetOf, spread } from './lib/fit.mjs';

async function measure(ids, options) {
  const work = options.pictures && workRoot({ cwd: ROOT }).work;
  if (options.pictures && !work) throw new Error('--pictures needs OPENVFX_WORK or git config openvfx.work');
  const { describeEffect } = await import('../core/index.ts');
  const { THEMES } = await import('../themes/index.ts');
  const { span } = await import('./lib/behave.mjs');
  const { bundle } = await import('./lib/bundle.mjs');
  const { openPage } = await import('./lib/browser.mjs');
  const { LIMITS } = await import('./lib/look.mjs');
  const { LOOK } = await import('./render.mjs');
  let saved = 0, failed = 0, kept = 0;
  const start = performance.now();
  // Bound both the lifetime of a browser lock and the amount of source bundled at once.
  for (let i = 0; i < ids.length; i += 25) {
    // Pin the source hashes before bundling. A missing effect or stale role map must not prevent later ids from running.
    const sources = new Map();
    for (const id of ids.slice(i, i + 25)) {
      try { sources.set(id, inputs(ROOT, id)); }
      catch (error) { failed++; console.error(`${id}: ${error.message}`); }
    }
    if (sources.size) await runBatch([...sources.keys()], sources);
  }

  async function runBatch(batch, sources) {
    let browser;
    try {
      const script = await bundle('tools/stage/fit.ts', { only: batch.map(effectFile) });
      browser = await openPage({ script, software: options.software });
      const ready = await browser.page.evaluate(() => typeof window.__fit === 'function');
      if (browser.problems.length || !ready) throw new Error(browser.problems.join('; ') || 'fit stage failed to load');
    } catch (error) {
      await browser?.close();
      if (batch.length > 1) {
        for (const id of batch) await runBatch([id], sources);
      } else {
        failed++;
        console.error(`${batch[0]}: ${error.message}`);
      }
      return;
    }
    const { page, close, problems, warnings } = browser;
    try {
      for (const id of batch) {
        try {
          const { src, off } = sources.get(id);
          const path = join(ROOT, fitFile(id));
          const old = existsSync(path) ? readFileSync(path, 'utf8') : null;
          if (old) {
            let current;
            try { current = JSON.parse(old); } catch { /* Replace malformed JSON only if its bytes stay unchanged. */ }
            if (critic(current?.by) && !problem(current, id)) { kept++; continue; }
          }
          const { default: def } = await import(`../${effectFile(id)}`);
          if (def.id !== id) throw new Error(`source declares ${def.id}`);
          const { kinds } = describeEffect(def, THEMES[0]);
          const { metrics, jpg } = await page.evaluate((p) => window.__fit(p), {
            id, ...span(def), screen: kinds.includes('post'), screenOnly: kinds.length === 1 && kinds[0] === 'post',
            off, pictures: options.pictures,
            quality: LOOK.quality, seenCoverage: LIMITS.seenCoverage,
          });
          if (problems.length || warnings.length) throw new Error([...problems, ...warnings].join('; '));
          const record = { v: 1, id, src, fit: grades(metrics), by: 'measure', metrics };
          const why = problem(record, id);
          if (why) throw new Error(why);
          if (jpg) {
            const sheet = sheetOf(work, record);
            mkdirSync(dirname(sheet), { recursive: true });
            writeFileSync(sheet, Buffer.from(jpg.split(',')[1], 'base64'));
            console.log(sheet);
          }
          if ((existsSync(path) ? readFileSync(path, 'utf8') : null) !== old) throw new Error('record changed while measuring');
          mkdirSync(dirname(path), { recursive: true });
          const tmp = `${path}.${process.pid}.tmp`;
          writeFileSync(tmp, recordText(record));
          renameSync(tmp, path);
          saved++;
        } catch (error) {
          failed++;
          console.error(`${id}: ${error.message}`);
        } finally { problems.length = 0; warnings.length = 0; }
      }
    } finally { await close(); }
  }
  console.log(`${saved} measured, ${kept} critic records kept, ${failed} failed in ${((performance.now() - start) / 1000).toFixed(2)} s`);
  return failed ? 1 : 0;
}

async function main() {
  const { values, positionals: [cmd, ...args] } = parseArgs({ allowPositionals: true, options: {
    all: { type: 'boolean' }, yes: { type: 'boolean' }, limit: { type: 'string' }, pictures: { type: 'boolean' }, software: { type: 'boolean' },
  } });
  if (args.some((id) => !isEffectId(id))) throw new Error('expected effect ids (category.name)');
  if (cmd === 'check' && !Object.keys(values).length) {
    const { count, bad } = checkFit(ROOT, args);
    for (const line of bad) console.error(line);
    console.log(`${count} fit records, ${bad.length} problems`);
    return bad.length ? 1 : 0;
  }
  if (cmd !== 'measure' || !!values.all === !!args.length || (values.yes && !values.all)
    || (values.all && !values.limit && !values.yes) || (values.limit !== undefined && !/^[1-9]\d*$/.test(values.limit))) {
    console.error('usage: node tools/fit.mjs measure (<id> ... [--limit n] | --all (--limit n | --yes)) [--pictures] [--software] | check [<id> ...]');
    return 2;
  }
  const ids = values.all ? spread(effectIds()) : [...new Set(args)];
  return measure(ids.slice(0, values.limit ? Number(values.limit) : ids.length), values);
}

main().then((code) => { process.exitCode = code; }, (error) => { console.error(error.message); process.exitCode = 1; });
