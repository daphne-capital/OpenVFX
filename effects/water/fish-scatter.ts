import { defineEffect, fall, keys } from '../../core/index.ts';
import { shoalSwell, skippingFish } from '../../shapes/fish-scatter.ts';

type Fx = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function scatter(fx: Fx, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const reach = p.radius! * k;
  const travel = calm ? 0.48 : 1;
  const phase = fx.rand.range(0, 1) * 6.28;
  const swell = (row: number) => {
    const width = reach * (1 - 0.09 * Math.abs(row));
    const depth = p.depth! * k;
    const open = keys([0, 0], [0.12, 1], [0.69, 1], [0.84, 0.78], [0.97, 0]);
    fx.shape(shoalSwell, {
      name: 'waves', dur: 1.55, size: [(u) => width * Math.sqrt(open(u)), (u) => open(u) * depth],
      pos: u => [0, row * depth * 0.6 * open(u)],
      color: row === 0 ? 'primary' : 'secondary',
      color2: row === -1 ? 'accent' : row === 0 ? 'secondary' : 'primary', color3: 'core',
      p: { phase: u => phase + row * 2.3 + (row === 1 ? -1 : 1) * travel * u * 7, chop: p.chop! },
    });
  };
  swell(1);
  swell(0);
  const n = Math.round(p.count!);
  for (let i = 0; i < n; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const rank = Math.floor(i / 2);
    const launch = 0.04 + rank * p.stagger! + fx.rand.range(0, 1) * 0.052;
    const flight = (0.85 - rank * 0.085 + fx.rand.range(0, 1) * 0.06);
    const start = side * reach * (0.045 + 0.03 * fx.rand.range(0, 1));
    const run = side * reach * (0.73 - 0.133 * rank + 0.06 * fx.rand.range(0, 1)) * travel;
    const height = k * p.height! * (1 - 0.24 * rank) * (0.87 + 0.16 * fx.rand.range(0, 1)) * travel;
    const size = p.size! * k * (1 - rank * 0.11) * (0.9 + fx.rand.range(0, 1) * 0.18);
    const growth = keys([0, 0], [0.13, 1], [0.86, 1], [1, 0]);
    fx.shape(skippingFish, {
      name: 'fish', at: launch, dur: flight,
      pos: u => [start + run * u, 4 * height * u * (1 - u)],
      rot: u => side * Math.atan2(3.3 * height * (1 - 2 * u), Math.abs(run)),
      size: u => growth(u) * size, color: 'secondary', color2: 'accent', color3: 'core',
      p: { side, beat: u => travel * 0.13 * Math.sin(phase + u * 19 + i) },
    });
    // One continuous curved splash, from the inner lip to the taller outer lip.
    const splash = k * (0.8 + p.drops! / 55) * (calm ? 0.65 : 1);
    fx.ribbon({
      name: 'splashes', at: launch + flight, dur: 0.36,
      path: (s, u) => {
        const t = 2 * s - 1;
        return [start + run + side * splash * t * (0.11 + 0.3 * Math.abs(t)) * (0.5 + u),
          splash * (0.06 + (0.45 + t * 0.12) * Math.abs(t) * (1 - (u - 0.38) ** 2 * 2.4))];
      },
      width: keys([0, 0], [0.21, 0.165 * splash], [0.6, 0.09 * splash], [1, 0]),
      taper: s => 1 - 0.8 * Math.abs(2 * s - 1), color: ['core', 'primary', 'secondary', 'primary', 'core'],
    });
  }
  for (const side of [-1, 1]) {
    fx.sprites({
      name: 'spray', sprite: 'spark', count: p.drops! * fx.intensity, emit: 0.19, life: [0.29, 0.58],
      dir: Math.PI / 2 - side * 0.54, spread: 0.43, speed: [3.8 * k * travel, p.speed! * k * travel],
      gravity: 13 * k * travel, size: [0.05, 0.105], aspect: [1.25, 2.3], sizeOver: fall(0.62),
      color: ['core', 'primary', 'accent'], glow: 0.23,
    });
  }
  swell(-1);
  fx.sound('splash' as Parameters<typeof fx.sound>[0]);
}

export default defineEffect({
  id: 'water.fish-scatter', title: 'Fish scatter', category: 'water',
  use: 'Play at the sea surface when a disturbance sends a school of fish leaping in opposite directions through the spray.',
  find: {
    en: ['sea animals scatter with spray', 'startled fish school', 'fish leap out of water', 'scattering shoal', 'flying fish splash'],
    zh: ['海洋动物四散溅起水花', '鱼群受惊', '鱼跃出水', '飞鱼跳跃', '海面浪花'],
  },
  events: ['water.splash'], timing: 'once', duration: 1.6, extent: 3.1, extentMax: 4.2,
  kind: 'spray', objects: ['fish', 'waves'],
  params: {
    count: { default: 6, min: 2, max: 8, about: 'Number of fish breaking the surface.' },
    size: { default: 0.47, min: 0.32, max: 0.62, about: 'Half-length of the leading fish.' },
    height: { default: 2, min: 1.3, max: 2.65, about: 'Height of the leading leap above the sea.' },
    radius: { default: 2.95, min: 2.3, max: 3.85, about: 'Width from the disturbance to the edge of the swell.' },
    stagger: { default: 0.095, min: 0.055, max: 0.13, about: 'Seconds between successive pairs of fish taking off.' },
    drops: { default: 21, min: 10, max: 34, about: 'Drops per spray fan; larger fans also raise the landing splashes.' },
    speed: { default: 5.8, min: 4, max: 6.6, about: 'Launch speed of the fastest spray droplets.' },
    depth: { default: 0.35, min: 0.22, max: 0.49, about: 'Depth of each rolling band of water.' },
    chop: { default: 1, min: 0.4, max: 1.35, about: 'Steepness of the wave crests.' },
  },
  variants: {
    sea: {
      about: 'Slow blue swells and broken whitecaps for a stretch of open sea without fish.',
      parts: { fish: { off: true }, splashes: { off: true }, spray: { off: true } },
      params: { radius: 3.8, depth: 0.49, chop: 1.2 }, colors: ['#129fb7', '#175398', '#ecffff'], speed: 0.45,
    },
    reef: {
      about: 'Two large coral fish jump high above a turquoise reef.',
      params: { count: 2, size: 0.62, height: 2.5, drops: 13 },
      parts: { fish: { colors: ['#ec5033', '#ffae32', '#fff8b2'] }, waves: { colors: ['#0fb995', '#116baa', '#d7ffff'] } },
    },
    minnows: {
      about: 'A dense silver school skims low over choppy water in a hurry.',
      params: { count: 8, size: 0.33, height: 1.36, stagger: 0.065, drops: 29, chop: 1.3 },
      colors: ['#32bfda', '#324796', '#9bdafa', '#f5ffff'], speed: 1.28,
    },
  },
  build(fx) { scatter(fx, false); },
  reduced(fx) { scatter(fx, true); },
});
