import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { foamDome, soapBar, waterStream } from '../../shapes/ambient-bath.ts';

type Params = 'thickness' | 'flow' | 'cell' | 'bar' | 'spread' | 'bubbles' | 'swell';

/** Two seconds: a whole number of drawings in the stepped themes, so the standing loop closes exactly. */
const PERIOD = 2;
/** Seconds the ending takes after stop(). */
const RELEASE = 0.8;
/** Gravity in units per second squared, before the game's own gravity multiplies it. */
const G = 14;
/** Half height of the soap bar, in units. */
const HH = 0.3;
/** Height of the tap's mouth above the top of the bar. */
const TAP = 2.3;

export default defineEffect({
  id: 'ambient.bath',
  title: 'Soap foam',
  category: 'ambient',
  use: 'Water runs over a bar of soap and lather builds on it: play it at the middle of the bar in a bathroom, a sink or a washing scene, and stop it when the tap is turned off.',
  find: {
    en: ['soap', 'soap bar', 'lather', 'foam', 'suds', 'bubbles', 'bath', 'bathroom', 'washing', 'wash hands', 'running water', 'tap'],
    zh: ['肥皂', '泡沫', '泡泡', '洗手', '洗澡', '浴室', '水龙头', '流水'],
  },
  events: ['water.splash'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2,
  // The tap's mouth is above the bar and the drips fall below it, so the square that holds it all sits above the bar.
  center: [0, 0.7],
  // A wide bar with the widest, thickest foam, and bubbles rising off the top.
  extentMax: 2.5,
  source: 'bath/bar-under-the-tap',
  params: {
    thickness: { default: 1, min: 0.5, max: 1.6, about: 'How thick the lather is: the height of the foam dome in units, 0.5 a thin film, 1.6 a big heap.' },
    flow: { default: 1, min: 0.3, max: 2, about: 'How much water runs: the width of the stream, how hard it splashes and how fast it drips off the bar.' },
    cell: { default: 1, min: 0.6, max: 2, about: 'Size of the bubbles in the foam: 0.6 fine, tiny hexagons, 2 coarse, big ones.' },
    bar: { default: 0.9, min: 0.6, max: 1.4, about: 'Half the width of the soap bar in units.' },
    spread: { default: 1.1, min: 0.8, max: 1.3, about: 'How wide the foam spreads, as a share of the bar: under 1 stays on top, over 1 spills past the ends.' },
    bubbles: { default: 3, min: 0, max: 8, about: 'Loose soap bubbles floating up off the foam each second; 0 for none.' },
    swell: { default: 1.4, min: 0.6, max: 2.5, about: 'Seconds the foam takes to swell from nothing to a pressed dome of hexagons.' },
  },
  variants: {
    bubbleBath: {
      about: 'A rich bubble bath: a thick heap of coarse foam on a wide bar with many bubbles floating off.',
      params: { thickness: 1.5, cell: 1.6, bar: 1.2, spread: 1.25, bubbles: 7 },
    },
    quickRinse: {
      about: 'A quick rinse: a heavy flow, thin fine foam and no floating bubbles.',
      params: { flow: 1.9, thickness: 0.55, cell: 0.7, bubbles: 0 },
    },
    lemon: {
      about: 'Yellow lemon soap with golden foam.',
      colors: ['#ffe14d', '#d9a400', '#fff2a0'], params: { cell: 1.2 },
    },
    lavender: {
      about: 'Purple lavender soap with slow foam and a few drifting bubbles.',
      colors: ['#c58bff', '#6a3fc4', '#f0dcff'], params: { swell: 2.3, bubbles: 5, flow: 0.6 },
    },
    drip: {
      about: 'A tap barely open: a thin trickle, a small bar and almost no foam.',
      params: { flow: 0.35, thickness: 0.5, bar: 0.7, bubbles: 1 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});

/** Both versions share this builder; `calm` is the reduced-motion one: the foam is there at once and nothing floats. */
function make(fx: Fx<Params>, calm: boolean): void {
  const B = fx.p.bar;
  const yb = HH * 0.9;
  const rx = fx.p.spread * B;
  const ry = fx.p.thickness;
  const cell = 0.28 * fx.p.cell;
  const swell = calm ? 0.2 : fx.p.swell;
  const flat = fx.look.solid > 0;
  const down = fx.look.gravity * G - fx.look.lift;
  void down;

  const gone = keys([0, 1], [0.7, 0]);
  // ---- The bar of soap.
  fx.shape(soapBar, {
    name: 'bar', size: [B + 0.12, HH + 0.12], color: 'accent', color2: 'core', color3: 'secondary', glow: 0.3,
    p: { hw: B, hh: HH, round: 0.2, glint: calm ? 0 : 1 }, close: { size: gone, p: { hw: gone, hh: gone, round: gone } },
  });

  // ---- The foam. It swells once, as the water starts, then stands, its bubbles twinkling.
  const foamW = rx + 0.2;
  const foamH = (ry + 0.5) / 2;
  const foamY = yb - 0.3 + foamH;
  const foam = {
    name: 'foam', size: [foamW, foamH] as const, pos: [0, foamY] as const, color: 'core' as const, color2: 'primary' as const, color3: 'secondary' as const,
    glow: 0.35,
  };
  const base = { rx, ry, foot: yb - foamY, cell, glint: calm ? 0 : 0.6 };
  fx.shape(foamDome, { ...foam, loop: false, dur: swell, p: { ...base, reveal: ramp(0, 1, ease.out) } });
  fx.shape(foamDome, {
    ...foam, at: swell, p: { ...base, reveal: 1 },
    close: { size: gone, p: { rx: gone, ry: gone, cell: gone, foot: gone, reveal: keys([0, 1], [0.6, 0.2]) } },
  });

  // ---- The stream from the tap, falling onto the left flank of the foam and spreading there.
  const sx = -Math.min(rx, B) * 0.7;
  const w = 0.13 * fx.p.flow;
  const sTop = yb + TAP;
  const sHalf = (sTop - yb + 0.2) / 2;
  const sWide = w * (1 + 1.4 * 1) * 1.8 + 0.1;
  fx.shape(waterStream, {
    name: 'water', size: [sWide + w * 2, sHalf], pos: [sx, yb - 0.1 + sHalf], color: 'primary', color2: 'core', color3: 'secondary', glow: 0.5,
    p: { w, runs: 3, flare: 1, wave: 0.02 }, close: { size: gone, p: { w: gone, wave: gone } },
  });
  fx.ribbon({
    name: 'tap', path: (s) => [sx - 0.4 + s * 0.8, sTop + 0.06], width: 0.2, color: 'secondary', taper: () => 1, glow: 0,
    close: { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.4, 1], [0.8, 0]) },
  });
  // A bright glint slides along the tap's lip.
  fx.ribbon({
    name: 'tap', path: (s) => [sx - 0.4 + s * 0.8, sTop + 0.1], width: 0.06, color: 'core', taper: () => 1, glow: 0.4,
    head: ramp(0.05, 1.3), tail: ramp(-0.2, 1.05), alpha: keys([0, 0], [0.15, 1], [0.85, 1], [1, 0]),
    close: { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.4, 1], [0.8, 0]) },
  });
  // Spray where it lands, and drips running off the ends of the bar. Both fall under the game's gravity.
  fx.sprites({
    name: 'drips', sprite: 'mote', rate: 10 * fx.p.flow, life: [0.25, 0.5], from: { shape: 'box', w: w * 4, h: 0.05, at: [sx, yb + 0.05] },
    dir: Math.PI / 2, spread: 1.2, speed: [1, 2.6], gravity: G, size: [0.035, 0.07], sizeOver: ramp(1, 0.4), alphaOver: 1,
    color: ['core', 'primary'], glow: 0.7, close: { size: keys([0, 1], [0.35, 0]) },
  });
  fx.sprites({
    name: 'drips', sprite: 'drop', rate: 3.5 * fx.p.flow, life: 0.4, from: { shape: 'line', from: [-B * 0.98, -HH * 0.35], to: [B * 0.98, -HH * 0.35] },
    dir: -Math.PI / 2, spread: 0.2, speed: [0.2, 0.8], gravity: G, size: [0.07, 0.11], rot: Math.PI / 2, alphaOver: 1, sizeOver: ramp(1, 0.6),
    color: 'primary', glow: 0.6, close: { size: keys([0, 1], [0.35, 0]) },
  });

  // ---- Loose bubbles drift up off the top of the foam, rise and pop.
  if (!calm && fx.p.bubbles > 0) {
    const pop = flat ? keys([0, 0.4], [0.2, 1], [0.8, 1.1], [1, 0]) : keys([0, 0.4], [0.2, 1], [0.85, 1.15], [1, 0]);
    fx.sprites({
      name: 'bubbles', sprite: 'ring', rate: fx.p.bubbles * fx.intensity, life: 1, from: { shape: 'box', w: rx * 1.4, h: 0.1, at: [0, yb + ry * 0.7] },
      dir: Math.PI / 2, spread: 0.6, speed: [0.2, 0.5], gravity: -1.4, size: [0.1, 0.2], sizeOver: pop, alphaOver: 1,
      wobble: { amp: 0.15, freq: 2 }, color: ['core', 'accent', 'primary'], glow: 0.8, close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  fx.sound('rain', { loop: true, volume: 0.3 });
  fx.sound('pop', { at: 0.1, volume: 0.3, pitch: 1.5 });
  void clamp01;
}
