import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { fernField, sauropod } from '../../shapes/ambient-prehistoric.ts';

type Param = 'spacing' | 'stride' | 'spring' | 'bow' | 'height' | 'giant' | 'leaf' | 'spores';

/** One walking cycle, in seconds. 3 s is a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const D = 3;
const UP = Math.PI / 2;
/** Half the width of the strip of ferns, in units. */
const A = 3.2;
/** Seconds the ending takes after stop(). */
const RELEASE = 0.7;
/** The share of the walking cycle a planted foot spends on the ground (the sauropod shape's own). */
const PLANTED = 0.6;

/**
 * The fern wake. A giant stands in the middle, walking in place, and the ferns slide back under it: each frond bows
 * away from the giant as it comes near, is held down under its legs, and swings back up behind it in a slow, fading
 * ripple. `calm` is the reduced-motion version: the giant stands still and the ferns hold the bowed shape of the wake,
 * swaying slightly.
 */
function wake(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const g = fx.p.giant;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const spacing = fx.p.spacing;
  // The ground slides back a whole number of frond spacings each cycle, so every cycle joins the next. The planted
  // foot slides back with it: the stride is a share of that distance.
  const cells = Math.max(5, Math.round(fx.p.stride / PLANTED / spacing));
  const shift = calm ? 0 : cells * spacing;
  const stride = calm ? 0 : PLANTED * cells * spacing;

  // ---- the ferns: bowing away ahead of the giant, rising back behind it
  const top = 1.4 * fx.p.height + 0.1;
  const hf = (top + 0.2) / 2;
  fx.shape(fernField, {
    name: 'ferns', pos: [0, hf - 0.2], size: [A, hf], color: 'primary', color2: 'accent', color3: 'secondary',
    p: {
      hx: A, hy: hf, gy: 0.2 - hf, spacing, shift, n: cells, bow: fx.p.bow, reach: 2.4, decay: 0.9 * fx.p.spring, freq: 1.6 + 0.8 * fx.p.spring,
      height: fx.p.height, leaf: fx.p.leaf, sway: calm ? 0.1 : 0.06,
    },
    close: { size: keys([0, 1], [0.7, 0]) },
  });

  // ---- the giant, walking in place over them
  const hg = (3.9 * g + 0.2) / 2;
  fx.shape(sauropod, {
    name: 'giant', pos: [0, hg - 0.2], size: [3.2 * g, hg], color: 'secondary', color2: 'core', color3: 'accent',
    p: { hx: 3.2 * g, hy: hg, gy: 0.2 - hg, size: g, stride, lift: calm ? 0 : 0.45 },
    close: { size: keys([0, 1], [0.7, 0]) },
  });

  // ---- spores shaken loose from the fronds as they spring back, drifting up behind the giant
  if (fx.p.spores > 0) {
    fx.sprites({
      name: 'spores', sprite: 'mote', rate: fx.p.spores * n, life: [1.0, 1.5],
      from: { shape: 'box', w: 2.6, h: 0.5, at: [-1.6 * g - 0.4, 0.5] }, dir: UP, spread: 1.2, speed: [0.2, 0.7], gravity: -0.5, drag: 0.6,
      size: [0.04, 0.08], sizeOver: pix ? keys([0, 0.6], [0.2, 1], [0.8, 0.9], [1, 0]) : keys([0, 0.4], [0.2, 1], [0.8, 0.8], [1, 0.1]),
      alphaOver: pix || flat ? undefined : keys([0, 0], [0.2, 0.9], [0.7, 0.7], [1, 0]), wobble: { amp: 0.12, freq: 0.9 },
      color: ['core', 'accent', 'primary'], glow: 0.9, close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // ---- dust where a diagonal pair of feet comes down: front-near with hind-far, then the other two
  if (!calm) {
    const down = (name: string, at: number, hx: number): void => {
      fx.sprites({
        name, sprite: 'puff', at, count: 4 * n, emit: 0.06, life: [0.35, 0.55],
        from: { shape: 'box', w: 0.3, h: 0.1, at: [(hx + stride / 2) * g, 0.1] }, dir: UP, spread: 1.9, speed: [0.5, 1.4], drag: 2.2,
        size: [0.1, 0.17], sizeOver: keys([0, 0.5], [0.4, 1], [1, 0]), alphaOver: pix || flat ? undefined : keys([0, 0.5], [1, 0]),
        color: ['secondary', 'primary'], glow: 0.1, close: { size: keys([0, 1], [0.4, 0]) },
      });
    };
    down('dust', 0, 0.95);
    down('dust', 0, -1.3);
    down('dust', D / 2, 0.65);
    down('dust', D / 2, -1.0);
    fx.feel({ shake: 0.04 });
  }

  fx.sound('whoosh', { loop: true, volume: 0.25 });
}

export default defineEffect({
  id: 'ambient.prehistoric',
  title: 'Fern wake',
  category: 'ambient',
  kind: 'strips',
  objects: ['giant', 'ferns'],
  use: 'A giant creature wades through undergrowth, ferns or tall grass. Play it at the creature\'s feet while it walks, and stop it when it halts.',
  find: {
    en: ['fern wake', 'dinosaur walking', 'sauropod', 'giant wading through plants', 'foliage parting', 'plants bow aside', 'undergrowth', 'jungle giant', 'prehistoric', 'trampling grass'],
    zh: ['蕨类', '恐龙行走', '长颈巨兽', '拨开草丛', '史前', '植物让路'],
  },
  events: ['buff.speed', 'slide'],
  timing: 'sustained',
  duration: D,
  release: RELEASE,
  attack: 0.4,
  extent: 3.3,
  center: [0, 1.7],
  extentMax: 3.8,
  params: {
    spacing: { default: 0.65, min: 0.45, max: 1, about: 'Gap between fern fronds, in units: small is a dense thicket, large a sparse stand.' },
    stride: { default: 2, min: 1.2, max: 3, about: 'How far each foot slides before it lifts, in units: how long the giant\'s stride is and how fast the ferns slide past.' },
    spring: { default: 1, min: 0.6, max: 2, about: 'How briskly the fronds spring back up behind the giant: low is a long, slow ripple, high a quick snap.' },
    bow: { default: 1.1, min: 0.4, max: 1.6, about: 'How far each frond is pushed aside as the giant comes by.' },
    height: { default: 1.3, min: 0.7, max: 1.7, about: 'Height of the ferns, as a share of the usual height.' },
    giant: { default: 1, min: 0.7, max: 1.15, about: 'Size of the giant, as a share of the usual size.' },
    leaf: { default: 0.2, min: 0.1, max: 0.32, about: 'How broad the fronds\' leaflets are: low is thin fronds, high is lush ones.' },
    spores: { default: 12, min: 0, max: 30, about: 'Spores a second shaken loose from the ferns; 0 for none.' },
  },
  variants: {
    jungle: {
      about: 'A steamy jungle: lush, tall deep-green ferns and a quick snap back.',
      colors: ['#3fbf4a', '#1f7a38', '#c8f06a', '#f4ffd0'], params: { height: 1.7, leaf: 0.3, spring: 1.6, spacing: 0.5 },
    },
    autumn: {
      about: 'Dry autumn ferns in rust and gold, sparse and low, with plenty of loose spores.',
      colors: ['#c8661e', '#7a3a14', '#ffc44a', '#fff0c0'], params: { height: 0.9, spacing: 0.9, spores: 26, leaf: 0.14 },
    },
    ferns: {
      about: 'Only the ferns and the dust: the giant itself stays out of sight and its wake does the work.',
      parts: { giant: { off: true } }, params: { bow: 1.3, spring: 0.7 },
    },
    toxic: {
      about: 'A poisonous swamp: sickly green-yellow ferns, a pale giant and heavy drifting spores.',
      colors: { primary: '#8dff3a', secondary: '#5a7a1e', accent: '#e6ff5a', core: '#f6ffd9' }, params: { spores: 30, bow: 1.2, giant: 1.1 },
    },
    mini: {
      about: 'A small creature trotting through short ferns, with a quick, tight stride.',
      scale: 0.6, params: { stride: 1.4, giant: 0.8, height: 1, spacing: 0.5 },
    },
    sunlitFronds: {
      about: 'Tall, lush green fronds with bright sunlit golden tips swaying gently in a warm breeze.',
      colors: { primary: '#1f7a3d', secondary: '#124d26', accent: '#fff06e', core: '#fffbe0' },
      speed: 0.55, glow: 1.35,
      parts: { giant: { off: true }, dust: { off: true }, spores: { offset: [2.0, 0.8], alpha: 0.75 } },
      params: { height: 1.7, leaf: 0.23, spacing: 0.6, bow: 0.65, spring: 0.65, stride: 1.2, spores: 8 },
    },
    tallGrassWave: {
      about: 'Dense tall green grass stalks parting in a rolling wave with light drifting pollen and no creature.',
      colors: { primary: '#2d8a32', secondary: '#18521c', accent: '#9ed938', core: '#eaffb3' },
      parts: { giant: { off: true }, dust: { off: true } },
      params: { spacing: 0.45, stride: 2.5, spring: 0.65, bow: 1.55, height: 1.7, leaf: 0.1, spores: 4 },
    },
    marshReedWake: {
      about: 'Tall, straw-tipped marsh reeds part in a narrow wake and spring upright behind it.',
      colors: { primary: '#57863f', secondary: '#205e54', accent: '#c89b46', core: '#fff0c1' },
      parts: { giant: { off: true }, dust: { off: true } },
      params: { spacing: 0.46, stride: 1.9, spring: 0.9, bow: 1.38, height: 1.7, leaf: 0.11, spores: 0 },
    },
    windBentFronds: {
      about: 'Lush green palm and fern fronds bending deeply in a strong sweeping wind, with no creature.',
      colors: { primary: '#2a9d48', secondary: '#175c2a', accent: '#8fe665', core: '#e6ffd6' },
      speed: 1.25,
      parts: { giant: { off: true }, dust: { off: true } },
      params: { spacing: 0.55, stride: 2.6, spring: 0.75, bow: 1.55, height: 1.65, leaf: 0.28, spores: 6 },
    },
  },
  build(fx) {
    wake(fx, false);
  },
  reduced(fx) {
    wake(fx, true);
  },
});
