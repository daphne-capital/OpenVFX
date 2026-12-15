import { clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { hitchingRail, tumbleBush } from '../../shapes/ambient-frontier.ts';

type Params = 'gust' | 'snag' | 'bushSize' | 'hop' | 'fray' | 'wake' | 'dustSize' | 'haze' | 'twigs';

/** One lap of the bush down the street. 6 s is a whole number of drawings at 12 and 15 a second. */
const LAP = 6;
/** Where the bush comes in and goes out, and where the hitching rail stands, along the street, in units. */
const FROM = -2.3;
const TO = 2.3;
const POST = 0.3;
/** Where the left post of the rail stands: the bush catches on it. */
const LEFT = POST - 0.66;
/** The bush's own radius at the default size, in units; its quad is larger by the shape's radius share. */
const BUSH = 0.55;
const BODY = 0.74;
/** The longest a lap's moving part may take, so the bush is gone and the street still before the loop turns over. */
const ROOM = 5.5;

/** Where the bush is, how it is turned and how much of it is there, at a moment of the lap. */
interface Pose {
  x: number;
  y: number;
  /** Turn, radians. */
  rot: number;
  /** 0 to 1: the bush grows out of the dust where it comes in, and shrinks into it where it leaves. */
  grow: number;
  /** How much it is caught on the rail, 0 to 1. */
  caught: number;
}

/** The lap's timing, from the gust and the snag. */
function timing(fx: Fx<Params>) {
  const gust = fx.p.gust;
  const lead = 0.15;
  const run = 1.7 / gust;
  const tear = 1.35 / gust;
  const fit = Math.min(1, ROOM / (lead + run + fx.p.snag + tear));
  const t0 = lead * fit;
  const t1 = t0 + run * fit;
  const t2 = t1 + fx.p.snag * fit;
  const t3 = t2 + tear * fit;
  return { t0, t1, t2, t3 };
}

function route(fx: Fx<Params>): (t: number) => Pose {
  const { t0, t1, t2, t3 } = timing(fx);
  const size = BUSH * fx.p.bushSize;
  const hop = fx.p.hop;
  // A bush hops as it rolls: each bounce a little lower than the one before, on the distance it has rolled.
  const bounce = (x: number, k: number): number => hop * k * Math.abs(Math.sin(2.1 * (x - FROM)));
  return (t) => {
    if (t < t0) return { x: FROM, y: size, rot: 0, grow: 0, caught: 0 };
    if (t < t1) {
      const v = (t - t0) / (t1 - t0);
      const x = lerp(FROM, LEFT - size * 0.4, 0.5 * v + 0.5 * v * v);
      return { x, y: size + bounce(x, 0.16), rot: -(x - FROM) / size, grow: ease.smooth(clamp01(v / 0.14)), caught: 0 };
    }
    if (t < t2) {
      const s = (t - t1) / (t2 - t1);
      const hold = LEFT - size * 0.4;
      // Pinned on the rail: it rocks against it, harder and harder, then stretches back just before it tears loose.
      const shake = Math.sin(s * 17) * (0.06 + 0.22 * s) * (1 - ease.smooth(clamp01((s - 0.86) / 0.14)));
      const pull = -0.16 * ease.smooth(clamp01((s - 0.7) / 0.3));
      return {
        x: hold + 0.04 * Math.sin(s * 23) * (0.4 + s) + pull,
        y: size + 0.05 * Math.abs(Math.sin(s * 9)) * hop,
        rot: -(hold - FROM) / size + shake - 0.3 * s,
        grow: 1,
        caught: 1,
      };
    }
    const v = clamp01((t - t2) / (t3 - t2));
    const hold = LEFT - size * 0.4 - 0.16;
    const x = lerp(hold, TO, 0.25 * v + 0.75 * v * v);
    return {
      x, y: size + bounce(x, 0.22 + 0.1 * v), rot: -(x - FROM) / size - 0.3 + 0.3 * (1 - ease.out(v)),
      grow: 1 - ease.smooth(clamp01((v - 0.86) / 0.14)), caught: 0,
    };
  };
}

/** The pale dust the bush kicks up along its way, in pieces along its path, each born where the bush just was. */
function wake(fx: Fx<Params>, pose: (t: number) => Pose): void {
  const { t0, t3 } = timing(fx);
  const size = BUSH * fx.p.bushSize;
  const steps = 12;
  const dt = (t3 - t0) / steps;
  for (let i = 0; i < steps; i += 1) {
    const a = t0 + i * dt;
    const b = a + dt;
    const pa = pose(a);
    const pb = pose(b);
    const reach = Math.abs(pb.x - pa.x);
    // The wake is thickest where the bush is slowest and kicks the most up (the rail), and thins along the lap.
    const kick = 0.6 + 2.4 * pa.caught + 0.4 * Math.min(1.5, reach / 0.5);
    const thin = 1 - 0.45 * (i / steps);
    const behind = size * 0.9;
    const x0 = Math.min(pa.x, pb.x) - behind;
    const x1 = Math.max(pa.x, pb.x) - behind * 0.3;
    fx.sprites({
      name: 'wake', sprite: 'puff', count: Math.max(1, 1.6 * fx.p.wake * kick * thin * fx.intensity), at: a, emit: dt,
      life: [1.6, 3.4], from: { shape: 'line', from: [x0, 0.12], to: [x1, 0.12 + 0.2 * size] }, dir: Math.PI / 2, spread: 2.6,
      speed: [0.1, 0.55], drag: 1.3, gravity: [0.1 * fx.p.gust, -0.06], size: [0.2, 0.42].map((s) => s * fx.p.dustSize) as [number, number],
      sizeOver: keys([0, 0.45], [0.3, 1], [1, 1.35]), aspect: [1, 1.4], alphaOver: fade(0.12, 0.7), alpha: 0.7 * thin + 0.2,
      color: ['core', 'gold', 'secondary'], glow: 0.3,
      close: { size: keys([0, 1], [0.4, 0]) },
    });
  }
}

function build(fx: Fx<Params>): void {
  const pose = route(fx);
  const { t1, t2 } = timing(fx);
  const size = BUSH * fx.p.bushSize;
  const quad = size / BODY;
  const roll = (t: number): number => (pose(t).x - FROM) * 0.9;
  const closeOut = { size: (e: number): number => 1 - ease.in(e) };

  // Warm dust hanging in the air over the street, glinting.
  fx.sprites({
    name: 'haze', sprite: 'mote', rate: 5 * fx.p.haze * fx.intensity, life: [1.5, 3], from: { shape: 'box', w: 5, h: 1.8, at: [0, 0.95] },
    speed: [0.02, 0.12], gravity: -0.05, drag: 0.6, size: [0.035, 0.08], aspect: 1, alphaOver: fade(0.35, 0.45), alpha: 0.8,
    color: ['accent', 'core', 'gold'], glow: 0.8, wobble: { amp: 0.06, freq: 0.7 },
    close: { size: keys([0, 1], [0.4, 0]) },
  });

  wake(fx, pose);

  // The bush: a shape that rides the path, so the game's wind does not carry it off the street.
  fx.shape(tumbleBush, {
    name: 'bush', size: (u) => quad * pose(u * LAP).grow, pos: (u): Vec2 => { const p = pose(u * LAP); return [p.x, p.y]; },
    rot: (u) => pose(u * LAP).rot, color: 'gold', color2: 'secondary', color3: 'core', glow: 0.2,
    p: { roll: (u) => roll(u * LAP), fray: fx.p.fray, thick: 1 + 0.12 * fx.look.chunk + 0.7 * fx.look.edge, seed: 0.3 + 0.4 * fx.rand.next(), radius: BODY },
    close: closeOut,
  });

  // The hitching rail it catches on. Drawn over the bush, so the rail crosses it.
  fx.shape(hitchingRail, {
    name: 'rail', pos: [POST, 0.55], size: [1.1, 0.55], color: 'accent', color2: 'gold', glow: 0, p: { gap: 1.2, rail: 0.3, wide: 0.19 },
    close: closeOut,
  });

  // Dry twigs torn off as it comes loose.
  fx.sprites({
    name: 'twigs', sprite: 'shard', count: fx.p.twigs * fx.intensity, at: t2 - 0.5 * (t2 - t1), emit: 0.5 * (t2 - t1) + 0.2,
    life: [0.7, 1.4], from: { shape: 'disc', r: size * 0.7, at: [LEFT - size * 0.2, size] }, dir: Math.PI / 2, spread: 3.2,
    speed: [0.8, 2.4], gravity: 5, drag: 0.8, size: [0.05, 0.1], aspect: [2.5, 4], rot: [0, 6.28], spin: [-8, 8], sizeOver: fade(0, 0.4),
    color: ['gold', 'secondary', 'core'], glow: 0,
    close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.sound('whoosh', { loop: true, volume: 0.25 });
}

export default defineEffect({
  id: 'ambient.frontier',
  title: 'Tumbleweed down main street',
  category: 'ambient',
  use: 'The wind of an empty frontier street: a dry bush rolls across, catches on a hitching rail and tears loose, leaving pale dust hanging. Play it along the street, at the ground.',
  find: {
    en: ['tumbleweed', 'dust ball', 'dry bush', 'western town', 'wild west', 'frontier street', 'wind and dust', 'ghost town', 'hitching post'],
    zh: ['风滚草', '西部小镇', '荒野西部', '尘土', '空街', '枯草', '拴马桩'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: LAP,
  release: 0.9,
  extent: 2.9,
  center: [0, 1],
  source: 'frontier/dust-ball-rolls-past',
  params: {
    gust: { default: 1, min: 0.6, max: 2, about: 'How hard the wind blows: how fast the bush rolls in and tears away.' },
    snag: { default: 0.8, min: 0.3, max: 1.6, about: 'Seconds the bush hangs on the rail before it tears loose.' },
    bushSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the bush.' },
    hop: { default: 1, min: 0, max: 2, about: 'How high it bounces as it rolls; 0 rolls it flat along the ground.' },
    fray: { default: 1, min: 0, max: 1.8, about: 'How ragged and bristly its outline is; 0 a clean ball.' },
    wake: { default: 1, min: 0.2, max: 2.5, about: 'How much pale dust it leaves hanging behind it.' },
    dustSize: { default: 1, min: 0.6, max: 2, about: 'Size of the dust puffs.' },
    haze: { default: 1, min: 0, max: 2.5, about: 'Glinting motes of dust drifting in the air; 0 for none.' },
    twigs: { default: 10, min: 0, max: 30, about: 'Dry twigs torn off where it comes loose; 0 for none.' },
  },
  variants: {
    dustbowl: { about: 'A dust-bowl gale: a hard wind, a thick wake of big puffs and a bush that barely touches down.', params: { gust: 1.8, wake: 2, dustSize: 1.6, hop: 1.6 }, colors: ['#d9a35e', '#9c6b3a', '#f3dfb5'] },
    ghostTown: { about: 'A ghost town at dusk: a slow, small bush, a long snag and a thin cold haze.', params: { gust: 0.7, snag: 1.4, bushSize: 0.7, wake: 0.5, haze: 2 }, colors: ['#9fb4c7', '#5b6b8a', '#e4ecf5'] },
    thicket: { about: 'A giant thorny thicket: a big ragged bush with many twigs and little dust.', params: { bushSize: 1.6, fray: 1.7, twigs: 26, wake: 0.4, dustSize: 0.7 }, parts: { haze: { off: true } } },
  },
  build,
});
