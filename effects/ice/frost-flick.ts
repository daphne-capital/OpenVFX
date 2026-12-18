import { defineEffect, fall, keys, type Fx } from '../../core/index.ts';

type Parameter = 'count' | 'speed' | 'spread' | 'width' | 'grain' | 'glint' | 'stagger';

// A gentler impulse keeps the reduced flight short; broader facets keep it legible.
function flick(impulse: number, facet: number) {
  return function build(fx: Fx<Parameter>) {
    const { count, speed, spread, width, grain, glint, stagger } = fx.p as Record<Parameter, number>;
    const up = Math.PI / 2 + fx.rand.range(-0.12, 0.12);
    const from = { shape: 'box' as const, w: width * 2, h: grain * 0.6 };
    const lift = speed * impulse;
    const pull = lift * 1.85;
    const chip = grain * facet * (1 - 0.23 * fx.look.solid);

    // The first chips stay close to the scrape while the sharper needles overtake them.
    fx.sprites({
      name: 'chips', sprite: 'shard', from, count: count * 0.74 * fx.intensity, emit: stagger * 0.6,
      life: [0.14, 0.26], dir: up, spread: spread * 1.5, speed: [lift * 0.26, lift * 0.56], drag: 3, gravity: pull,
      size: [chip * 0.76, chip * 1.19], aspect: [1.1, 1.7], spin: [-8, 8], sizeOver: fall(0.32),
      color: ['secondary', 'secondary', 'primary'], glow: 0.32,
    });
    fx.sprites({
      name: 'needles', sprite: 'spark', from, count: count * fx.intensity, emit: stagger,
      life: [0.22, 0.35], dir: up, spread, speed: [lift * 0.65, lift], drag: 2.2, gravity: pull,
      size: [grain * facet * 0.68, grain * facet], velocityStretch: { amount: 0.48 - 0.25 * fx.look.solid, max: 3.4 },
      sizeOver: keys([0, 0.5], [0.16, 1], [0.58, 0.9], [1, 0]),
      color: ['core', 'primary', 'primary', 'secondary', 'secondary'], glow: 0.82,
    });
    // Delay the specular peak until drag has shortened the streaks.
    fx.sprites({
      name: 'glints', sprite: 'flare', from, at: 0.025, count: 6 * fx.intensity, emit: stagger,
      life: [0.27, 0.36], dir: up, spread: spread * 0.92, speed: [lift * 0.7, lift], drag: 1.9, gravity: pull * 0.86,
      size: [glint * facet * 0.78, glint * facet * 1.1], rot: [-0.32, 0.32],
      sizeOver: keys([0, 0], [0.26, 0.38], [0.51, 1], [0.72, 0.82], [1, 0]),
      color: ['core', 'accent', 'accent', 'primary'], glow: 0.88,
    });
    fx.sound('hit', { volume: 0.19, pitch: 1.75 });
  };
}

export default defineEffect({
  id: 'ice.frost-flick',
  title: 'Upward frost sparks',
  category: 'ice',
  use: 'Play at the point where a blade or boot grazes ice to flick a few tiny crystals upward.',
  find: {
    en: ['tiny frost sparks flicking up', 'upward ice sparks', 'frost flecks kicking up', 'little spray of ice crystals', 'frozen surface nick'],
    zh: ['向上飞溅的细小冰花', '冰霜火花', '冰面擦出冰屑', '霜晶向上弹起'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 0.54,
  center: [0, 0.4],
  extent: 0.77,
  extentMax: 1.12,
  kind: 'spray',
  objects: [],
  elemental: true,
  params: {
    count: { default: 13, min: 6, max: 23, about: 'Number of sharp sparks in the first flick.' },
    speed: { default: 5.8, min: 4.2, max: 7.4, about: 'Launch speed of the fastest ice needles.' },
    spread: { default: 0.65, min: 0.18, max: 0.8, about: 'Angle in radians that sparks can stray from vertical.' },
    width: { default: 0.26, min: 0.06, max: 0.36, about: 'Half the width of the patch of frost disturbed.' },
    grain: { default: 0.058, min: 0.036, max: 0.076, about: 'Thickness of the ice needles and loose grains.' },
    glint: { default: 0.12, min: 0.065, max: 0.16, about: 'Radius of a crystal catching the light near the top of its flight.' },
    stagger: { default: 0.09, min: 0.025, max: 0.15, about: 'Seconds between the first and last sparks breaking free.' },
  },
  variants: {
    skate: { about: 'A wide low fan of fine blue grains for a skate cutting across ice.', colors: ['#62dcff', '#3673df', '#bcfaff'], params: { spread: 0.8, width: 0.34, speed: 4.3, grain: 0.048, count: 21 } },
    splinter: { about: 'A narrow silver jet for the tip of a pick striking a frozen seam.', colors: ['#ccefff', '#679bc2', '#f1fffe'], params: { spread: 0.24, width: 0.12, speed: 7.2, stagger: 0.04, count: 10, grain: 0.069 }, speed: 1.25 },
    aurora: { about: 'Slow mint and lavender stars for an enchanted frost touch.', colors: ['#66ffdd', '#9772ff', '#cdaaff'], speed: 0.74, params: { glint: 0.155, count: 7, stagger: 0.145, grain: 0.064 } },
  },
  build: flick(1, 1),
  reduced: flick(0.62, 1.4),
});
