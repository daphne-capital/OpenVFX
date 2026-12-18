import { defineEffect, fall } from '../../core/index.ts';

const duration = 2.4;
const smooth = (v: number) => {
  const t = Math.min(1, Math.max(0, v));
  return t * t * (3 - 2 * t);
};

function pour(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { sheetWidth, reach, height, leafSize, recovery, count, poolSpread } = fx.p as Record<'sheetWidth' | 'reach' | 'height' | 'leafSize' | 'recovery' | 'count' | 'poolSpread', number>;
  const k = Math.sqrt(fx.intensity);
  const phase = Math.PI / 3;
  const plantLife = duration - 0.16;
  const wet = (u: number) => smooth((u * plantLife - 0.38) / recovery);
  const scale = (u: number) => smooth(u / 0.08) * (1 - smooth((u - 0.81) / 0.19));
  const root = (s: number, u: number): [number, number] => {
    const t = wet(u);
    const bend = (1 - t) * 0.53 + 0.12;
    return [scale(u) * (bend * s * s - 0.09 * Math.sin(5 * s)),
      scale(u) * height * (s - (1 - t) * 0.53 * s * s)];
  };

  for (let i = 0; i < 2; i++) {
    fx.ribbon({
      name: 'ripples', at: 0.35 + i * 0.48, dur: 0.92, space: 'ground',
      path: (s, u) => {
        const a = s * Math.PI * 2;
        const r = poolSpread * (0.1 + 0.9 * (1 - (1 - u) ** 2));
        return [r * Math.cos(a), 0.32 * r * Math.sin(a)];
      },
      width: u => 0.105 * k * (1 - u), color: ['secondary', 'primary', 'core', 'primary', 'secondary'], glow: 0.22,
    });
  }

  fx.ribbon({
    name: 'plant', dur: plantLife, path: root, width: u => 0.12 * scale(u) * k,
    taper: s => 1 - s * 0.56, color: ['secondary', 'good', 'good'], glow: 0,
  });
  // The blades hinge at their own node. Each tip hangs below its shoulder until the water arrives.
  for (const [node, side, length, rise] of [[0.32, 1, 0.92, 0.26], [0.47, -1, 0.85, 0.36],
    [0.68, 1, 0.77, 0.48], [0.82, -1, 0.67, 0.65], [0.98, 1, 0.48, 1.35]] as const) {
    const open = (u: number) => smooth((wet(u) - node * 0.28) / 0.72);
    const span = (u: number) => scale(u) * leafSize * length * (0.55 + 0.45 * open(u));
    const blade = (s: number, u: number): [number, number] => {
      const [x, y] = root(node, u);
      const t = open(u);
      const arch = s * (1 - s) * (1.4 - 0.68 * t);
      return [x + side * s * span(u), y + span(u) * (arch + s * (rise * t - 0.57 * (1 - t)))];
    };
    fx.ribbon({
      name: 'plant', dur: plantLife, path: blade, width: u => span(u) * 0.51 * k,
      taper: s => Math.pow(Math.sin(Math.PI * s), 0.8) * (1.22 - 0.44 * s),
      color: ['secondary', 'good', 'accent'], glow: 0,
    });
    fx.ribbon({
      name: 'plant', dur: plantLife, path: blade, width: u => span(u) * 0.052 * k,
      taper: s => 1 - s, color: ['core', 'accent'], glow: 0.1,
    });
  }

  const front = (u: number) => Math.min(1, u * 4.2);
  const back = (u: number) => smooth((u - 0.72) / 0.28);
  const flow = (s: number, u: number, offset: number): [number, number] => {
    const wave = Math.sin(15 * s - (calm ? 5 : 23) * u + phase);
    return [-reach * (1 - s) + sheetWidth * (offset + wave * 0.085) * Math.sin(Math.PI * s),
      2.22 * (1 - s * s) - 0.12 * s * (1 - s)];
  };
  for (const [i, color] of (['secondary', 'primary', 'core'] as const).entries()) {
    fx.ribbon({
      name: 'stream', dur: 1.5, path: (s, u) => flow(s, u, [0, -0.05, -0.16][i]!),
      head: front, tail: back, width: u => sheetWidth * k * [1, 0.77, 0.23][i]! * (1 - smooth((u - 0.83) / 0.17)),
      taper: s => (1 - 0.38 * s) * smooth(s * 8) + 0.42 * Math.pow(s, 9), color, glow: i === 2 ? 0.48 : 0.06,
    });
  }
  // Short, separated crests run along the outside of the pour, not with the windblown spray.
  if (!calm) {
    for (let i = 0; i < 5; i++) {
      fx.ribbon({
        name: 'stream', at: 0.05 + i * 0.22, dur: 0.41,
        path: (s, u) => flow(s, (0.05 + i * 0.22 + u * 0.41) / 1.5, 0.75),
        head: u => Math.min(1, u * 1.22), tail: u => Math.max(0, u * 1.22 - 0.22),
        width: u => sheetWidth * 0.21 * k * Math.sin(u * Math.PI), color: ['primary', 'core'], glow: 0.32,
      });
    }
  }
  fx.sprites({
    name: 'splash', at: 0.36, count: count * fx.intensity, emit: 1.03, sprite: 'mote',
    dir: Math.PI / 2, spread: 2.55, speed: calm ? [1, 2] : [1.6, 3.6], gravity: 8.2,
    life: [0.28, 0.5], size: fx.look.solid > 0 ? [0.042, 0.081] : [0.066, 0.125], sizeOver: fall(0.48),
    color: ['core', 'primary', 'secondary'], glow: 0.45,
  });
  fx.sound('splash' as Parameters<typeof fx.sound>[0], { at: 0.36 });
  fx.sound('heal', { at: 0.38 + recovery * 0.7 });
}

