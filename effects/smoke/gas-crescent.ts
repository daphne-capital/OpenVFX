import { defineEffect, fade, keys } from '../../core/index.ts';
import { billow } from '../../shapes/matter.ts';

type Controls = 'radius' | 'spread' | 'thickness' | 'expansion' | 'curl' | 'count';

export default defineEffect({
  id: 'smoke.gas-crescent',
  title: 'Expanding gas crescent',
  category: 'smoke',
  use: 'Place at the source of a gas blast and aim along its outward direction; use greenGas for a toxic wave.',
  find: {
    en: ['expanding green gas arc', 'widening gas crescent', 'poison mist wave', 'toxic cloud fan', 'arcing smoke front'],
    zh: ['扩散的绿色毒气弧', '弧形毒雾', '新月形气浪', '扇形烟雾波'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.2, elemental: true,
  extent: 2.45, extentMax: 3.25, center: [0.85, 0],
  kind: 'vapour', objects: [],
  params: {
    radius: { default: 2.1, min: 1.55, max: 2.7, about: 'How far the centre of the front travels in units.' },
    spread: { default: 2.75, min: 1.8, max: 3.35, about: 'Angle in radians between the two tips at full reach.' },
    thickness: { default: 0.53, min: 0.32, max: 0.76, about: 'Thickness of the rolling bank in units at its crown.' },
    expansion: { default: 2.7, min: 1.5, max: 4.5, about: 'How quickly the arc opens before coasting to a stop.' },
    curl: { default: 0.6, min: 0.15, max: 1, about: 'How far the folds roll in and out across the front.' },
    count: { default: 24, min: 8, max: 48, about: 'Number of loose flecks of vapour shed behind the crest.' },
  },
  variants: {
    greenGas: {
      about: 'A broad wave of bright green toxic gas with deep emerald folds and a lime edge.',
      colors: ['#4ddb46', '#11663a', '#c1ff59', '#efffc5'], params: { spread: 3.05, thickness: 0.61, count: 35 },
    },
    coldBreath: {
      about: 'A narrow, slow fan of pale blue breath that hangs close to the source.',
      colors: ['#85dfff', '#5082ca', '#cffaff'], speed: 0.78, params: { radius: 1.68, spread: 1.9, expansion: 1.8, curl: 0.22 },
    },
    sickle: {
      about: 'A swift, thin sickle of vapour for the edge of a sweeping strike.',
      speed: 1.45, params: { thickness: 0.33, radius: 2.5, spread: 3.25, expansion: 4.2, count: 12 },
    },
  },
  build(fx) {
    const { radius, spread, thickness, expansion, curl, count } = fx.p as Record<Controls, number>;
    const calm = fx.reduced;
    const k = Math.sqrt(fx.intensity);
    const depth = thickness * k;
    const phase = fx.rand.angle();
    const flat = fx.look.solid > 0;
    const life = 1.12;
    const growth = (u: number) => 1 - (1 - u) ** expansion;
    // Both the radius and the aperture grow. Keep the tips behind the crown as the bank unfolds.
    const point = (s: number, u: number, offset: number): [number, number] => {
      const open = growth(u);
      const angle = s * spread * 0.5 * (calm ? 0.86 + 0.14 * open : 0.52 + 0.48 * open);
      const wave = Math.sin(phase + s * 12 + u * (calm ? 0.7 : 4));
      const r = radius * k * (calm ? 0.61 + 0.27 * open : 0.07 + 0.93 * open)
        + depth * (offset + 0.1 * curl * wave) * open;
      return [r * Math.cos(angle), r * Math.sin(angle)];
    };
    const swell = keys([0, 0.08], [0.16, 0.66], [0.43, 1], [0.63, 0.92], [0.84, 0.46], [1, 0]);
    // A continuous inner shadow keeps the arc legible between neighbouring rolls.
    fx.ribbon({
      name: 'wake', dur: life * 0.71, path: (s, u) => point(2 * s - 1, u * 0.71, -0.28),
      width: u => depth * 0.78 * swell(u), taper: s => Math.sin(Math.PI * s) ** 0.8,
      color: ['primary', 'secondary', 'secondary', 'primary'], alpha: flat ? 1 : u => 0.53 * fade(0.09, 0.56)(u),
    });
    // Each roll samples the same travel clock, but the tips fray sooner and the eddies turn opposite ways.
    // Widen each roll along the tangent instead of adding more draws as the fan opens.
    const n = 10;
    const spacing = radius * k * spread / n;
    for (let i = 0; i <= n; i++) {
      const s = 2 * i / n - 1;
      const edge = Math.abs(s);
      const start = 0.055 * edge + fx.rand.range(0, 0.022);
      const end = 1 - 0.14 * edge + fx.rand.range(-0.07, 0);
      const age = (u: number) => start + (end - start) * u;
      const roll = fx.rand.angle();
      const sign = fx.rand.sign();
      const width = depth * (1.32 - 0.79 * edge ** 3) * fx.rand.range(0.84, 1.1);
      fx.shape(billow, {
        name: 'bank', at: start * life, dur: (end - start) * life,
        pos: u => point(s, age(u), curl * 0.23 * Math.sin(roll + u * (calm ? 0.9 : 5))),
        rot: u => s * spread * 0.5 * (0.52 + 0.48 * growth(age(u))) + sign * curl * (calm ? 0.08 : 0.38) * Math.sin(roll + 5 * u),
        size: [u => width * swell(u), u => Math.max(width, spacing * (1.15 - 0.46 * edge ** 3)) * swell(u)],
        color: 'secondary', color2: 'primary', color3: 'accent',
        p: { age: u => 0.08 + 0.84 * u * u, light: u => 1.65 - 1.2 * u },
        alpha: flat ? 1 : fade(0.1, 0.5), glow: 0.08,
      });
    }
    fx.ribbon({
      name: 'crest', dur: life * 0.63, path: (s, u) => point(2 * s - 1, u * 0.63, 0.26),
      width: u => depth * 0.26 * swell(u),
      taper: s => Math.sin(Math.PI * s) ** 0.6 * (0.61 + 0.39 * Math.sin(phase + s * 43)),
      color: ['primary', 'accent', 'accent', 'primary'], alpha: flat ? 1 : fade(0.15, 0.62), glow: 0.22,
    });
    const reach = radius * k;
    fx.sprites({
      name: 'wisps', at: 0.18, emit: 0.28, sprite: 'puff', count: count * fx.intensity,
      from: { shape: 'arc', r: reach * (calm ? 0.64 : 0.42), a0: -0.4 * spread, a1: 0.4 * spread },
      speed: calm ? [0.08, 0.3] : [reach * 0.65, reach * 1.65], drag: 2.6, gravity: -0.42,
      life: [0.34, 0.66], spin: [-3, 3], size: [depth * 0.12, depth * 0.28],
      sizeOver: keys([0, 0], [0.32, 1], [0.63, 0.86], [1, 0]), alphaOver: fade(0.12, 0.43),
      color: ['accent', 'primary', 'secondary'],
    });
    fx.sound('whoosh', { pitch: 0.78, volume: 0.52 });
  },
});
