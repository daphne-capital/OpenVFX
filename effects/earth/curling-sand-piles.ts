import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { sandFold } from '../../shapes/sand-fold.ts';

const smooth = (n: number) => ease.smooth(Math.min(1, Math.max(0, n)));

export default defineEffect({
  id: 'earth.curling-sand-piles',
  title: 'Curling sand piles flattening',
  category: 'earth',
  use: 'Place at ground level where a gust rolls the lips of three little dunes over and leaves a flat bed of sand.',
  find: {
    en: ['curling sand piles flattening', 'rolling sand crests', 'windblown dunes collapse', 'sand heaps spreading flat', 'sand curl settling'],
    zh: ['卷起的沙堆摊平', '沙丘卷曲塌落', '风吹沙堆', '沙粒铺平', '沙丘消散'],
  },
  events: ['land.heavy', 'break.stone'],
  timing: 'once', duration: 2.6, center: [0, 0.72], extent: 2.52, extentMax: 3.22,
  kind: 'grains', objects: [],
  params: {
    radius: { default: 1.12, min: 0.87, max: 1.39, about: 'Half-width of the central heap before the sand spreads.' },
    height: { default: 1.38, min: 0.94, max: 1.67, about: 'Height scale of the three wind-packed crests.' },
    curl: { default: 1, min: 0.68, max: 1.19, about: 'Length and thickness of the overhanging rolls.' },
    spread: { default: 1.38, min: 1.12, max: 1.62, about: 'Width multiplier as each foot fans out across the ground.' },
    settleTime: { default: 1.38, min: 0.98, max: 1.65, about: 'Seconds from the start of each curl to its final flat bed.' },
    count: { default: 75, min: 35, max: 140, about: 'Total loose grains shaken from the three lips.' },
    grainSize: { default: 0.043, min: 0.027, max: 0.067, about: 'Size of the windblown grains and the speckles in the sand.' },
  },
  variants: {
    desert: { about: 'Tall honey dunes roll over slowly with a fine shower of grit.',
      colors: ['#e6a955', '#904722', '#ffe7a1'], params: { height: 1.64, settleTime: 1.62, count: 130, grainSize: 0.032 } },
    wetSand: { about: 'Low compact banks of wet sand fold down quickly with few loose grains.',
      colors: ['#b29175', '#534447', '#f8d9ad'], params: { height: 0.98, curl: 0.71, spread: 1.12, count: 36, settleTime: 1.04 } },
    volcanic: { about: 'Wide charcoal ridges scatter coarse cinders as their deep curls break.',
      colors: ['#6d6170', '#302638', '#ed9968'], params: { radius: 1.33, curl: 1.18, grainSize: 0.065, spread: 1.57 } },
  },
  build(fx) {
    const { radius, height, curl, spread, settleTime, count, grainSize } = fx.p as Record<
      'radius' | 'height' | 'curl' | 'spread' | 'settleTime' | 'count' | 'grainSize', number>;
    const k = Math.sqrt(fx.intensity);
    const leave = (u: number) => smooth((0.98 - u) / 0.22);
    const quiet = fx.reduced;
    const grain = grainSize * k * (fx.look.solid > 0 ? 0.94 : 1.38);
    // Draw the two distant banks first; their slip faces peek above the near one.
    for (const side of [-1, 1, 0]) {
      const name = side === 0 ? 'frontDune' : 'backDunes';
      const offset = (side + fx.rand.range(-0.045, 0.045)) * radius * k;
      const base = side === 0 ? 0 : 0.1 * k;
      const w = radius * k * (side ? 0.78 : 1);
      const h = height * k * (side ? fx.rand.range(0.61, 0.79) : 1) * (quiet ? 0.76 : 1);
      const delay = (side + 1) * 0.135;
      const time = (u: number) => (u * fx.duration - delay) / settleTime;
      const flat = (u: number) => smooth((time(u) - 0.28) / 0.72);
      const halfHeight = (u: number) => h * (1 - 0.88 * flat(u)) * leave(u);
      const span = (u: number) => w * (1 + (spread - 1) * flat(u)) * Math.sqrt(leave(u));
      const x = (u: number) => (offset + w * 0.13 * flat(u)) * Math.sqrt(leave(u));
      fx.shape(sandFold, {
        name, dur: fx.duration, glow: 0,
        pos: u => [x(u), base * (1 - 0.8 * flat(u)) * leave(u) + 0.72 * halfHeight(u)],
        size: [span, halfHeight], color: fx.recoloured(name) ? 'primary' : 'gold', color2: 'secondary', color3: 'accent',
        p: { roll: u => curl * (quiet ? 0.66 : 0.18 + 0.82*smooth(time(u)/0.44)),
          flat, twist: curl, grit: grainSize, facet: fx.rand.angle() },
      });
      // Each spill detaches from a successively lower section of the folding lip.
      for (let j = 0; j < 3; j++) {
        const at = delay + settleTime * (0.32 + j * 0.135);
        const u = (at + 0.035 * settleTime) / fx.duration;
        const y = base * (1 - 0.8 * flat(u)) + halfHeight(u) * (0.93 - j * 0.205);
        const life = Math.sqrt(2 * y / (10 * k + 0.001));
        fx.sprites({
          name: 'spill', sprite: 'disc', count: count * fx.intensity / 9, at, emit: 0.11 * settleTime,
          from: { shape: 'box', w: 0.17*w, h: 0.14*h, at: [x(u) + 0.37*span(u), y] },
          dir: 0.1, spread: 0.72, speed: [0.18*w, (quiet ? 0.56 : 1.12)*w], gravity: 10*k,
          life: [0.76*life, life], size: [0.53*grain, grain], sizeOver: keys([0, 0.3], [0.16, 1], [0.76, 0.89], [1, 0]),
          color: ['core', 'primary', 'secondary'], glow: 0,
        });
      }
      fx.sprites({
        name: 'skips', sprite: 'disc', count: count * fx.intensity * 0.21,
        at: delay + settleTime*0.64, emit: settleTime*0.28, life: [0.22, 0.38],
        from: { shape: 'box', w: w*0.48, h: k*0.09, at: [offset + 0.57*w*spread, 0.09*k] },
        dir: 0.51, spread: 0.73, speed: [0.51*w, (quiet ? 0.88 : 1.46)*w], gravity: 5*k,
        size: [grain*0.44, grain*0.9], sizeOver: fall(0.51, ease.smooth), glow: 0, color: ['accent', 'primary', 'secondary'],
      });
    }
    fx.sound('sweep', { at: 0.2*settleTime, volume: 0.26, pitch: 0.86 });
    fx.sound('heavy', { at: 0.76*settleTime, volume: 0.14, pitch: 1.23 });
  },
});
