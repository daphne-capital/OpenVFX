import { defineEffect, ease } from '../../core/index.ts';
import { clamp01 } from '../../core/curve.ts';
import { ring } from '../../shapes/basic.ts';
import { skipGleam, skipOre, skipShell } from '../../shapes/mine-tub-hoist.ts';

export default defineEffect({
  id: 'tech.mine-tub-hoist',
  title: 'Sparkling mine tub hoist',
  category: 'tech',
  use: 'Place at the starting rim of a loaded mine tub when a winch lifts a haul of gems up the shaft.',
  find: {
    en: ['cable lifting sparkling mine tub', 'ore bucket hoist', 'mining skip on a wire rope', 'winch hauling glittering crystals'],
    zh: ['钢缆吊起闪闪发光的矿斗', '矿井提升机', '吊运宝石矿桶', '绞车吊斗'],
  },
  events: ['pickup.gem', 'pickup.item'],
  timing: 'once', duration: 2, extent: 2.15, extentMax: 2.6, center: [0, 1.12],
  kind: 'cord', objects: ['tub', 'ore', 'sling'],
  params: {
    width: { default: 1.13, min: 0.84, max: 1.33, about: 'Half span of the tub and its sling in units.' },
    depth: { default: 1, min: 0.68, max: 1.25, about: 'Depth of the steel hopper relative to its width.' },
    grade: { default: 1, min: 0.65, max: 1.3, about: 'Height of the exposed crystals above the rim.' },
    travel: { default: 1.56, min: 0.85, max: 1.98, about: 'Vertical distance the winch pulls the load.' },
    haul: { default: 0.61, min: 0.44, max: 0.69, about: 'Fraction of the play spent reeling in the cable.' },
    sway: { default: 0.13, min: 0, max: 0.32, about: 'Swing of the load in units, 0 for a straight lift.' },
    gauge: { default: 0.087, min: 0.056, max: 0.145, about: 'Thickness of the hauling line in units.' },
    count: { default: 12, min: 6, max: 20, about: 'Number of glints that cross the load during the lift.' },
    sparkle: { default: 0.3, min: 0.17, max: 0.42, about: 'Length of each star point relative to the tub.' },
  },
  variants: {
    goldRush: { about: 'A wide, overflowing haul with a shower of gold reflections.', colors: ['#c28946', '#583751', '#ffcc35', '#fffac7'], params: { grade: 1.3, count: 19, width: 1.31 } },
    quarry: { about: 'A deep iron skip on a heavy wire rises slowly with just a few glints.', colors: ['#8faab1', '#384562', '#ff8952'], params: { depth: 1.24, gauge: 0.14, count: 6, grade: 0.73, sway: 0.04 }, speed: 0.8 },
    quickSilver: { about: 'A small silver pail swings out on a fast, long pull.', colors: ['#c8eaff', '#36539c', '#74fbe3'], params: { width: 0.86, travel: 1.94, sway: 0.3, haul: 0.46 }, speed: 1.25 },
  },
  build(fx) {
    const { width, depth, grade, travel, haul, sway, gauge, count, sparkle } = fx.p as Record<
      'width' | 'depth' | 'grade' | 'travel' | 'haul' | 'sway' | 'gauge' | 'count' | 'sparkle', number>;
    const calm = fx.reduced;
    const sign = fx.rand.next() < 0.5 ? -1 : 1;
    const phase = fx.rand.next() * 0.6;
    const show = (u: number) => ease.smooth(clamp01(u / 0.115)) * ease.smooth(clamp01((0.98 - u) / 0.15));
    const size = (u: number) => width * show(u);
    const progress = (u: number) => clamp01((u - 0.13) / haul);
    const x = (u: number) => calm ? 0 : sign * sway * Math.sin(10.5 * u + phase) * show(u) * (1 - 0.74 * u);
    const y = (u: number) => {
      const p = progress(u);
      if (calm) return travel * (0.32 + 0.36 * ease.smooth(p));
      const stop = Math.max(0, u - 0.13 - haul);
      return travel * (ease.smooth(p) + 0.036 * Math.sin(39 * stop) * Math.exp(-15 * stop));
    };
    const rim = (u: number) => [x(u), y(u)] as const;
    const eye = (u: number) => y(u) + 0.82 * size(u);
    const ceiling = travel + 1.54;
    const line = (s: number, u: number) => [x(u) * (1 - s), eye(u) + s * (ceiling - eye(u)) * show(u)] as const;
    fx.ribbon({ name: 'cable', path: line, width: u => gauge * show(u), alpha: show, taper: () => 1, segments: 4, color: 'secondary' });
    fx.ribbon({ name: 'cable', path: (s, u) => {
      const [a, b] = line(s, u);
      return [a - 0.19 * gauge * show(u), b];
    }, width: u => 0.34 * gauge * show(u), alpha: show, taper: () => 1, segments: 4, color: ['accent', 'primary'] });
    for (const side of [-1, 1]) {
      fx.ribbon({ name: 'sling', path: (s, u) => [x(u) + side * 0.81 * s * size(u), eye(u) - 0.87 * s * size(u)],
        width: u => (gauge * 0.65 + width * 0.032) * show(u), alpha: show, segments: 3, taper: () => 1, color: ['secondary', 'primary', 'secondary'] });
    }
    fx.shape(ring, { name: 'sling', pos: u => [x(u), eye(u)], size: u => 0.147 * size(u), color: 'accent', color2: 'secondary', p: { radius: 0.61, width: 0.41, bloom: 0 } });
    fx.shape(skipOre, { name: 'ore', pos: rim, size, color: 'accent', color2: 'primary', color3: 'core', p: { grade } });
    fx.shape(skipShell, { name: 'tub', pos: rim, size, color: 'primary', color2: 'secondary', color3: 'accent', p: { depth } });

    // The stars stay pinned to the load even when a game adds wind or elemental lift.
    const flashes = Math.max(3, Math.round(count * Math.sqrt(fx.intensity) * (calm ? 0.5 : 1)));
    for (let i = 0; i < flashes; i++) {
      const start = 0.045 + (i + fx.rand.next() * 0.5) * 0.69 / flashes;
      const length = calm ? 0.23 : 0.13 + 0.07 * fx.rand.next();
      const atRim = i % 4 === 3;
      const dx = atRim ? (i % 8 === 3 ? 0.76 : -0.76) : ((i * 3) % 5 - 2) * 0.285 + 0.12 * (fx.rand.next() - 0.5);
      const dy = atRim ? -0.014 : grade * (0.46 - 0.23 * Math.abs(dx)) + 0.16 * fx.rand.next();
      const reach = sparkle * (0.68 + 0.57 * fx.rand.next());
      const age = (u: number) => start + length * u;
      fx.shape(skipGleam, { name: 'glints', at: start * fx.duration, dur: length * fx.duration,
        pos: u => [x(age(u)) + dx * size(age(u)), y(age(u)) + dy * size(age(u))],
        size: u => reach * size(age(u)) * Math.sin(Math.PI * u) ** 2, rot: u => calm ? 0 : 0.55 * (u - 0.5),
        color: 'core', color2: 'accent', glow: 0.65 });
    }
    fx.sound('hit', { at: 0.13 * fx.duration, pitch: 0.74, volume: 0.33 });
    fx.sound('hit', { at: (0.13 + haul) * fx.duration, pitch: 1.46, volume: 0.23 });
    fx.feel({ at: (0.13 + haul) * fx.duration, shake: 0.055 });
  },
});
