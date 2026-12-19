import { defineEffect, ease, fall, keys, ramp, materialShape } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { bambooJoint, nodeFlame } from '../../shapes/bamboo-joint.ts';

export default defineEffect({
  id: 'fire.bamboo-spark-pop',
  title: 'Burning bamboo spark burst',
  category: 'fire',
  use: 'Place at a burning bamboo joint when trapped air splits the cane and sprays hot sparks.',
  find: {
    en: ['burning bamboo bursts into sparks', 'bamboo joint pops', 'fire splits hollow cane', 'bamboo firecracker', 'exploding bamboo embers'],
    zh: ['燃烧的竹节爆出火星', '竹子爆裂', '爆竹火花', '火烧竹筒'],
  },
  events: ['hit.light'],
  elemental: true,
  timing: 'once', duration: 1.16, extent: 2.65, extentMax: 3.8, center: [0, 0.49],
  kind: 'spray', objects: ['bamboo'],
  params: {
    length: { default: 1.55, min: 1, max: 2.1, about: 'Half-length of the burning cane.' },
    thickness: { default: 0.47, min: 0.32, max: 0.66, about: 'Diameter of the hollow stalk.' },
    ignition: { default: 0.23, min: 0.13, max: 0.32, about: 'Seconds of heating before the joint ruptures.' },
    flameSize: { default: 0.78, min: 0.44, max: 1.18, about: 'Height of the tongues licking the node.' },
    count: { default: 38, min: 14, max: 66, about: 'Number of sparks in the pressure jet.' },
    speed: { default: 8.4, min: 5.2, max: 11, about: 'Speed of sparks leaving the split.' },
    spread: { default: 3.65, min: 1.3, max: 5.3, about: 'Opening angle of the spark fan in radians.' },
    width: { default: 0.061, min: 0.04, max: 0.09, about: 'Thickness of the hot streaks.' },
  },
  variants: {
    drySnap: { about: 'A thin dry cane snaps early in a narrow rush of sparks.', params: { ignition: 0.13, thickness: 0.32, spread: 1.35, speed: 10.8, flameSize: 0.5 } },
    bonfire: { about: 'A thick stalk cooks slowly and throws a broad shower into a bonfire.', params: { ignition: 0.31, thickness: 0.63, flameSize: 1.15, count: 62, spread: 4.9 }, colors: ['#ff762c', '#982916', '#ffdc61'] },
    tinder: { about: 'A short piece of kindling scatters a few chunky, slow embers.', params: { length: 1.02, count: 16, speed: 5.3, width: 0.089 }, scale: 0.78, speed: 0.85 },
  },
  build(fx) {
    const { length, thickness, ignition, flameSize, count, speed, spread, width } = fx.p as Record<
      'length' | 'thickness' | 'ignition' | 'flameSize' | 'count' | 'speed' | 'spread' | 'width', number>;
    const k = Math.sqrt(fx.intensity);
    const angle = 0.16 + fx.rand.next() * 0.16;
    const bias = fx.rand.next() * 0.38 - 0.19;
    const kick = fx.reduced ? 0.57 : 1;
    const end = ignition + 0.65;
    const pop = ignition / end;
    const shrink = keys([0, 1], [pop + 0.3, 1], [0.88, 0.59], [1, 0]);
    fx.shape(bambooJoint, {
      name: 'bamboo', dur: end, rot: angle,
      size: [u => 1.12 * length * k * shrink(u), u => 1.36 * thickness * k * shrink(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { lean: bias, heat: keys([0, 0.22], [pop, 1], [pop + 0.2, 0.89], [1, 0.12]),
        split: keys([0, 0], [pop, 0], [pop + 0.1, kick], [1, 0.78 * kick]) },
    });
    for (const side of [-1, 0, 1]) {
      const h = flameSize * k * (side === 0 ? 1 : 0.64 + 0.14 * fx.rand.next());
      const x = side * length * 0.18 * k;
      fx.shape(nodeFlame, {
        name: 'flames', dur: ignition + 0.34, pos: [x, thickness * k * 0.27 + h * 0.32 + x * angle],
        size: [h * 0.57, h], rot: bias - side * 0.23, ...materialShape('fire'), glow: 0.65,
        p: { sway: bias, width: keys([0, 0.56], [0.4, 1.05], [0.7, 0.68], [1, 0]) }, alpha: fall(0.52),
      });
    }
    fx.shape(burst, {
      name: 'snap', at: ignition, dur: 0.17, rot: fx.rand.angle(),
      size: ramp(0.28 * k, 1.18 * k * kick, ease.outExpo), alpha: fall(0.24), glow: 0.88,
      color: 'core', color2: 'accent', p: { spikes: 9, inner: 0.21, sharp: 1.9, jitter: 0.72 },
    });
    // Steam vents through both lips of the node in short, opposing jets.
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'sparks', at: ignition + (side + 1) * 0.013, emit: 0.04,
        from: { shape: 'point', at: [side * length * 0.07 * k, -side * thickness * 0.18 * k] },
        sprite: 'spark', count: count * 0.5 * fx.intensity, life: [0.16, 0.39],
        dir: Math.PI / 2 + side * spread * 0.33 + angle, spread: spread * 0.43,
        speed: [speed * 0.46 * kick, speed * 0.96 * kick], gravity: 7, drag: 4.8,
        size: [width * 0.6, width * 1.14], aspect: [2, 4.7], sizeOver: fall(0.24),
        color: ['core', 'accent', 'primary', 'secondary'], material: 'embers', glow: 0.87,
      });
    }
    // The first hot needles outrun the heavier chips and break up into the slower shower.
    fx.sprites({
      name: 'sparks', at: ignition, emit: 0.035, count: count * 0.54 * fx.intensity,
      sprite: 'spark', life: [0.32, 0.57], dir: Math.PI / 2 + bias, spread,
      speed: [speed * 0.77 * kick, speed * 1.24 * kick], gravity: 8.5, drag: 2.85,
      size: [width * 0.68, width * 1.13], velocityStretch: { amount: 0.72, max: 5.8 },
      sizeOver: fall(0.38), color: ['core', 'accent', 'primary', 'secondary'], glow: 0.9,
    });
    fx.sprites({
      name: 'splinters', at: ignition + 0.016, count: 0.25 * count * fx.intensity, emit: 0.055,
      sprite: 'shard', life: [0.26, 0.54], dir: Math.PI / 2 - bias, spread: spread * 1.16,
      speed: [speed * 0.26 * kick, speed * 0.63 * kick], gravity: 10, drag: 2.2,
      size: [width * 0.85, width * 1.58], aspect: [1.5, 3.1], spin: [-14, 14], sizeOver: fall(0.47),
      color: ['accent', 'primary', 'secondary'], glow: 0.26,
    });
    fx.sprites({
      name: 'cinders', at: ignition + 0.045, emit: 0.105, count: count * 0.4 * fx.intensity,
      sprite: 'mote', life: [0.29, 0.65], dir: Math.PI / 2 + bias, spread: spread * 1.08,
      speed: [speed * 0.31 * kick, speed * 0.79 * kick], gravity: 5, drag: 3.1,
      size: [width * 0.65, width * 1.09], sizeOver: fall(0.21), color: ['core', 'primary', 'secondary'], glow: 0.84,
    });
    fx.feel({ at: ignition, shake: 0.14, hitstop: 22 });
    fx.sound('hit', { at: ignition, pitch: 1.58 + bias, volume: 0.72 });
    fx.sound('whoosh', { at: ignition + 0.018, pitch: 1.88, volume: 0.24 });
  },
});
