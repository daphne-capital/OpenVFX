#!/usr/bin/env node
// The open-query benchmark (tools/lib/bench.mjs): how often any words get an acceptable closest effect.
//   node tools/bench.mjs seed               write keywords/bench/queries/head.json from keywords/head.json and
//                                           sets.json from the closed sets (categories, styles, kinds, events...)
//   node tools/bench.mjs run [--work dir]   run every query through registry/k/v1 (node tools/keywords.mjs first);
//                                           writes <work>/bench/runs/<revision>.json and latest.json, then reports
//   node tools/bench.mjs report [--json]    the latest run against the grades: hits at rank 1 and in the top 3,
//                                           search-word misses and build gaps, and how much of the whole list
//                                           (sets, catalogue domains, families, ideas) has been asked
//   node tools/bench.mjs compound [--json]  measure staged requests; only --work dir saves a copy
// Grades come from `bench` jobs in the work queue (tools/work/types/bench.mjs), which also write new queries.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BENCH_DIR, compound, headQueries, latestRun, loadGrades, loadQueries, progress, report, run, setQueries } from './lib/bench.mjs';
import { ROOT } from './lib/effects.mjs';
import { workRoot } from './lib/workroot.mjs';

const argv = process.argv.slice(2);
const flag = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const work = () => {
  const w = workRoot({ work: flag('--work'), cwd: ROOT }).work;
  if (!w) throw new Error('no work folder: pass --work <dir>, set OPENVFX_WORK or git config openvfx.work');
  return w;
};

async function printProgress() {
  const p = await progress(ROOT);
  const pc = ([a, b]) => `${a}/${b}${b ? ` (${((100 * a) / b).toFixed(1)}%)` : ''}`;
  console.log(`  asked so far: sets ${Object.entries(p.sets).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(', ')}`);
  console.log(`                catalogue domains ${pc(p.domains)}, families ${pc(p.families)}, ideas ${pc(p.ideas)}`);
}

function print(r) {
  console.log(`bench ${r.revision ?? '(no run)'}: ${r.queries} queries, ${r.graded} fully graded, ${r.ungraded} results to grade`);
  console.log(`  coverage: the library answers ${r.answered} of ${r.seen} graded requests (${r.coverage}%); answered requests are not graded again`);
  console.log(`  acceptable at rank 1: ${r.top1}%   in the top 3: ${r.top3}%   (close counted too: ${r.close1}% / ${r.close3}%)`);
  console.log(`  search-word misses (an existing effect fits): ${r.tagMisses.length}   build gaps (nothing fits): ${r.gaps.length}`);
  const lv = Object.entries(r.levels).map(([k, v]) => `${k} ${v.p ?? '-'} (${v.graded})`).join('   ');
  console.log(`  measured p = share graded y (results graded), by how a result was found: ${lv}`);
  for (const m of r.tagMisses.slice(0, 5)) console.log(`    miss "${m.q}" -> ${m.fit}`);
  for (const g of r.gaps.slice(0, 5)) console.log(`    gap  "${g.q}"${g.note ? `: ${g.note}` : ''}`);
}

async function main() {
  const cmd = argv[0];
  if (cmd === 'seed') {
    const dir = join(ROOT, BENCH_DIR, 'queries');
    mkdirSync(dir, { recursive: true });
    const value = headQueries(ROOT);
    writeFileSync(join(dir, 'head.json'), `${JSON.stringify(value, null, 1)}\n`);
    console.log(`${BENCH_DIR}/queries/head.json: ${value.queries.length} queries`);
    const sets = await setQueries(ROOT);
    writeFileSync(join(dir, 'sets.json'), `${JSON.stringify(sets, null, 1)}\n`);
    console.log(`${BENCH_DIR}/queries/sets.json: ${sets.queries.length} queries`);
    return 0;
  }
  if (cmd === 'run') {
    const w = work();
    const t0 = performance.now();
    console.log(`${loadQueries(ROOT).length} queries`);
    const r = await run(ROOT, w, { log: (line) => console.log(line) });
    console.log(`run ${r.revision} written in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
    print(report(r, loadGrades(ROOT)));
    await printProgress();
    return 0;
  }
  if (cmd === 'report') {
    const r = report(latestRun(work()), loadGrades(ROOT));
    if (argv.includes('--json')) console.log(JSON.stringify(r, null, 1));
    else { print(r); await printProgress(); }
    return 0;
  }
  if (cmd === 'compound') {
    const dir = flag('--work');
    if (argv.includes('--work') && (!dir || dir.startsWith('--'))) throw new Error('--work needs a directory');
    const r = await compound(ROOT);
    if (dir) {
      mkdirSync(join(dir, 'bench', 'compound'), { recursive: true });
      writeFileSync(join(dir, 'bench', 'compound', 'latest.json'), `${JSON.stringify(r)}\n`);
    }
    if (argv.includes('--json')) console.log(JSON.stringify(r, null, 1));
    else {
      console.log(`compound ${r.revision}: ${r.staged} staged requests, ${r.singles} single controls`);
      console.log(`  split: ${r.split ? `${r.split.staged}/${r.staged} correct, ${r.split.singles}/${r.singles} singles kept intact` : r.note}`);
      console.log(`  top answer is a chain: ${r.chains}/${r.staged} staged, ${r.singleChains}/${r.singles} singles`);
      const answers = (t) => `${t.full} full, ${t.partial} partial, ${t.none} none, ${t.ungraded} not yet gradeable`;
      console.log(`  staged (y): ${answers(r.strict)}`);
      console.log(`  staged (y or c): ${answers(r.close)}`);
    }
    return 0;
  }
  console.error('usage: node tools/bench.mjs seed | run [--work dir] | report [--json] [--work dir] | compound [--json] [--work dir]');
  return 2;
}

main().then((code) => { process.exitCode = code; }, (error) => { console.error(String(error?.message ?? error)); process.exitCode = 1; });
