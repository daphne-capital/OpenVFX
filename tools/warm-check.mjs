#!/usr/bin/env node
// Checks the shader warm-up (docs/WARM-UP.md) in headless Chrome, and measures what it is for: the stall a game sees
// the first time it plays an effect, while the shader programs that effect needs are built.
//
//   node tools/warm-check.mjs               time every installed effect before and after, then the acceptance check
//   node tools/warm-check.mjs --software    the same with software rendering, which is what a machine with no GPU has
//   node tools/warm-check.mjs --accept      the acceptance check only: quick, and it times nothing
//
//   --rounds 3            how many times each effect is timed; the table shows medians (use an odd number)
//   --only a.b,c.d        these effects only
//   --sample 40           this many effects, taken evenly from the whole list (the same ones every run). The full
//                         acceptance check plays every effect in two renderers and three themes: about 0.25 s each,
//                         so 10 minutes for 400 effects. A sample checks the warm-up itself in a minute; only the
//                         full run can say that no single effect's shader is at fault.
//   --no-library          skip the whole-library mount (below)
//   --library             mount the whole library with --only as well, which leaves it out otherwise
//   --renderer gl2|three  one renderer only
//   --theme neon,toon     these themes (default: neon when timing, every theme with --accept)
//   --no-idle             time the first play straight after the programs are built, before their first, empty draws
//   --no-salt             leave the browser's shader caches as they are (default: every measurement starts cold)
//
// Timing: each measurement makes a WebGL2 context that has never drawn, plays the effect from its start to its end
// and times every frame, each one finished by reading a pixel back. The same frames are then played again; the stall
// of a frame is its first time less its fastest later time. A program is built at the same frame of every round, and
// a busy machine holds up a different frame each time: so a frame's stall is taken as the median over the rounds,
// and the table shows the worst frame's. "Before" mounts the host with `warm: false`. "After" lets the host warm up,
// waits for `host.warmed` and draws idle frames until no program waits for its first draw. "Control" is one more
// later play measured the same way: it has nothing left to build, so it shows what is left of the machine's own
// unrest. An "after" no higher than the control is no stall at all.
//
// Acceptance: after the warm-up, playing every installed effect from start to end in the plain style must build no
// program at all. Programs are counted by wrapping the context's own linkProgram, so the count does not depend on
// the machine, and these plays are drawn small and without waiting for each frame, which keeps the check short. The same must hold for the cases a game can set up differently: a blend asked for by name, a three.js
// host that was not handed the renderer, a scene drawn into a render target, and effects that light the scene.
// And the idle frames in which each program gets its first, empty draw must leave every pixel as it was, and must
// build nothing themselves wherever the host was told all it needs: there the whole build belongs to the warm-up.
//
// Each effect is measured on a host that has that effect alone installed, so the result does not depend on how many
// effects the library holds. The whole library is mounted once per renderer as well, as a page that loads every
// effect does: its warm-up must end with every program built and the context alive, and its cost is printed.
//
// A lost WebGL context is a failure of the effect being measured, named in the output. The browser may then refuse
// the page any further context, so the check goes on in a new page.
//
// Exit code 1 when the acceptance check fails, when a play without warm-up builds nothing (the count would then
// prove nothing), or when the page reports an error; 3 when there is no browser to run in. The times are printed and
// written to .preview/warm/report.json (report-software.json with --software) and never decide the exit code: they
// depend on what else the machine is doing.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { findBrowser, openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';
import { warmSelection } from './lib/effects.mjs';
import { parseArgs } from './render.mjs';

const args = parseArgs(process.argv.slice(2));
const software = args.software === true || process.env.OPENVFX_SOFTWARE === '1';
const acceptOnly = args.accept === true;
const rounds = Math.max(1, Number(args.rounds ?? 3));
const renderers = args.renderer ? [String(args.renderer)] : ['gl2', 'three'];
const themes = args.theme ? String(args.theme).split(',') : acceptOnly ? ['neon', 'toon', 'pixel'] : ['neon'];
const idle = args['no-idle'] !== true;
const root = join(import.meta.dirname, '..');