export default defineEffect({
  id: 'water.reviving-stream',
  title: 'Water reviving a wilted plant',
  category: 'water',
  use: 'Play at the roots when a bright stream of water brings a drooping plant back to life.',
  find: {
    en: ['bright water stream reviving plant', 'watering a wilted sprout', 'pour on roots', 'leaves perk up', 'restore a withered crop'],
    zh: ['明亮水流让植物复苏', '给幼苗浇水', '枯萎的叶子舒展', '作物恢复生机'],
  },
  events: ['respawn'],
  timing: 'once', duration, extent: 1.95, extentMax: 2.42, center: [-0.2, 0.93],
  kind: 'liquid', objects: ['plant'],
  params: {
    sheetWidth: { default: 0.29, min: 0.16, max: 0.46, about: 'Thickness of the water leaving the spout.' },
    reach: { default: 1.64, min: 1.06, max: 2.2, about: 'Horizontal distance from the pour to the roots.' },
    height: { default: 1.78, min: 1.28, max: 2.15, about: 'Height of the stem once it stands upright.' },
    leafSize: { default: 1, min: 0.7, max: 1.25, about: 'Length and breadth of each unfolding leaf.' },
    recovery: { default: 1.05, min: 0.62, max: 1.42, about: 'Seconds the plant takes to straighten after watering.' },
    count: { default: 26, min: 9, max: 48, about: 'Number of droplets that bounce off the roots.' },
    poolSpread: { default: 1.08, min: 0.68, max: 1.46, about: 'Reach of the ripples around the base.' },
  },
  variants: {
    trickle: { about: 'A narrow pour and a slow lift for a small seedling.', params: { sheetWidth: 0.16, count: 10, height: 1.3, leafSize: 0.72, recovery: 1.4 } },
    deluge: { about: 'A wide gush sends a dense spray across a flooded bed.', params: { sheetWidth: 0.46, count: 48, reach: 2.12, poolSpread: 1.45 } },
    spring: { about: 'Golden water rapidly restores a lush canopy for a magical harvest.', colors: ['#ffbf39', '#df6845', '#fff29c'], parts: { plant: { colors: ['#8ee147', '#167959', '#e4ff66'] } }, params: { recovery: 0.64, leafSize: 1.24, height: 2.1 } },
  },
  build(fx) { pour(fx, false); },
  reduced(fx) { pour(fx, true); },
});
