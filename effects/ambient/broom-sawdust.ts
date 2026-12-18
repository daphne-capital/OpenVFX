import { defineEffect, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'ambient.broom-sawdust',
  title: 'Broom sweeping an arc of sawdust',
  category: 'ambient',
  kind: 'grains',
  objects: ['broom'],
  use: 'Place at the near edge of a workshop floor pile as a broom sweeps the shavings to the right.',
  find: {
    en: ['broom sweeping arc of sawdust', 'sweeping up wood shavings', 'woodshop floor cleanup', 'brush scattering wood chips', 'sawdust crescent'],
    zh: ['扫帚扫出弧形木屑', '扫地上的锯末', '清扫木工房', '扫把拨开木刨花'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1.55,
  center: [0.12, 0.82], extent: 2.15, extentMax: 2.85,
  params: {
    reach: { default: 1.36, min: 0.95, max: 1.76, about: 'Half the width of the sweeping stroke.' },
    depth: { default: 0.68, min: 0.34, max: 0.96, about: 'Depth of the crescent raked into the shavings.' },
    stroke: { default: 0.82, min: 0.6, max: 0.96, about: 'Seconds it takes the broom to cross the pile.' },
    fan: { default: 0.4, min: 0.28, max: 0.54, about: 'Half width of the flared straw tips.' },
    handle: { default: 1.17, min: 0.78, max: 1.46, about: 'Length of the shaft above the twine.' },
    count: { default: 17, min: 10, max: 24, about: 'Number of clumps caught by the broom.' },
    grain: { default: 0.056, min: 0.036, max: 0.077, about: 'Size of the sawdust grains and wood curls.' },
    kick: { default: 1, min: 0.52, max: 1.36, about: 'Speed of the flakes flicked out by the straw.' },
  },
  variants: {
    pine: { about: 'A wide slow pass through heaps of pale pine curls.', colors: ['#eab65b', '#8f5028', '#ffde91', '#fff4cf'], params: { count: 24, grain: 0.074, fan: 0.54, stroke: 0.95 } },
    walnut: { about: 'A brisk hand brush gathers dark walnut grit in a tight curve.', colors: ['#b86a43', '#633a30', '#efa566'], params: { reach: 0.97, handle: 0.78, stroke: 0.61, fan: 0.29, depth: 0.82 } },
    fineDust: { about: 'A low broad stroke leaves a fine shallow crescent without flying chips.', params: { reach: 1.62, grain: 0.038, depth: 0.36, count: 22 }, parts: { chips: { off: true } } },
  },
  build(fx) {
    const { reach, depth, stroke, fan, handle, count, grain, kick } = fx.p as Record<
      'reach' | 'depth' | 'stroke' | 'fan' | 'handle' | 'count' | 'grain' | 'kick', number>;
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const span = reach * k * (calm ? 0.67 : 1);
    const travel = (t: number) => -Math.cos(Math.PI * Math.min(1, Math.max(0, t)));
    const floor = (x: number) => k * depth * x * x;
    const n = Math.round(count);
    const start = 0.08;
    const width = grain * k;
    const grit = grain * (1 - 0.31 * fx.look.solid);
    const end = start + stroke;

    // The strands rake parallel furrows along the outside of the turn.
    for (let j = 0; j < 3; j++) {
      const phase = fx.rand.angle();
      fx.ribbon({
        name: 'ridge', dur: 1.49, segments: 40, glow: 0,
        path: s => {
          const x = s * 2 - 1;
          return [span * x + width * j * x, floor(x) - width * (1.6 * j + 0.3 * Math.sin(37 * s + phase))];
        },
        head: u => (1 + travel((1.49 * u - start) / stroke)) / 2,
        tail: u => (1 + travel((1.49 * u - end) / (1.49 - end))) / 2,
        width: u => width * (1.9 - 0.43 * j) * Math.min(1, 5 * (1 - u)),
        taper: s => Math.sin(Math.PI * s) ** 0.45 * Math.max(0, 0.55 + 0.7 * Math.sin(89 * s + phase) + 0.34 * Math.cos(42 * s - phase)),
        color: j === 0 ? 'secondary' : j === 1 ? 'primary' : 'accent',
      });
    }

    // Keep the curls together so all the ribbon geometry shares one draw batch.
    const contacts = Array.from({ length: n }, (_, i) => {
      const t = (i + fx.rand.range(0.22, 0.78)) / n;
      const x = travel(t);
      const at = start + stroke * t;
      const px = span * x + width * fx.rand.range(-1, 1);
      const py = floor(x) - width * fx.rand.range(0.3, 3.3);
      const life = 1.44 - at;
      // A short plane shaving rolls over when caught, then rests against the ridge.
      const turn = fx.rand.range(-1.5, 1.5);
      const radius = width * fx.rand.range(0.84, 1.56);
      const drift = fx.rand.range(-0.09, 0.12) * k;
      const scattered = k * fx.rand.range(-0.18, 0.38) + floor(x) * 0.34;
      const gather = (u: number) => Math.min(1, Math.max(0, (u * 1.45 - at + 0.055) / 0.14));
      const scale = (u: number) => Math.min(1, 12 * u, 5 * (1 - u));
      fx.ribbon({
        name: 'curls', dur: 1.45, segments: 7, glow: 0,
        path: (s, u) => {
          const p = gather(u);
          const a = turn + 4.6 * s + p * (calm ? 0.32 : 1.7);
          const r = radius * scale(u) * (0.5 + s);
          return [px + drift + r * Math.cos(a) + p * width, scattered * (1 - p) + (py - width) * p + r * Math.sin(a)];
        },
        width: u => width * 0.87 * scale(u), taper: s => 0.46 + 0.54 * Math.sin(Math.PI * s),
        color: i % 2 ? ['secondary', 'primary', 'accent'] : ['primary', 'accent', 'core'],
      });
      return { i, at, x, px, py, life };
    });
    // Release a separate handful at each contact, rather than emitting at the origin.
    for (const { i, at, x, px, py, life } of contacts) {
      fx.sprites({
        name: 'sawdust', at, sprite: 'mote', count: 6 * fx.intensity,
        from: { shape: 'disc', r: width * 2.1, at: [px, py] },
        life: [life * 0.64, life], dir: -0.88 + 0.6 * x, spread: 1.75,
        speed: [0.25 * k, 1.65 * k], drag: 8, gravity: 0.45,
        size: [grit * 0.56, grit * 1.15], sizeOver: keys([0, 0.55], [0.12, 1], [0.68, 0.96], [1, 0]),
        color: i % 2 ? ['core', 'accent', 'primary'] : ['primary', 'secondary'], glow: 0,
      });
      const flick = kick * k * (calm ? 0.42 : 1);
      fx.sprites({
        name: 'chips', at, sprite: 'shard', count: 2.6 * fx.intensity,
        from: { shape: 'disc', r: width * 1.5, at: [px + 0.12 * k, py + width] },
        life: [0.24, 0.44], dir: 0.96 + 0.3 * x, spread: 1.04,
        speed: [1.1 * flick, 2.7 * flick], gravity: 8 * flick, drag: 1.75,
        size: [grain * 0.55, grain * 1.04], aspect: [1.4, 2.5], spin: calm ? 0 : [-11, 11],
        sizeOver: keys([0, 0.48], [0.16, 1], [0.58, 0.9], [1, 0]),
        color: i % 3 ? ['accent', 'primary'] : ['core', 'secondary'], glow: 0,
      });
    }

    // The brush swings under the grip. Its tips lag behind the binding under pressure.
    const dur = end + 0.25;
    const show = keys([0, 0.22], [0.12, 1], [end / dur, 1], [1, 0]);
    const point = (u: number, across: number, up: number): [number, number] => {
      const t = (u * dur - start) / stroke;
      const x = travel(t);
      const angle = (calm ? 0.17 : 0.45) * x;
      const a = Math.sin(angle), b = Math.cos(angle);
      const lift = 0.32 * Math.max(0, 1 - show(u));
      const z = k * show(u);
      return [span * x + z * (b * across - a * up), floor(x) + k * lift + z * (a * across + b * up)];
    };
    const pressure = (u: number) => Math.sqrt(Math.max(0, 1 - travel((u * dur - start) / stroke) ** 2));
    const brush = (s: number, u: number, side: number, tip: number) => point(u,
      side * fan * (0.24 + 0.76 * s) + 0.14 * (1 - s * s) * pressure(u), 0.62 * (1 - s) + tip * s);
    fx.ribbon({
      name: 'broom', dur, path: (s, u) => point(u, 0.14 * pressure(u), 0.53 + handle * s),
      color: ['secondary', 'primary', 'primary', 'accent'], segments: 8, taper: () => 1,
      width: u => k * 0.103 * show(u), glow: 0,
    });
    fx.ribbon({
      name: 'broom', dur, path: (s, u) => brush(s, u, 0, 0.055),
      width: u => k * 1.84 * fan * show(u), taper: s => 0.24 + 0.76 * s,
      color: ['secondary', 'primary', 'primary', 'secondary'], segments: 12, glow: 0,
    });
    for (let i = 0; i < 11; i++) {
      const side = (i - 5) / 5;
      const tip = fx.rand.range(-0.05, 0.055) + 0.06 * side * side;
      fx.ribbon({
        name: 'broom', dur, segments: 8, path: (s, u) => brush(s, u, side, tip),
        width: u => k * fan * 0.157 * show(u), taper: s => 0.28 + s * 0.72,
        color: i % 3 === 1 ? 'secondary' : i % 3 === 0 ? 'accent' : 'primary', glow: 0,
      });
    }
    for (const h of [0.47, 0.56]) {
      fx.ribbon({
        name: 'broom', dur, segments: 6, taper: () => 1,
        path: (s, u) => point(u, 0.13 * pressure(u) + (s - 0.5) * fan * (h < 0.5 ? 0.97 : 0.76), h - 0.024 * Math.sin(Math.PI * s)),
        width: u => k * 0.073 * show(u), color: ['secondary', 'accent', 'core', 'accent', 'secondary'], glow: 0,
      });
    }
    fx.sound('whoosh', { at: start + stroke * 0.22, volume: 0.42, pitch: 0.8 });
  },
});
