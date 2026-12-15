import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { burst, glow, ring, screenTint } from '../../shapes/basic.ts';

type Param = 'strike' | 'decay' | 'dust' | 'raise' | 'gavel' | 'block' | 'chips' | 'pulse';

/** Seconds the whole gavel fall lasts. */
const D = 1.5;
/** The head meets the block here. */
const HIT = 0.26;
/** The gavel and block shrink away over the last stretch. */
const LEAVE = 0.34;

/**
 * A wooden gavel falls on a sounding block: the head swings down in an arc, lands, springs back a little and rests,
 * while dust lifts from the grain, a ring runs out along the ground, a few splinters fly and the room's light pulses
 * once. Origin: the top of the block, where the head lands. The gavel comes from the right.
 */
export default defineEffect({
  id: 'ambient.courtroom',
  title: 'Gavel strike',
  category: 'ambient',
  use: 'A gavel falls on its block: a verdict, a call to order, a decisive reveal. Play it on the block top, with the gavel arriving from the right.',
  find: {
    en: ['gavel', 'gavel strike', 'court', 'judge', 'verdict', 'order in the court', 'sounding block', 'detective reveal', 'objection'],
    zh: ['法槌', '法庭', '落槌', '宣判', '审判', '肃静'],
  },
  events: ['ui.confirm', 'victory', 'reward.big'],
  timing: 'once',
  duration: D,
  extent: 2.2,
  extentMax: 3.6,
  center: [0.4, 0.8],
  source: 'courtroom/single-strike',
  params: {
    strike: { default: 1, min: 0.5, max: 2, about: 'How hard the gavel lands: the size of the ring, the speed of the dust, the light and the shake.' },
    decay: { default: 1, min: 0.5, max: 2, about: 'How long the ring of dust takes to die away: 0.5 snaps shut, 2 lingers.' },
    dust: { default: 16, min: 0, max: 40, about: 'Puffs of dust lifted from the grain of the block; 0 for none.' },
    raise: { default: 1, min: 0.6, max: 1.6, about: 'How high the gavel is lifted before it falls, in radians of swing.' },
    gavel: { default: 1, min: 0.7, max: 1.5, about: 'Size of the gavel: its handle and its head.' },
    block: { default: 1.2, min: 0.8, max: 2, about: 'Width of the sounding block, in units.' },
    chips: { default: 5, min: 0, max: 12, about: 'Splinters of wood thrown off by the blow; 0 for none.' },
    pulse: { default: 1, min: 0, max: 1.5, about: 'How strongly the pale light of the room pulses on the blow; 0 for none.' },
  },
  variants: {
    thunder: {
      about: 'A judge losing patience: a huge swing, a hard blow, a long ring of dust and plenty of splinters.',
      params: { strike: 2, raise: 1.5, gavel: 1.4, decay: 1.8, dust: 34, chips: 11 }, shake: 1.5,
    },
    tap: {
      about: 'A polite tap: a small gavel with a short swing, a faint ring and hardly any dust.',
      scale: 0.7, params: { strike: 0.6, raise: 0.7, decay: 0.6, dust: 4, chips: 0, pulse: 0.3 },
    },
    noir: {
      about: 'A detective reveal: a cold blue-white room under a hard pulse of light, with no splinters.',
      colors: ['#7aa8ff', '#27407a', '#e8f1ff'], params: { pulse: 1.5, dust: 10, chips: 0, decay: 1.4 },
    },
    gold: {
      about: 'A ceremonial blow: a gilded gavel and block with a rich ring and warm dust.',
      colors: ['#ffc83a', '#a8641a', '#fff0b0'], params: { gavel: 1.2, block: 1.6, decay: 1.5, chips: 8 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const k = Math.sqrt(n);
    const S = fx.p.strike;
    const chunk = fx.look.chunk;
    const G = fx.p.gavel;
    const bw = fx.p.block;
    const raise = fx.p.raise;
    const ringLife = 0.3 + 0.3 * fx.p.decay;

    // The gavel turns about its grip on the right: at the blow the handle lies level and the head stands on the block.
    const hh = 0.3 * G; // half the length of the head
    const pivot: [number, number] = [0.15 + 1.45 * G, hh];
    const L = 1.45 * G;
    // The angle of the handle from the grip to the head: pi points left. Up is smaller.
    const angle = (t: number): number => {
      const swing = t < HIT ? 1 - ease.in(t / HIT) : 0.14 * Math.sin(Math.PI * clamp01((t - HIT) / 0.22)) * (1 - clamp01((t - HIT) / 0.35));
      return Math.PI - raise * swing;
    };
    const end = (t: number): [number, number] => [pivot[0] + L * Math.cos(angle(t)), pivot[1] + L * Math.sin(angle(t))];
    // Everything that stands shrinks away at the end, solid (a fade is a ghost in the flat themes).
    const leave = (t: number): number => 1 - ease.smooth(clamp01((t - (D - LEAVE)) / (LEAVE - 0.04)));
    // Gone for good once shrunk to nothing, so the last frames hold no ribbon at all.
    const live = (u: number): number => (leave(u * D) < 0.04 ? 0 : 1);
    const hand = (name: string, path: (s: number, u: number) => [number, number], w: (u: number) => number, colour: readonly ('secondary' | 'primary' | 'accent' | 'core')[]): void => {
      fx.ribbon({ name, path, width: w, taper: () => 1, color: colour, alpha: live, glow: 0.4, segments: 6 });
    };

    // The block the gavel lands on: it squashes a little on the blow.
    fx.ribbon({
      name: 'block', path: (s) => [-bw / 2 + s * bw, -0.14],
      width: (u) => 0.28 * chunk ** 0.5 * leave(u * D) * (1 - 0.18 * Math.max(0, 1 - Math.abs(u * D - HIT - 0.04) / 0.1)),
      taper: () => 1, color: ['secondary', 'accent', 'secondary'], alpha: live, glow: 0.3, segments: 6,
    });

    // The gavel: a thin handle and a thick head across its end.
    hand('gavel', (s, u) => { const e = end(u * D); return [pivot[0] + (e[0] - pivot[0]) * s, pivot[1] + (e[1] - pivot[1]) * s]; },
      (u) => 0.15 * G * chunk ** 0.5 * leave(u * D), ['secondary', 'secondary', 'accent']);
    hand('gavel', (s, u) => {
      const t = u * D;
      const e = end(t);
      const a = angle(t);
      const nx = -Math.sin(a);
      const ny = Math.cos(a);
      return [e[0] + nx * hh * (2 * s - 1), e[1] + ny * hh * (2 * s - 1)];
    }, (u) => 0.34 * G * chunk ** 0.4 * leave(u * D), ['primary', 'accent', 'primary']);

    // The swoosh the head leaves as it falls.
    fx.ribbon({
      name: 'swoosh', dur: HIT + 0.04,
      path: (s, u) => {
        const t = Math.max(0, s * u * (HIT + 0.04));
        const e = end(Math.min(t, HIT));
        return [e[0], e[1]];
      },
      head: 1, tail: (u) => Math.max(0, u * 1.15 - 0.45), width: (u) => 0.3 * G * k * (1 - 0.7 * u), taper: (s) => s,
      color: ['core', 'primary'], alpha: fall(0.5), glow: 0.9, segments: 14,
    });

    // The blow: a hot star on the block as the head lands, and a ring running out along the ground.
    fx.shape(burst, {
      name: 'flash', at: HIT, dur: 0.12, pos: [0.1, 0.05], size: ramp(0.5, 1.1, ease.outExpo), rot: fx.rand.angle(),
      color: 'primary', color2: 'core', alpha: fall(0.4), glow: 0.9, p: { spikes: 8, sharp: 2.2, inner: ramp(0.35, 0.15), jitter: 0.6 },
    });
    fx.shape(ring, {
      name: 'ring', space: 'ground', at: HIT, dur: ringLife, size: 1.15 * S * k, color: 'accent', color2: 'core', alpha: fall(0.2, ease.out), glow: 0.8,
      p: { radius: ramp(0.15, 0.95, ease.outCubic), width: ramp(0.16, 0.02, ease.out) },
    });

    // Dust lifted from the grain, falling slowly back; splinters flung out and down.
    const settle = 0.7 + 0.3 * fx.p.decay;
    fx.sprites({
      name: 'dust', sprite: 'puff', at: HIT, count: fx.p.dust * n, emit: 0.06, life: [0.5 * settle, 0.8 * settle],
      from: { shape: 'line', from: [-bw / 2, 0.02], to: [bw / 2, 0.02] }, dir: Math.PI / 2, spread: 2.4, speed: [0.6 * S, 2 * S], drag: 2.2, gravity: 1.5,
      size: [0.1, 0.2], sizeOver: keys([0, 0.5], [0.25, 1], [1, 0.4]), color: ['secondary', 'accent', 'primary'], glow: 0.4,
      alphaOver: fx.look.solid > 0 ? undefined : (u) => 0.7 * (1 - u) ** 1.5,
    });
    fx.sprites({
      name: 'chips', sprite: 'shard', at: HIT, count: fx.p.chips * n, emit: 0.02, life: [0.3, 0.55],
      from: { shape: 'line', from: [-bw / 2, 0.05], to: [bw / 2, 0.05] }, dir: Math.PI / 2, spread: 2, speed: [2 * S, 4.5 * S], drag: 1, gravity: 12,
      size: [0.05, 0.09], sizeOver: fall(0.5), spin: [-8, 8], color: ['accent', 'secondary', 'core'], glow: 0.3,
    });

    // The room's pale light: one brief pulse, and a glow where the head lands. Over a light backdrop the near-white
    // pulse would only darken the picture, so it is left out there.
    if (fx.look.backdrop !== 'light') {
      fx.post(screenTint, { name: 'pulse', at: HIT, dur: 0.25, flash: true, color: 'core', alpha: keys([0, 0.18 * fx.p.pulse], [0.35, 0.1 * fx.p.pulse], [1, 0]) });
    }
    fx.light({ name: 'light', at: HIT - 0.02, dur: 0.7, pos: [0, 1], color: 'primary', radius: 5, intensity: keys([0, 0], [0.12, 2 * S * fx.p.pulse], [1, 0]) });
    if (fx.look.edge > 0.2) {
      fx.shape(glow, {
        name: 'light', at: HIT, dur: 0.5, pos: [0.1, 0.3], size: 1.4 * S * k, color: 'secondary', color2: 'primary',
        alpha: (u) => 0.5 * fx.p.pulse * (1 - u) ** 2, p: { power: 1.6 },
      });
    }
    fx.feel({ at: HIT, shake: 0.18 * S, hitstop: 45 * S, zoom: 0.02 * S });
    fx.sound('whoosh', { pitch: 1.3, volume: 0.5 });
    fx.sound('heavy', { at: HIT, pitch: 1.1 });
  },
});