try {
  findBrowser();
} catch (error) {
  console.log(`SKIPPED: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(3);
}

const median = (list) => {
  const s = [...list].sort((a, b) => a - b);
  return s.length === 0 ? 0 : s.length % 2 === 1 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const ms = (n) => Number(n.toFixed(1));

const selection = warmSelection(args);
const script = await bundle('tools/stage/warm-stage.ts', { globalName: 'WarmStage', only: selection.only });
let view = null;
const problems = [];
const close = async () => {
  if (!view) return;
  const previous = view;
  view = null;
  problems.push(...previous.problems);
  await previous.close();
};
/** Replacing a lost context must release the old browser before starting another. */
const reopen = async () => {
  await close();
  view = await openPage({ software, script });
};

let salted = 0;
const newSalt = () => {
  salted += 1;
  return args['no-salt'] === true ? null : `${process.pid}-${Date.now()}-${salted}`;
};
const failures = [];
/** Effects whose measurement lost the WebGL context. */
const lostIds = new Set();
/** Run something in the page. When the browser gives the page no context (it may not, after one was lost), once more in a new page. */
const inPage = async (fn, arg) => {
  try {
    return await view.page.evaluate(fn, arg);
  } catch (error) {
    if (!/no WebGL2 context/.test(String(error?.message ?? error))) throw error;
    await reopen();
    return view.page.evaluate(fn, arg);
  }
};
/**
 * One measurement in the page. Every one gets a salt of its own, so no shader cache can answer for it. Null when the
 * context was lost on the way: that is recorded as a failure of this effect, and the next measurement gets a new page.
 */
const measure = async (id, renderer, options) => {
  const m = await inPage(([i, r, o]) => WarmStage.measure(i, r, o), [id, renderer, { salt: newSalt(), ...options }]);
  if (!m.lost) return m;
  if (!lostIds.has(id)) failures.push(`${renderer} ${id} (${options.theme ?? 'neon'}): the WebGL context was lost while this effect alone was ${options.warm ? 'warmed up' : 'played'}${m.warmFailed.length > 0 ? `; failed: ${m.warmFailed.join(', ')}` : ''}. One of its shaders is more than this machine's graphics driver takes.`);
  lostIds.add(id);
  await reopen();
  return null;
};

/**
 * The stall of one play over several measurements of the same effect: for each frame, the median over the
 * measurements of what the play (`pick`) took more than the fastest later play; then the worst frame, and every
 * frame's stall over 1 ms added up.
 */
const stallOver = (list, pick) => {
  const frames = Math.min(...list.map((m) => pick(m).length));
  let worst = 0;
  let sum = 0;
  for (let i = 0; i < frames; i += 1) {
    const v = median(list.map((m) => pick(m)[i] - (m.later[i] ?? 0)));
    if (v > worst) worst = v;
    if (v > 1) sum += v;
  }
  return { worst, sum };
};

/**
 * What the idle frames after a warm-up must not do: leave a mark on the picture, or (unless `finds`: the host has to
 * find the renderer or its render target from a frame, and builds then) build a program the warm-up should have built.
 */
const blank = (m, what, finds = false) => {
  if (m.idleTouched > 0) failures.push(`${what}: the empty first draws after the warm-up changed the picture (${m.idleTouched} colour values)`);
  const late = m.programsBefore - m.programsWarmed;
  if (!finds && late > 0) failures.push(`${what}: ${late} program(s) were built in the idle frames after the warm-up said it was over`);
};
const report = { software, parallel: null, rounds, themes, timing: [], summary: {}, acceptance: [], cases: [] };

async function check() {
  await reopen();
  const all = await view.page.evaluate(() => WarmStage.ids());
  const ids = selection.ids ?? all;
  const total = selection.total ?? all.length;
  const available = new Set(all);
  const unknown = ids.filter((id) => !available.has(id));
  if (unknown.length > 0) {
    console.log(`Unknown effect(s): ${unknown.join(', ')}`);
    return 2;
  }
  if (ids.length === 0) throw new Error('No effects to warm up.');

  // ---------------------------------------------------------------- timing: the first play, before and after

  if (!acceptOnly) {
    const rows = [];
    for (const theme of themes) {
      for (const renderer of renderers) {
        for (const id of ids) {
          const before = [];
          const after = [];
          for (let r = 0; r < rounds && !lostIds.has(id); r += 1) {
            const b = await measure(id, renderer, { theme, warm: false });
            const a = b && await measure(id, renderer, { theme, warm: true, idle });
            if (b && a) {
              before.push(b);
              after.push(a);
            }
          }
          if (lostIds.has(id) || before.length === 0) continue;
          report.parallel = before[0].parallel;
          const b = stallOver(before, (m) => m.first);
          const a = stallOver(after, (m) => m.first);
          const row = {
            theme, renderer, effect: id,
            programs: before[0].programsFirst,
            'before: stall ms': ms(b.worst),
            'after: stall ms': ms(a.worst),
            'control ms': ms(stallOver([...before, ...after], (m) => m.control).worst),
            'before: all frames ms': ms(b.sum),
            'after: all frames ms': ms(a.sum),
            'later worst frame ms': ms(median(before.map((m) => Math.max(...m.later)))),
            'built after warm-up': Math.max(...after.map((m) => m.programsFirst + m.programsLater)),
            'warm-up ms': ms(median(after.map((m) => m.warmMs))),
            'longest block ms': ms(median(after.map((m) => m.warmBlockMs))),
            'warmed programs': after[0].programsBefore,
          };
          rows.push(row);
          if (before.some((m) => m.programsFirst === 0)) failures.push(`${renderer} ${id} (${theme}): a first play without warm-up built no program, so the count of programs proves nothing`);
          for (const m of after) blank(m, `${renderer} ${id} (${theme})`);
          if (idle && row['built after warm-up'] > 0) failures.push(`${renderer} ${id} (${theme}): ${row['built after warm-up']} program(s) built during a play after the warm-up`);
        }
      }
    }
    report.timing = rows;
    console.table(rows);
    console.log('stall: what a frame of the first play took more than the same frame of a later play (median over the rounds), for the worst frame. all frames: every frame\'s stall over 1 ms, added up. control: a later play measured the same way.');
    for (const renderer of renderers) {
      const mine = rows.filter((r) => r.renderer === renderer);
      const s = {
        effects: mine.length,
        beforeMedian: ms(median(mine.map((r) => r['before: stall ms']))), beforeWorst: ms(Math.max(...mine.map((r) => r['before: stall ms']))),
        afterMedian: ms(median(mine.map((r) => r['after: stall ms']))), afterWorst: ms(Math.max(...mine.map((r) => r['after: stall ms']))),
        controlMedian: ms(median(mine.map((r) => r['control ms']))), controlWorst: ms(Math.max(...mine.map((r) => r['control ms']))),
        warmMedian: ms(median(mine.map((r) => r['warm-up ms']))), blockMedian: ms(median(mine.map((r) => r['longest block ms']))),
        blockWorst: ms(Math.max(...mine.map((r) => r['longest block ms']))),
      };
      report.summary[renderer] = s;
      console.log(`${renderer}: stall of the first play over ${s.effects} rows, median (worst): before ${s.beforeMedian} ms (${s.beforeWorst} ms), after ${s.afterMedian} ms (${s.afterWorst} ms), control ${s.controlMedian} ms (${s.controlWorst} ms). `
        + `Warm-up: ${s.warmMedian} ms from mount to built, the page's thread held for at most ${s.blockMedian} ms at a time (worst ${s.blockWorst} ms).`);
    }
  }

  // ---------------------------------------------------------------- acceptance: no program is built in a play after the warm-up

  {
    // The control: without a warm-up a first play must build programs, or the counter below counts nothing.
    for (const renderer of renderers) {
      const first = ids.find((id) => !lostIds.has(id)) ?? ids[0];
      const cold = await measure(first, renderer, { theme: themes[0], warm: false, later: 0, quick: true });
      if (!cold) continue;
      report.parallel = cold.parallel;
      if (cold.programsFirst === 0) failures.push(`${renderer}: ${first} built no program in a first play without warm-up, so the count of programs proves nothing`);
    }
    let plays = 0;
    let built = 0;
    // After a full timing run every effect has already been played after a warm-up, in the themes timed.
    const todo = acceptOnly || !idle ? themes : [];
    for (const theme of todo) {
      for (const renderer of renderers) {
        for (const id of ids) {
          if (lostIds.has(id)) continue;
          const m = await measure(id, renderer, { theme, warm: true, later: 0, quick: true });
          if (!m) continue;
          const n = m.programsFirst + m.programsLater;
          plays += 1;
          built += n;
          report.acceptance.push({ theme, renderer, effect: id, warmed: m.programsBefore, built: n });
          blank(m, `${renderer} ${id} (${theme})`);
          if (m.programsBefore === 0) failures.push(`${renderer} ${id} (${theme}): the warm-up built nothing`);
          if (n > 0) failures.push(`${renderer} ${id} (${theme}): ${n} program(s) built during a play after the warm-up`);
        }
      }
    }
    if (!acceptOnly && idle) {
      plays = report.timing.length * rounds;
      built = report.timing.reduce((a, r) => a + r['built after warm-up'], 0);
    }

    // What a game can set up differently. Two effects are enough: one with a scene warp and one with text.
    const some = args.only ? ids : ids.filter((id) => id === 'explosion.blast' || id === 'pickup.coin');
    const cases = [
      { name: 'a blend asked for by name, played in multiply', renderer: 'gl2', options: { blends: ['multiply', 'screen'], blend: 'multiply' } },
      { name: 'a blend asked for by name, played in screen', renderer: 'gl2', options: { blends: ['multiply', 'screen'], blend: 'screen' } },
      { name: 'a blend asked for by name, played in multiply', renderer: 'three', options: { blends: ['multiply', 'screen'], blend: 'multiply' } },
      { name: 'a blend asked for by name, played in screen', renderer: 'three', options: { blends: ['multiply', 'screen'], blend: 'screen' } },
      { name: 'not handed the WebGLRenderer', renderer: 'three', options: { given: false }, finds: true },
      { name: 'drawn into a render target the host was told of', renderer: 'three', options: { target: 'said' } },
      { name: 'drawn into a render target the host had to find', renderer: 'three', options: { target: 'found' }, finds: true },
      { name: 'effects light the scene', renderer: 'three', options: { lights: true } },
      { name: 'effects light the scene, not handed the WebGLRenderer', renderer: 'three', options: { lights: true, given: false }, finds: true },
    ].filter((c) => renderers.includes(c.renderer));
    const caseRows = [];
    for (const c of cases) {
      let n = 0;
      let warmed = 0;
      let late = 0;
      for (const id of some) {
        if (lostIds.has(id)) continue;
        const m = await measure(id, c.renderer, { theme: themes[0], warm: true, later: 0, quick: true, ...c.options });
        if (!m) continue;
        n += m.programsFirst + m.programsLater;
        warmed = m.programsBefore;
        late = Math.max(late, m.programsBefore - m.programsWarmed);
        blank(m, `${c.renderer}, ${c.name}`, c.finds === true);
      }
      caseRows.push({
        renderer: c.renderer, case: c.name, effects: some.length, 'programs before a play': warmed,
        'of those built in idle frames': c.finds ? `${late} (as it must)` : late, 'built in the plays': n, ok: n === 0 && (c.finds === true || late === 0),
      });
      if (n > 0) failures.push(`${c.renderer}, ${c.name}: ${n} program(s) built during a play after the warm-up`);
    }
    report.cases = caseRows;
    if (caseRows.length > 0) console.table(caseRows);
    console.log(`KHR_parallel_shader_compile: ${report.parallel ? 'present' : 'absent'}. Rendering: ${software ? 'software (SwiftShader)' : 'GPU'}.`);
    console.log(`Acceptance: ${plays} first plays after a warm-up (${ids.length} effects${ids.length < total ? ` of ${total}` : ''}, ${renderers.join(' and ')}, themes ${themes.join(', ')}) built ${built} program(s).`);
    if (lostIds.size > 0) console.log(`Lost the WebGL context: ${[...lostIds].join(', ')}.`);
  }

  // ---------------------------------------------------------------- the whole library on one host

  if (selection.whole) {
    const rows = [];
    for (const renderer of renderers) {
      const run = async (without) => {
        const m = await inPage(([r, o]) => WarmStage.library(r, o), [renderer, { theme: themes[0], salt: newSalt(), without }]);
        if (m.lost) await reopen();
        return m;
      };
      let m = await run([]);
      if (m.lost) {
        failures.push(`${renderer}: a host with all ${m.effects} effects lost the WebGL context in its warm-up, after ${m.asked} programs were asked for. ${lostIds.size > 0 ? `These effects lose it alone: ${[...lostIds].join(', ')}.` : 'Run without --sample to find the effect whose shader does it.'}`);
        // What the rest of the library costs, without the effects known to be at fault.
        if (lostIds.size > 0) m = await run([...lostIds]);
        if (m.lost && lostIds.size > 0) failures.push(`${renderer}: and without ${[...lostIds].join(', ')} it is lost as well: another effect does the same`);
      }
      if (m.failed.length > 0) failures.push(`${renderer}: with every effect installed, ${m.failed.length} program(s) failed to build: ${m.failed.slice(0, 8).join(', ')}`);
      if (!m.lost && m.built < m.asked - m.failed.length && renderer === 'gl2') failures.push(`${renderer}: with every effect installed the warm-up built ${m.built} of ${m.asked} programs`);
      rows.push({ renderer, effects: m.effects, 'programs asked': m.asked, built: m.built, failed: m.failed.length, 'warm-up ms': ms(m.warmMs), 'longest block ms': ms(m.blockMs), 'idle frames': m.idleFrames, 'context lost': m.lost });
    }
    report.library = rows;
    console.table(rows);
    console.log('The whole library on one host: what a page pays that installs every effect. The warm-up runs beside the game; "longest block" is the longest the page\'s thread was held in one piece.');
  }

  await close();
  // A lost context also makes the page say that shaders did not compile: that is the same failure, already named.
  const said = lostIds.size > 0 || (report.library ?? []).some((row) => row['context lost'])
    ? problems.filter((line) => !/failed to (compile|link)|context was lost|CONTEXT_LOST|THREE\.WebGLProgram|Program Info Log|Material (Name|Type)/.test(line)) : problems;
  if (said.length > 0) failures.push(`the page reported: ${said.slice(0, 5).join(' | ')}`);

  report.failures = failures;
  const out = join(root, '.preview', 'warm');
  mkdirSync(out, { recursive: true });
  const file = join(out, software ? 'report-software.json' : 'report.json');
  writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`);
  for (const f of failures) console.log(`FAILED: ${f}`);
  console.log(`Report: .preview/warm/${software ? 'report-software.json' : 'report.json'}. ${failures.length === 0 ? 'All checks passed.' : `${failures.length} check(s) failed.`}`);
  return failures.length === 0 ? 0 : 1;
}

try {
  process.exitCode = await check();
} finally {
  await close();
}
