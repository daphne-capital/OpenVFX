#!/usr/bin/env node
// Run the clips from tools/flash-clips.mjs through our flash check and through EA's IRIS, and print one table.
//   node tools/flash-compare.mjs                      every clip in .local/flash/clips/manifest.json
//   options: --clips <dir>     clips folder (default .local/flash/clips)
//            --iris <exe>      IRIS example app (default .local/flash/iris/app/iris-1.1.0-windows-app/IrisApp.exe)
//            --no-iris         our check only
//            --only a,b        only these clips, by manifest name
//            --json <file>     also write the table, and every number behind it, as JSON
//
// Our side: each clip is decoded to RGB and measured by the gate's own flash code, tools/stage/flash.ts (the same
// module tools/stage/stage.ts measure() runs in the browser): measureFrame() per frame, then countFlashes() and
// countRedFlashes(). The verdict is WCAG 2.3.1's: both counts within FLASH.transitions. The project's own rule
// "no-red-flash" (docs/AUTHORING.md) is shown beside it. For every library clip the result is compared with the gate's
// own measurement of the same variant, stored by flash-clips.mjs.
// IRIS side: IrisApp.exe -v <clip> -j 1, run with its own unmodified appsettings.json, in .local/flash/iris/run/.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative } from 'node:path';
import { ROOT } from './lib/effects.mjs';
import { FLASH, STATS, flashGrid, flashSeries, measureFlashes, measureFrame } from './stage/flash.ts';
import { parseArgs } from './render.mjs';

const rel = (p) => relative(ROOT, p).replaceAll('\\', '/');
const abs = (p) => (isAbsolute(p) ? p : join(ROOT, p));

// ---------------------------------------------------------------- our check

/** Every frame of a clip as RGB bytes. */
export function decode(file, w, h) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { maxBuffer: 1 << 30, windowsHide: true });
  if (r.status !== 0) throw new Error(`ffmpeg could not decode ${rel(file)}: ${String(r.stderr).slice(-300)}`);
  const size = w * h * 3;
  if (r.stdout.length % size !== 0) throw new Error(`${rel(file)}: ${r.stdout.length} bytes is not a whole number of ${w}x${h} frames`);
  return { rgb: r.stdout, frames: r.stdout.length / size };
}

/** The gate's flash measurement of decoded RGB frames, and each frame's mean relative luminance (to check IRIS's input). */
export function measureClip(rgb, w, h, frames) {
  const grid = flashGrid(w, h);
  const series = flashSeries(grid, frames);
  for (let f = 0; f < frames; f += 1) measureFrame(series, f, rgb.subarray(f * w * h * 3, (f + 1) * w * h * 3), 3);
  const cells = grid.cols * grid.rows;
  const mean = [];
  for (let f = 0; f < frames; f += 1) {
    let sum = 0;
    for (let c = 0; c < cells; c += 1) {
      const k = (f * cells + c) * STATS;
      sum += (0.2126 * series.stats[k] + 0.7152 * series.stats[k + 1] + 0.0722 * series.stats[k + 2]) * grid.pixels[c];
    }
    mean.push(sum / (w * h));
  }
  return { series, mean };
}

/** Our verdict from a measurement, as tools/lib/look.mjs lookChecks() decides 'flash-safe' and 'no-red-flash'. */
export function ourVerdict(flash) {
  const { general, red } = flash;
  return {
    pass: general.pass && red.pass,
    general: general.pass ? 'pass' : 'fail',
    red: red.pass ? 'pass' : 'fail',
    noRedFlash: red.onset <= FLASH.redScreen,
    flash,
  };
}

// ---------------------------------------------------------------- IRIS

