import { clamp01, defineEffect, ease, TAU } from '../../core/index.ts';
import { bambooCulm, tornClod } from '../../shapes/bamboo-breakthrough.ts';

const phase = (t: number, start: number, span: number) => ease.smooth(clamp01((t - start) / span));
const end = 1.88;

export default defineEffect({
  id: 'nature.bamboo-breakthrough',
  title: 'Bamboo shoot breaking ground',
  category: 'nature',
  use: 'Play at soil level when a bamboo shoot forces the ground apart and grows one joint at a time.',
  find: {
    en: ['bamboo sprout cracking the ground', 'pointed bamboo shoot', 'bamboo breaking through soil', 'segmented bamboo growth', 'earth splitting under a sprout'],
    zh: ['竹笋破土而出', '春笋顶裂地面', '竹节生长', '竹笋萌发', '泥土开裂'],
  },
  events: ['hit.light'], timing: 'once', duration: 2, kind: 'growth', objects: ['soil'],
  center: [0, 1.06], extent: 2.12, extentMax: 2.72, elemental: true,
  params: {
    height: { default: 2.94, min: 2.15, max: 3.54, about: 'Height of the pointed tip above the ground.' },
    girth: { default: 0.51, min: 0.36, max: 0.64, about: 'Half width of the lowest sheath.' },
    nodes: { default: 5, min: 3, max: 7, about: 'Number of growth steps and collars on the shoot.' },
    growth: { default: 0.8, min: 0.52, max: 1.06, about: 'Seconds taken to push all joints above ground.' },
    reach: { default: 1.85, min: 1.26, max: 2.36, about: 'Reach of the longest fissures along the ground.' },
    blade: { default: 0.76, min: 0.42, max: 1, about: 'Length of the narrow blades unfurling from the sheaths.' },
    chips: { default: 21, min: 8, max: 40, about: 'Number of broken soil fragments thrown from the split.' },
    speed: { default: 4.5, min: 3.1, max: 5.6, about: 'Launch speed of the fragments in units per second.' },
  },
  variants: {
    spring: {
      about: 'A slender jade cane with long new leaves breaks through brown loam.',
      colors: ['#85bc42', '#245a32', '#edf785', '#fff3ad'],
      parts: { soil: { colors: ['#a65a34', '#502b2c', '#efaf62'] }, cracks: { colors: '#894427' }, chips: { colors: '#c2854e' } },
      params: { height: 3.07, girth: 0.39, nodes: 6, blade: 1, growth: 1 },
    },
    thunderRoot: {
      about: 'A thick golden shoot splits a wide patch of earth in three abrupt pushes.',
      colors: ['#f3a629', '#933641', '#fff27c'], params: { reach: 2.33, nodes: 3, girth: 0.64, growth: 0.52, chips: 39, speed: 5.5 },
    },
    firstBud: {
      about: 'A little tightly wrapped bud peeks through a narrow crack with very little debris.',
      scale: 0.75, params: { height: 2.15, nodes: 4, reach: 1.3, chips: 8, speed: 3.1, blade: 0.42 },
    },
  },
  build(fx) {
    const { height, girth, nodes, growth, reach, blade, chips, speed } = fx.p as
      Record<'height' | 'girth' | 'nodes' | 'growth' | 'reach' | 'blade' | 'chips' | 'speed', number>;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(nodes);
    const side = fx.rand.next() < 0.5 ? -1 : 1;
    const bend = side * fx.rand.range(0.1, 0.24);
    const width = girth * k / 0.71;
    const split = 0.18;
    const close = (t: number) => 1 - phase(t, 1.43, 0.44);
    const rise = (t: number) => {
      const joints = n * clamp01((t - split) / growth);
      const whole = Math.floor(joints);
      return (fx.reduced ? joints : whole + ease.outCubic(joints - whole)) / n;
    };

    // Branching fissures run out ahead of the bud, opening fastest near the centre.
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8 + fx.rand.range(-0.17, 0.17);
      const length = reach * k * fx.rand.range(0.81, 1);
      const turn = fx.rand.range(0.065, 0.14) * (i % 2 ? -1 : 1);
      const x = Math.cos(a), y = Math.sin(a);
      const zig = (s: number) => turn * (1 - Math.abs((s * 6) % 2 - 1));
      for (const fork of [false, true]) {
        const start = 0.035 * (i % 3) + (fork ? 0.1 : 0);
        fx.ribbon({
          name: 'cracks', space: 'ground', at: start, dur: end - start, segments: 12,
          path: s => {
            const run = fork ? 0.46 + s * 0.24 : s;
            const cut = fork ? zig(0.46) + turn * (2.2 * s + 0.4 * Math.abs(2 * s - 1) - 0.4) : zig(s);
            return [length * (x * run - y * cut), length * 0.48 * (y * run + x * cut)];
          },
          head: u => ease.outCubic(clamp01(u * 5.8)) * close(start + u * (end - start)),
          width: u => k * (fork ? 0.084 : 0.195) * close(start + u * (end - start)),
          taper: s => 1 - 0.96 * s, color: ['secondary', 'primary', 'accent'],
        });
      }
    }
    const launch = speed * (fx.reduced ? 0.52 : 1);
    for (const direction of [-1, 1]) {
      for (const outer of [false, true]) {
        const at = split + (outer ? 0.085 : 0);
        const lip = 0.16 + girth * 0.78 * phase(at, 0.08, 0.24) + (outer ? 0.36 : 0);
        fx.sprites({
          name: 'chips', at, emit: 0.045, count: chips * fx.intensity * (outer ? 0.18 : 0.32),
          sprite: 'shard', from: { shape: 'point', at: [direction * lip * k, 0.17 * k] },
          dir: Math.PI / 2 - direction * (outer ? 0.99 : 0.63), spread: 1.06,
          speed: [launch * 0.55, launch * (outer ? 0.88 : 1.1)], gravity: 12, drag: 1.65,
          life: [0.29, 0.53], rot: [0, TAU], spin: [-9, 9], aspect: [1.1, 1.8],
          size: outer ? [0.042, 0.074] : [0.065, 0.112], sizeOver: u => 1 - phase(u, 0.24, 0.76),
          color: ['accent', 'primary', 'secondary'],
        });
      }
    }

    const exposed = (u: number) => rise(u * end);
    const scale = (u: number) => close(u * end);
    const high = (u: number) => height * k * exposed(u) * scale(u);
    fx.shape(bambooCulm, {
      name: 'shoot', dur: end, pos: u => [0, high(u) / 2], size: [u => width * scale(u), u => high(u) / 1.66],
      color: 'primary', color2: 'secondary', color3: 'accent', p: { exposed, nodes: n, side, bend },
    });

    // Each leaf stays pinned to a moving node. Its tip sweeps up before its weight bows it down.
    for (let j = 1; j < n; j++) {
      const depth = j / n;
      const sign = (j % 2 ? 1 : -1) * side;
      const len = blade * k * fx.rand.range(0.84, 1.14) * (1 - 0.48 * depth);
      const open = (u: number) => phase(exposed(u) - depth, 0, 0.18);
      const anchor = sign * girth * k * clamp01(depth * 2.8) ** 0.74 * (0.67 + 0.33 * depth) * 0.82;
      const pitch = fx.rand.range(0.28, 0.67);
      fx.ribbon({
        name: 'leaves', dur: end, segments: 14,
        path: (s, u) => {
          const base = Math.max(0, exposed(u) - depth);
          const root = width * bend * base + anchor;
          const span = len * s * open(u);
          return [(root + sign * span * (0.57 + 0.43 * open(u))) * scale(u),
            (height * k * base + span * (pitch + 0.91 - s * open(u))) * scale(u)];
        },
        width: u => len * 0.29 * open(u) * scale(u), taper: s => Math.pow(Math.sin(Math.PI * s), 0.72) * (1.35 - s),
        color: ['secondary', 'primary', 'accent'],
      });
    }
    for (const direction of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const r = k * (0.43 - j * 0.083) * fx.rand.range(0.88, 1.15);
        const angle = direction * fx.rand.range(-0.54, -0.18);
        const heave = (u: number) => phase(u * end, 0.08 + j * 0.03, 0.24);
        const size = (u: number) => r * phase(u * end, 0, 0.14) * scale(u);
        fx.shape(tornClod, {
          name: 'soil', dur: end, size: [size, u => size(u) * 0.75],
          pos: u => [direction * k * (0.16 + j * 0.36 + girth * 0.78 * heave(u)) * scale(u),
            size(u) * (0.16 - 0.24 * j + 0.32 * Math.sin(Math.PI * heave(u)))],
          rot: u => angle * heave(u), p: { slope: -direction * fx.rand.range(0.1, 0.45) },
          color: 'primary', color2: 'secondary', color3: 'accent',
        });
      }
    }
    fx.feel({ at: split, shake: 0.16 });
    fx.sound('hit', { at: split, pitch: 0.72, volume: 0.65 });
    fx.sound('hit', { at: split + growth * 0.58, pitch: 1.48, volume: 0.22 });
  },
});
