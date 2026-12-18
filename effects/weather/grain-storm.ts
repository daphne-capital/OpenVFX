import { defineEffect, fade, fall, type Fx } from '../../core/index.ts';
import { stormFronts } from '../../shapes/grain-storm.ts';

type Controls = 'radius' | 'eye' | 'twist' | 'grain' | 'roughness' | 'count' | 'speed' | 'fleckSize';

function storm(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { radius, eye, twist, grain, roughness, count, speed, fleckSize } = fx.p as Record<Controls, number>;
    const size = radius * Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const breeze = speed;
    const shrink = fall(0.02);
    const flutter = fade(0.18, 0.38);

    fx.shape(stormFronts, {
      name: 'cloudBands', size, color: 'secondary', color2: 'primary', color3: 'accent',
      alpha: calm && fx.look.solid === 0 ? 0.58 : 1,
      p: { eye, twist, grain, roughness, phase, drift: calm ? 0 : 1, cohesion: 1 },
      close: calm ? { p: { cohesion: shrink }, alpha: shrink } : { size: u => shrink(u) ** 1.5, p: { cohesion: shrink } },
    });
    fx.sound('whoosh', { loop: true, pitch: 0.57 + speed * 0.08, volume: 0.39 });
    fx.sound('rain', { loop: true, pitch: 1.25, volume: 0.16 });
    if (calm) return;

    // Grains leave the outer front and spiral in. The shorter-lived flecks skim the eye wall.
    fx.sprites({
      name: 'grit', sprite: 'mote', rate: count * fx.intensity, life: 1,
      from: { shape: 'ring', r: size * 0.77 }, speed: [-0.54 * size, 0.09 * size],
      orbit: [0.72 * breeze, 1.34 * breeze], size: [fleckSize * 0.45, fleckSize],
      sizeOver: flutter, color: ['secondary', 'primary', 'accent'], glow: 0.3,
      close: { size: u => Math.max(0, 1 - 7 * u) ** 2 },
    });
    fx.sprites({
      name: 'spindrift', sprite: 'spark', rate: count * 0.48 * fx.intensity, life: 0.5,
      from: { shape: 'ring', r: size * (eye + 0.09) }, speed: [size * 0.16, size * 0.73],
      orbit: [breeze * 1.3, breeze * 2.4], size: [fleckSize * 0.39, fleckSize * 0.78],
      aspect: [1.2, 2.7], sizeOver: flutter, color: ['accent', 'core', 'primary'], glow: 0.42,
      close: { size: u => Math.max(0, 1 - 4 * u) },
    });
  };
}

export default defineEffect({
  id: 'weather.grain-storm',
  title: 'Grainy storm swirl',
  category: 'weather',
  use: 'Place the eye over a weather map or a turbulent patch of sky to show a shifting grainy storm pattern.',
  find: {
    en: ['shifting grainy storm pattern', 'swirling storm clouds', 'speckled cyclone', 'grainy weather radar', 'churning storm texture'],
    zh: ['流动的颗粒风暴图案', '旋转风暴云', '台风眼', '颗粒状气旋', '气象雷达云图'],
  },
  events: ['weather.storm'],
  kind: 'vortex', objects: [], elemental: true,
  timing: 'loop', duration: 4, release: 0.65,
  extent: 3.6, extentMax: 5,
  params: {
    radius: { default: 3.6, min: 2.2, max: 5, about: 'Half span of the storm in world units.' },
    eye: { default: 0.13, min: 0.065, max: 0.25, about: 'Fraction of the radius left clear at the eye.' },
    twist: { default: 5, min: 2.4, max: 8, about: 'How tightly the rain bands wind around the eye.' },
    grain: { default: 56, min: 22, max: 95, about: 'Number of speckle cells along one radius.' },
    roughness: { default: 0.62, min: 0.24, max: 0.95, about: 'How much turbulence tears apart the cloud edges.' },
    count: { default: 175, min: 55, max: 310, about: 'Loose grains drawn into the storm each second.' },
    speed: { default: 1.7, min: 0.55, max: 3.1, about: 'Angular speed of the airborne grit in radians per second.' },
    fleckSize: { default: 0.054, min: 0.032, max: 0.088, about: 'Half width of the largest loose grains.' },
  },
  variants: {
    dustDevil: { about: 'A compact ochre whirl of coarse windblown sand.', scale: 0.73, colors: ['#dc8736', '#844234', '#ffdb82'], params: { grain: 27, twist: 7.5, eye: 0.08, speed: 2.8 } },
    polarLow: { about: 'A broad pale cyclone with fine snow around a large open eye.', colors: ['#80cede', '#345899', '#e7ffff'], speed: 0.7, params: { eye: 0.235, grain: 84, count: 260, roughness: 0.38 } },
    squall: { about: 'A fast ragged front with scattered heavy flecks and loose arms.', speed: 1.3, params: { twist: 2.7, roughness: 0.94, count: 105, fleckSize: 0.083 } },
  },
  build: storm(false),
  reduced: storm(true),
});
