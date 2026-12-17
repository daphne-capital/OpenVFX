#!/usr/bin/env node
// node tools/budget-bench.mjs
// CPU time for update + draw-data generation in headless Node, not GPU time. No pass/fail timing thresholds.
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { Budget } from '../core/budget.ts';
import { createVfx } from '../core/player.ts';
import blizzard from '../effects/weather/blizzard.ts';
import { neon } from '../themes/index.ts';

const frames = 180;
const warm = 24;
const modes = [
  ['off', undefined],
  ['loose', { effects: 250, particles: 500000, frameMs: 40, brightness: 500000 }],
  ['limited', { effects: 200, particles: 4000, frameMs: 19, brightness: 80 }],
];
const fixed = (n) => n.toFixed(3);
const percentile = (values, q) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * q) - 1];

function run(n) {
  const trials = modes.map(([name, budget]) => {
    const v = createVfx({ theme: neon, effects: [blizzard], budget });
    const plays = [];
    for (let i = 0; i < n; i++) {
      const h = v.play(blizzard, { seed: 42 + i, offset: 3 + i * 3 / n, params: { density: 2.2 } });
      assert.ok(h.alive);
      plays.push(h);
    }
    return { name, v, plays, ms: [], marks: [], levels: [] };
  });
  for (let i = -warm; i < frames; i++) {
    // Same input for all modes. A brief 30 Hz slowdown tests adaptation and a return to 60 Hz tests recovery.
    const dt = i >= 30 && i < 60 ? 1 / 30 : 1 / 60;
    for (let j = 0; j < trials.length; j++) {
      // Rotate the order to distribute warm-cache and scheduling effects across the three modes.
      const { v, ms, marks, levels } = trials[(i + warm + j) % trials.length];
      const start = performance.now();
      v.update(dt);
      const frame = v.frame();
      const elapsed = performance.now() - start;
      if (i < 0) continue;
      ms.push(elapsed);
      marks.push(frame.markCount);
      levels.push(v.budgetLevel);
    }
  }
  const [off, loose, limited] = trials;
  assert.deepEqual(off.marks, loose.marks, 'the overhead control must do the same particle work');
  assert.ok(Math.max(...limited.marks) <= limited.v.options.budget.particles);
  for (const { name, ms, marks, levels } of trials) {
    const mean = marks.reduce((sum, count) => sum + count, 0) / frames;
    console.log(`${n} ${name} ${fixed(percentile(ms, 0.5))} ${fixed(percentile(ms, 0.95))} ${Math.round(mean)} ${Math.max(...marks)} ${Math.min(...levels)} ${levels.at(-1)}`);
  }
  // Isolate the controller from scheduler noise in the much longer frame times. Replay its three passes over
  // the same real plays and final frame; the loose limits never attenuate or remove anything on a repeat.
  const control = new Budget(loose.v.options.budget);
  const frame = loose.v.frame();
  const samples = [];
  for (let i = -warm; i < frames; i++) {
    const start = performance.now();
    control.step(1 / 60);
    control.prepare(loose.plays);
    control.finish(frame);
    const elapsed = performance.now() - start;
    if (i >= 0) samples.push(elapsed);
  }
  const cost = percentile(samples, 0.5);
  console.log(`${n} loose controller alone: median ${fixed(cost)} ms (${(100 * cost / percentile(off.ms, 0.5)).toFixed(1)}% of off p50)`);
}

console.log(`${blizzard.id}, ${frames} frames (3.5 simulated seconds) after ${warm} warm-up frames; update + frame only`);
console.log('plays mode p50-ms p95-ms mean-marks peak-marks min-level end-level');
for (const n of [10, 50, 200]) run(n);