function runIris(exe, runDir, file) {
  const name = basename(file);
  const out = join(runDir, 'Results', name);
  rmSync(out, { recursive: true, force: true });
  const r = spawnSync(exe, ['-v', file, '-j', '1'], { cwd: runDir, windowsHide: true, timeout: 300000, maxBuffer: 1 << 26 });
  writeFileSync(join(runDir, `${name}.log`), `${r.stdout ?? ''}${r.stderr ?? ''}`);
  if (r.status !== 0 || !existsSync(join(out, 'result.json'))) {
    return { error: `IrisApp exited ${r.status ?? r.signal ?? r.error?.message}; log in ${rel(join(runDir, `${name}.log`))}` };
  }
  const result = JSON.parse(readFileSync(join(out, 'result.json'), 'utf8'));
  const lines = readFileSync(join(out, 'framedata.csv'), 'utf8').trim().split(/\r?\n/);
  const head = lines[0].split(',').map((s) => s.trim());
  const col = (n) => head.indexOf(n);
  const rows = lines.slice(1).map((l) => l.split(',').map((s) => s.trim()));
  const max = (n) => rows.reduce((m, r) => Math.max(m, Number(r[col(n)])), 0);
  const failures = (result.Results ?? []).map(String);
  return {
    overall: result.OverallResult,
    pass: result.OverallResult !== 'Fail',
    general: failures.some((f) => /^Luminance/.test(f)) ? 'fail' : 'pass',
    red: failures.some((f) => /^Red/.test(f)) ? 'fail' : 'pass',
    failures,
    lumTransitions: max('LuminanceTransitions'),
    redTransitions: max('RedTransitions'),
    frames: rows.length,
    lumIncidents: result.TotalLuminanceIncidents,
    redIncidents: result.TotalRedIncidents,
    averageLuminance: rows.map((r) => Number(r[col('AverageLuminance')])),
  };
}

// ---------------------------------------------------------------- table

const pad = (s, n) => String(s).padEnd(n);

function shortFailures(list) {
  const map = { LuminanceFlashFailure: 'L', LuminanceExtendedFlashFailure: 'L-ext', RedFlashFailure: 'R', RedExtendedFlashFailure: 'R-ext' };
  return list.map((f) => map[f] ?? f).join('+');
}

function row(r) {
  const o = r.ours;
  const g = o.flash.general;
  const red = o.flash.red;
  const ours = `${o.pass ? 'pass' : `FAIL ${[o.general === 'fail' ? 'L' : '', o.red === 'fail' ? 'R' : ''].filter(Boolean).join('+')}`} L ${g.transitions}tr=${g.flashes}fl, R ${red.transitions}tr${o.noRedFlash ? '' : ', red-screen'}`;
  const i = r.iris;
  const iris = !i ? 'not run' : i.error ? 'error' : `${i.pass ? (i.overall === 'PassWithWarning' ? 'pass(warn)' : 'pass') : `FAIL ${shortFailures(i.failures)}`} L ${i.lumTransitions}tr=${i.lumTransitions / 2}fl, R ${i.redTransitions}tr`;
  const agree = !i || i.error ? '-' : r.agree ? 'agree' : 'DISAGREE';
  const exp = r.expected ? `${r.expected}${r.expected === (o.pass ? 'pass' : 'fail') ? ' ok' : ' (ours wrong)'}` : '-';
  return [pad(r.name, 40), pad(exp, 18), pad(ours, 36), pad(iris, 34), agree].join(' ');
}

