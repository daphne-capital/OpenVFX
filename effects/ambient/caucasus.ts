import { defineEffect, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { toastAura, toastGlasses, toastSparks } from '../../shapes/ambient-caucasus.ts';

type Param = 'glasses' | 'spacing' | 'waveSpeed' | 'glowDecay' | 'toast' | 'glassSize' | 'wine' | 'sparks' | 'lift' | 'fuse' | 'trail';

/**
 * The toast chain. A row of goblets stands along a long table. A bright pulse runs down the table like a spark
 * along a fuse, and each glass lights, hops and blooms as the pulse reaches it, then dims once its toast is done.
 * `calm` is the reduced-motion version: the same pulse and the same glasses lighting in turn, without the hop, the
 * climbing sparks and the spinning star.
 */
function toast(fx: Fx<Param>, calm: boolean): void {
  const n = Math.round(fx.p.glasses);
  const gap = fx.p.spacing;
  const s = fx.p.glassSize;
  const pace = fx.p.waveSpeed;
  const flat = fx.look.solid > 0;
  // Brief beat so the glasses stand up on the table before the first toast ignites.
  const lead = 0.12;
  // The quad holds every glass cell, with room above the glasses for the rays and sparks that climb off them.
  const hw = (n * gap) / 2 + 0.1;
  const hh = 1.8 * s;
  const cy = 1.45 * s;
  const x0 = (-(n - 1) * gap) / 2;
  const span = (n - 1) * gap;
  // The pulse reaches the last glass `travel` seconds after `lead`, and its tail takes `lag` more to close up.
  const travel = (n - 1) / pace;
  const lag = fx.p.trail / pace;
  const run = Math.min(3.0 - lead, travel + lag);
  const yFuse = 0.68 * s;
  const row = { hw, hh, cy, count: n, gap, size: s, pace, lead };
  const appear = keys([0, 0.4], [0.04, 1], [0.76, 1], [0.93, 0], [1, 0]);

  // The table top the glasses stand on: shrinks cleanly in width at the ends so flat themes leave no ghost.
  const tableW = 0.11 * s;
  fx.ribbon({
    name: 'table', dur: 3.2, path: (t) => [x0 - 0.45 * gap + t * (span + 0.9 * gap), 0],
    width: keys([0, 0.35 * tableW], [0.04, tableW], [0.78, tableW], [0.94, 0], [1, 0]),
    color: 'secondary', alpha: flat ? 1 : fade(0.04, 0.2), taper: () => 1,
  });

  // Celebratory toast aura & rays behind each lit glass: painted in accent so every theme shows the third colour.
  fx.shape(toastAura, {
    name: 'aura', dur: 3.2, pos: [0, cy], size: [hw, hh], color: 'accent', color2: 'core',
    alpha: flat ? keys([0, 1], [0.94, 1], [1, 0]) : fade(0.03, 0.2),
    p: { ...row, decay: fx.p.glowDecay, hold: fx.p.toast, lift: calm ? 0 : fx.p.lift, appear },
  });

  // The glasses: one shape for the whole row, scaling smoothly up and down at the ends for ghost-free flat fades.
  fx.shape(toastGlasses, {
    name: 'glasses', dur: 3.2, pos: [0, cy], size: [hw, hh], color: 'primary', color2: 'core', color3: 'secondary',
    alpha: flat ? keys([0, 1], [0.94, 1], [1, 0]) : fade(0.03, 0.2),
    p: { ...row, decay: fx.p.glowDecay, hold: fx.p.toast, fill: fx.p.wine, lift: calm ? 0 : fx.p.lift, appear },
  });

  // Sparkles lifting off each glass as it is toasted.
  if (!calm && fx.p.sparks > 0) {
    const count = Math.min(6, Math.max(1, Math.round(fx.p.sparks * Math.min(1.5, fx.intensity))));
    fx.shape(toastSparks, {
      name: 'sparks', dur: 3.2, pos: [0, cy], size: [hw, hh], color: 'accent', color2: 'core',
      alpha: flat ? keys([0, 1], [0.94, 1], [1, 0]) : keys([0, 1], [0.8, 1], [1, 0]),
      p: { ...row, sparks: count },
    });
  }

  // The pulse: a fuse of light that runs from the first glass to the last, with a bright head.
  const headAt = Math.min(0.95, travel / run);
  const fuseW = fx.p.fuse * s;
  fx.ribbon({
    name: 'pulse', at: lead, dur: run, path: (t) => [x0 + t * span, yFuse],
    head: (u) => Math.min(1, u / headAt), tail: (u) => Math.max(0, Math.min(1, (u * run - lag) / travel)),
    width: keys([0, fuseW], [0.85, fuseW], [1, 0]),
    color: ['accent', 'accent', 'core'], alpha: flat ? 1 : keys([0, 1], [0.88, 1], [1, 0]), glow: 0.9,
  });
  const headPos = (u: number): [number, number] => [x0 + Math.min(1, u / headAt) * span, yFuse];
  if (fx.look.edge > 0.2) {
    fx.shape(glow, {
      name: 'pulse', at: lead, dur: run, pos: headPos, size: ramp(0.95 * s, 0.75 * s), color: 'accent', color2: 'core',
      alpha: keys([0, 0.9], [headAt, 0.9], [1, 0]), glow: 1, p: { power: 1.8 },
    });
  }
  fx.shape(burst, {
    name: 'pulse', at: lead, dur: run, pos: headPos,
    size: (u) => {
      const shrink = u > headAt ? Math.max(0, 1 - (u - headAt) / Math.max(0.05, 1 - headAt)) : 1;
      return 0.52 * s * shrink * (1 + 0.15 * Math.sin(u * run * 38));
    },
    rot: calm ? 0 : (u) => u * run * 7,
    color: 'accent', color2: 'core', alpha: flat ? keys([0, 1], [0.95, 1], [1, 0]) : keys([0, 1], [headAt, 1], [1, 0]), glow: 0.9,
    p: { spikes: 4, sharp: 2, inner: 0.24, jitter: 0 },
  });

  fx.light({ name: 'light', dur: 3.1, color: 'primary', radius: hw * 1.3 + 1, intensity: keys([0, 0], [Math.min(0.45, (lead + travel) / 3.1), 0.9], [1, 0]) });
  fx.sound('sweep', { at: lead, volume: 0.4 });
  for (let i = 0; i < n; i += 1) fx.sound('coin', { at: lead + i / pace, pitch: 0.85 + 0.07 * i, volume: 0.45 });
}

export default defineEffect({
  id: 'ambient.caucasus',
  title: 'Toast chain',
  category: 'ambient',
  kind: 'lamprow',
  objects: ['table', 'glasses'],
  use: 'A feast table where one toast is answered glass by glass: a pulse of light runs down a row of raised glasses and lights each in turn. Play it on the middle of the table, for a cheer, a shared goal or a checkpoint.',
  find: {
    en: ['toast', 'toast chain', 'glasses', 'cheers', 'feast', 'banquet', 'long table', 'wave of light', 'pulse down a row', 'supra'],
    zh: ['祝酒', '干杯', '宴会', '长桌', '酒杯', '光波', '接力'],
  },
  events: ['victory', 'level.complete', 'checkpoint'],
  timing: 'once',
  duration: 3.2,
  center: [0, 0.9],
  extent: 3.5,
  // Seven glasses 1.6 apart at the largest size: 5.7 across each way, glow reaches 6.1, sparks climb to 4.8.
  extentMax: 6.2,
  elemental: true,
  source: 'caucasus/toast-chain',
  params: {
    glasses: { default: 6, min: 3, max: 7, about: 'How many glasses stand along the table.' },
    spacing: { default: 1.1, min: 0.8, max: 1.6, about: 'Distance between neighbouring glasses in units: a close party or a long, stately table.' },
    waveSpeed: { default: 4.5, min: 3, max: 8, about: 'How fast the pulse runs down the table, in glasses a second.' },
    glowDecay: { default: 1.6, min: 0.7, max: 4, about: 'How quickly a glass dims after its toast: low keeps them glowing, high snuffs each out at once.' },
    toast: { default: 0.2, min: 0.05, max: 0.7, about: 'How long in seconds a glass stays at full brightness before it starts to dim.' },
    glassSize: { default: 1, min: 0.7, max: 1.5, about: 'Size of every glass, its sparks and the pulse together.' },
    wine: { default: 0.7, min: 0.2, max: 0.95, about: 'How full each glass is poured, from a sip to the brim.' },
    sparks: { default: 3, min: 0, max: 5, about: 'How many sparkles lift off each glass as it is toasted; 0 for none.' },
    lift: { default: 0.14, min: 0, max: 0.3, about: 'How high each glass hops when the pulse reaches it, in units; 0 keeps them still.' },
    fuse: { default: 0.15, min: 0.05, max: 0.28, about: 'Thickness of the pulse line in units at glass size 1.' },
    trail: { default: 2.2, min: 1, max: 2.8, about: 'How many glasses long the pulse is behind its head before it fades away.' },
  },
  variants: {
    longTable: {
      about: 'A long, stately table: seven glasses far apart with a slow pulse and a lingering glow.',
      params: { glasses: 7, spacing: 1.5, waveSpeed: 3, glowDecay: 0.9, toast: 0.5, trail: 2.8 },
    },
    amber: {
      about: 'Amber wine in full glasses, poured to the brim, under a warm golden pulse.',
      colors: { primary: '#e8a21a', secondary: '#8a4a0a', accent: '#ffd36b', core: '#fff1c8' },
      params: { wine: 0.92, sparks: 4 },
    },
    quick: {
      about: 'A quick round: a few glasses lit in a rush, each snuffed out almost at once.',
      params: { glasses: 4, waveSpeed: 8, glowDecay: 3.4, toast: 0.05, trail: 1.5, lift: 0.28 },
    },
    frost: {
      about: 'A cold, quiet table: pale blue glasses that never hop, a thin pulse and no sparkles.',
      colors: ['#8fd8ff', '#3c7fd6', '#e6faff'], params: { lift: 0, fuse: 0.06, wine: 0.4 }, parts: { sparks: { off: true } },
    },
  },
  build(fx) {
    toast(fx, false);
  },
  reduced(fx) {
    toast(fx, true);
  },
});
