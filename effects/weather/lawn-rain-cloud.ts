import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { lawnCloud, showerTurf } from '../../shapes/lawn-rain-cloud.ts';

type Controls = 'width' | 'height' | 'puff' | 'rate' | 'length' | 'spread' | 'grass' | 'splash';

function shower(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { width, height, puff, rate, length, spread, grass, splash } = fx.p as Record<Controls, number>;
    const phase = fx.rand.next() * TAU;
    const breeze = (u: number) => calm ? 0 : Math.sin(TAU * u + phase);
    const cloudDepth = 0.52 * width * puff;
    const fall = height - cloudDepth * 0.47;
    const span = width * spread;
    const life = calm ? 1 : 0.5;
    // Give drops a head start under normal gravity. Both the start and the
    // remaining acceleration vanish in a top-down game and reverse together.
    const pull = fx.look.gravity;
    const weight = Math.sqrt(fx.intensity) / Math.sqrt(fx.look.chunk);
    const outlined = fx.look.outline > 0;
    const drop = weight * (fx.look.theme.pixel > 0 ? 1 : outlined ? 1.4 : 1.65);
    const streak = length * (outlined ? 0.68 : 0.92);
    const clear = { size: keys([0, 1], [0.33, 0]) };
    fx.sprites({
      name: 'rain', sprite: outlined ? 'mote' : 'spark', rate: rate * fx.intensity, life,
      from: { shape: 'box', w: span, h: 0.06, at: [0, fall] },
      dir: -Math.PI / 2, spread: 0, speed: 0.6 * fall / life * pull,
      gravity: 0.8 * fall / (life * life), rot: 'velocity',
      size: [0.036 * drop, 0.057 * drop], aspect: [streak * 0.65, streak],
      sizeOver: keys([0, 0.2], [0.15, 1], [0.86, 1], [1, 0]),
      color: fx.look.edge > 0.2 ? ['primary', 'primary', 'core'] : 'accent', glow: 0.24, close: clear,
    });
    fx.shape(lawnCloud, {
      name: 'cloud', pos: u => [0.035 * width * breeze(u), height + 0.044 * breeze(u)],
      size: [width, cloudDepth], color: 'primary', color2: 'secondary',
      color3: fx.recoloured('cloud') ? 'accent' : 'core',
      p: { roll: u => 0.024 * breeze(u), swell: u => 0.017 * breeze(u + 0.25) },
      close: { size: keys([0, 1], [0.15, 1.035], [0.72, 0]) },
    });
    fx.shape(showerTurf, {
      name: 'lawn', pos: [0, 0.25 * grass], size: [width * 1.04, grass],
      color: fx.recoloured('lawn') ? 'primary' : 'good', color2: 'secondary', color3: 'accent',
      p: { lean: u => breeze(2 * u), tufts: Math.round(15 * width) },
      close: { size: keys([0, 1], [0.29, 1], [0.84, 0]) },
    });
    fx.sprites({
      name: 'splashes', sprite: 'mote', rate: rate * 0.8 * fx.intensity, life: 0.2,
      from: { shape: 'box', w: span, h: 0.08, at: [0, 0.08] },
      dir: Math.PI / 2, spread: 1.3, speed: [3.2 * splash, 4.1 * splash], gravity: 30 * splash,
      size: [0.035 * weight, 0.064 * weight], sizeOver: keys([0, 0.55], [0.22, 1], [1, 0]),
      color: ['accent', 'core', 'primary'], glow: 0.42, close: clear,
    });
    fx.sound('rain', { loop: true, volume: 0.24 + rate / 130 });
  };
}

export default defineEffect({
  id: 'weather.lawn-rain-cloud',
  title: 'Rain cloud over a lawn',
  category: 'weather',
  use: 'Place at the foot of a garden plot to water just that patch of grass under a small hovering cloud.',
  find: {
    en: ['localized rain cloud over lawn', 'small raincloud watering grass', 'garden shower', 'rain over one crop tile', 'personal rain cloud'],
    zh: ['草坪上方的局部雨云', '小雨云浇草地', '花园阵雨', '单格农田降雨'],
  },
  events: ['weather.rain'],
  kind: 'drops', objects: ['lawn'],
  timing: 'loop', duration: 2, release: 0.6,
  center: [0, 1.48], extent: 1.88, extentMax: 2.55,
  params: {
    width: { default: 1.55, min: 1.08, max: 1.98, about: 'Half-width of the cloud bank and the lawn it waters.' },
    height: { default: 2.48, min: 2.1, max: 2.95, about: 'Height of the cloud centre above the grass.' },
    puff: { default: 1, min: 0.64, max: 1.24, about: 'Vertical fullness of the cloud lobes.' },
    rate: { default: 38, min: 16, max: 68, about: 'Drops shed each second and the corresponding splash density.' },
    length: { default: 4.3, min: 2.4, max: 6.2, about: 'Length of the rain streaks relative to their width.' },
    spread: { default: 1.12, min: 0.68, max: 1.32, about: 'Width of the shower relative to the cloud half-width.' },
    grass: { default: 0.33, min: 0.21, max: 0.52, about: 'Height of the tufts along the lawn.' },
    splash: { default: 1, min: 0.56, max: 1.6, about: 'Height and sideways reach of the bouncing spray.' },
  },
  variants: {
    drizzle: { about: 'A low, thin cloud sprinkles a single young plant.', speed: 0.76, params: { width: 1.1, height: 2.12, puff: 0.7, rate: 18, length: 2.6, splash: 0.6 } },
    downpour: { about: 'A full storm cloud drenches a broad bed with long streaks and high spray.', colors: ['#58b5ee', '#354383', '#98eaff'], params: { width: 1.92, rate: 65, length: 5.85, spread: 1.28, splash: 1.52 } },
    spring: { about: 'A high rosy shower falls on fresh, tall grass for a growth spell.', colors: ['#ba9af2', '#6261bd', '#ffb2c4'], parts: { lawn: { colors: ['#64cb72', '#248c67', '#daf788'] } }, params: { height: 2.9, grass: 0.5, spread: 0.84, rate: 26 } },
  },
  build: shower(false),
  reduced: shower(true),
});
