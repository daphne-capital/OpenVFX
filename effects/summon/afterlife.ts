import { bump, clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { sleeperShell } from '../../shapes/summon-sleeper.ts';

type Param = 'amount' | 'riseSpeed' | 'warmthFade' | 'shellOpacity' | 'hold' | 'column' | 'moteSize' | 'sway';

const UP = Math.PI / 2;
const DURATION = 4.8;
/** Where the shoulders are, in units from the figure's centre, at the shell's default size. */
const SHOULDER = -0.42 * 1.5;

function lift(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const hold = fx.p.hold;
  const drain = 1.5 / fx.p.warmthFade;
  const speed = fx.p.riseSpeed * (calm ? 0.6 : 1);
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const W = fx.p.column;
  const S = fx.p.moteSize;
  const shell = fx.p.shellOpacity;
  // How far the warmth has left the body, 0 lit all through to 1 an empty shell.
  const left = (u: number): number => clamp01((u * DURATION - hold) / drain);

  // The sleeper: an outline that fades in, holds its warm fill, then is left as an empty shell that goes out last.
  fx.shape(sleeperShell, {
    name: 'shell', dur: DURATION, size: 1.5, color: 'primary', color2: 'accent', glow: 0.7,
    alpha: keys([0, 0], [0.06, shell], [(hold + drain) / DURATION, shell], [0.93, shell * 0.55], [1, 0]),
    p: { width: soft ? 0.05 : 0.05 * fx.look.chunk + (pix ? 0.03 : 0), fill: soft ? 0.55 : 0, lift: left },
  });

  // In flat themes there is no see-through fill, so the warmth is a solid disc over the shoulders that shrinks as the
  // glow loosens and leaves.
  if (!soft) {
    fx.shape(disc, {
      name: 'warmth', dur: hold + drain, pos: [SHOULDER, 0], size: (u) => 0.5 * (1 - ease.in(clamp01(u * (hold + drain) / (hold + drain * 0.8)))) * (u > 0.05 ? 1 : u * 20),
      color: 'secondary', color2: 'core', glow: 0, p: { radius: 0.85 },
    });
  }

  // The warmth in the body, soft: a glow over the shoulders that breathes and then loosens.
  if (soft) {
    fx.shape(glow, {
      name: 'warmth', at: 0.05, dur: hold + drain, pos: [SHOULDER + 0.2, 0], size: [1.4, 0.8], color: 'secondary', color2: 'core', glow: 1,
      alpha: (u) => 0.5 * bump(0.6)(u) * (0.85 + 0.15 * Math.sin(u * 14)), p: { power: 1.5 },
    });
  }

  // The lift: bright motes loosen from the shoulders and climb the column. They live for different lengths, so fewer
  // reach the top: the column thins as it climbs. Buoyant (a negative gravity) so a game's `gravity` can hold them.
  const rise = fx.p.amount * n;
  fx.sprites({
    name: 'motes', sprite: 'mote', at: hold, count: rise, emit: drain, life: [0.9, 2.3],
    from: { shape: 'box', w: 0.7 * W, h: 0.25, at: [SHOULDER, 0.05] }, dir: UP, spread: 0.25, speed: [1.4 * speed, 2.2 * speed],
    gravity: -0.8 * speed, drag: 0.25, size: [0.09 * S, 0.17 * S], sizeOver: keys([0, 0.4], [0.12, 1], [0.7, 0.6], [1, 0]),
    alphaOver: pix ? undefined : fade(0.1, 0.5), wobble: { amp: fx.p.sway, freq: 1.1 },
    color: ['primary', 'secondary', 'accent', 'core'], glow: 1,
  });

  // Larger, slower embers of the same warmth that hang a little behind the first motes.
  fx.sprites({
    name: 'embers', sprite: 'mote', at: hold + 0.15, count: 0.4 * rise, emit: drain, life: [1.4, 2.8],
    from: { shape: 'box', w: 0.5 * W, h: 0.2, at: [SHOULDER, 0] }, dir: UP, spread: 0.35, speed: [0.9 * speed, 1.5 * speed],
    gravity: -0.5 * speed, drag: 0.3, size: [0.14 * S, 0.22 * S], sizeOver: keys([0, 0.5], [0.2, 1], [0.8, 0.5], [1, 0]),
    alphaOver: pix ? undefined : fade(0.15, 0.5), wobble: { amp: fx.p.sway * 1.3, freq: 0.8 },
    color: ['secondary', 'secondary', 'accent', 'core'], glow: 0.8,
  });

  // The column of light the motes climb in, rising with them, thinning as it climbs.
  if (soft) {
    fx.shape(glow, {
      name: 'column', at: hold, dur: 3, pos: (u) => [SHOULDER, 1.2 + 3 * speed * ease.outCubic(u) * 0.6],
      size: [0.45 * W + 0.15, (u) => 1.2 + 1.4 * speed * u], color: 'primary', color2: 'accent', glow: 1,
      alpha: keys([0, 0], [0.2, 0.4], [1, 0]), p: { power: 1.8 },
    });
  }

  fx.light({
    name: 'light', at: hold * 0.5, dur: 3.2, pos: [SHOULDER, 1], color: 'primary', radius: 3.5 + W,
    intensity: keys([0, 0], [0.25, 0.7], [1, 0]),
  });
  fx.sound('rise', { at: hold, volume: 0.5 });
  fx.sound('sparkle', { at: hold + 0.4, volume: 0.3 });
}

export default defineEffect({
  id: 'summon.afterlife',
  title: 'Soul lifting off',
  category: 'summon',
  use: 'A sleeper or a fallen character passes on: their warmth loosens from the body and climbs away as bright motes. Play it on the body.',
  find: {
    en: ['soul', 'spirit leaving', 'afterlife', 'ghost rising', 'death', 'ascend', 'passing on', 'warmth lifting', 'gentle death'],
    zh: ['灵魂', '升天', '往生', '亡魂', '安息', '灵魂出窍'],
  },
  events: ['player.death', 'death.enemy'],
  source: 'afterlife/warmth-lifting-off',
  timing: 'once',
  duration: DURATION,
  extent: 3.8,
  // At riseSpeed 1.5 the motes and the column climb to about 6.7 units.
  extentMax: 6.8,
  center: [0, 1.9],
  params: {
    amount: { default: 48, min: 12, max: 90, about: 'How many bright motes lift off the body.' },
    riseSpeed: { default: 1, min: 0.5, max: 1.5, about: 'How fast the motes climb, and so how high they get before they thin out.' },
    warmthFade: { default: 1, min: 0.5, max: 2.5, about: 'How fast the warmth drains from the body; low lingers, high lets go at once.' },
    shellOpacity: { default: 0.8, min: 0.3, max: 1, about: 'Brightness of the sleeper\'s outline, which stays as an empty shell once the warmth has gone.' },
    hold: { default: 0.5, min: 0.1, max: 1, about: 'Seconds the body holds its glow before it loosens.' },
    column: { default: 1, min: 0.4, max: 2, about: 'Width of the column the warmth lifts in, as a share of the usual width.' },
    moteSize: { default: 1, min: 0.6, max: 2, about: 'Size of the motes, as a share of the usual size.' },
    sway: { default: 0.14, min: 0, max: 0.4, about: 'How far the motes sway sideways as they climb; 0 for straight up.' },
  },
  variants: {
    dawn: {
      about: 'A golden dawn: warm gold motes lifting slowly from a calm, bright shell.',
      colors: ['#ffc93c', '#ffa726', '#fff1b0', '#ffffff'], params: { riseSpeed: 0.7, warmthFade: 0.6, shellOpacity: 1 },
    },
    ghost: {
      about: 'A pale blue ghost: the warmth escapes fast in a thin column of cold motes with a faint shell.',
      colors: ['#9ad7ff', '#5aa8ff', '#e6f7ff', '#ffffff'], params: { riseSpeed: 1.4, warmthFade: 2, shellOpacity: 0.4, amount: 24 },
    },
    swarm: {
      about: 'A swarm of tiny motes: a wide, restless cloud of small lights that sways as it climbs.',
      colors: ['#ff9de2', '#c07bff', '#fff0fb', '#7bd8ff'], params: { amount: 80, moteSize: 0.6, column: 1.8, sway: 0.35 },
    },
    ember: {
      about: 'Slow embers: a few large red-orange sparks drifting up out of the dying warmth.',
      colors: ['#ff5a1a', '#ffa347', '#ffe0b0', '#d92a0c'], params: { amount: 14, moteSize: 1.8, riseSpeed: 0.6, sway: 0.05 },
    },
  },
  build(fx) {
    lift(fx, false);
  },
  reduced(fx) {
    lift(fx, true);
  },
});
