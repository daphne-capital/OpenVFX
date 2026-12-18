#!/usr/bin/env node
// Measure the built-in synthesiser (hosts/sound.ts), since nobody can listen in CI.
//   node tools/sound-check.mjs            renders all 18 sounds offline in headless Chrome, prints a table,
//                                         writes .preview/sounds/<name>.wav, exits 1 if any check fails
// Every sound is rendered at pitch 1, volume 1 twice: raw (master 1, limiter off) for the measurements and the
// clip check, and as a host hears it (default master 0.5, limiter on) for the limiter check and the WAV.
// Then the game's own audio through the synth: a buffer, a file by URL, a looping one ended by soundStop, files that
// cannot be loaded, and sounds asked for while their file loads. The files are written by this tool to
// .preview/sounds/assets/ and served to the headless page by Playwright routing: nothing listens and nothing leaves.
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { findBrowser, openPage } from './lib/browser.mjs';

if (process.argv.includes('--help')) {
  console.log('node tools/sound-check.mjs [--offline]  Measure the synth and write WAVs to .preview/sounds.\n  --offline  Use only OfflineAudioContext; skip real-time playback and gesture checks.');
  process.exit(0);
}
const offline = process.argv.includes('--offline');
const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, '.preview', 'sounds');
const ASSETS = join(OUT, 'assets');
/** Where the headless page asks for the game's own files; routed to ASSETS, never to a network. */
const ASSET_ORIGIN = 'http://sound.openvfx.test';

// The module must be safe to import outside a browser, and do nothing there.
const mod = await import('../hosts/sound.ts');
{
  const s = mod.createSynth();
  s.play({ name: 'hit' });
  s.play({ name: 'hit', asset: { url: `${ASSET_ORIGIN}/tone.wav` } });
  const failed = await s.preload([`${ASSET_ORIGIN}/tone.wav`]);
  if (s.context !== null || s.playing !== 0 || failed.length !== 0) throw new Error('createSynth touched audio in Node');
  s.dispose();
}

// ---------------------------------------------------------------- limits and expectations

const LONG = new Set(['thunder', 'explosion']);
const LIMITS = {
  silentPeak: 0.01, // raw peak below this is "silent"
  clipPeak: 0.99, // raw peak (master 1, no limiter) above this clips
  limiterDb: 1, // default settings: reduction above this many dB ...
  limiterMs: 50, // ... for longer than this in total is "sustained"
  headDb: -12, // first 2 ms must stay this far below the peak
  tailDb: -40, // last 2 ms before the sound ends must stay this far below the peak
  minDur: 0.08,
  maxDur: 1.2,
  maxDurLong: 1.8,
  loopSpreadDb: 3, // held loops: 100 ms RMS over 1..2 s within this range
};
/** What each name should measure like, beyond the general limits. Each returns a problem or null. */
const CHARACTER = {
  coin: (m) => (m.centroid < 1500 ? `centroid ${m.centroid.toFixed(0)} Hz < 1500: not bright` : null),
  explosion: (m) => (m.centroid > 1500 ? `centroid ${m.centroid.toFixed(0)} Hz > 1500: not heavy` : null),
  thunder: (m) => (m.centroid > 1500 ? 'centroid > 1500 Hz: not low' : m.dur < 1.2 ? 'tail shorter than 1.2 s' : null),
  heavy: (m, all) => (all.hit && m.centroid >= all.hit.centroid ? 'not darker than hit' : m.centroid > 1000 ? 'centroid > 1000 Hz' : null),
  zap: (m) => (m.centroid < 2500 ? 'centroid < 2500 Hz: not bright' : m.flatness < 0.1 ? 'flatness < 0.1: not noisy' : null),
  heal: (m) => (m.flatness > 0.05 ? 'flatness > 0.05: not tonal' : m.trend < 1.05 ? 'trend < 1.05: not rising' : null),
  sparkle: (m) => (m.flatness > 0.05 ? 'flatness > 0.05: not tonal' : m.trend < 1.05 ? 'trend < 1.05: not rising' : null),
  rise: (m) => (m.trend < 1.1 ? 'trend < 1.1: not rising' : null),
  charge: (m) => (m.trend < 1.1 ? 'trend < 1.1: not rising' : null),
  shoot: (m) => (m.trend > 1 ? 'trend > 1: should fall' : null),
};

// ---------------------------------------------------------------- analysis

function decode(b64) {
  const bytes = new Uint8Array(Buffer.from(b64, 'base64'));
  return new Float32Array(bytes.buffer);
}
const db = (x) => (x > 0 ? 20 * Math.log10(x) : -Infinity);
const fmtDb = (x) => (x === -Infinity ? '-inf' : x.toFixed(1));

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k += 1) {
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
}

/**
 * Over samples [0, end): spectral centroid (magnitude-weighted), flatness (per frame, energy-weighted), and trend:
 * the energy-weighted centroid of the frames in the second half of the sound over that of the first half.
 */
