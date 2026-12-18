import { defineEffect, keys, materialPaint, materialShape, TAU } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { resinFlame, splitLog } from '../../shapes/crackling-logs.ts';

export default defineEffect({
  id: 'fire.crackling-logs',
  title: 'Crackling logs',
  category: 'fire',
  use: 'Place at the base of a campfire or hearth for burning logs that spit little showers of sparks.',
  find: {
    en: ['logs crackling with spark bursts', 'crackling logs', 'campfire sparks', 'firewood popping', 'fireplace embers', 'burning logs'],
    zh: ['木柴噼啪作响', '篝火火星四溅', '壁炉柴火', '燃烧的木头', '火花迸发'],
  },
  events: ['fire.burn'],
  timing: 'loop', duration: 2, release: 0.65, attack: 0,
  extent: 2.42, extentMax: 2.85, center: [0, 0.94],
  elemental: true, kind: 'flame', objects: ['logs'],
  params: {
    length: { default: 1.36, min: 1.05, max: 1.65, about: 'Half the length of the crossed logs in units.' },
    thickness: { default: 0.23, min: 0.16, max: 0.31, about: 'Radius of each piece of firewood.' },
    height: { default: 1.5, min: 0.75, max: 2, about: 'Height of the central flame above the fuel.' },
    width: { default: 0.48, min: 0.34, max: 0.64, about: 'Width of the curling flame tongues.' },
    count: { default: 10, min: 4, max: 18, about: 'Sparks in a full crackle burst.' },
    speed: { default: 5.8, min: 3.5, max: 7.5, about: 'Fastest launch speed of a hot chip in units per second.' },
    spread: { default: 1.38, min: 0.6, max: 1.9, about: 'Opening angle of each spray in radians.' },
    embers: { default: 7, min: 2, max: 15, about: 'Number of slow cinders rising each second between pops.' },
  },
  variants: {
    hearth: { about: 'A low, slow bed of coals with occasional small sparks for an indoor hearth.',
      colors: ['#ff772d', '#ab321c', '#ffce56', '#fff5b9'], speed: 0.8, params: { height: 0.8, count: 5, speed: 3.8, thickness: 0.29 } },
    bonfire: { about: 'Tall flames and a wide shower of sparks for a blazing outdoor fire.',
      scale: 1.2, params: { height: 2, width: 0.61, count: 17, spread: 1.8, speed: 7, embers: 12 } },
    spirit: { about: 'Thin blue-green flames send a narrow column of cinders up from enchanted wood.',
      colors: ['#31e2ce', '#4148ac', '#a4ffb8', '#f0fffa'], params: { spread: 0.65, width: 0.35, height: 1.85, embers: 14 }, speed: 0.72 },
  },
  build(fx) {
    const { length, thickness, height, width, count, speed, spread, embers } = fx.p as Record<
      'length' | 'thickness' | 'height' | 'width' | 'count' | 'speed' | 'spread' | 'embers', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.next() * TAU;
    const close = { size: keys([0, 1], [0.32, 0]) };
    const foot = thickness * k;
    const fleck = k / Math.sqrt(fx.look.chunk);
    const reach = length * k;
    const grain = { size: keys([0, 1], [0.35, 0.94], [0.58, 0.52], [0.73, 0]) };
    // Both sawn ends face forward. The slanted pair sandwiches the roots of the flames.
    fx.shape(splitLog, {
      name: 'logs', pos: [0, foot * 0.48], size: [reach, foot], rot: -0.23,
      color: 'secondary', color2: 'primary', color3: 'accent', close: grain,
      p: { side: 1, heat: u => 0.52 + 0.33 * Math.sin(phase + 3 * TAU * u) },
    });
    for (const [offset, tall, lean] of [[-0.4, 0.62, -0.23], [0.36, 0.76, 0.25], [-0.045, 1, 0.12]] as const) {
      const half = height * tall * k * 0.61;
      fx.shape(resinFlame, {
        name: 'flames', pos: [offset * reach, foot * 0.64 + 0.9 * half], size: [width * k, half],
        ...materialShape('fire'), color2: tall === 1 ? 'accent' : 'primary', glow: 0.36,
        p: { phase: phase + offset * 8, lean }, close: { p: { height: keys([0, 1], [0.55, 0]) }, size: keys([0, 1], [0.55, 1], [0.59, 0]) },
      });
    }
    fx.shape(splitLog, {
      name: 'logs', pos: [0, 0], size: [reach, foot], rot: 0.21,
      color: 'secondary', color2: 'primary', color3: 'accent', close: grain,
      p: { side: -1, heat: u => 0.56 + 0.4 * Math.sin(phase + 5 * TAU * u) },
    });
    fx.sprites({
      name: 'cinders', sprite: 'mote', sheet: 'ember', rate: embers * fx.intensity, life: [0.65, 1],
      from: { shape: 'box', w: reach, h: foot, at: [0, foot * 1.6] },
      dir: Math.PI / 2, spread: 0.82, speed: [0.95 * k, 1.68 * k], gravity: -1.45 * k,
      wobble: { amp: 0.1 * k, freq: 1.4 }, size: [0.055 * k, 0.105 * k],
      sizeOver: keys([0, 0.45], [0.27, 1], [0.7, 0.87], [1, 0]), color: materialPaint('embers'), glow: 0.8, close,
    });
    // A splinter on one side snaps twice in quick succession before the other side catches.
    for (const [at, offset, power] of [[0.09, -0.43, 1], [0.34, -0.32, 0.58], [0.94, 0.51, 0.9], [1.39, 0.07, 0.72]] as const) {
      const x = reach * (offset + 0.08 * (fx.rand.next() - 0.5));
      const y = foot + Math.abs(x) * 0.22;
      const v = speed * k * Math.sqrt(power);
      fx.shape(burst, {
        name: 'pops', at, dur: 0.18, pos: [x, y], rot: fx.rand.angle(),
        size: keys([0, 0], [0.2, 0.35 * power * k], [1, 0]), color: 'accent', color2: 'core', glow: 0.75,
        p: { spikes: 6, inner: 0.28, sharp: 1.5 }, close,
      });
      fx.sprites({
        name: 'sparks', sprite: 'spark', at, emit: 0.045, count: count * power * fx.intensity,
        from: { shape: 'point', at: [x, y] }, dir: Math.PI / 2 - offset * 0.7, spread,
        life: [0.3, 0.55], speed: [0.54 * v, v], drag: 1.85, gravity: 4.8 * k,
        size: [0.056 * fleck, 0.1 * fleck], aspect: [1.1, 1.9], velocityStretch: { amount: 0.29, max: 2.65 },
        sizeOver: keys([0, 0.5], [0.12, 1], [0.6, 0.73], [1, 0]), color: materialPaint('embers'), glow: 0.86, close,
      });
      fx.sound('hit', { at, pitch: 1.65 + 0.22 * fx.rand.next(), volume: 0.19 * power });
    }
    fx.sound('whoosh', { loop: true, volume: 0.13, pitch: 0.58 });
  },
});
