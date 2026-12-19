import { defineEffect, ease, clamp01 } from '../../core/index.ts';
import { cavePool, caveShaft, dripstone, grotto } from '../../shapes/light-cave-relight.ts';

const duration = 3.6;
const smooth = (u: number, a: number, b: number) => ease.smooth(clamp01((u - a) / (b - a)));

export default defineEffect({
  id: 'light.cave-relight',
  title: 'Cave lights fade then relight',
  category: 'light',
  use: 'Place at the middle of a cave floor when the light drains from its crystal pools and returns down the passage.',
  find: {
    en: ['cave lights fade then relight', 'cavern lights dim and come back', 'underground crystal blackout', 'pools of light return in a grotto'],
    zh: ['洞穴灯光渐暗后重新亮起', '岩洞水晶熄灭再发光', '地底光斑依次复明'],
  },
  events: ['checkpoint'],
  elemental: true,
  timing: 'once', duration,
  center: [0, 1], extent: 3.45, extentMax: 4.15,
  kind: 'glow', objects: ['cavern', 'crystals'],
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of separately lit pools.' },
    span: { default: 1.75, min: 1.35, max: 2.18, about: 'Distance from the middle to either outside crystal.' },
    radius: { default: 0.85, min: 0.57, max: 1.04, about: 'Half width of the reflected light before fitting it between its neighbours.' },
    depth: { default: 0.31, min: 0.18, max: 0.46, about: 'Depth of the wet floor reflections.' },
    relief: { default: 1, min: 0.48, max: 1.35, about: 'Length of the stone teeth around the crystals.' },
    drop: { default: 0.57, min: 0.39, max: 0.76, about: 'Half length of the crystals hanging from the ceiling.' },
    outage: { default: 0.14, min: 0.06, max: 0.18, about: 'Fraction of the play spent in darkness before the first light returns.' },
    stagger: { default: 0.12, min: 0, max: 0.17, about: 'Fraction of the play between the first and last relight, 0 for simultaneous light.' },
  },
  variants: {
    iceVault: { about: 'Five narrow blue reflections race across a tall fringe of ice.', colors: ['#52cdff', '#364caa', '#8effef'], params: { count: 5, span: 2.12, depth: 0.23, relief: 1.28, stagger: 0.17 } },
    emberHollow: { about: 'Two amber lights slowly warm a low chamber after a long blackout.', colors: ['#ff962d', '#993057', '#ffdf64'], speed: 0.82, params: { count: 2, span: 1.4, radius: 1.04, relief: 0.55, outage: 0.18 } },
    moonwell: { about: 'Violet shafts return together in deep pools under short crystals.', colors: ['#976aff', '#4c3896', '#ff9edd'], params: { drop: 0.4, depth: 0.45, stagger: 0, outage: 0.09 } },
  },
  build(fx) {
    const { count, span, radius, depth, relief, drop, outage, stagger } = fx.p as Record<
      'count' | 'span' | 'radius' | 'depth' | 'relief' | 'drop' | 'outage' | 'stagger', number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, 1);
    const back = 0.32 + outage;
    const leave = (u: number) => 1 - smooth(u, 0.82, 0.97);
    const light = (u: number, offset: number) => 1 - smooth(u, 0.07 + offset * 0.25, 0.32 + offset * 0.25)
      + smooth(u, back + offset, back + offset + 0.095);
    const width = radius * Math.min(1, span / (n - 1) / 0.82);
    const wall = span + 1.58;
    fx.shape(grotto, {
      name: 'cavern', dur: duration, pos: u => [0, leave(u)],
      size: [u => wall * leave(u), u => 2.24 * leave(u)],
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { relief, phase, power: u => light(u, stagger * 0.5) },
    });
    for (let i = 0; i < n; ++i) {
      const f = i / (n - 1);
      const x = span * (2 * f - 1);
      const h = drop * fx.rand.range(0.79, 1.09);
      const tip = 2.56 - 0.25 * Math.abs(x / span) - 1.88 * h;
      const beam = width * fx.rand.range(0.82, 1.03);
      const offset = f * stagger;
      const power = (u: number) => light(u, offset) * (1 - smooth(u, 0.81, 0.955));
      const reach = (u: number) => Math.sqrt(power(u));
      const lit = (u: number) => k * power(u);
      const colour = i % 2 === 0 ? 'primary' : 'accent';
      const ripple = fx.rand.range(0, 6.28);
      fx.shape(caveShaft, {
        name: 'shafts', dur: duration, pos: u => [x * leave(u), tip * (1 - 0.5 * reach(u)) * leave(u)],
        size: [u => beam * reach(u) * leave(u), u => (tip * 0.5 + 0.06) * reach(u) * leave(u)],
        color: 'secondary', color2: colour, color3: 'core', p: { power: u => k * (0.48 + 0.52 * power(u)) }, glow: 0.58,
      });
      fx.shape(cavePool, {
        name: 'pools', dur: duration, space: 'ground', pos: u => [x * leave(u), 0],
        size: [u => beam * reach(u) * leave(u), u => depth * Math.min(1, beam / 0.71) * reach(u) * leave(u)],
        color: 'secondary', color2: colour, color3: 'core', glow: 0.46,
        p: { power: lit, phase: u => ripple + u * 5 },
      });
      fx.shape(dripstone, {
        name: 'crystals', dur: duration, pos: u => [x * leave(u), (tip + h * 0.93) * leave(u)],
        size: [u => (0.12 + 0.17 * beam) * leave(u), u => h * leave(u)],
        color: 'secondary', color2: colour, color3: 'core', glow: 0.24,
        p: { lean: fx.rand.range(-0.2, 0.2), power: lit },
      });
      fx.light({ name: 'pools', dur: duration, pos: [x, 0], radius: beam * 1.65, intensity: lit, color: colour });
    }
    fx.sound('sparkle', { at: 0.08 * duration, volume: 0.16, pitch: 0.72 });
    fx.sound('sparkle', { at: (back + 0.045) * duration, volume: 0.37, pitch: 1.08 });
  },
});
