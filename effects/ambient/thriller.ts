import { bump, defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { doorLight } from '../../shapes/ambient-thriller.ts';

type Params =
  | 'dialSpeed' | 'gap' | 'spill' | 'beam' | 'shadowLength' | 'shadowTime' | 'flicker' | 'doorWidth' | 'doorHeight' | 'clockSize' | 'dust';

/** One period of the held state; the hand, the flicker and the shadow read their own time and do not repeat. */
const PERIOD = 3;

/** Where everything stands, in units from the bottom middle of the door, and the quad that holds it. */
function layout(p: Record<Params, number>) {
  const dw = p.doorWidth / 2;
  const dh = p.doorHeight;
  const cr = p.clockSize;
  const cx = dw + 0.45 + cr;
  const cy = dh * 0.62;
  // The pool widens as it spreads: at its far end it is this wide, and the quad has to hold it.
  const pool = dw * 0.96 + p.spill * p.beam + 0.1;
  const left = -Math.max(dw + 0.2, pool);
  const right = Math.max(cx + cr + 0.2, pool);
  const top = dh + 0.2;
  const bottom = -(p.spill + 0.1);
  const W = (right - left) / 2;
  const H = (top - bottom) / 2;
  return { dw, dh, cr, cx, cy, W, H, mx: (right + left) / 2, my: (top + bottom) / 2 };
}

/** Both versions share one builder; `calm` is the reduced-motion one: the light does not flicker, the dust holds still. */
function make(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const { dw, dh, cr, cx, cy, W, H, mx, my } = layout(p);
  const k = Math.sqrt(fx.intensity);
  const u = 1 / W;
  const mode = (m: number) => ({
    mode: m, x0: -mx * u, y0: -my * u, dw: dw * u, dh: dh * u, gap: p.gap * u, len: p.spill * u, beam: p.beam, shlen: p.shadowLength * u,
    shtime: p.shadowTime, dial: p.dialSpeed, cx: cx * u, cy: cy * u, cr: cr * u, flick: calm ? 0 : p.flicker, life: 1,
  });
  const common = { size: [W, H] as [number, number], pos: [mx, my] as [number, number] };
  const fadeOut = { alpha: keys([0, 1], [0.6, 1], [1, 0]) };
  // The light goes out: the pool draws back to the door and the strip thins away.
  const out = { alpha: keys([0, 1], [0.85, 1], [1, 0]), p: { life: keys([0, 1], [0.8, 0]) } };

  fx.shape(doorLight, { ...common, name: 'door', color: 'secondary', color2: 'accent', glow: 0, p: mode(0), close: fadeOut });
  fx.shape(doorLight, { ...common, name: 'clock', color: 'accent', color2: 'core', glow: 0.2, p: mode(2), close: fadeOut });
  fx.shape(doorLight, { ...common, name: 'light', color: 'primary', color2: 'core', glow: 0.8, p: mode(1), close: out });
  fx.shape(doorLight, { ...common, name: 'shadow', color: 'secondary', glow: 0, p: mode(3), close: out });

  // ---- Dust hanging in the light.
  fx.sprites({
    name: 'dust', sprite: 'mote', rate: p.dust * (calm ? 0.5 : 1) * k, life: [1, 1.5], from: { shape: 'box', w: dw * 1.8, h: p.spill * 0.8, at: [0, -p.spill * 0.45] },
    speed: calm ? 0 : [0.05, 0.25], dir: Math.PI / 2, spread: 3, size: [0.025, 0.05], sizeOver: bump(0.5), alphaOver: bump(0.5),
    color: ['core', 'primary'], glow: 0.9, close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.sound('charge', { loop: true, volume: 0.18, pitch: 0.6 });
  fx.sound('pop', { when: 'stop', volume: 0.4, pitch: 0.5 });
}

export default defineEffect({
  id: 'ambient.thriller',
  title: 'Dial under the door',
  category: 'ambient',
  use: 'Someone waits behind a shut door while a clock ticks: play it centred on the foot of the door and stop it when the light goes out.',
  find: {
    en: ['light under the door', 'door gap light', 'ticking clock', 'wall clock', 'suspense', 'thriller', 'hinge shadow', 'countdown'],
    zh: ['门缝光', '门底灯光', '挂钟', '悬疑', '倒计时', '滴答'],
  },
  events: ['level.start'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.8,
  attack: 0.4,
  extent: 2.5,
  center: [0.47, 0.55],
  // The widest door, the biggest clock, the tallest door and the longest pool.
  extentMax: 3.7,
  params: {
    dialSpeed: { default: 1, min: 0.5, max: 4, about: 'Ticks of the clock hand each second: 0.5 a slow wall clock, 4 a racing one.' },
    gap: { default: 0.08, min: 0.03, max: 0.2, about: 'Thickness of the bright strip under the door, in units.' },
    spill: { default: 1.6, min: 0.8, max: 2.2, about: 'How far the light reaches across the floor, in units.' },
    beam: { default: 0.4, min: 0.1, max: 0.8, about: 'How fast the pool of light widens as it spreads from the door.' },
    shadowLength: { default: 1.2, min: 0.3, max: 2, about: 'How far the hinge shadow stretches across the lit floor at the end, in units; it cannot pass the edge of the light.' },
    shadowTime: { default: 6, min: 2, max: 12, about: 'Seconds the shadow takes to stretch to its full length.' },
    flicker: { default: 0.3, min: 0, max: 1, about: 'How much the light under the door gutters; 0 holds it steady.' },
    doorWidth: { default: 1.6, min: 1, max: 2.4, about: 'Width of the door in units.' },
    doorHeight: { default: 2.6, min: 2, max: 3.4, about: 'Height of the door in units.' },
    clockSize: { default: 0.55, min: 0.35, max: 0.9, about: 'Radius of the wall clock in units.' },
    dust: { default: 6, min: 0, max: 20, about: 'Specks of dust hanging in the light each second; 0 for none.' },
  },
  variants: {
    noir: {
      about: 'Cold white light and a slow, long shadow, for a late-night stakeout.',
      colors: ['#cfd8e8', '#2a3550', '#9fb4d8', '#ffffff'], params: { shadowLength: 1.8, shadowTime: 10, flicker: 0.1 },
    },
    countdown: {
      about: 'A racing clock under a harsh red light, for a ticking-bomb scene.',
      colors: ['#ff3a2a', '#5a0f14', '#ff8a5a', '#fff0e0'], params: { dialSpeed: 4, flicker: 0.8, shadowTime: 3 },
    },
    cozy: {
      about: 'A warm, steady lamp glow and a calm clock, for a cosy mystery.',
      colors: ['#ffc46b', '#6b3a1f', '#ffe3a8', '#fff6dc'], params: { dialSpeed: 0.5, flicker: 0, gap: 0.12, dust: 12 },
    },
    hairline: {
      about: 'Only a hairline of light and a tall narrow door, with no dust, for held breath.',
      params: { gap: 0.03, spill: 0.9, doorWidth: 1.2, doorHeight: 3, dust: 0 },
    },
    grand: {
      about: 'A wide double-width door with a big clock and a long pool of light.',
      params: { doorWidth: 2.4, clockSize: 0.85, spill: 2.1, beam: 0.7 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