function spectrum(x, sr, end) {
  const N = 2048;
  const hop = 512;
  const win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const lo = Math.ceil((50 * N) / sr);
  const hi = Math.floor((16000 * N) / sr);
  let num = 0;
  let den = 0;
  let flatSum = 0;
  let flatW = 0;
  const part = [
    { num: 0, den: 0 },
    { num: 0, den: 0 },
  ];
  for (let start = 0; start < end; start += hop) {
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    for (let i = 0; i < N; i += 1) re[i] = (x[start + i] ?? 0) * win[i];
    fft(re, im);
    let fNum = 0;
    let fDen = 0;
    let energy = 0;
    let logSum = 0;
    for (let k = lo; k <= hi; k += 1) {
      const p = re[k] * re[k] + im[k] * im[k];
      const mag = Math.sqrt(p);
      const f = (k * sr) / N;
      fNum += f * mag;
      fDen += mag;
      energy += p;
      logSum += Math.log(p + 1e-20);
    }
    num += fNum;
    den += fDen;
    if (energy > 0) {
      const bins = hi - lo + 1;
      flatSum += (Math.exp(logSum / bins) / (energy / bins)) * energy;
      flatW += energy;
    }
    if (fDen > 0) {
      const which = start + N / 2 < end / 2 ? 0 : 1;
      part[which].num += (fNum / fDen) * energy;
      part[which].den += energy;
    }
  }
  const early = part[0].den > 0 ? part[0].num / part[0].den : 0;
  const late = part[1].den > 0 ? part[1].num / part[1].den : 0;
  return { centroid: den > 0 ? num / den : 0, flatness: flatW > 0 ? flatSum / flatW : 0, trend: early > 0 ? late / early : 0 };
}

/** Columns every 10 ms of 96 log-spaced bands from 60 Hz to 16 kHz, in dB relative to the loudest cell. */
function spectrogram(x, sr, seconds) {
  const N = 2048;
  const hop = Math.round(0.01 * sr);
  const win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const bands = 96;
  const edges = Array.from({ length: bands + 1 }, (_, j) => 60 * Math.pow(16000 / 60, j / bands));
  const cols = [];
  let top = 1e-12;
  for (let start = -N / 2; start < seconds * sr - N / 2; start += hop) {
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    for (let i = 0; i < N; i += 1) re[i] = (x[start + i] ?? 0) * win[i];
    fft(re, im);
    const col = [];
    for (let j = 0; j < bands; j += 1) {
      const k0 = Math.floor((edges[j] * N) / sr);
      const k1 = Math.max(k0, Math.floor((edges[j + 1] * N) / sr));
      let p = 0;
      for (let k = k0; k <= k1; k += 1) p = Math.max(p, re[k] * re[k] + im[k] * im[k]);
      col.push(p);
      top = Math.max(top, p);
    }
    cols.push(col);
  }
  return cols.map((col) => col.map((p) => Math.max(-90, 10 * Math.log10(p / top + 1e-12))));
}

function windowRms(x, sr, from, to, win) {
  const out = [];
  const n = Math.round(win * sr);
  for (let s = Math.round(from * sr); s + n <= Math.round(to * sr); s += n) {
    let e = 0;
    for (let i = s; i < s + n; i += 1) e += x[i] * x[i];
    out.push(Math.sqrt(e / n));
  }
  return out;
}

/**
 * Limiter gain reduction over time, measured from the audio: the heard render against the raw render times the
 * master volume, aligned by the output stage's delay, against the stage's gain for a quiet tone. 5 ms windows, in dB.
 */
function reductionTrace(raw, heard, sr, master, makeupDb, delay) {
  const win = Math.round(0.005 * sr);
  const out = [];
  for (let s = 0; s + win + delay <= heard.length; s += win) {
    let a = 0;
    let b = 0;
    for (let i = s; i < s + win; i += 1) {
      a += (raw[i] * master) ** 2;
      b += heard[i + delay] ** 2;
    }
    if (Math.sqrt(a / win) < 1e-3) continue;
    out.push(Math.max(0, makeupDb - 10 * Math.log10(b / a)));
  }
  return { trace: out, win: win / sr };
}

function measure(x, sr) {
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  const thr = peak * 1e-3;
  let last = -1;
  let nz = -1;
  for (let i = x.length - 1; i >= 0; i -= 1) {
    const a = Math.abs(x[i]);
    if (nz < 0 && a > 1e-6) nz = i;
    if (a >= thr) {
      last = i;
      break;
    }
  }
  const dur = (last + 1) / sr;
  let e = 0;
  for (let i = 0; i <= last; i += 1) e += x[i] * x[i];
  const rms = last >= 0 ? Math.sqrt(e / (last + 1)) : 0;
  const loud = Math.max(0, ...windowRms(x, sr, 0, Math.min(x.length / sr, dur + 0.05), 0.05));
  const ms2 = Math.round(0.002 * sr);
  let head = 0;
  for (let i = 0; i < ms2; i += 1) head = Math.max(head, Math.abs(x[i]));
  let tail = 0;
  for (let i = Math.max(0, nz - ms2); i <= nz; i += 1) tail = Math.max(tail, Math.abs(x[i]));
  return { peak, dur, rms, loud, headRel: db(head / peak), tailRel: db(tail / peak), first: Math.abs(x[0]), ...spectrum(x, sr, last + 1) };
}

