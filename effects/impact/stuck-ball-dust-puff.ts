import { defineEffect, ease, keys } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.stuck-ball-dust-puff',
  title: 'Stuck ball dust puff',
  category: 'impact',
  use: 'Play at the ground contact when a ball tries to roll out of a rut but only kicks up two little banks of dust.',
  find: {
    en: ['stuck ball dust puff', 'ball wedged in dirt', 'trapped ball wiggle', 'jammed marble kicks up dust', 'ball stuck in sand'],
    zh: ['球卡住扬尘', '小球陷在沙里', '球被卡住', '原地打滑冒灰', '弹珠陷入泥土'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 0.86,
  extent: 1.62, extentMax: 2.25, center: [0, 0.3],
  kind: 'vapour', objects: ['ball', 'rut'],
  params: {
    radius: { default: 0.42, min: 0.29, max: 0.56, about: 'Radius of the ball and the spacing of the two dust vents.' },
    rock: { default: 0.46, min: 0.14, max: 0.85, about: 'Angle the stripe twists through as the ball strains against the rut.' },
    count: { default: 7, min: 3, max: 12, about: 'Number of rolling dust lobes on each side.' },
    size: { default: 0.22, min: 0.14, max: 0.3, about: 'Half width of the largest dust curls.' },
    speed: { default: 3.7, min: 2.2, max: 5, about: 'Speed at which the compressed dust escapes sideways.' },
    spread: { default: 0.52, min: 0.22, max: 0.86, about: 'Opening angle of the dust fans above the ground.' },
    lift: { default: 2.6, min: 1, max: 4.5, about: 'Buoyancy of the loose dust once its outward motion slows.' },
    grit: { default: 6, min: 2, max: 11, about: 'Number of loose grains thrown clear of each lip.' },
  },
  variants: {
    bunker: { about: 'A golf ball buried in pale sand throws two broad fans of grit.', colors: ['#e9b86c', '#a46435', '#ffe9ba'], params: { radius: 0.31, spread: 0.82, grit: 11, speed: 4.7 } },
    clay: { about: 'A heavy ball strains slowly in tight clumps of red clay.', colors: ['#d97848', '#772f2b', '#ffba79'], speed: 0.79, params: { radius: 0.54, size: 0.29, speed: 2.4, lift: 1.2, count: 4 } },
    looseChalk: { about: 'A quick twist sends a fine cloud of chalk curling high above the contact.', colors: ['#bcd8ec', '#607799', '#f7fbff'], speed: 1.22, params: { rock: 0.8, count: 12, size: 0.17, lift: 4.5, grit: 3 } },
  },
  build(fx) {
    const { radius, rock, count, size, speed, spread, lift, grit } = fx.p as Record<'radius' | 'rock' | 'count' | 'size' | 'speed' | 'spread' | 'lift' | 'grit', number>;
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const puff = size * (1 + 0.78 * fx.look.edge);
    const cant = fx.rand.range(-0.32, 0.32);
    const turn = keys([0, 0], [0.14, 1], [0.28, -0.62], [0.42, 0.35], [0.6, -0.08], [0.76, 0], [1, 0]);
    const hold = keys([0, 0.78], [0.11, 1], [0.65, 1], [0.8, 0.82], [0.96, 0], [1, 0]);
    const dur = 0.69;
    const y = 0.73 * r;
    // The stripe turns but the hub never advances. Both lips stay in front of the ball.
    fx.shape(disc, { name: 'ball', dur, pos: [0, y], size: u => r * hold(u) / 0.68,
      p: { radius: 0.68, hole: -0.1 }, color: 'secondary', glow: 0 });
    fx.shape(disc, { name: 'ball', dur, pos: [-0.09 * r, y + 0.1 * r], size: u => r * hold(u) * 0.825 / 0.68,
      p: { radius: 0.68, hole: -0.1 }, color: 'primary', glow: 0 });
    fx.ribbon({ name: 'ball', dur, color: 'accent', width: u => 0.24 * r * hold(u),
      path: (s, u) => {
        const a = cant + rock * turn(u);
        const x = (2 * s - 1) * 0.92, h = 0.36 * (1 - x * x) - 0.13;
        const b = r * hold(u);
        return [b * (x * Math.cos(a) - h * Math.sin(a)), y + b * (x * Math.sin(a) + h * Math.cos(a))];
      }, taper: s => 0.45 + 0.55 * Math.sin(Math.PI * s), glow: 0 });
    fx.ribbon({ name: 'ball', dur, color: 'core', glow: 0,
      path: (s, u) => [r * hold(u) * (-0.55 + 0.4 * s), y + r * hold(u) * (0.39 + 0.2 * s + 0.05 * Math.sin(Math.PI * s))],
      width: u => 0.18 * r * hold(u), taper: s => Math.sin(Math.PI * s) });
    for (const side of [-1, 1]) {
      const a = fx.rand.range(0.32, 0.48);
      const at = side < 0 ? 0.045 : 0.095;
      const x = side * r * 0.78;
      fx.ribbon({ name: 'rut', dur, color: ['secondary', 'accent', 'secondary'], glow: 0,
        path: s => [side * r * (0.12 + 1.6 * s), r * (0.38 * Math.sin(Math.PI * s) - 0.12)],
        width: u => 0.48 * r * hold(u), taper: s => Math.sin(Math.PI * s) });
      fx.sprites({ name: 'dust', sprite: 'puff', at, emit: 0.105, count: count * fx.intensity,
        from: { shape: 'point', at: [x, 0.19 * r] }, dir: side < 0 ? Math.PI - a : a, spread,
        life: [0.42, 0.63], speed: [speed * 0.5, speed], drag: 3.9, gravity: -lift,
        size: [puff * 0.62, puff], sizeOver: keys([0, 0.27], [0.28, 1], [0.6, 0.93], [1, 0]),
        alphaOver: u => 1 - u * u, color: ['accent', 'primary', 'secondary'], glow: 0 });
      fx.sprites({ name: 'grit', sprite: 'mote', at, emit: 0.06, count: grit * fx.intensity,
        from: { shape: 'point', at: [x, 0.23 * r] }, dir: side < 0 ? Math.PI - 0.72 : 0.72,
        spread: 0.76 * spread, life: [0.24, 0.43], speed: [0.77 * speed, 1.16 * speed], drag: 1.7, gravity: 11,
        size: [0.034, 0.062], sizeOver: u => 1 - ease.inCubic(u), color: ['core', 'accent', 'secondary'], glow: 0 });
    }
    fx.feel({ shake: 0.045 });
    fx.sound('hit', { volume: 0.34 });
  },
});
