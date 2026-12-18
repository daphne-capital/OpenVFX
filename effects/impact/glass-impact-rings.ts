import { defineEffect, ease, fall, ramp } from '../../core/index.ts';
import { glassPressureRing } from '../../shapes/glass-pressure-ring.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function strike(fx: Builder, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const radius = p.radius! * k;
  const count = Math.round(p.count!);
  const flat = fx.look.solid > 0;

  // Stagger the fronts but keep the reflected strip aligned across the pane.
  for (let i = 0; i < count; i++) {
    const depth = i / (count - 1);
    const reach = radius * (1 - 0.38 * depth);
    const span = calm ? 0.08 : 0.75 - 0.12 * depth;
    const end = calm ? 0.67 - 0.22 * depth : 0.87;
    fx.shape(glassPressureRing, {
      name: 'rings', at: depth * p.delay!, dur: 0.46 - 0.06 * depth, size: reach,
      color: i % 2 ? 'accent' : 'primary', color2: 'secondary', color3: 'core',
      alpha: flat ? 1 : fall(0.22), glow: 0.68,
      p: {
        radius: ramp(end - span, end, ease.out),
        width: u => p.width! * (1 - 0.28 * depth) * (1 - u * u),
        shine: p.shine!,
      },
    });
  }

  // Each radial fault kinks twice; a shorter splinter leaves the first elbow.
  const faults = Math.round(p.faults!);
  for (let i = 0; i < faults; i++) {
    const angle = (i * 6.2831853) / faults + 0.28 * Math.sin(i * 7.6 + 1);
    const x = Math.cos(angle), y = Math.sin(angle);
    const length = k * p.crackLength! * (0.77 + 0.23 * Math.sin(4.4 * i + 2));
    const side = i % 2 ? 1 : -1;
    for (let j = 0; j <= (i % 2); j++) {
      const along = j ? [0.36, 0.45, 0.57, 0.66] : [0.025, 0.36, 0.58, 1];
      const across = j ? [0.075, 0.17, 0.19, 0.32] : [0, 0.075, -0.05, 0.09];
      fx.ribbon({
        name: 'cracks', at: 0.016 + j * 0.052, dur: 0.56 - 0.04 * j - 0.014 * (i % 4),
        path(s) {
          const a = Math.min(2, Math.floor(3 * s));
          const f = s * 3 - a;
          const r = along[a]! * (1 - f) + along[a + 1]! * f;
          const h = (across[a]! * (1 - f) + across[a + 1]! * f) * side;
          return [length * (r * x - h * y), length * (r * y + h * x)];
        },
        head: u => (calm ? 1 : Math.min(1, u * 5)) * (1 - Math.max(0, (u - 0.51) / 0.49) ** 2),
        width: u => k * (j ? 0.045 : 0.079) * (1 - u * u), taper: s => 1 - 0.74 * s,
        color: i % 2 ? ['core', 'accent'] : ['primary', 'core'], glow: 0.55,
      });
    }
  }

  // Two crossing slivers catch the light at the chip itself.
  for (const angle of [0.52, 2.09]) {
    const len = k * p.flash! * (angle < 1 ? 1 : 0.58);
    fx.ribbon({
      name: 'flash', dur: calm ? 0.28 : 0.19,
      path: (s, u) => {
        const dist = len * (2 * s - 1) * (1 - u * u);
        return [dist * Math.cos(angle), dist * Math.sin(angle)];
      },
      width: u => 0.17 * k * (1 - u), taper: s => 1 - Math.abs(2 * s - 1),
      color: ['accent', 'core', 'primary'], glow: 1,
    });
  }
  const throwSpeed = calm ? 0.8 : 3.8;
  fx.sprites({
    name: 'chips', sprite: 'shard', at: 0.025, count: p.chips! * fx.intensity,
    life: [0.24, 0.48], speed: [throwSpeed * 0.55, throwSpeed * 1.6], drag: 4.5,
    gravity: calm ? 0.8 : 4, size: [0.046, 0.087], aspect: [1.25, 2.35],
    sizeOver: fall(0.2), color: ['core', 'accent', 'secondary'], glow: 0.62,
  });
  fx.feel({ shake: 0.09 });
  fx.sound('hit', { pitch: 1.7, volume: 0.48 });
}

export default defineEffect({
  id: 'impact.glass-impact-rings',
  title: 'Bright impact rings on glass',
  category: 'impact',
  use: 'Play at the point where a projectile hits a glass pane to send bright rings across a star of fine cracks.',
  find: {
    en: ['bright impact rings on glass', 'glass strike ripples', 'windshield hit', 'concentric shock rings', 'window chip flash'],
    zh: ['玻璃撞击光环', '玻璃冲击波纹', '车窗弹痕', '玻璃放射状裂纹'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 0.68, extent: 1.7, extentMax: 2.35,
  kind: 'rings', objects: [], elemental: true,
  params: {
    radius: { default: 1.65, min: 1.15, max: 2.3, about: 'Reach of the pressure waves across the pane.' },
    count: { default: 3, min: 2, max: 4, about: 'Number of concentric wave fronts.' },
    delay: { default: 0.15, min: 0.085, max: 0.21, about: 'Seconds from the strike to the last echo.' },
    width: { default: 0.085, min: 0.055, max: 0.125, about: 'Thickness of the bevel on each ring.' },
    shine: { default: 0.85, min: 0.15, max: 1, about: 'Strength of the reflected highlights on the glass.' },
    faults: { default: 7, min: 4, max: 10, about: 'Number of main cracks radiating from the chip.' },
    crackLength: { default: 0.86, min: 0.48, max: 1.16, about: 'Reach of the longest fracture.' },
    flash: { default: 0.64, min: 0.31, max: 1.04, about: 'Length of the glint at first contact.' },
    chips: { default: 11, min: 4, max: 19, about: 'Number of small splinters knocked free.' },
  },
  variants: {
    pebble: { about: 'A small, quick double ring for a pebble striking a window.', scale: 0.7, speed: 1.3, params: { count: 2, chips: 4, faults: 4, flash: 0.4 } },
    safetyGlass: { about: 'A dense white and blue fracture star spreads across a reinforced pane.', colors: ['#74e9ff', '#386cdf', '#caffff'], params: { faults: 10, crackLength: 1.16, width: 0.06, chips: 18 } },
    amberEcho: { about: 'Four warm, slow reflections follow a heavy strike in sunset light.', colors: ['#ffc864', '#d84428', '#fff4ae'], speed: 0.78, params: { count: 4, delay: 0.21, radius: 2.1, width: 0.1 } },
  },
  build(fx) { strike(fx, false); },
  reduced(fx) { strike(fx, true); },
});
