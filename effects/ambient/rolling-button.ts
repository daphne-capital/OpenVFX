import { defineEffect, ease } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { sewingButton } from '../../shapes/sewing-button.ts';

export default defineEffect({
  id: 'ambient.rolling-button',
  title: 'Rolling button',
  category: 'ambient',
  use: 'Place midway along the floor where a loose sewing button rolls on its rim, tips flat and loses its glow.',
  find: {
    en: ['button rolling then dimming', 'loose sewing button', 'glowing button rolls on its edge', 'four hole button wobble'],
    zh: ['纽扣滚动后变暗', '发光的四孔纽扣', '脱落的衣扣滚动', '纽扣摇晃倒下'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1.9,
  center: [0, 0.46], extent: 2.2, extentMax: 3.04,
  kind: 'glow', objects: ['button', 'shadow'],
  params: {
    radius: { default: 0.62, min: 0.43, max: 0.77, about: 'Outer radius of the button in scene units.' },
    distance: { default: 2.3, min: 1.3, max: 3, about: 'Distance rolled from left to right.' },
    roll: { default: 0.54, min: 0.39, max: 0.63, about: 'Fraction of the play spent rolling before tipping over.' },
    rim: { default: 0.18, min: 0.12, max: 0.28, about: 'Width of the raised lip as a fraction of the radius.' },
    hole: { default: 0.123, min: 0.085, max: 0.16, about: 'Radius of each of the four holes relative to the face.' },
    tilt: { default: 0.46, min: 0.33, max: 0.68, about: 'Visible fraction of the face height once at rest.' },
    halo: { default: 1.23, min: 1.12, max: 1.45, about: 'Spread of the light around the charged lip in button radii.' },
  },
  variants: {
    coat: { about: 'A heavy coat button with a broad rim takes a slow, short roll.', speed: 0.8, params: { radius: 0.77, rim: 0.27, distance: 1.4, tilt: 0.37 } },
    pearl: { about: 'A little pearl shirt button spins rapidly across the floor.', colors: ['#ffc5dc', '#754c90', '#ffefb5'], speed: 1.25, params: { radius: 0.44, distance: 2.9, hole: 0.15 } },
    firefly: { about: 'A wide green glow hangs around a button that comes to rest early.', colors: ['#9bff64', '#087872', '#fff292'], params: { halo: 1.44, roll: 0.4, tilt: 0.65 } },
  },
  build(fx) {
    const { radius, distance, roll, rim, hole, tilt, halo } = fx.p as Record<'radius' | 'distance' | 'roll' | 'rim' | 'hole' | 'tilt' | 'halo', number>;
    const phase = fx.rand.angle();
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const travel = distance * k * (fx.reduced ? 0.19 : 1);
    const smooth = (u: number) => ease.smooth(Math.max(0, Math.min(1, u)));
    const progress = (u: number) => ease.out(Math.min(1, u / roll));
    const x = (u: number) => (progress(u) - 0.5) * travel;
    const tip = (u: number) => smooth((u - roll + 0.08) / 0.17);
    const height = (u: number) => {
      const settle = tip(u);
      if (fx.reduced) return 0.83 + (tilt - 0.83) * settle;
      const wobble = 0.05 * Math.sin(phase + 13 * progress(u));
      const rock = 0.22 * tilt * Math.sin(36 * Math.max(0, u - roll - 0.09)) * (1 - smooth((u - roll - 0.09) / 0.14));
      return (0.95 + wobble) * (1 - settle) + (tilt + rock) * settle;
    };
    const charge = (u: number) => 1 - smooth((u - roll - 0.06) / (0.84 - roll));
    const size = (u: number) => r * (1 - smooth((u - 0.815) / 0.145));
    const depth = (u: number) => 0.045 + 0.105 * tip(u);
    const pos = (u: number): [number, number] => [x(u), size(u) * height(u) * (1 + depth(u))];
    const light = (u: number) => size(u) * halo * charge(u);

    fx.shape(disc, {
      name: 'shadow', pos: u => [x(u), size(u) * height(u) * 0.75 * tip(u)],
      size: [u => size(u) * (0.75 + 0.61 * tip(u)), u => size(u) * (0.11 + height(u) * 1.02 * tip(u))],
      color: 'dark', color2: 'dark', alpha: fx.look.solid ? 1 : 0.56, p: { hole: -0.1, bloom: 0 },
    });
    fx.shape(ring, {
      name: 'aura', pos, size: [u => light(u) * 1.36, u => light(u) * 1.36 * height(u)],
      color: 'secondary', color2: 'accent', glow: 0.8, alpha: fx.look.solid ? 1 : charge,
      p: { radius: 0.632, width: 0.116, bloom: 1.3 },
    });
    fx.shape(sewingButton, {
      name: 'button', pos, size: [u => size(u) / 0.82, u => size(u) * height(u) / 0.82],
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { angle: u => phase - progress(u) * travel / r, hole, rim, charge, depth },
    });
    fx.shape(ring, {
      name: 'rimLight', pos, size: [u => size(u) * 1.2, u => size(u) * 1.2 * height(u)],
      color: 'core', color2: 'accent', glow: 0.86, alpha: charge,
      p: { radius: 0.797, width: u => rim * 0.36 * charge(u), bloom: 0.9 },
    });
    fx.sound('hit', { at: fx.duration * (roll + 0.09), pitch: 1.45, volume: 0.22 });
  },
});
