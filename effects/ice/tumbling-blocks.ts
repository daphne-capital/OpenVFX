import { defineEffect, fall } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { iceBlock, iceFlake } from '../../shapes/tumbling-ice-block.ts';

function tumble(motion: number) {
  return function build(fx: Fx) {
    const { radius, spacing, drop, turns, delay, count, speed, length } = fx.p as Record<
      'radius' | 'spacing' | 'drop' | 'turns' | 'delay' | 'count' | 'speed' | 'length', number>;
    const k = Math.sqrt(fx.intensity);
    const { gravity, wind, lift, floor, solid } = fx.look;
    const face = solid > 0 ? 'accent' : 'primary';
    const edge = solid > 0 ? 'primary' : 'accent';
    const chipSize = 1 / Math.sqrt(fx.look.chunk);
    // A heavy centre block leads the two smaller pieces on either side.
    for (const [lane, beat, weight] of [[-1, 1, 0.75], [1, 2, 0.84], [0, 0, 1]] as const) {
      const at = beat * delay;
      const flight = 0.39 + beat * 0.024;
      const hit = at + flight;
      const r = radius * weight * k;
      const start = fx.rand.range(-0.55, 0.55);
      const spin = (lane || -1) * turns * motion * fx.rand.range(0.84, 1.15);
      const top = drop * motion * k + 0.22 * r;
      const path = (u: number): [number, number] => {
        const t = flight * u;
        const x = lane * spacing * k * (1 - 0.29 * motion * u) + wind * t * t * 0.5;
        const y = top - drop * motion * k * gravity * u * u + lift * t * t * 0.5;
        return [x, floor && top >= floor.y ? Math.max(floor.y, y) : y];
      };
      fx.shape(iceBlock, {
        name: 'blocks', at, dur: flight, pos: path,
        size: u => r * (0.68 + 0.32 * Math.min(1, u * 6)), rot: u => start + spin * u,
        color: face, color2: 'secondary', color3: edge, glow: 0.1,
        p: { corner: u => 0.32 * Math.sin(start + 2.4 * spin * u), split: u => Math.max(0, (u - 0.62) / 0.38) },
      });
      const center = path(1);
      const force = speed * k * motion;
      const pieces = Math.max(2, Math.round(Math.sqrt(count) * k));
      for (let i = 0; i < pieces; i++) {
        const dir = (i + 0.5) / pieces * 2 - 1;
        const vx = force * (dir * 0.79 + lane * 0.12);
        const vy = force * fx.rand.range(0.88, 1.14) * (1 - 0.78 * Math.abs(dir));
        const life = fx.rand.range(0.43, 0.58);
        const scale = r * fx.rand.range(0.38, 0.59);
        const turn = spin * fx.rand.range(1.2, 2.3) * (i % 2 ? -1 : 1);
        fx.shape(iceFlake, {
          name: 'plates', at: hit, dur: life, rot: u => start + dir * 2 + turn * u,
          pos: u => {
            const t = u * life;
            const x = center[0] + dir * 0.39 * r + vx * t * (1 - 0.35 * u) + 0.5 * wind * t * t;
            const y = center[1] + vy * t + (0.5 * lift - 7.5 * gravity * motion) * t * t;
            return [x, floor && center[1] >= floor.y ? Math.max(y, floor.y) : y];
          },
          size: u => scale * (1 - u ** 3), color: face, color2: 'secondary', color3: edge,
          glow: 0.2, p: { width: 0.93 / length },
        });
      }
      const twist = Math.abs(spin) * 4;
      // Broad chips break off first, followed by fine powder from the same fracture.
      fx.sprites({
        name: 'shards', at: hit, sprite: 'shard', count: count * weight * fx.intensity,
        from: { shape: 'disc', at: center, r: 0.38 * r }, dir: Math.PI / 2 - lane * 0.3, spread: 3.5,
        life: [0.36, 0.61], speed: [0.4 * force, force], gravity: 12 * motion, drag: 2.3,
        size: [0.105 * r * chipSize, 0.24 * r * chipSize], aspect: [length * 0.72, length * 1.3], spin: [-twist, twist],
        sizeOver: fall(0.36), color: ['core', face, face, 'secondary'], glow: 0.32,
      });
      fx.sprites({
        name: 'frost', at: hit + 0.018, sprite: 'mote', count: count * fx.intensity * 1.5,
        from: { shape: 'disc', at: center, r: 0.55 * r }, dir: 1.57, spread: 4.1,
        life: [0.19, 0.42], speed: [0.45 * force, 1.32 * force], drag: 4.1, gravity: 6 * motion,
        size: [0.045 * r, 0.115 * r], sizeOver: fall(0.12), color: ['core', 'accent', 'primary'], glow: 0.68,
      });
      fx.sprites({
        name: 'splinters', at: hit, sprite: 'spark', count: 0.55 * count * fx.intensity,
        from: { shape: 'disc', at: center, r: 0.21 * r }, dir: 1.57, spread: 4.6,
        life: [0.14, 0.31], speed: [force, 1.6 * force], gravity: 8 * motion, drag: 4,
        size: [0.06 * r, 0.12 * r], aspect: 1.8 * length, sizeOver: fall(0.1),
        color: ['core', 'primary', 'accent'], glow: 0.75,
      });
      fx.sound('hit', { at: hit, pitch: 1.18 + beat * 0.24, volume: 0.52 * weight });
    }
    fx.feel({ at: 0.39, shake: 0.16 * k });
  };
}