// ---------------------------------------------------------------- WAV

function wav(x, sr) {
  const data = Buffer.alloc(x.length * 2);
  for (let i = 0; i < x.length; i += 1) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(sr, 24);
  h.writeUInt32LE(sr * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

// ---------------------------------------------------------------- run

const bundled = await build({
  entryPoints: [join(ROOT, 'tools', 'stage', 'sound-stage.ts')],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  legalComments: 'none',
  logLevel: 'silent',
});
const script = bundled.outputFiles[0]?.text;
if (!script) throw new Error('esbuild produced nothing for tools/stage/sound-stage.ts');

const { page, problems: pageProblems, close } = await openPage({ script, software: true });
const failures = [];
const fail = (what) => failures.push(what);
try {
  const names = await page.evaluate(() => window.__sound.names());
  const counts = await page.evaluate(() => window.__sound.nodeCounts());
  console.log('Nodes per play (excluding shared stage):', JSON.stringify(counts));
  const busy = await page.evaluate(() => window.__sound.nodeCounts(false, true));
  const loops = await page.evaluate(() => window.__sound.nodeCounts(true));
  console.log('Nodes per play (eight voices already running):', JSON.stringify(busy));
  console.log('Nodes per loop:', JSON.stringify(loops));
  for (const name of names) {
    if (!(counts[name] > 0 && counts[name] <= 32 && busy[name] < counts[name])) fail(`${name}: node budget or detail shedding`);
    if (!(loops[name] > 0 && loops[name] <= 40)) fail(`${name}: loop node budget`);
  }
  const sr = await page.evaluate(() => window.__sound.rate);
  const stage = await page.evaluate(() => window.__sound.makeup());
  console.log(`Output stage: ${stage.db.toFixed(2)} dB, ${stage.delay} samples of delay, for a quiet tone (the no-limiting reference).\n`);
  mkdirSync(OUT, { recursive: true });

  const expressive = async (changes = {}, room = 0) => decode(await page.evaluate(
    ({ e, room }) => window.__sound.expressive(e, room), { e: { name: 'heavy', seed: 42, ...changes }, room }));
  const followed = await page.evaluate(() => window.__sound.followed());
  const bridge = maxDiff(decode(followed.actual), decode(followed.direct));
  console.log(`Followed player vs direct seeded play: ${bridge.toExponential(2)} max difference`);
  if (!(bridge < 1e-6)) fail('player seed, scale or intensity lost');
  const dry = await expressive();
  const replay = maxDiff(dry, await expressive({ id: 101 }));
  const variant = maxDiff(dry, await expressive({ seed: 43 }));
  const wet = await expressive({}, 1);
  const onset = maxDiff(dry.subarray(0, 400), wet.subarray(0, 400));
  const reflection = maxDiff(dry, wet);
  const body = (x) => windowRms(x, sr, 0.2, 0.35, 0.15)[0];
  const size = db(body(await expressive({ scale: 2 })) / body(await expressive({ scale: 0.25 })));
  const attack = (x) => spectrum(x.slice(0, 0.02 * sr), sr, 0.02 * sr).centroid;
  const edge = attack(await expressive({ intensity: 2 })) / attack(await expressive({ intensity: 0.25 }));
  console.log(`Seed replay diff ${replay}, new seed diff ${variant.toFixed(3)}, room onset diff ${onset}, wet diff ${reflection.toFixed(3)}, large body +${size.toFixed(2)} dB, intense attack centroid x${edge.toFixed(2)}`);
  if (!(replay < 1e-6 && variant > 0.01 && onset < 1e-6 && reflection > 0.01 && size > 1 && edge > 1.05)) fail('seed, space or expression');
  const loopOnly = decode(await page.evaluate(() => window.__sound.duck(true, false)));
  const hitOnly = decode(await page.evaluate(() => window.__sound.duck(false, true)));
  const mixed = decode(await page.evaluate(() => window.__sound.duck(true, true)));
  const under = mixed.map((v, i) => v - hitOnly[i]);
  const ratio = (t) => {
    const level = (x) => windowRms(x, sr, t, t + 0.04, 0.03)[0];
    return db(level(under) / level(loopOnly));
  };
  const dip = ratio(0.425);
  const restored = ratio(0.8);
  console.log(`Loop under heavy hit: ${dip.toFixed(2)} dB, recovered to ${restored.toFixed(2)} dB`);
  if (!(dip < -2 && dip > -5 && Math.abs(restored) < 0.1)) fail('loop duck or recovery');

  // One-shots.
  const rows = [];
  const all = {};
  for (const name of names) {
    const r = await page.evaluate((n) => window.__sound.oneShot(n), name);
    const pre = decode(r.pre.pcm);
    const post = decode(r.post.pcm);
    const m = measure(pre, sr);
    const heard = measure(post, sr);
    const red = reductionTrace(pre, post, sr, r.master, stage.db, stage.delay);
    const limMax = Math.max(0, ...red.trace);
    const limMs = red.trace.filter((v) => v > LIMITS.limiterDb).length * red.win * 1000;
    all[name] = m;
    const problems = [];
    if (m.peak < LIMITS.silentPeak) problems.push('silent');
    if (m.peak > LIMITS.clipPeak) problems.push(`clips (raw peak ${m.peak.toFixed(3)})`);
    if (limMs > LIMITS.limiterMs) problems.push(`limiter ${limMax.toFixed(1)} dB for ${limMs.toFixed(0)} ms`);
    if (m.first > 0.01 * m.peak || m.headRel > LIMITS.headDb) problems.push(`click at start (${fmtDb(m.headRel)} dB)`);
    if (m.tailRel > LIMITS.tailDb) problems.push(`click at end (${fmtDb(m.tailRel)} dB)`);
    const maxDur = LONG.has(name) ? LIMITS.maxDurLong : LIMITS.maxDur;
    if (m.dur < LIMITS.minDur || m.dur > maxDur) problems.push(`duration ${m.dur.toFixed(2)} s outside ${LIMITS.minDur}..${maxDur}`);
    if (r.post.playingAfter !== 0 || r.pre.playingAfter !== 0) problems.push(`${r.post.playingAfter} voices not released`);
    rows.push({ name, m, heard, limMax, limMs, problems, cols: spectrogram(pre, sr, Math.min(1.8, m.dur + 0.05)) });
    const end = Math.min(post.length, Math.round((heard.dur + 0.05) * sr));
    writeFileSync(join(OUT, `${name}.wav`), wav(post.subarray(0, end), sr));
  }
  for (const row of rows) {
    const check = CHARACTER[row.name];
    const problem = check ? check(row.m, all) : null;
    if (problem) row.problems.push(problem);
  }

  const head = ['sound', 'dur s', 'peak', 'rms dB', 'loud dB', 'centroid', 'flat', 'trend', 'head dB', 'tail dB', 'lim dB', 'heard pk', 'result'];
  const table = rows.map(({ name, m, heard, limMax, problems }) => [
    name, m.dur.toFixed(3), m.peak.toFixed(3), fmtDb(db(m.rms)), fmtDb(db(m.loud)), `${m.centroid.toFixed(0)} Hz`,
    m.flatness.toFixed(3), m.trend.toFixed(2), fmtDb(m.headRel), fmtDb(m.tailRel), limMax.toFixed(2), heard.peak.toFixed(3),
    problems.length ? `FAIL: ${problems.join('; ')}` : 'ok',
  ]);
  printTable(head, table);
  for (const row of rows) for (const p of row.problems) fail(`${row.name}: ${p}`);
  const sheet = await page.evaluate((items) => window.__sound.sheet(items), rows.map((r) => ({ name: r.name, seconds: r.m.dur, cols: r.cols })));
  writeFileSync(join(OUT, 'spectrograms.png'), Buffer.from(sheet.split(',')[1], 'base64'));
  console.log('dur: until the signal stays 60 dB below its peak. peak/rms/loud: raw render, master 1, no limiter (loud = loudest 50 ms).');
  console.log('centroid: magnitude-weighted, 50 Hz..16 kHz. flat: spectral flatness (0 tone, ~0.56 white noise). trend: late/early centroid.');
  console.log('head/tail: loudest sample in the first 2 ms / last 2 ms before silence, relative to peak.');
  console.log('lim dB: most limiter reduction at default settings (5 ms windows, from the audio). heard pk: peak at default settings.');

  // Loops. Held loops: stop at 2 s, render 3 s. Repeating loops: run until the second cycle has played out.
  console.log('\nLoops: played with loop true at default settings, then stop(id).');
  const loopHead = ['sound', 'form', 'stop at', 'level', 'spread dB', '2nd cycle', '+0.25s', '+0.5s on', 'd-crest', 'result'];
  const loopRows = [];
  for (const name of names) {
    const info = await page.evaluate((n) => window.__sound.describe(n), name);
    const hold = info.loop === 'hold';
    const stopAt = hold ? 2 : Math.max(2, Math.ceil((info.period + info.length) * 10) / 10);
    const r = await page.evaluate(([n, a, b]) => window.__sound.loop(n, a, b), [name, stopAt, stopAt + 1]);
    const x = decode(r.pcm);
    const from = hold ? 1 : 0;
    const win = windowRms(x, sr, from, stopAt, 0.1);
    const level = Math.sqrt(win.reduce((a, v) => a + v * v, 0) / win.length);
    const spread = db(Math.max(...win)) - db(Math.min(...win));
    let sustainPeak = 0;
    for (let i = Math.round(from * sr); i < stopAt * sr; i += 1) sustainPeak = Math.max(sustainPeak, Math.abs(x[i]));
    let after = 0;
    for (let i = Math.round((stopAt + 0.5) * sr); i < x.length; i += 1) after = Math.max(after, Math.abs(x[i]));
    const fading = windowRms(x, sr, stopAt + 0.2, stopAt + 0.25, 0.05)[0] ?? 0;
    // Repeating loops: the second cycle must match the first.
    let cycle = null;
    if (!hold) {
      const a = windowRms(x, sr, 0, info.length, info.length)[0] ?? 0;
      const b = windowRms(x, sr, info.period, info.period + info.length, info.length)[0] ?? 0;
      cycle = db(b) - db(a);
    }
    // Click finder for held loops: the largest sample-to-sample step over 1..2 s against the typical step.
    let crest = null;
    if (hold) {
      const steps = [];
      for (let i = Math.round(1 * sr) + 1; i < 2 * sr; i += 1) steps.push(Math.abs(x[i] - x[i - 1]));
      const stepRms = Math.sqrt(steps.reduce((a, v) => a + v * v, 0) / steps.length);
      crest = stepRms > 0 ? Math.max(...steps) / stepRms : 0;
    }
    const problems = [];
    if (db(level) < -60) problems.push('silent while looping');
    if (after > sustainPeak * 1e-3) problems.push(`not silent 0.5 s after stop (${fmtDb(db(after))} dBFS)`);
    if (hold && spread > LIMITS.loopSpreadDb) problems.push(`level not steady (${spread.toFixed(1)} dB)`);
    if (cycle !== null && Math.abs(cycle) > 0.5) problems.push(`second cycle differs by ${cycle.toFixed(2)} dB`);
    if (r.playingAfter !== 0) problems.push(`${r.playingAfter} voices not released`);
    loopRows.push([
      name, hold ? 'hold' : `repeat ${info.period}s`, `${stopAt.toFixed(1)} s`, `${fmtDb(db(level))} dBFS`,
      hold ? spread.toFixed(2) : 'n/a', cycle === null ? 'n/a' : `${cycle >= 0 ? '+' : ''}${cycle.toFixed(2)} dB`,
      `${fmtDb(db(fading))} dBFS`, `${fmtDb(db(after))} dBFS`, crest === null ? 'n/a' : crest.toFixed(1),
      problems.length ? `FAIL: ${problems.join('; ')}` : 'ok',
    ]);
    for (const p of problems) fail(`${name} loop: ${p}`);
    if (name === 'rain' || name === 'portal' || name === 'charge') writeFileSync(join(OUT, `${name}.loop.wav`), wav(x, sr));
  }
  printTable(loopHead, loopRows);
  console.log('level: RMS while looping (held: 1 s..stop). spread: max - min of 100 ms RMS windows over that span (held loops).');
  console.log('2nd cycle: RMS of the second repetition against the first. +0.25s: RMS 0.20..0.25 s after stop (end of the fade).');
  console.log('+0.5s on: loudest sample from 0.5 s after stop to the end. d-crest: largest sample step / RMS step, 1..2 s.');

  // Other pitches: themes and elements multiply the pitch.
  console.log('\nPitch 0.5 and 2 (raw, master 1): peak, and centroid relative to pitch 1.');
  const pitchHead = ['sound', 'p0.5 peak', 'p0.5 centroid', 'p0.5 dur', 'p2 peak', 'p2 centroid', 'p2 dur', 'result'];
  const pitchRows = [];
  for (const name of names) {
    const cells = [name];
    const problems = [];
    for (const pitch of [0.5, 2]) {
      const x = decode((await page.evaluate(([n, p]) => window.__sound.pitched(n, p), [name, pitch])).pcm);
      const m = measure(x, sr);
      cells.push(m.peak.toFixed(3), `x${(m.centroid / all[name].centroid).toFixed(2)}`, `${m.dur.toFixed(2)} s`);
      if (m.peak < LIMITS.silentPeak) problems.push(`silent at pitch ${pitch}`);
      if (m.peak > LIMITS.clipPeak) problems.push(`clips at pitch ${pitch} (${m.peak.toFixed(3)})`);
      if (m.first > 0.01 * m.peak || m.headRel > LIMITS.headDb || m.tailRel > LIMITS.tailDb) problems.push(`click at pitch ${pitch}`);
    }
    cells.push(problems.length ? `FAIL: ${problems.join('; ')}` : 'ok');
    for (const p of problems) fail(`${name}: ${p}`);
    pitchRows.push(cells);
  }
  printTable(pitchHead, pitchRows);

  // Stacking, rate limit, voice cap.
  console.log('\nStacking and voices:');
  const pile = ['explosion', 'thunder', 'heavy', 'hit', 'zap', 'shoot', 'coin', 'slash'];
  for (const master of [0.5, 1]) {
    const x = decode((await page.evaluate(([n, v]) => window.__sound.stack(n, v, true), [pile, master])).pcm);
    const raw = decode((await page.evaluate(([n, v]) => window.__sound.stack(n, v, false), [pile, master])).pcm);
    let peak = 0;
    let rawPeak = 0;
    let clipped = 0;
    for (const v of x) {
      peak = Math.max(peak, Math.abs(v));
      if (Math.abs(v) > 0.85) clipped += 1;
    }
    for (const v of raw) rawPeak = Math.max(rawPeak, Math.abs(v));
    const red = reductionTrace(raw, x, sr, 1, stage.db, stage.delay);
    const ok = peak <= 0.99;
    console.log(`  ${pile.length} sounds at once, master ${master}: bus peak ${rawPeak.toFixed(2)} -> output peak ${peak.toFixed(3)}, limiting up to ${Math.max(0, ...red.trace).toFixed(1)} dB, soft clip active ${((clipped / sr) * 1000).toFixed(1)} ms  ${ok ? 'ok' : 'FAIL'}`);
    if (!ok) fail(`stack at master ${master} peaks at ${peak.toFixed(3)}`);
  }
  {
    const one = decode((await page.evaluate(() => window.__sound.burst('hit', 1))).pcm);
    const six = decode((await page.evaluate(() => window.__sound.burst('hit', 6))).pcm);
    let diff = 0;
    for (let i = 0; i < one.length; i += 1) diff = Math.max(diff, Math.abs(one[i] - six[i]));
    const ok = diff < 1e-6;
    console.log(`  rate limit: 'hit' x6 in one instant vs once, largest sample difference ${diff.toExponential(1)}  ${ok ? 'ok' : 'FAIL'}`);
    if (!ok) fail('rate limit: a burst played more than once');
  }
  {
    const r = await page.evaluate(() => window.__sound.crowd('pop', 30));
    const ok = r.playingBefore === 24 && r.playingAfter === 0;
    console.log(`  voice cap: 30 plays with no rate limit -> ${r.playingBefore} voices, ${r.playingAfter} after they end  ${ok ? 'ok' : 'FAIL'}`);
    if (!ok) fail('voice cap or release');
  }

  await assetChecks(page, sr, fail);
  // Chrome logs the deliberately missing files' 404s to the console; nothing else on this page loads a resource.
  const expected = (m) => /^Failed to load resource: the server responded with a status of 404/.test(m);
  if (pageProblems.some((m) => !expected(m))) fail(`browser reported: ${pageProblems.filter((m) => !expected(m)).join(' | ')}`);
} finally {
  await close();
}

// The real-time path, in a browser that requires a user gesture before audio, as a public web page does.
if (!offline) {
  console.log('\nReal-time AudioContext, autoplay policy "user-gesture-required":');
  // Playwright passes --autoplay-policy=no-user-gesture-required by default; take it out so the page needs a click.
  const browser = await chromium.launch({
    executablePath: findBrowser(), headless: true,
    ignoreDefaultArgs: ['--autoplay-policy=no-user-gesture-required'], args: ['--autoplay-policy=user-gesture-required'],
  });
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
    await page.addScriptTag({ content: script });
    const before = await page.evaluate(() => window.__sound.realtimeSetup());
    await new Promise((r) => setTimeout(r, 500));
    await page.click('#go');
    const after = await page.evaluate(() => window.__sound.realtimeCheck());
    const gated = before.state === 'suspended';
    // If the browser held the context, the click must start the loop and drop the stale hit. If it let audio start
    // without a gesture (headless Chrome does), only the ordinary path can be checked here.
    const ok = (gated ? before.playing === 0 && after.playing === 1 : before.playing === 2) &&
      after.state === 'running' && after.afterStop === 0 && after.afterDispose === 'closed';
    console.log(`  before the click: context ${before.context}, state ${before.state}, ${before.playing} voices (a hit and a portal loop asked for)`);
    console.log(gated
      ? `  after the click:  state ${after.state}, ${after.playing} voice(s) (expect 1: the loop started, the 0.5 s old hit dropped)`
      : `  the browser started audio without a gesture, so the gesture gate is not exercised here; after 0.7 s: ${after.playing} voice (the loop)`);
    console.log(`  after stop(id):   ${after.afterStop} voices; after dispose() the context is ${after.afterDispose}  ${ok ? 'ok' : 'FAIL'}`);
    if (!ok) fail(`real-time path: ${JSON.stringify({ before, after })}`);
    const sp = await page.evaluate(() => window.__sound.suspendedPath());
    const ok2 = sp.whileSuspended === 0 && sp.afterResume === 2 && sp.afterStop === 0;
    console.log(`  context suspended by hand: hit, charge loop, then 0.45 s later coin -> ${sp.whileSuspended} voices while suspended,`);
    console.log(`    ${sp.afterResume} after resume() (expect 2: the loop and the fresh coin; the stale hit dropped), ${sp.afterStop} after stop(id)  ${ok2 ? 'ok' : 'FAIL'}`);
    if (!ok2) fail(`suspended path: ${JSON.stringify(sp)}`);
  } finally {
    await browser.close();
  }
}

console.log(`\nWAV files and spectrograms.png: ${OUT}`);
if (failures.length > 0) {
  console.log(`\n${failures.length} problem(s):\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log('\nAll sound checks passed.');

// ---------------------------------------------------------------- the game's own audio

/** The test file the tool serves: a 0.4 s, 880 Hz tone in a Hann window, peak 0.6, 16-bit. Returns what it decodes to. */
function writeAssets(sr) {
  mkdirSync(ASSETS, { recursive: true });
  const n = Math.round(0.4 * sr);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i += 1) x[i] = 0.6 * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))) * Math.sin((2 * Math.PI * 880 * i) / sr);
  writeFileSync(join(ASSETS, 'tone.wav'), wav(x, sr));
  // Bytes that are not audio in any format, under an audio name.
  const junk = Buffer.alloc(4096);
  for (let i = 0; i < junk.length; i += 1) junk[i] = (i * 131 + 7) & 0xff;
  writeFileSync(join(ASSETS, 'garbage.wav'), junk);
  // A 16-bit PCM sample s decodes to s / 32768; wav() wrote round(x * 32767).
  return Float32Array.from(x, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767) / 32768);
}

/** Serve ASSETS at ASSET_ORIGIN to the page: missing files answer 404, slow ones wait 0.7 s, all with CORS (the page is about:blank). */
async function routeAssets(page) {
  const cors = { 'access-control-allow-origin': '*' };
  await page.route(`${ASSET_ORIGIN}/**`, async (route) => {
    const name = new URL(route.request().url()).pathname.slice(1);
    if (name === 'slow.wav' || name === 'slower.wav') await new Promise((r) => setTimeout(r, 700));
    if (name === 'late-missing.wav') await new Promise((r) => setTimeout(r, 50));
    const file = name === 'slow.wav' || name === 'slower.wav' || name === 'fast.wav' ? 'tone.wav' : name;
    if (file !== 'tone.wav' && file !== 'garbage.wav') {
      await route.fulfill({ status: 404, headers: cors, body: 'not found' });
      return;
    }
    await route.fulfill({ status: 200, headers: cors, contentType: 'audio/wav', body: readFileSync(join(ASSETS, file)) });
  });
}

/** Largest sample difference, the shorter one padded with silence. */
function maxDiff(a, b) {
  let d = 0;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) d = Math.max(d, Math.abs((a[i] ?? 0) - (b[i] ?? 0)));
  return d;
}

async function assetChecks(page, sr, fail) {
  console.log('\nThe game\'s own audio (SoundEvent.asset), raw (master 1, no limiter):');
  const tone = writeAssets(sr);
  await routeAssets(page);
  const line = (ok, text) => {
    console.log(`  ${text}  ${ok ? 'ok' : 'FAIL'}`);
    if (!ok) fail(`own audio: ${text}`);
  };

  // A buffer, as it is: the output is the buffer times the volume, sample for sample.
  const one = await page.evaluate(() => window.__sound.assetBuffer(1, 0.8));
  const src = decode(one.source);
  const out1 = decode(one.out.pcm);
  const d1 = maxDiff(out1, Float32Array.from(src, (v) => v * 0.8));
  const m1 = measure(out1, sr);
  line(d1 < 1e-5 && one.out.playingAfter === 0, `buffer at pitch 1, volume 0.8: largest difference from 0.8 x the buffer ${d1.toExponential(1)}, ${m1.dur.toFixed(3)} s, ${m1.centroid.toFixed(0)} Hz, ${one.out.playingAfter} voices after`);
  const two = await page.evaluate(() => window.__sound.assetBuffer(2, 1));
  const m2 = measure(decode(two.out.pcm), sr);
  const ratio = m2.centroid / m1.centroid;
  line(Math.abs(m2.dur - m1.dur / 2) < 0.01 && Math.abs(ratio - 2) < 0.1, `buffer at pitch 2 (the playback rate): ${m2.dur.toFixed(3)} s (half is ${(m1.dur / 2).toFixed(3)}), centroid x${ratio.toFixed(2)}`);

  // The same buffer through the core: the event carries it, and the synth plays it at the event's pitch and volume.
  const core = await page.evaluate(() => window.__sound.assetViaCore());
  const mc = measure(decode(core.out.pcm), sr);
  const wantDur = m1.dur / core.event.pitch;
  const wantPeak = 0.5 * core.event.volume;
  line(core.event.asset === 'AudioBuffer' && Math.abs(mc.dur - wantDur) < 0.01 && Math.abs(mc.peak - wantPeak) / wantPeak < 0.03,
    `impact.hit-spark with sounds: { hit: { buffer, volume: 0.5 } }: event pitch ${core.event.pitch.toFixed(3)}, volume ${core.event.volume.toFixed(3)} -> ${mc.dur.toFixed(3)} s (want ${wantDur.toFixed(3)}), peak ${mc.peak.toFixed(3)} (want ${wantPeak.toFixed(3)})`);

  // A file by URL, preloaded: what plays is the file's own samples times the volume.
  const url = await page.evaluate((u) => window.__sound.assetUrl(u, 0.7), `${ASSET_ORIGIN}/tone.wav`);
  const du = maxDiff(decode(url.out.pcm), Float32Array.from(tone, (v) => v * 0.7));
  // Within one 16-bit step: browsers scale 16-bit samples to floats by 32767 or 32768.
  line(du < 1 / 32768 && url.failed.length === 0 && url.warnings.length === 0 && url.out.playingBefore === 1,
    `url, preloaded, volume 0.7: largest difference from 0.7 x the file ${du.toExponential(1)} (one 16-bit step is 3.1e-5), preload failed [${url.failed.join(', ')}], ${url.warnings.length} warnings`);

  // A looping asset through the core, ended by handle.stop(): the core's soundStop(id) fades it like a built-in loop.
  const stopAt = 1;
  const loop = await page.evaluate(([a, b]) => window.__sound.assetLoop(a, b), [stopAt, 2.5]);
  const lx = decode(loop.out.pcm);
  const want = (0.4 / Math.SQRT2) * loop.volume;
  const wins = windowRms(lx, sr, 0.05, stopAt, 0.1);
  const spread = Math.max(...wins.map((v) => Math.abs(db(v / want))));
  let after = 0;
  for (let i = Math.round((stopAt + 0.3) * sr); i < lx.length; i += 1) after = Math.max(after, Math.abs(lx[i]));
  // The built-in rain is broadband noise; the buffer is one tone, at the event's pitch (the theme's 1.05 on neon).
  const spec = spectrum(lx.subarray(Math.round(0.05 * sr), Math.round(stopAt * sr)), sr, Math.round((stopAt - 0.1) * sr));
  const toneHz = 660 * loop.pitch;
  line(loop.loop && loop.asset && spread < 0.5 && after < 1e-4 && loop.out.playingAfter === 0 && loop.stops.length === 1 && loop.stops[0] === loop.handle
    && Math.abs(spec.centroid / toneHz - 1) < 0.03 && spec.flatness < 0.01,
    `weather.rain with sounds: { rain: { buffer } }, stopped at ${stopAt} s: loops steadily (every 100 ms within ${spread.toFixed(2)} dB of ${fmtDb(db(want))} dBFS), centroid ${spec.centroid.toFixed(0)} Hz (660 x pitch ${loop.pitch.toFixed(3)} = ${toneHz.toFixed(0)}), flatness ${spec.flatness.toFixed(4)}, soundStop(${loop.stops.join(', ')}) for handle ${loop.handle}, ${fmtDb(db(after))} dBFS from +0.3 s, ${loop.out.playingAfter} voices after`);

  // Files that cannot be loaded, and a buffer that is not one: one warning each, no throw, the built-in sound instead.
  const missing = `${ASSET_ORIGIN}/missing.wav`;
  const garbage = `${ASSET_ORIGIN}/garbage.wav`;
  const late = `${ASSET_ORIGIN}/late-missing.wav`;
  const broken = await page.evaluate(([a, b, c]) => window.__sound.assetBroken(a, b, c), [missing, garbage, late]);
  const plain = await page.evaluate(() => window.__sound.builtIns());
  const db1 = maxDiff(decode(broken.out.pcm), decode(plain.pcm));
  const once = [missing, garbage, late].every((u) => broken.warnings.filter((w) => w.includes(u)).length === 1);
  line(broken.threw === null && broken.failed.join() === [missing, garbage, late].join() && broken.warnings.length === 4 && once && db1 < 1e-6 && broken.out.playingAfter === 0,
    `missing file, undecodable file, a file that fails while a sound waits for it, two bad buffers: threw ${broken.threw ?? 'nothing'}, preload failed ${broken.failed.length}, ${broken.warnings.length} warnings (one per file, one for buffers), output vs the built-in sounds ${db1.toExponential(1)}`);
  for (const w of broken.warnings) console.log(`    warned: ${w}`);

  if (offline) return;
  // Real time: a sound asked for while its file loads.
  const r = await page.evaluate(([a, b, c]) => window.__sound.assetLoading(a, b, c), [`${ASSET_ORIGIN}/fast.wav`, `${ASSET_ORIGIN}/slow.wav`, `${ASSET_ORIGIN}/slower.wav`]);
  line(r.waitingAtOnce === 0 && r.fastPlayedAfterMs >= 0 && r.fastPlayedAfterMs < 300 && r.mostWhileSlow === 1 && r.afterSlow === 1 && r.afterStop === 0 && r.warnings.length === 0,
    `while loading (real time): not preloaded -> ${r.waitingAtOnce} voices at once, playing ${r.fastPlayedAfterMs.toFixed(0)} ms later when the file landed; 0.7 s files: the stale one-shot dropped, the loop started, the loop stopped first never started -> at most ${r.mostWhileSlow} voice at any moment, ${r.afterSlow} at the end (expect 1 and 1), ${r.afterStop} after stop(id)`);
}

function printTable(head, rows) {
  const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
  const line = (cells) => cells.map((c, i) => (i === cells.length - 1 ? String(c) : String(c).padEnd(widths[i]))).join('  ');
  console.log(line(head));
  console.log(widths.map((w) => '-'.repeat(w)).join('  '));
  for (const r of rows) console.log(line(r));
}
