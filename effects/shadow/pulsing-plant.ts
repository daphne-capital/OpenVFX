import { defineEffect } from '../../core/index.ts';
import { plantCast } from '../../shapes/plant-cast.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function cast(fx: Builder, calm: boolean) {
  const { reach, spread, blade, pairs, pulse, curl, softness, dew, depth } = fx.p as Record<'reach' | 'spread' | 'blade' | 'pairs' | 'pulse' | 'curl' | 'softness' | 'dew' | 'depth', number>;
  const size = 2 * Math.sqrt(fx.intensity);
  const start = fx.rand.range(0, Math.PI * 2);
  const strength = calm ? 0.15 : 1;
  const sprays = [
    ['leftShade', -0.54, 0.66, -0.78, 'secondary', 'accent', 'primary'],
    ['lowShade', 0.72, -0.17, 0.66, 'accent', 'primary', 'secondary'],
    ['crown', 0.29, 0.91, 1, 'primary', 'secondary', 'accent'],
  ] as const;
  for (const [name, x, y, bend, color, color2, color3] of sprays) {
    const phase = start + 2.3 * bend;
    const beat = (u: number) => {
      const wave = 0.5 - 0.5 * Math.cos(2 * Math.PI * u - 0.35 * bend);
      return 0.5 + strength * (wave * wave - 0.5);
    };
    const length = (u: number) => reach * (1 + pulse * (beat(u) - 0.5));
    fx.shape(plantCast, {
      name, space: 'ground', size, dur: 2,
      color, color2, color3, glow: 0,
      close: { size: u => Math.max(0, 1 - u * 1.4) ** 2 },
      p: {
        dx: u => x * length(u), dy: u => y * length(u),
        bow: u => bend * curl * (1 + 0.32 * strength * Math.sin(2 * Math.PI * u + phase)),
        pairs: Math.round(pairs), spread: u => spread * (0.91 + 0.18 * beat(u)),
        blade: u => blade * (0.86 + 0.28 * beat(u)), depth: fx.recoloured(name) ? 1 : depth,
        phase, beat, softness, dew, calm: calm ? 1 : 0,
      },
    });
  }
  fx.sound('wind' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.12 });
}

export default defineEffect({
  id: 'shadow.pulsing-plant',
  title: 'Pulsing plant shadow',
  category: 'shadow',
  use: 'Place at the foot of a magical plant to cast a leafy shadow that swells and darkens with each pulse.',
  find: {
    en: ['pulsing plant shadow on ground', 'breathing foliage silhouette', 'leaf shadows expanding from roots'],
    zh: ['地面上脉动的植物阴影', '呼吸般伸缩的叶影', '枝叶投影'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: 2, release: 0.6,
  extent: 2, extentMax: 2,
  kind: 'shadow', objects: [],
  params: {
    reach: { default: 1, min: 0.74, max: 1.05, about: 'Length of all three shadows from the root.' },
    spread: { default: 0.29, min: 0.17, max: 0.34, about: 'How far the leaves fan out to either side of a stem.' },
    blade: { default: 0.087, min: 0.05, max: 0.115, about: 'Breadth of each pointed leaf.' },
    pairs: { default: 3, min: 1, max: 3, about: 'Pairs of side leaves below each terminal leaf.' },
    pulse: { default: 0.29, min: 0.08, max: 0.4, about: 'Fraction of the resting length traversed in each breath.' },
    curl: { default: 0.094, min: 0.02, max: 0.155, about: 'Bend of the stems between root and tip.' },
    softness: { default: 0.052, min: 0.012, max: 0.115, about: 'Breadth of the penumbra around each leaf.' },
    depth: { default: 0.39, min: 0.2, max: 0.65, about: 'Amount of local light retained in the shaded ground.' },
    dew: { default: 0.42, min: 0.1, max: 1.85, about: 'Size of the sparkles caught within the shade.' },
  },
  variants: {
    groundSparkles: { about: 'Tiny glints twinkle across a patch of deep shade on the ground.', params: { dew: 1.8, depth: 0.23, blade: 0.11, pulse: 0.09, reach: 0.86 } },
    sapling: { about: 'A young plant casts three short, sparse sprays of gently moving shade.', params: { pairs: 1, reach: 0.74, spread: 0.2, curl: 0.04 }, speed: 0.64 },
    thorn: { about: 'Long narrow leaves pulse quickly in the shadow of a thorny bush.', params: { blade: 0.05, spread: 0.34, pulse: 0.4, curl: 0.15, softness: 0.015 }, speed: 1.45 },
  },
  build(fx) { cast(fx, false); },
  reduced(fx) { cast(fx, true); },
});
