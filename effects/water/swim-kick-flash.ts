import { defineEffect, ease, keys, fall } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'water.swim-kick-flash',
  title: 'Swim kick edge flash',
  category: 'water',
  use: 'Place between the ankles of a swimmer facing right as each fin flicks a bright lip of water into the wake.',
  find: {
    en: ['swimming feet bright edge flash', 'flutter kick glint', 'swim fins flashing at the tips', 'flipper splash', 'swimmer kick wake'],
    zh: ['游泳双脚边缘闪光', '打水亮边', '脚蹼反光', '踢水水花', '游泳尾流'],
  },
  events: ['water.splash'],
  timing: 'once', duration: 0.74, elemental: true,
  extent: 1.62, extentMax: 2.1, center: [-0.35, 0],
  kind: 'sweep', objects: ['fins'],
  params: {
    spacing: { default: 0.34, min: 0.25, max: 0.48, about: 'Distance from the centre line to each ankle.' },
    kick: { default: 0.31, min: 0.14, max: 0.5, about: 'How far each toe flicks out from the ankle.' },
    stagger: { default: 0.115, min: 0.055, max: 0.18, about: 'Seconds between the two kicks.' },
    width: { default: 0.11, min: 0.065, max: 0.17, about: 'Thickness of the luminous water on the blade edge.' },
    glint: { default: 0.34, min: 0.18, max: 0.52, about: 'Reach of the four rays that catch the light at the toe.' },
    wake: { default: 1.22, min: 0.74, max: 1.65, about: 'Length of the peeling wake behind each foot.' },
    beads: { default: 11, min: 4, max: 22, about: 'Drops stripped from each trailing edge.' },
    spray: { default: 3.7, min: 2.3, max: 5.1, about: 'Launch speed of the spray in units per second.' },
  },
  variants: {
    sprint: { about: 'Fast close kicks throw a long, dense jet of foam.', speed: 1.35, params: { stagger: 0.06, spacing: 0.26, wake: 1.62, beads: 21, spray: 5 } },
    moonlit: { about: 'A slow silver glint spreads over deep blue fins with just a few beads.', speed: 0.8, colors: ['#5cabff', '#303b96', '#92faff', '#f3ffff'], params: { glint: 0.5, beads: 5, kick: 0.19, stagger: 0.17 } },
    barefoot: { about: 'Short curls of bright water hug the feet of a swimmer without fins.', parts: { fins: { off: true } }, params: { wake: 0.83, width: 0.15, kick: 0.42, glint: 0.22 } },
  },
  build(fx) {
    const { spacing, kick, stagger, width, glint, wake, beads, spray } = fx.p as Record<'spacing' | 'kick' | 'stagger' | 'width' | 'glint' | 'wake' | 'beads' | 'spray', number>;
    const k = Math.sqrt(fx.intensity);
    const flex = keys([0, 0.06], [0.26, 1], [0.54, 0.8], [1, 0.24]);
    const blade = keys([0, 0.56], [0.2, 1], [0.63, 1], [1, 0]);
    const flash = keys([0, 0.25], [0.23, 1], [0.55, 0.73], [1, 0]);
    for (const side of [1, -1]) {
      const at = side > 0 ? 0 : stagger;
      const reach = 0.86 + 0.095 * Math.sin(fx.rand.angle());
      const bend = kick * (1 + 0.09 * Math.cos(fx.rand.angle()));
      const toe = 0.56 - reach;
      const y = spacing + bend;
      const finY = (s: number, u: number) => spacing + bend * flex(u) * s * s - 0.045 * Math.sin(Math.PI * s);
      const finWidth = (s: number) => (0.135 + 0.165 * s * s + 0.048 * Math.sin(2 * Math.PI * s)) * Math.sqrt(1 - Math.max(0, 1 - s * 6) ** 2);

      fx.sprites({ name: 'spray', at: at + 0.06, emit: 0.085, count: beads * fx.intensity, sprite: 'mote',
        from: { shape: 'disc', r: 0.13 * k, at: [k * (toe - 0.1), k * side * y] }, dir: Math.PI - side * 0.19, spread: 1.08,
        life: [0.22, 0.4], speed: [0.42 * spray * k, spray * k], gravity: 2.4, drag: 1.9,
        size: [0.04 * k, 0.077 * k], velocityStretch: 0.24, sizeOver: fall(0.24),
        color: ['core', 'accent', 'primary'], glow: 0.54 });

      // The two seams follow the bending blade; the outer one rolls over its end.
      fx.ribbon({ name: 'fins', at, dur: 0.36, segments: 22,
        path: (s, u) => [k * (0.56 - reach * s), k * side * finY(s, u)],
        width: u => 2 * k * blade(u), taper: finWidth,
        color: ['secondary', 'primary', 'secondary'], glow: 0.04 });
      for (const edge of [-1, 1]) {
        fx.ribbon({ name: 'fins', at, dur: 0.36, segments: 18,
          path: (s, u) => [k * (0.56 - reach * s), k * side * (finY(s, u) + edge * 0.69 * finWidth(s) * blade(u))],
          width: u => 0.036 * k * blade(u), taper: s => 0.25 + 0.75 * s,
          color: edge > 0 ? 'accent' : 'secondary', glow: 0.22 });
      }
      // A scalloped crest peels off the toe, with a narrower counter-current underneath.
      for (const outer of [true, false]) {
        const length = wake * (outer ? 1 : 0.74);
        const curl = (outer ? 0.39 : -0.21) + 0.05 * Math.sin(fx.rand.angle());
        fx.ribbon({ name: 'wake', at: at + 0.043, dur: outer ? 0.45 : 0.37, segments: 30,
          path: (s, u) => [k * (toe - length * (s + 0.13 * u)),
            k * side * (y + curl * (Math.sin(1.1 * Math.PI * s + 0.22 * u) + 0.4 * u) - 0.09 * s)],
          head: u => ease.outCubic(Math.min(1, 1.6 * u)), tail: u => u * u,
          width: u => k * (outer ? 0.18 : 0.11) * flash(u), taper: s => Math.pow(Math.sin(Math.PI * s), 0.58),
          color: outer ? ['core', 'primary', 'secondary'] : ['accent', 'primary', 'accent'], glow: 0.42 });
      }
      for (const rim of [false, true]) {
        fx.ribbon({ name: 'edge', at, dur: 0.3, segments: 28,
          path: (s, u) => {
            const t = 2 * s - 1;
            return [k * (toe + 0.17 * t * t - 0.045 - 0.14 * u), k * side * (finY(1, u * 0.3 / 0.36) + 0.34 * t)];
          },
          width: u => width * k * (rim ? 0.65 : 1.85) * flash(u), taper: s => Math.sin(Math.PI * s) ** 0.45,
          color: rim ? 'core' : ['primary', 'accent', 'primary'], glow: rim ? 0.95 : 0.45 });
      }
      fx.shape(burst, { name: 'glint', at: at + 0.018, dur: 0.2,
        pos: u => [k * (toe - 0.035 - 0.1 * u), k * side * (finY(1, (0.018 + u * 0.2) / 0.36) + 0.11)],
        size: u => k * glint * flash(u), rot: u => side * (0.23 + 0.38 * u), color: 'core', color2: 'accent', glow: 0.93,
        p: { radius: 0.96, spikes: 4, sharp: 2.3, inner: 0.19, jitter: 0 } });
      fx.sound('hit', { at: at + 0.054, volume: 0.16, pitch: side > 0 ? 1.4 : 1.23 });
    }
  },
});
