import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { brewDrop, carafeGlass, carafeGrip, coffeeFilter, darkBrew } from '../../shapes/coffee-carafe.ts';

const smooth = (v: number) => ease.smooth(clamp01(v));

export default defineEffect({
  id: 'liquid.coffee-carafe', title: 'Coffee dripping into a glass pot', category: 'liquid',
  use: 'Centre on the brewing station as dark drops from a filter fill a marked glass coffee pot.',
  find: {
    en: ['coffee dripping into glass pot', 'drip coffee maker brewing', 'coffee falling into a glass carafe', 'filter coffee drops', 'fresh pot of black coffee'],
    zh: ['咖啡滴入玻璃壶', '滴滤咖啡机', '手冲咖啡', '玻璃咖啡壶', '黑咖啡滴落'],
  },
  kind: 'drops', objects: ['glass', 'handle', 'filter'], events: ['water.splash'],
  timing: 'once', duration: 3.2, extent: 2, extentMax: 2,
  params: {
    breadth: { default: 1, min: 0.73, max: 1.1, about: 'Width of the glass pot and its handle.' },
    spread: { default: 0.34, min: 0.22, max: 0.5, about: 'Half-width of the fluted filter basket.' },
    count: { default: 5, min: 3, max: 8, about: 'Number of coffee drops in the brew.' },
    bead: { default: 0.069, min: 0.048, max: 0.088, about: 'Radius of a drop relative to the pot height.' },
    flight: { default: 0.46, min: 0.31, max: 0.58, about: 'Seconds for the first drop to meet the coffee at normal gravity.' },
    depth: { default: 0.43, min: 0.19, max: 0.54, about: 'Rise of the brew after the full run of drops.' },
    roast: { default: 0.44, min: 0.24, max: 0.8, about: 'Light passing through the coffee, from dark to light roast.' },
    ripple: { default: 0.026, min: 0.009, max: 0.047, about: 'Height and spread of the disturbance at each impact.' },
  },
  variants: {
    slowDrip: { about: 'Three thick drops leave a short dark brew in a slim server.', speed: 0.76,
      params: { breadth: 0.76, count: 3, spread: 0.24, depth: 0.21, roast: 0.27, flight: 0.57, bead: 0.085 } },
    breakfast: { about: 'A broad filter delivers a quick succession of drops for a full breakfast pot.', speed: 1.18,
      params: { breadth: 1.09, spread: 0.49, count: 8, depth: 0.54, flight: 0.33, bead: 0.054, ripple: 0.044, roast: 0.61 } },
    milkTea: { about: 'A warm milky tea drips into a pink glass server with gentle ripples.',
      colors: ['#ffc591', '#913541', '#ff94a6', '#fff6db'], params: { depth: 0.34, roast: 0.79, count: 4, ripple: 0.012 } },
  },
  build(fx) {
    const { breadth, spread, count, bead, flight, depth, roast, ripple } = fx.p as Record<
      'breadth' | 'spread' | 'count' | 'bead' | 'flight' | 'depth' | 'roast' | 'ripple', number>;
    const radius = 2 * Math.sqrt(fx.intensity);
    const duration = fx.duration;
    const calm = fx.reduced;
    const size = (t: number) => radius * (0.17 + 0.83 * smooth(t / 0.22)) * (1 - smooth((t - 2.69) / 0.42));
    const frame = (u: number) => size(u * duration);
    const countNow = Math.max(2, Math.min(10, Math.round(count * Math.sqrt(fx.intensity) * (calm ? 0.65 : 1))));
    const offset = fx.rand.range(-0.025, 0.025);
    const shine = fx.rand.range(-1, 1);
    const start = -0.638;
    const wind = fx.look.wind / (2 * Math.max(radius, 0.001));
    const accel = (0.554 - bead - start) * fx.look.gravity / (flight * flight);
    const hits: { t: number; x: number }[] = [];
    fx.shape(coffeeFilter, { name: 'filter', dur: duration, size: frame, color: 'accent', color2: 'secondary', color3: 'core',
      p: { spread }, glow: 0 });

    // Solve contacts in release order. Each successful landing adds one measure to the pool.
    for (let i = 0; i < countNow; i++) {
      const release = 0.35 + 1.66 * i / (countNow - 1) + fx.rand.range(-0.019, 0.019);
      const grow = 0.177;
      const at = release - grow;
      const r = bead * fx.rand.range(0.92, 1.06);
      const x = offset + fx.rand.range(-0.012, 0.012);
      const top = 0.554 - r;
      const level = start + depth * hits.length / countNow;
      const travel = accel > 0 ? Math.sqrt((top - level) / accel) : Infinity;
      const hit = release + travel;
      const landing = x + wind * Math.min(travel, duration) ** 2;
      const lands = hit < 2.68 && Math.abs(landing) < 0.32 * breadth;
      const life = grow + Math.min(lands ? travel : 0.61, Math.sqrt(0.87 / Math.max(0.001, Math.abs(wind))),
        Math.sqrt((accel < 0 ? 0.35 : 1.23) / Math.max(0.001, Math.abs(accel))));
      const age = (u: number) => Math.max(0, u * life - grow);
      const form = (u: number) => smooth(u * life / grow);
      const scale = (u: number) => r * size(at + u * life) * Math.sqrt(form(u)) * (1 - smooth((u - (lands ? 0.94 : 0.77)) / (lands ? 0.06 : 0.23)));
      fx.shape(brewDrop, {
        name: 'drops', at, dur: life, color: fx.recoloured('drops') ? 'primary' : 'gold', color2: 'core', glow: 0,
        pos: u => { const s = size(at + u * life); return [s * (-0.11 + x + wind * age(u) ** 2), s * (0.554 - r * form(u) - accel * age(u) ** 2)]; },
        size: [scale, u => scale(u) * (1.22 + (calm ? 0.05 : 0.5) * smooth(age(u) / 0.3))],
        p: { pinch: u => 1 - 0.8 * smooth(age(u) / 0.21) },
      });
      if (lands) {
        hits.push({ t: hit, x: landing / breadth });
        fx.sound('pop', { at: hit, volume: 0.18, pitch: 0.83 + 0.52 * (i / countNow) + fx.rand.range(-0.035, 0.035) });
      }
    }
    const height = (t: number) => start + depth * hits.reduce((sum, h) => sum + smooth((t - h.t) / 0.18), 0) / countNow;
    const last = (t: number) => hits.reduce((prev, h) => h.t <= t ? h : prev, { t: -1, x: 0 });
    const ageSince = (t: number) => t - last(t).t;
    fx.shape(darkBrew, { name: 'coffee', dur: duration, size: frame,
      color: fx.recoloured('coffee') ? 'primary' : 'gold', color2: 'accent', color3: 'core', glow: 0,
      p: { breadth, roast, level: u => height(duration * u), origin: u => last(duration * u).x,
        phase: u => ageSince(duration * u) * 20,
        wave: u => ripple * (calm ? 0.14 : 1) * (1 - smooth(ageSince(duration * u) / 0.45)) },
    });
    for (const { t, x } of hits) {
      const dur = 0.34;
      const span = (u: number) => size(t + dur * u) * (0.07 + (0.17 + 3 * ripple) * ease.outCubic(u)) * breadth;
      fx.shape(ring, { name: 'ripples', at: t, dur, color: fx.recoloured('ripples') ? 'accent' : 'gold', color2: 'core', glow: 0.09,
        size: [span, u => span(u) * 0.194], pos: u => { const s = size(t + u * dur); return [s * (-0.11 + x * breadth), s * height(t + u * dur)]; },
        p: { radius: 0.81, width: u => (calm ? 0.15 : 0.32) * (1 - smooth(u)), bloom: 0 }, alpha: u => 1 - smooth(u),
      });
    }
    fx.shape(carafeGrip, { name: 'handle', dur: duration, size: frame, color: 'secondary', color2: 'accent', color3: 'core',
      p: { breadth, grip: 0.063 }, glow: 0 });
    fx.shape(carafeGlass, { name: 'glass', dur: duration, size: frame, color: 'primary', color2: 'secondary', color3: 'core', glow: 0.07,
      p: { breadth, rim: 0.021, shine: u => shine + (calm ? 0 : 0.72) * smooth((u - 0.64) / 0.18) } });
  },
});
