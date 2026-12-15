import { clamp01, defineEffect, ease, lerp } from '../../core/index.ts';
import type { Paint, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { flame } from '../../shapes/light-flame.ts';

/** Seconds the whole lighting lasts; the flames start to draw in over the last FADE of them. */
const DURATION = 2.6;
const FADE = 0.45;
/** When the first flame catches, in seconds. */
const LIGHT = 0.1;
/** How far the bowl hangs below the wick, in units at wick length 1. */
const BELLY = 0.3;

export default defineEffect({
  id: 'light.arctic-peoples',
  title: 'Soapstone lamp lighting',
  category: 'light',
  use: 'A stone oil lamp is lit: place it on the lamp\'s wick. Small flames catch along the moss, climb as it soaks up oil and the glow warms from amber to gold, then it settles and draws in. Good for a camp, a home or a rest point.',
  find: {
    en: ['oil lamp', 'lamp lighting', 'soapstone lamp', 'qulliq', 'wick', 'flame', 'campfire start', 'warm light', 'igloo', 'candle'],
    zh: ['油灯点燃', '石灯', '灯芯', '火苗', '温暖灯光', '极地', '点灯'],
  },
  events: ['checkpoint', 'level.start'],
  timing: 'once',
  duration: DURATION,
  extent: 1.7,
  center: [0, 0.3],
  // At the longest wick with the largest glow and the tallest flames.
  extentMax: 2.9,
  elemental: true,
  params: {
    wickLength: { default: 1.4, min: 0.7, max: 2.4, about: 'Length of the moss wick, and the bowl under it, in units.' },
    flameHeight: { default: 0.6, min: 0.25, max: 1, about: 'Height of the tallest flame in units once the wick has soaked up its oil.' },
    flames: { default: 6, min: 3, max: 9, about: 'How many small flames stand along the wick, rounded to a whole number.' },
    riseTime: { default: 1.1, min: 0.5, max: 1.7, about: 'Seconds the flames take to catch along the wick and climb to full height.' },
    flicker: { default: 0.5, min: 0, max: 1, about: 'How much the flames sway: 0 stands them still, 1 gutters like a lamp in a draught.' },
    glowWarmth: { default: 0.8, min: 0, max: 1, about: 'How far the glow warms from dim amber to steady gold: 0 stays amber, 1 ends a full gold.' },
    glowSize: { default: 1.2, min: 0.8, max: 1.8, about: 'Radius of the pale glow the lamp throws, as a multiple of a lamp-sized pool.' },
    embers: { default: 6, min: 0, max: 20, about: 'Tiny embers per second drifting up off the wick; 0 for none.' },
  },
  variants: {
    ember: {
      about: 'A low banked lamp: short amber flames and a dim, never-gold glow.',
      params: { flameHeight: 0.3, flames: 4, glowWarmth: 0, glowSize: 0.9, flicker: 0.25, embers: 2 },
    },
    blaze: {
      about: 'A roaring lamp: a long wick of tall flames, quick to catch, with a wide glow and plenty of embers.',
      params: { flameHeight: 1, flames: 9, wickLength: 2.2, riseTime: 0.6, flicker: 0.9, glowSize: 1.7, embers: 18 },
    },
    spirit: {
      about: 'A cold spirit light: blue-white flames that stand almost still over a pale, never-warm glow.',
      colors: ['#8fe3ff', '#3f7dff', '#e8f7ff', '#b7a6ff'], params: { flicker: 0.15, glowWarmth: 1, embers: 3 },
    },
    single: {
      about: 'A single travelling lantern: three flames on a short wick that catch at once.',
      params: { flames: 3, wickLength: 0.8, riseTime: 0.5, flameHeight: 0.7, glowSize: 1 },
    },
    dusk: {
      about: 'A slow dusk lighting: a long, patient catch with a deep amber glow that only just turns gold.',
      speed: 0.75, params: { riseTime: 1.7, glowWarmth: 0.35, flicker: 0.3 },
    },
  },
  source: 'arctic-peoples/wick-warm-up',
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const L = fx.p.wickLength;
    const n = Math.round(fx.p.flames);
    const rise = fx.p.riseTime;
    const soft = fx.look.edge > 0.2;
    const gs = fx.p.glowSize;
    const warmth = fx.p.glowWarmth;
    const end = DURATION - FADE;

    // Colours. In the theme's own colours the lamp burns in the warm roles (gold for the flame, ember red for its tip
    // and the amber of the glow); an element, or a recolour of the play or of a part, gives the effect's own roles.
    const own = fx.recoloured() || fx.look.element !== null;
    const warm = (part: string, mine: Role, theirs: Role): Role => (own || fx.recoloured(part, true) ? mine : theirs);
    const hotCore = (part: string): Role => (fx.recoloured(part, true) ? 'primary' : 'core');

    /** How much of the lamp is left at time t: all of it until FADE before the end, none at the end. */
    const left = (t: number): number => 1 - ease.in(clamp01((t - end) / (FADE - 0.05)));
    /** 0..1: how far the wick has climbed by time t after the first flame caught. */
    const climb = (t: number): number => ease.outCubic(clamp01((t - LIGHT) / rise));
    const flick = 0.03 + 0.15 * fx.p.flicker;
    const slope = 0.05 * fx.p.flicker;

    const x = (s: number): number => lerp(-L / 2, L / 2, s);

    // The bowl: a shallow crescent hung under the wick, in pale stone with a warm edge where the glow reaches it.
    const bowlPaint: Paint = own || fx.recoloured('bowl', true) ? ['secondary', 'accent', 'secondary'] : ['light', 'gold', 'light'];
    fx.ribbon({
      name: 'bowl', path: (s) => [x(s), -BELLY * L * 0.5 * Math.sin(Math.PI * s) ** 0.8], head: (u) => clamp01((u * DURATION) / 0.25),
      tail: (u) => clamp01((u * DURATION - (DURATION - 0.35)) / 0.3), width: 0.12 * k, taper: (s) => 0.5 + 0.5 * Math.sin(Math.PI * s),
      color: bowlPaint, glow: 0.4, segments: 24,
    });

    // The wick: a line of moss along the bowl's straight edge that lights from one end to the other as the flames
    // catch, going from ember red to hot as it soaks up oil.
    const wickPaint: Paint = own || fx.recoloured('wick', true) ? ['secondary', 'primary', hotCore('wick')] : ['bad', 'gold', 'core'];
    fx.ribbon({
      name: 'wick', path: (s) => [x(s), 0], head: (u) => clamp01((u * DURATION - LIGHT) / (0.35 * rise + 0.05)),
      tail: (u) => clamp01((u * DURATION - (DURATION - 0.35)) / 0.3), width: (u) => (0.05 + 0.05 * climb(u * DURATION)) * k, taper: () => 1,
      color: wickPaint, glow: 0.9, segments: 16,
    });

    // The flames: one small flame per stop along the wick, each catching a little after the one before and climbing
    // as the wick soaks up oil: the middle ones stand tallest and each is a touch different in height.
    for (let i = 0; i < n; i += 1) {
      const s = n === 1 ? 0.5 : i / (n - 1);
      const at = LIGHT + (n === 1 ? 0 : s * 0.35 * rise);
      const tall = (0.72 + 0.28 * Math.sin(Math.PI * (0.1 + 0.8 * s))) * fx.rand.range(0.88, 1.08);
      const half = fx.p.flameHeight * 0.62 * tall * k;
      const height = (u: number): number => {
        const t = at + u * (DURATION - at);
        return half * (0.2 + 0.8 * ease.outCubic(clamp01((t - at) / (rise * 0.75)))) * left(t);
      };
      fx.shape(flame, {
        name: 'flame', at, dur: DURATION - at, pos: (u) => [x(s), 0.02 + 0.8 * height(u)], size: [(u) => height(u) * 0.62, height],
        color: warm('flame', 'primary', 'gold'), color2: hotCore('flame'), color3: warm('flame', 'secondary', 'bad'), glow: 0.9,
        p: { width: 0.5, sway: flick, lean: slope + 0.02 * (s - 0.5), core: 0.6, bloom: 0.6 },
      });
    }

    // The glow: amber first, then gold coming up over it as the lamp warms. Flat themes cannot show a soft pool, so
    // they draw a thin halo ring that swells with the light instead.
    const pool = (u: number): number => u * DURATION;
    const centre: readonly [number, number] = [0, 0.1 + 0.25 * fx.p.flameHeight];
    if (soft) {
      fx.shape(glow, {
        name: 'glow', pos: centre, size: [1.35 * gs, 0.9 * gs], color: warm('glow', 'secondary', 'bad'), color2: warm('glow', 'accent', 'gold'), glow: 1,
        alpha: (u) => (0.2 + 0.4 * climb(pool(u))) * left(pool(u)), p: { power: 1.7 },
      });
      fx.shape(glow, {
        name: 'glow', pos: centre, size: [1.1 * gs, 0.75 * gs], color: warm('glow', 'primary', 'gold'), color2: hotCore('glow'), glow: 1,
        alpha: (u) => 0.65 * warmth * ease.smooth(clamp01((pool(u) - LIGHT) / (rise * 1.3))) * left(pool(u)), p: { power: 1.9 },
      });
    } else {
      fx.shape(ring, {
        name: 'glow', pos: centre, size: (u) => 1 * gs * (0.75 + 0.25 * climb(pool(u))) * left(pool(u)), color: warm('glow', 'accent', 'gold'),
        color2: warm('glow', 'secondary', 'bad'), p: { radius: 0.8, width: 0.035 + 0.03 * warmth },
      });
    }
    fx.light({
      name: 'glow', at: LIGHT, dur: DURATION - LIGHT, pos: centre, color: warm('glow', 'primary', 'gold'),
      intensity: (u) => (0.3 + 0.9 * (0.3 + 0.7 * warmth) * climb(LIGHT + u * (DURATION - LIGHT))) * left(LIGHT + u * (DURATION - LIGHT)), radius: 2.2 * gs,
    });

    // Embers drifting up off the lit wick, rising slowly and shrinking away before the lamp draws in.
    if (fx.p.embers > 0) {
      fx.sprites({
        name: 'embers', sprite: 'mote', at: LIGHT + 0.3 * rise, dur: end - LIGHT - 0.3 * rise - 0.2, rate: fx.p.embers * fx.intensity, life: [0.5, 0.9],
        from: { shape: 'line', from: [x(0.1), 0.15], to: [x(0.9), 0.15] }, dir: Math.PI / 2, spread: 0.6, speed: [0.1, 0.4], gravity: -1,
        size: [0.035, 0.065], sizeOver: (u) => 1 - ease.in(u), color: [warm('embers', 'primary', 'gold'), hotCore('embers'), warm('embers', 'accent', 'bad')], glow: 0.9,
      });
    }

    fx.sound('pop', { at: LIGHT, volume: 0.35, pitch: 1.6 });
    fx.sound('rise', { at: LIGHT, volume: 0.3, pitch: 0.8 });
  },
});
