import { defineEffect, ease, fall, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'ice.bent-blade-snow-tunnel',
  title: 'Bent Blade Snow Tunnel',
  category: 'ice',
  use: 'Place at the mouth of a winter passage as snow weighs grass blades into a tunnel from back to front.',
  find: {
    en: ['bent blades forming snow tunnel', 'grass bending under snow', 'snow laden reeds arching over a path', 'snowy grass canopy', 'subnivean passage'],
    zh: ['积雪压弯草叶形成隧道', '雪下通道', '覆雪草拱门', '芦苇弯成雪洞'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 2.4,
  center: [0, 1.37],
  extent: 2.45,
  extentMax: 3.1,
  kind: 'strips',
  objects: ['banks'],
  params: {
    pairs: { default: 4, min: 3, max: 6, about: 'Number of opposing pairs along the passage.' },
    radius: { default: 1.44, min: 1.05, max: 1.78, about: 'Half the span of the nearest arch.' },
    height: { default: 2.28, min: 1.82, max: 2.66, about: 'Height of the roof after the blades bow.' },
    width: { default: 0.24, min: 0.15, max: 0.33, about: 'Breadth of a blade at its shoulder.' },
    load: { default: 0.32, min: 0.15, max: 0.44, about: 'Depth of the scalloped snow cap on each blade.' },
    bendTime: { default: 0.65, min: 0.4, max: 0.88, about: 'Seconds it takes each pair to bend together.' },
    flakes: { default: 36, min: 12, max: 72, about: 'Amount of loose powder kicked up at the tunnel mouth.' },
  },
  variants: {
    crawlspace: { about: 'A low, broad arch for a small animal trail.', params: { height: 1.82, radius: 1.76, pairs: 3 }, speed: 1.2 },
    deepDrift: { about: 'Heavy snow blankets a dense row of thick, slowly bending reeds.', params: { pairs: 6, width: 0.32, load: 0.35, bendTime: 0.84, flakes: 65 } },
    moonlit: { about: 'A slender blue and lilac canopy over a narrow night path.', colors: ['#80caff', '#4953ae', '#b395fa', '#edfbff'], params: { radius: 1.08, height: 2.62, width: 0.17, load: 0.15 } },
  },
  build(fx) {
    const p = fx.p;
    const pairs = Math.round(p.pairs);
    const k = Math.sqrt(fx.intensity);
    const smooth = (t: number) => {
      const x = Math.max(0, Math.min(1, t));
      return x * x * (3 - 2 * x);
    };
    // The roots converge on the far end of the trail, not on the centre of the arch.
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'banks', dur: 2.34, segments: 16, color: ['core', 'primary', 'secondary'], glow: 0,
        width: keys([0, 0], [0.14, 0.39 * k], [0.75, 0.39 * k], [0.96, 0]),
        path: s => [side * p.radius * (1.36 - 1.04 * s), 0.77 * s - 0.04 + 0.045 * Math.sin(11 * s)],
        taper: s => Math.pow(Math.sin(Math.PI * s), 0.52) * (1.34 - s),
      });
    }
    for (let i = 0; i < pairs; i++) {
      const near = i / (pairs - 1);
      const scale = 0.34 + 0.66 * near;
      const foot = (1 - near) * 0.73;
      const start = near * 0.32;
      const seam = fx.rand.range(-0.09, 0.09);
      for (const side of [-1, 1]) {
        const delay = start + fx.rand.range(0, 0.06);
        const dur = 2.08 + 0.21 * near - delay;
        const radius = scale * p.radius;
        const height = scale * (p.height + fx.rand.range(-0.045, 0.045));
        const phase = fx.rand.range(0, 6.28);
        const bow = (u: number) => smooth(u * dur / p.bendTime);
        const grow = (u: number) => (0.13 + 0.87 * ease.outCubic(Math.min(1, u * dur / 0.48)))
          * smooth((1 - u) * dur / 0.38);
        const weight = (u: number) => smooth(u * dur / 0.23) * smooth((1 - u) * dur / 0.47) * scale * k;
        // Rotate the tangent progressively along the blade. The tip crosses the opposite tip at the crown.
        function blade(s: number, u: number, rim: number): [number, number] {
          const b = bow(u);
          const a = s * (0.49 + 1.22 * b);
          const lean = (1 - b) * 0.18 * s + 0.018 * Math.sin(phase + 7 * u) * s;
          const x = radius * (Math.cos(a) + lean) + rim * Math.cos(a);
          const y = height * (Math.sin(a) + (1 - b) * s * 0.76) + rim * Math.sin(a);
          return [side * x + seam * s * scale, foot + y];
        }
        fx.ribbon({
          name: 'blades', at: delay, dur, segments: Math.round(8 + 6 * near), color: ['secondary', 'accent', 'primary'], glow: 0,
          width: u => p.width * weight(u), head: grow, path: (s, u) => blade(s, u, 0),
          taper: s => (0.64 + 0.53 * Math.sin(Math.PI * s)) * (1 - s ** 4),
        });
        if (i === pairs - 1) {
          // Shorter blades escape the snow load and fan outward from each root.
          for (const tilt of [0.21, 0.53]) {
            const reach = height * fx.rand.range(0.36, 0.48) * (1 - tilt * 0.6);
            fx.ribbon({
              name: 'shoots', at: delay, dur, segments: 10, color: ['secondary', 'accent', 'primary'], glow: 0,
              width: u => p.width * 0.78 * weight(u), head: grow,
              path: (s, u) => [side * (radius + s * (tilt + 0.07 * bow(u)) + 0.075 * Math.sin(3.8 * s)),
                foot + reach * s * (1.28 - 0.34 * s) + 0.065 * s * Math.sin(phase + 7 * u)],
              taper: s => (1 - s) * (0.66 + 1.85 * s),
            });
          }
        }
        fx.ribbon({
          name: 'snowCaps', at: delay, dur, segments: Math.round(14 + 6 * near), color: ['primary', 'core', 'core'], glow: 0.05,
          width: u => p.load * weight(u) * smooth(bow(u) * 1.6),
          head: grow, path: (s, u) => blade(s, u, weight(u) * (p.width * 0.38 + p.load * 0.18) * (1 - s ** 5)),
          taper: s => smooth((s - 0.19) * 3) * (1.08 + 0.26 * Math.cos(24 * s + phase)) * smooth((1 - s) * 8),
        });
      }
    }
    fx.sprites({
      name: 'powder', at: p.bendTime + 0.17, count: p.flakes * fx.intensity, emit: 0.35,
      life: [0.41, 0.84], gravity: 7.4, speed: [1.85, 4.45], spread: 0.86, dir: Math.PI / 2,
      sprite: 'mote', size: [0.065, 0.13], sizeOver: fall(0.13), color: ['core', 'primary', 'accent'], glow: 0.36,
    });
    fx.sound('whoosh', { at: 0.12, volume: 0.36 });
    fx.sound('hit', { at: p.bendTime + 0.29, volume: 0.16 });
  },
});
