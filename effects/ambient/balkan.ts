import { bump, defineEffect, ease, fade, fall, keys, pulse } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { bellBelt } from '../../shapes/ambient-balkan.ts';

type Params = 'beltWeight' | 'strideRate' | 'bells' | 'swing' | 'ripple' | 'sag' | 'strap' | 'clinks' | 'glints' | 'tufts';

/** Two seconds, so the steps (whole numbers of them) land on whole drawings in the stepped themes. */
const PERIOD = 2;
// The quad's half-width and half-height in units. The belt sits 0.3 of the quad's half-height above the middle, so
// the quad is moved down by that much: the belt is at the effect's origin.
const W = 1.6;
const H = 1.25;
const BELT_UP = 0.3;

/** Both versions share one builder; `calm` is the reduced-motion one: the same belt, swaying slowly, nothing flying off. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const stride = calm ? 1 : Math.max(1, Math.round(fx.p.strideRate));
  const weight = fx.p.beltWeight;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const flat = fx.look.solid > 0;
  // A heavier belt carries bigger bells on longer straps, sags more and lags more between one bell and the next.
  const belt = {
    bells: Math.round(fx.p.bells), bell: 0.17 * weight, hang: fx.p.strap * (0.8 + 0.2 * weight), swing: calm ? fx.p.swing * 0.5 : fx.p.swing,
    ripple: fx.p.ripple * (0.7 + 0.3 * weight), stride, sag: fx.p.sag * (0.7 + 0.3 * weight),
  };
  const layer = { size: [W, H] as const, pos: [0, -BELT_UP * H] as const, color: 'primary' as Role, color2: 'secondary' as Role, color3: 'accent' as Role, glow: 0 };
  const shrink = { size: fall(0.15, ease.in) };

  // A soft pool of light round the bells, breathing with each step. Only soft themes have light to give.
  if (soft) {
    fx.shape(glow, {
      name: 'shine', size: [W * 0.95, H * 0.55], pos: [0, -0.35], color: 'primary', color2: 'core', glow: 1,
      alpha: (u: number): number => 0.14 + 0.1 * pulse(stride)(u), p: { power: 1.4 }, close: shrink,
    });
  }
  // The leather first, the bells over it.
  fx.shape(bellBelt, { ...layer, name: 'belt', close: shrink, p: { ...belt, part: 0 } });
  fx.shape(bellBelt, { ...layer, name: 'bells', close: shrink, p: { ...belt, part: 1 } });

  // Clinks: hot sparks off the brass lips at each step.
  const out = keys([0, 1], [0.35, 0]);
  fx.sprites({
    name: 'clinks', sprite: 'spark', rate: fx.p.clinks * stride * n * (calm ? 0.5 : 1), life: [0.2, 0.4],
    from: { shape: 'line', from: [-1.1, -0.75], to: [1.1, -0.75] }, dir: -Math.PI / 2, spread: 2.2, speed: [0.5, 1.4], drag: 3, gravity: 1.5,
    size: [0.03, 0.05], aspect: [2, 3], sizeOver: fall(0.3), color: ['core', 'primary'], glow: 1, close: { size: out },
  });
  // Glints crossing the brass.
  fx.sprites({
    name: 'glints', sprite: 'flare', rate: fx.p.glints * n, life: [0.3, 0.5], from: { shape: 'box', w: 2.4, h: 0.6, at: [0, -0.55] },
    speed: 0, size: [0.07, 0.13], sizeOver: bump(0.4), alphaOver: pix ? undefined : bump(0.4), spin: calm ? 0 : [-2, 2],
    color: ['core', 'accent'], glow: 1, close: { size: out },
  });
  // Tufts of fur shaken loose, drifting down along the body.
  fx.sprites({
    name: 'tufts', sprite: 'puff', rate: fx.p.tufts * stride * n * (calm ? 0.5 : 1), life: [0.7, 1],
    from: { shape: 'line', from: [-1.0, -0.1], to: [1.0, -0.1] }, dir: -Math.PI / 2, spread: 1.6, speed: [0.1, 0.5], drag: 1.2, gravity: 0.5,
    size: [0.06, 0.1], sizeOver: pix ? keys([0, 0.5], [0.3, 1], [1, 0]) : keys([0, 0.5], [0.4, 1], [1, 0.3]),
    alphaOver: pix || flat ? undefined : fade(0.15, 0.6), alpha: 0.8, wobble: { amp: 0.06, freq: 1.2 },
    color: ['accent', 'secondary'], close: { size: out },
  });

  fx.sound('sparkle', { loop: true, volume: 0.3 });
  if (!calm) fx.feel({ shake: 0.01 });
}

export default defineEffect({
  id: 'ambient.balkan',
  title: 'Bell belt',
  category: 'ambient',
  kind: 'jolt',
  objects: ['belt', 'bells'],
  use: 'A masked dancer or a festival walker wears a leather belt of heavy bells whose swing ripples along it with each step. Play it at the belt, on the hips, for as long as they walk.',
  find: {
    en: ['bell belt', 'bells', 'kukeri', 'heavy bells', 'ripple', 'swinging bells', 'folk dance bells', 'leather belt', 'cowbells', 'balkan festival'],
    zh: ['铃铛腰带', '铃铛', '库克里', '摇铃', '民俗舞蹈', '腰铃'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.5,
  attack: 0.25,
  extent: 1.5,
  center: [0, -0.4],
  params: {
    beltWeight: { default: 1, min: 0.6, max: 1.6, about: 'How heavy the belt is: larger bells on longer straps that sag and lag more, 0.6 for light little bells.' },
    strideRate: { default: 2, min: 1, max: 5, about: 'Steps taken every 2 s; each swings the bells once and sends a ripple down the belt. Rounded to a whole number.' },
    bells: { default: 5, min: 3, max: 8, about: 'Bells hanging from the belt. Rounded to a whole number.' },
    swing: { default: 0.4, min: 0.1, max: 0.9, about: 'How far each bell swings, in radians: 0.1 hangs almost still, 0.9 throws them wide.' },
    ripple: { default: 0.12, min: 0, max: 0.3, about: 'How much later each bell swings than the one before it, as a share of a step: 0 swings them together.' },
    sag: { default: 0.1, min: 0, max: 0.25, about: 'How deeply the belt curves down over the hips; 0 is a straight belt.' },
    strap: { default: 0.2, min: 0.06, max: 0.32, about: 'Length of the straps the bells hang on.' },
    clinks: { default: 4, min: 0, max: 12, about: 'Sparks thrown off the brass at each step; 0 for none.' },
    glints: { default: 5, min: 0, max: 12, about: 'Glints per second crossing the bells; 0 for none.' },
    tufts: { default: 2, min: 0, max: 8, about: 'Tufts of fur shaken loose at each step; 0 for none.' },
  },
  variants: {
    gold: {
      about: 'Bright gold bells on a dark red belt, a bold festival look with extra glints.',
      colors: ['#ffc933', '#8c1d1d', '#fff0a0', '#fffbe0'], params: { glints: 10, clinks: 7 },
    },
    cowbells: {
      about: 'Huge slow cowbells on long straps that lumber from side to side, for a herd or a heavy beast.',
      params: { beltWeight: 1.35, strideRate: 1, bells: 3, swing: 0.55, strap: 0.26, ripple: 0.2 }, pitch: 0.7, shake: 1.5,
    },
    jingle: {
      about: 'A fast belt of many tiny bells chattering on short straps, for a quick dance.',
      params: { beltWeight: 0.6, strideRate: 5, bells: 8, swing: 0.4, strap: 0.08, clinks: 10, tufts: 0 }, pitch: 1.3,
    },
    silver: {
      about: 'Cold silver bells on a pale belt, still and quiet, for a ghostly or winter procession.',
      colors: ['#cfe3ff', '#3c4f7a', '#8fb4ff', '#ffffff'], params: { swing: 0.25, strideRate: 1, tufts: 0, clinks: 2 },
      parts: { tufts: { off: true } }, speed: 0.8,
    },
    leatherGlints: {
      about: 'A dark leather harness strap crossed by slow fading brass metal glints, with the hanging bells removed.',
      colors: ['#d49b38', '#6b3a1e', '#f5c74c', '#fff6d1'],
      params: { beltWeight: 1.45, strideRate: 1, swing: 0.1, sag: 0.05, glints: 12, clinks: 0, tufts: 0 },
      parts: {
        bells: { off: true },
        clinks: { off: true },
        tufts: { off: true },
        shine: { opacity: 0.22, offset: [0, 0.28] },
        glints: {
          colors: ['#fffbe6', '#ffd24d'],
          offset: [0, 0.2],
          stretch: [0.92, 0.4],
          size: 2.2,
          density: 1.8,
          speed: 0.55,
          glow: 1.4,
        },
      },
      speed: 0.85,
      volume: 0.2,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
