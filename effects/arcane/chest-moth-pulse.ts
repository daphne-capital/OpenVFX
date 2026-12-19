import { defineEffect, ease, keys } from '../../core/index.ts';
import { silkMoth } from '../../shapes/silk-moth.ts';

const turn = Math.PI * 2;

// Draw from the notch down each lobe to the tip, so the echo can split at the notch.
function heart(s: number, side: number, radius: number): [number, number] {
  const a = Math.PI * s;
  const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
  return [side * radius * Math.sin(a) ** 3, radius * (y + 2.5) / 16];
}

export default defineEffect({
  id: 'arcane.chest-moth-pulse',
  title: 'Moths from a heartbeat',
  category: 'arcane',
  use: 'Anchor at the sternum when a spell sends a flock of luminous moths out of a beating heart.',
  find: {
    en: ['chest pulse releasing rising moths', 'moths flying from the heart', 'heartbeat spirit release', 'fluttering soul moths'],
    zh: ['胸口脉动飞出光蛾', '心跳释放飞蛾', '灵蛾振翅升空', '从心口飞出的蛾群'],
  },
  events: ['spell.cast'], elemental: true,
  timing: 'once', duration: 2.2,
  center: [0, 1.04], extent: 2.13, extentMax: 2.95,
  kind: 'glow', objects: [],
  params: {
    radius: { default: 0.56, min: 0.38, max: 0.77, about: 'Half width of the heart at its strongest beat.' },
    count: { default: 5, min: 3, max: 7, about: 'Number of moths released by the beat.' },
    wings: { default: 0.46, min: 0.33, max: 0.56, about: 'Size of an open pair of wings.' },
    height: { default: 2.86, min: 2.05, max: 3.65, about: 'Height of the leading moth above the chest.' },
    spread: { default: 1.44, min: 0.86, max: 1.92, about: 'Distance the outer moths fly to either side.' },
    beats: { default: 5, min: 2, max: 7, about: 'Wing beats during one flight.' },
    stagger: { default: 0.51, min: 0.26, max: 0.64, about: 'Seconds between the first and last moth leaving the chest.' },
    dust: { default: 23, min: 8, max: 44, about: 'Number of glittering scales shaken loose at takeoff.' },
  },
  variants: {
    moonrise: { about: 'Three broad silver moths climb slowly in a narrow column.', colors: ['#93d6ff', '#516ac1', '#ceffef'],
      params: { count: 3, wings: 0.53, beats: 3, spread: 0.87, height: 3.5 }, speed: 0.8 },
    wildfire: { about: 'A quick burst of small amber moths fans out low and wide.', colors: ['#ff932e', '#cd374e', '#ffec83'],
      params: { count: 7, wings: 0.34, height: 2.1, spread: 1.92, stagger: 0.28, dust: 40 }, speed: 1.22 },
    lovesick: { about: 'A large rose heart sends a procession of pink wings upward without shedding dust.', colors: ['#ff6098', '#913ca2', '#ffc6cd'],
      params: { radius: 0.77, stagger: 0.64, beats: 4, height: 2.48 }, parts: { scales: { off: true } } },
  },
  build(fx) {
    const { radius, count, wings, height, spread, beats, stagger, dust } = fx.p as Record<
      'radius' | 'count' | 'wings' | 'height' | 'spread' | 'beats' | 'stagger' | 'dust', number>;
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const r = radius * k;
    const beat = keys([0, 0.15], [0.13, 0.82], [0.26, calm ? 0.77 : 0.54], [0.39, 1], [0.74, 0.67], [1, 0]);
    for (const side of [-1, 1]) {
      fx.ribbon({ name: 'echo', at: 0.28, dur: 0.69, segments: 32,
        path: (s, u) => heart(s, side, r * (0.85 + (calm ? 0.36 : 0.98) * ease.outCubic(u))),
        width: u => r * 0.17 * (1 - u), taper: s => 0.28 + 0.72 * Math.sin(Math.PI * s),
        tail: u => u * u, head: 1, color: ['accent', 'primary', 'secondary'], glow: 0.64 });
      fx.ribbon({ name: 'heartbeat', dur: 0.96, segments: 36,
        path: (s, u) => heart(s, side, r * beat(u)), head: 1, tail: 0,
        width: u => r * 0.32 * beat(u), taper: s => 0.38 + 0.62 * Math.sin(Math.PI * s),
        color: ['core', 'accent', 'primary', 'secondary'], glow: 0.45 });
    }
    fx.sprites({ name: 'scales', sprite: 'mote', at: 0.31, emit: stagger, count: dust * fx.intensity,
      from: { shape: 'disc', r: r * 0.48 }, speed: [0.38, 1.5], drag: 1.85, gravity: calm ? -0.65 : -2.85,
      life: [0.5, 1.1], size: [0.036 * k, 0.081 * k], sizeOver: keys([0, 0.5], [0.21, 1], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.85 });

    // The leader climbs the centre; each following pair peels away to opposite sides.
    const n = Math.max(3, Math.min(9, Math.round(count * k)));
    const flip = fx.rand.range(0, 1) < 0.5 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? flip : -flip;
      const rank = i / (n - 1);
      const row = Math.ceil(i / 2);
      const lane = side * row / Math.ceil((n - 1) / 2);
      const outer = row === Math.ceil((n - 1) / 2);
      const phase = fx.rand.range(0, turn);
      const span = wings * k * (i === 0 ? 1.23 : fx.rand.range(0.88, 1.1));
      const climb = height * k * (calm ? 0.65 : 1) * (1 - 0.31 * rank) * (i === 0 ? 1 : fx.rand.range(0.9, 1.04));
      const reach = spread * k * (calm ? 0.72 : 1) * lane * (outer ? 1.08 : 0.93);
      const start = rank + Math.sin(rank * Math.PI) * fx.rand.range(-0.32, 0.32) / (n - 1);
      const cycles = (calm ? 1.4 : beats) * fx.rand.range(0.9, 1.12);
      const opening = keys([0, 0], [0.14, 1], [0.69, 1], [0.88, 0.63], [1, 0]);
      const flap = (u: number) => Math.sin(phase + turn * cycles * u);
      const bank = (u: number) => phase + turn * 1.32 * u;
      fx.shape(silkMoth, {
        name: 'moths', at: 0.31 + start * stagger, dur: 1.56 - 0.39 * rank,
        pos: u => [reach * ease.outCubic(u) + (calm ? 0.04 : 0.17) * k * Math.sin(bank(u)) * Math.sin(Math.PI * u),
          climb * (u + 0.52 * u * (1 - u)) + (calm ? 0 : 0.036) * k * flap(u) * opening(u)],
        rot: u => -lane * (0.81 - 0.66 * u) - (calm ? 0.06 : 0.29) * Math.cos(bank(u)),
        size: u => span * opening(u), color: (i + row) % 2 ? 'accent' : 'primary', color2: 'secondary', color3: 'core',
        p: { fold: u => 0.79 + (calm ? 0.08 : 0.21) * flap(u), bloom: fx.look.solid > 0 ? 0 : 0.42 }, glow: 0.38,
      });
    }
    fx.sound('hit', { at: 0.1, volume: 0.21 });
    fx.sound('chime', { at: 0.32, volume: 0.38 });
  },
});