export default defineEffect({
  id: 'ice.tumbling-blocks',
  title: 'Tumbling ice blocks',
  category: 'ice',
  use: 'Place at the foot of a collapsing ice ledge to send three tumbling blocks crashing into shards.',
  find: {
    en: ['ice blocks tumbling into shards', 'falling ice cubes shatter', 'breaking glacier chunks', 'ice block crash'],
    zh: ['冰块翻滚碎裂', '冰块坠落破碎', '冰崩', '碎冰飞溅'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.36, extent: 2.38, extentMax: 3.26, center: [0, 0.32],
  elemental: true, kind: 'debris', objects: [],
  params: {
    radius: { default: 0.73, min: 0.5, max: 0.88, about: 'Size of the largest ice block and the chips it sheds.' },
    spacing: { default: 1.12, min: 0.83, max: 1.46, about: 'Distance from the middle block to each outer block at the start.' },
    drop: { default: 1.22, min: 0.68, max: 1.75, about: 'Height in units that the ice falls before splitting.' },
    turns: { default: 2.35, min: 0.6, max: 4.5, about: 'Radians each block rolls before impact.' },
    delay: { default: 0.085, min: 0.025, max: 0.13, about: 'Seconds between successive blocks entering the fall.' },
    count: { default: 10, min: 5, max: 18, about: 'Number of large shards in the central break.' },
    speed: { default: 4.6, min: 2.7, max: 6.2, about: 'Launch speed of the fastest large shards in units per second.' },
    length: { default: 2.1, min: 1.35, max: 3.1, about: 'Length of the flying shards relative to their width.' },
  },
  variants: {
    avalanche: { about: 'Large, tightly spaced blocks break together in a dense shower.', params: { radius: 0.87, delay: 0.025, count: 17, speed: 5.8 } },
    sleet: { about: 'Small, fast-spinning pieces rain down in widely spaced beats.', speed: 1.25, params: { radius: 0.5, spacing: 1.44, delay: 0.13, turns: 4.2, count: 6 } },
    blackIce: { about: 'Dark blue ice splits slowly into long glassy blades without powder.', colors: ['#479cca', '#182d67', '#78eeff', '#ebffff'], speed: 0.8, params: { length: 3, turns: 0.88 }, parts: { frost: { off: true } } },
    dicedPear: {
      about: 'Three pale chunks of diced pear tumble down one after another.',
      colors: ['#fff1be', '#d1d982', '#fff9d6', '#fff7ce'], glow: 0, speed: 0.8,
      params: { radius: 0.79, spacing: 1.28, drop: 1.5, turns: 3.5, delay: 0.092 },
      parts: { plates: { off: true }, shards: { off: true }, frost: { off: true }, splinters: { off: true } },
    },
  },
  build: tumble(1),
  reduced: tumble(0.26),
});
