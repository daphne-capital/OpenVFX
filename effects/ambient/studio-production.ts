import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import { capLight, deskPanel, faderCaps } from '../../shapes/ambient-faders.ts';

/** Seconds the whole play takes: the desk comes up dark, the faders walk up one by one, the desk goes. */
const DURATION = 3.6;
const BORN_TO = 0.12;
const WALK_FROM = 0.16;
const GONE_FROM = 0.87;
const GONE_TO = 0.975;

/** A share of the way from `a` to `b`, held at 0 before and at 1 after. */
const between = (a: number, b: number) => (u: number): number => clamp01((u - a) / (b - a));

export default defineEffect({
  id: 'ambient.studio-production',
  title: 'Fader walk',
  category: 'ambient',
  use: 'A mixing desk wakes up: a row of dark channel faders rises one by one, each cap lighting and its strip springing awake. Place it on a studio screen, a loading scene or a music game backdrop.',
  find: {
    en: ['mixing desk', 'faders', 'mixer', 'audio console', 'recording studio', 'channel strip', 'fader rise', 'music production', 'sound board', 'level meters'],
    zh: ['调音台', '推子', '录音棚', '混音', '音乐制作', '通道条', '音频控制台'],
  },
  events: ['level.start', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  extent: 2.1,
  extentMax: 3.6,
  params: {
    chans: { default: 8, min: 4, max: 12, about: 'How many channel strips the desk has. Rounded to a whole number.' },
    travel: { default: 0.8, min: 0.35, max: 1, about: 'How far up its slot each fader goes, as a share of the slot.' },
    spread: { default: 0.5, min: 0, max: 1, about: 'How much the faders differ in height: 0 puts them all level, 1 gives each its own.' },
    stagger: { default: 0.7, min: 0, max: 1, about: 'How much the faders go one after another: 0 all together, 1 a slow walk left to right.' },
    lift: { default: 1, min: 0.5, max: 2, about: 'How quickly the faders rise; at 0.5 the walk fills most of the play, at 2 it is over in a moment.' },
    glow: { default: 1, min: 0, max: 1.5, about: 'How brightly the caps and their strips light; 0 leaves the desk dark.' },
    sparks: { default: 16, min: 0, max: 40, about: 'Sparks of light thrown up as the faders rise; 0 for none.' },
    span: { default: 1.7, min: 1.1, max: 2.6, about: 'Half the width of the desk, in units.' },
    height: { default: 1.2, min: 0.8, max: 1.7, about: 'Half the height of the desk, in units.' },
  },
  variants: {
    studio: {
      about: 'A warm studio desk: amber caps and a brown panel.',
      colors: ['#e8a33d', '#3a2a22', '#ff7a2f', '#fff0c8'],
    },
    wide: {
      about: 'A long twelve-channel console whose faders walk slowly across it.',
      params: { chans: 12, span: 2.6, height: 1, stagger: 1, lift: 0.6 },
    },
    tight: {
      about: 'A four-channel stack, all faders level and slamming up together.',
      params: { chans: 4, span: 1.1, spread: 0, stagger: 0.1, travel: 1, lift: 1.6 },
    },
    dark: {
      about: 'A dim desk with the lights almost off and no sparks, for a quiet scene.',
      params: { glow: 0.3, sparks: 0 },
    },
    burst: {
      about: 'A hot desk: lit strips, a spray of sparks and every fader driven near the top.',
      params: { glow: 1.5, sparks: 40, travel: 1, spread: 0.2 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const chans = Math.round(fx.p.chans);
    const W = fx.p.span;
    const H = fx.p.height;
    const D = fx.duration;
    const size: [number, number] = [W / 0.94, H / 0.94];
    const walkTo = Math.min(WALK_FROM + 0.5 / fx.p.lift, GONE_FROM - 0.06);
    const born = (u: number): number => ease.outCubic(between(0, BORN_TO)(u));
    const gone = (u: number): number => ease.in(between(GONE_FROM, GONE_TO)(u));
    const rise = (u: number): number => ease.inOut(between(WALK_FROM, walkTo)(u)) ;
    const alpha = keys([0, 0], [0.01, 1], [0.985, 1], [1, 0]);
    const shared = { chans, rise, stagger: fx.p.stagger, travel: fx.p.travel, spread: fx.p.spread, glow: fx.p.glow, born, gone };

    fx.shape(deskPanel, { name: 'desk', size, color: 'secondary', color2: 'primary', color3: 'accent', alpha, glow: 0, p: shared });
    if (fx.look.edge > 0.2) {
      fx.shape(capLight, { name: 'light', size, color: 'accent', color2: 'core', alpha, glow: 1, p: shared });
    }
    fx.shape(faderCaps, { name: 'caps', size, color: 'primary', color2: 'core', color3: 'accent', alpha, glow: 0, p: shared });

    // Sparks thrown up off the caps as they ride.
    const t0 = WALK_FROM * D;
    const t1 = walkTo * D;
    fx.sprites({
      name: 'sparks', sprite: 'spark', count: fx.p.sparks * n, at: t0, emit: t1 - t0, life: [0.35, 0.7],
      from: { shape: 'box', w: 2 * W * 0.9, h: 0.7 * H, at: [0, -0.3 * H] }, dir: Math.PI / 2, spread: 0.5, speed: [0.8, 2], gravity: 1.5, drag: 0.6,
      size: [0.04, 0.08], aspect: [1.5, 3], sizeOver: keys([0, 0.4], [0.15, 1], [0.7, 0.8], [1, 0]), alphaOver: keys([0, 0], [0.1, 1], [0.7, 1], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 1,
    });

    fx.light({ name: 'light', at: t0, dur: t1 - t0 + 0.4, pos: [0, 0], color: 'accent', intensity: keys([0, 0], [0.3, 0.8], [0.8, 0.8], [1, 0]), radius: 1.5 + W });

    fx.sound('rise', { at: t0, volume: 0.4 });
    fx.sound('pop', { at: t0 + 0.55 * (t1 - t0), volume: 0.3, pitch: 1.2 });
    fx.sound('sparkle', { at: t1, volume: 0.35 });
  },
});
