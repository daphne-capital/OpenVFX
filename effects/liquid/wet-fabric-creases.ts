import { defineEffect } from '../../core/index.ts';
import { wetFabric } from '../../shapes/wet-fabric-creases.ts';

type Builder = Parameters<typeof defineEffect>[0]['build'];
const duration = 2.1;

function drape(fx: Parameters<Builder>[0], calm: boolean) {
  const { reach, folds, travelSpeed, amplitude, bow, sheen } = fx.p as Record<'reach' | 'folds' | 'travelSpeed' | 'amplitude' | 'bow' | 'sheen', number>;
  const k = Math.sqrt(fx.intensity);
  const smooth = (t: number) => {
    const a = Math.min(1, Math.max(0, t));
    return a*a*(3 - 2*a);
  };
  const size = (u: number) => reach * k * smooth(u / 0.14) * smooth((0.96 - u) / 0.22);
  const p = {
    folds, bow, sheen,
    // A sharp pull that loses speed as the soaked cloth settles.
    phase: (u: number) => (calm ? 0.11 : 1) * travelSpeed * 6.28 * (1 - (1-u)**1.65),
    lift: (u: number) => amplitude * (calm ? 0.55 : 1) * (1 - 0.64*smooth((u - 0.48)/0.42)),
  };
  fx.shape(wetFabric, {
    name: 'cloth', dur: duration, size, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    p: { ...p, pass: 0 },
  });
  fx.shape(wetFabric, {
    name: 'creases', dur: duration, size, color: 'secondary', color2: 'accent', color3: 'core', glow: 0,
    p: { ...p, pass: 1 },
  });
  fx.shape(wetFabric, {
    name: 'beads', dur: duration, size, color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
    p: { ...p, pass: 2 },
  });
  fx.sound('whoosh', { pitch: 0.72 });
}

export default defineEffect({
  id: 'liquid.wet-fabric-creases',
  title: 'Creases travelling along wet fabric',
  category: 'liquid',
  use: 'Centre on a soaked sheet as it is tugged, or hide the cloth to send wet folds across an existing garment.',
  find: {
    en: ['creases travel along wet fabric', 'wrinkles running across damp cloth', 'wet folds ripple', 'water beads on a billowing sheet', 'soaked sail pulled taut'],
    zh: ['湿布上移动的褶皱', '湿衣料起伏', '水珠随布面波动', '拉动湿床单'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration, extent: 1.65, extentMax: 2.15,
  kind: 'deform', objects: ['cloth'],
  params: {
    reach: { default: 1.65, min: 1.1, max: 2.15, about: 'Half size of the draped cloth and its moving wrinkles.' },
    folds: { default: 3.4, min: 1.8, max: 5, about: 'Number of creases packed along the cloth.' },
    travelSpeed: { default: 2.55, min: 1.1, max: 3.8, about: 'How many crests pass a stitch before the pull dies away.' },
    amplitude: { default: 0.105, min: 0.035, max: 0.16, about: 'How far each wave lifts the hem and the beads riding it.' },
    bow: { default: 0.19, min: 0.04, max: 0.37, about: 'How much each crease curves across the grain.' },
    sheen: { default: 0.68, min: 0.25, max: 1, about: 'Size of the clinging drops and breadth of the reflected streaks.' },
  },
  variants: {
    heavyCanvas: { about: 'A few deep slow bends pull at waterlogged canvas.', speed: 0.74, params: { folds: 1.95, travelSpeed: 1.4, amplitude: 0.15, sheen: 0.32 } },
    satin: { about: 'Fine bright ripples race along slick satin.', speed: 1.22, params: { folds: 4.8, bow: 0.09, amplitude: 0.055, sheen: 1 }, colors: ['#9c69ce', '#311e56', '#ffb3e2'] },
    sleeve: { about: 'A narrow strip of drenched sleeve twists under a tug.', stretch: [1, 0.56], params: { bow: 0.36, folds: 2.7, reach: 1.3 }, colors: ['#369ca6', '#123950', '#94efe2'] },
  },
  build(fx) { drape(fx, false); },
  reduced(fx) { drape(fx, true); },
});
