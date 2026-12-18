import { defineEffect, ease, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { burst } from '../../shapes/basic.ts';
import { nestingPlate } from '../../shapes/nesting-plate.ts';

type Controls = 'count' | 'radius' | 'spacing' | 'lean' | 'cycles' | 'band' | 'gleam';

function buildTower(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { count, radius, spacing, lean, cycles, band, gleam } = fx.p as Record<Controls, number>;
    const n = Math.round(count);
    const height = (n - 1) * spacing;
    const depth = spacing * 1.39;
    const base = depth * 0.86;
    const side = fx.rand.next() < 0.5 ? -1 : 1;
    const phase = fx.rand.next() * 0.34;
    const strength = lean * side * (calm ? 0.18 : Math.pow(fx.intensity, 0.3));
    const scale = (u: number) => 1 - ease.smooth(Math.min(1, Math.max(0, (u - 0.8) / 0.18)));
    const box = (u: number) => scale(u) === 0 ? 0 : Math.max(0.48, scale(u));
    // A knock travels up the stack. Each higher plate reacts a little later and rocks further.
    const rock = (u: number, level: number) => {
      const t = Math.min(1, u / 0.72);
      const angle = t * TAU * (calm ? 0.8 : cycles) + phase - 0.85 * level;
      return strength * Math.sin(angle + 1.52) * (1 - t) ** 1.55;
    };
    for (let i = 0; i < n; i++) {
      const level = i / (n - 1);
      const inset = radius * (0.985 + 0.03 * fx.rand.next());
      const offset = (fx.rand.next() - 0.5) * radius * 0.044;
      const shine = -0.55 + 0.18 * fx.rand.next();
      fx.shape(nestingPlate, {
        name: 'plates', dur: fx.duration,
        pos: u => [scale(u) * (offset + level ** 1.4 * rock(u, level) * height),
          scale(u) * (base + spacing * i)],
        size: [u => 1.25 * inset * box(u), u => 1.25 * depth * box(u)],
        rot: u => -(0.06 + 0.81 * level) * rock(u, level),
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: { band, shine: u => shine + 0.56 * rock(u, level), shrink: u => Math.min(1, scale(u) / 0.48) },
      });
    }

    // Twin tapered movement marks hug the outer edges even when the host supplies its own dishes.
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 2; j++) {
        fx.ribbon({
          name: 'rattle', dur: fx.duration * 0.68, color: ['secondary', 'accent', 'primary'],
          width: u => (calm ? 0.045 : 0.088) * (1 - u * u) * (1 - j * 0.27),
          taper: s => Math.sin(Math.PI * s),
          path: (s, u) => {
            const a = rock(u * 0.68, 0.85);
            const v = (s - 0.5) * (1 - j * 0.3);
            return [sign * (radius + 0.21 + j * 0.13 - v * v * 0.46) + a * height * 0.74,
              base + height * 0.82 + v * radius * 0.74 - sign * a * radius * 0.67];
          }, glow: 0.16,
        });
      }
    }
    for (let j = 0; j < 2; j++) {
      fx.shape(burst, {
        name: 'glint', at: fx.duration * (0.57 + j * 0.065), dur: fx.duration * 0.19,
        pos: [radius * (0.68 - j * 0.34), base + height + depth * (0.68 + j * 0.53)],
        size: u => gleam * (1 - j * 0.5) * Math.sin(Math.PI * u) ** 2,
        rot: u => 0.12 + (calm ? 0 : u * 0.35), color: 'accent', color2: 'core', glow: 0.45,
        p: { spikes: 4, jitter: 0, inner: 0.22, sharp: 2.1 },
      });
    }
    fx.sound('hit', { volume: 0.32, pitch: 1.6 });
    fx.sound('hit', { at: fx.duration * 0.36 / cycles, volume: 0.19, pitch: 1.85 });
    fx.sound('hit', { at: fx.duration * 0.72 / cycles, volume: 0.1, pitch: 1.69 });
  };
}

export default defineEffect({
  id: 'impact.plate-tower-wobble',
  title: 'Plate tower wobble',
  category: 'impact',
  use: 'Place at the base of a stack of dinner plates when a bump sends the dishes swaying before they settle upright.',
  find: {
    en: ['wobbling plate tower steadying', 'stack of plates rocking', 'dishes rattle then settle', 'balancing crockery', 'swaying saucers'],
    zh: ['一摞盘子摇晃后站稳', '餐盘堆叠晃动', '盘子塔恢复平衡', '碟子摇摆', '餐具碰撞'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 2.25, center: [0, 1.12], extent: 1.88, extentMax: 2.68,
  kind: 'jolt', objects: ['plates'],
  params: {
    count: { default: 9, min: 5, max: 11, about: 'Number of dishes nested in the tower.' },
    radius: { default: 0.97, min: 0.76, max: 1.15, about: 'Half width of each dinner plate in units.' },
    spacing: { default: 0.22, min: 0.16, max: 0.26, about: 'Height added by each nested dish in units.' },
    lean: { default: 0.36, min: 0.13, max: 0.48, about: 'Initial sideways travel as a fraction of the stack height.' },
    cycles: { default: 2.65, min: 1.3, max: 4, about: 'Number of diminishing swings before the dishes come to rest.' },
    band: { default: 0.074, min: 0.03, max: 0.13, about: 'Thickness of the painted bands around each plate.' },
    gleam: { default: 0.3, min: 0.16, max: 0.46, about: 'Size of the glint on the rim when the tower steadies.' },
  },
  variants: {
    banquet: { about: 'A tall tower of gold-trimmed porcelain lurches alarmingly before it balances.', colors: ['#e6f4ff', '#395988', '#feb947'], params: { count: 11, lean: 0.47, spacing: 0.24, band: 0.1 } },
    saucers: { about: 'A short stack of little blue saucers rattles to a quick stop.', colors: ['#99e5f5', '#23377b', '#fff5df'], speed: 1.25, params: { count: 5, radius: 0.77, spacing: 0.17, cycles: 3.6 } },
    stoneware: { about: 'Heavy clay platters rock slowly with a broad painted stripe and no glint.', colors: ['#e99968', '#67344e', '#ffe7ae'], speed: 0.83, params: { radius: 1.13, count: 7, spacing: 0.25, cycles: 1.5, band: 0.126 }, parts: { glint: { off: true } } },
  },
  build: buildTower(false), reduced: buildTower(true),
});