if (import.meta.filename === process.argv[1]) {
  const args = parseArgs(process.argv.slice(2));
  const clipsDir = abs(typeof args.clips === 'string' ? args.clips : '.local/flash/clips');
  const manifest = JSON.parse(readFileSync(join(clipsDir, 'manifest.json'), 'utf8'));
  const only = typeof args.only === 'string' ? new Set(args.only.split(',')) : null;
  const clips = manifest.clips.filter((c) => !only || only.has(c.name));
  const exe = abs(typeof args.iris === 'string' ? args.iris : '.local/flash/iris/app/iris-1.1.0-windows-app/IrisApp.exe');
  const useIris = args['no-iris'] !== true;
  const runDir = join(ROOT, '.local', 'flash', 'iris', 'run');
  if (useIris) {
    if (!existsSync(exe)) {
      console.error(`No IRIS at ${rel(exe)}. Pass --iris <IrisApp.exe> or --no-iris.`);
      process.exit(2);
    }
    // IRIS reads appsettings.json from its working folder and writes Results/ there: give it its own folder, with the
    // settings it ships with, unchanged.
    mkdirSync(runDir, { recursive: true });
    copyFileSync(join(dirname(exe), 'appsettings.json'), join(runDir, 'appsettings.json'));
  }

  const results = [];
  for (const c of clips) {
    const file = join(clipsDir, c.file);
    const { rgb, frames } = decode(file, c.width, c.height);
    const m = measureClip(rgb, c.width, c.height, frames);
    const flash = measureFlashes(m.series, c.fps);
    const r = { name: c.name, kind: c.kind, file: rel(file), frames, expected: c.expected ?? null, why: c.why ?? null, ours: ourVerdict(flash) };
    if (c.plays) r.plays = c.plays;
    // The gate's own measurement of this variant (measure() in the browser, on the frames it drew) against the same
    // code run here on the clip's frames.
    if (c.gate) r.gateSame = JSON.stringify(c.gate) === JSON.stringify(flash);
    if (useIris) {
      const iris = runIris(exe, runDir, file);
      if (!iris.error) {
        let d = 0;
        const n = Math.min(iris.averageLuminance.length, m.mean.length);
        for (let i = 0; i < n; i += 1) d = Math.max(d, Math.abs(iris.averageLuminance[i] - m.mean[i]));
        iris.meanLuminanceDiff = Number(d.toFixed(6));
        iris.framesMatch = iris.frames === frames;
        delete iris.averageLuminance;
      }
      r.iris = iris;
      r.agree = !iris.error && iris.pass === r.ours.pass;
      r.agreeByRule = !iris.error && iris.general === r.ours.general && iris.red === r.ours.red;
    }
    results.push(r);
  }

  console.log([pad('clip', 40), pad('expected (WCAG)', 18), pad('ours: verdict, worst cell per 1 s', 36), pad('IRIS: verdict, max per 1 s', 34), 'agree'].join(' '));
  let kind = '';
  for (const r of results) {
    if (r.kind !== kind) {
      kind = r.kind;
      console.log(`-- ${kind}`);
    }
    console.log(row(r));
  }
  const gated = results.filter((r) => r.gateSame !== undefined);
  if (gated.length > 0) console.log(`\nclip frames vs the gate's own measure(): identical flash results on ${gated.filter((r) => r.gateSame).length}/${gated.length} library clips`);
  const irised = results.filter((r) => r.iris && !r.iris.error);
  if (irised.length > 0) {
    const worst = irised.reduce((m, r) => Math.max(m, r.iris.meanLuminanceDiff), 0);
    console.log(`IRIS read the same pixels: frame counts match on ${irised.filter((r) => r.iris.framesMatch).length}/${irised.length} clips; largest difference in whole-frame mean luminance ${worst}`);
    const bad = irised.filter((r) => !r.agree).length;
    console.log(`verdicts: ${irised.length - bad} agree, ${bad} disagree; by rule (general and red separately): ${irised.filter((r) => r.agreeByRule).length}/${irised.length} agree`);
  }
  for (const r of results.filter((x) => x.iris?.error)) console.log(`IRIS error on ${r.name}: ${r.iris.error}`);
  const cal = results.filter((r) => r.expected);
  if (cal.length > 0) {
    const okOurs = cal.filter((r) => r.expected === (r.ours.pass ? 'pass' : 'fail')).length;
    const okIris = cal.filter((r) => r.iris && !r.iris.error && r.expected === (r.iris.pass ? 'pass' : 'fail')).length;
    console.log(`calibration clips matching the WCAG answer: ours ${okOurs}/${cal.length}${irised.length > 0 ? `, IRIS ${okIris}/${cal.length}` : ''}`);
  }
  if (typeof args.json === 'string') {
    const path = abs(args.json);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${JSON.stringify({ iris: useIris ? rel(exe) : null, flash: FLASH, clips: results }, null, 1)}\n`);
    console.log(`wrote ${rel(path)}`);
  }
}
