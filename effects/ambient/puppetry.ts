import { clamp01, defineEffect, ease, fall, keys, lerp } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { controllerCross } from '../../shapes/ambient-puppetry.ts';

type Param = 'crossAngle' | 'strings' | 'liftSpeed' | 'figureSize' | 'crossSize' | 'sway' | 'slack' | 'stringWidth' | 'heap' | 'limb';

const DURATION = 2.4;
const EXIT = 0.3;
// The exit ends this long before the very end, so nothing is drawn in the last stepped drawing.
const TAIL = 0.06;

type Joint = 'head' | 'neck' | 'hip' | 'shR' | 'shL' | 'elbR' | 'elbL' | 'handR' | 'handL' | 'kneeR' | 'kneeL' | 'footR' | 'footL';
const JOINTS: readonly Joint[] = ['head', 'neck', 'hip', 'shR', 'shL', 'elbR', 'elbL', 'handR', 'handL', 'kneeR', 'kneeL', 'footR', 'footL'];

// Standing, in units from the table, for a figure of size 1: a little under two units tall, arms a little out.
const STAND: Record<Joint, Vec2> = {
  head: [0, 1.75], neck: [0, 1.5], hip: [0, 0.9], shR: [0.3, 1.45], shL: [-0.3, 1.45], elbR: [0.48, 1.15], elbL: [-0.48, 1.15],
  handR: [0.58, 0.85], handL: [-0.58, 0.85], kneeR: [0.17, 0.45], kneeL: [-0.17, 0.45], footR: [0.2, 0.04], footL: [-0.2, 0.04],
};
// The heap it starts as, lying on the table.
const HEAP: Record<Joint, Vec2> = {
  head: [0.35, 0.22], neck: [0.15, 0.12], hip: [-0.05, 0.15], shR: [0.22, 0.28], shL: [-0.2, 0.2], elbR: [0.5, 0.1], elbL: [-0.45, 0.12],
  handR: [0.7, 0.06], handL: [-0.7, 0.05], kneeR: [0.1, 0.3], kneeL: [-0.25, 0.35], footR: [0.3, 0.05], footL: [-0.1, 0.04],
};
// When each joint is pulled up: the string it hangs on, in the order they rise.
const KEY: Record<Joint, number> = {
  head: 0, neck: 0.15, shR: 0.4, shL: 0.45, hip: 0.6, elbR: 1, handR: 1, elbL: 2, handL: 2, kneeR: 3, footR: 3.25, kneeL: 4, footL: 4.25,
};
// The strings, in the order they rise, and where each is tied along the long bar (a share of its half-length).
const STRINGS: readonly { joint: Joint; at: number; key: number }[] = [
  { joint: 'head', at: 0, key: 0 }, { joint: 'handR', at: 0.95, key: 1 }, { joint: 'handL', at: -0.95, key: 2 },
  { joint: 'kneeR', at: 0.4, key: 3 }, { joint: 'kneeL', at: -0.4, key: 4 }, { joint: 'shR', at: 0.65, key: 5 }, { joint: 'shL', at: -0.65, key: 6 },
];
// The long bar's half-length as a share of its quad.
const ARM = 0.9;

function puppet(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const size = fx.p.figureSize;
  const speed = fx.p.liftSpeed;
  const sway = fx.p.sway * (calm ? 0.35 : 1);
  const slack = fx.p.slack * (calm ? 0.4 : 1);
  const T0 = 0.3 / speed;
  const gap = 0.14 / speed;
  const W = 0.5 / speed;
  const standAt = T0 + 4.25 * gap + W;
  const exitAt = DURATION - TAIL - EXIT;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  // The heap is a little different every play: where each joint starts, within a hand's width of the plain heap.
  const jitter = {} as Record<Joint, Vec2>;
  for (const j of JOINTS) jitter[j] = [fx.rand.range(-0.1, 0.1), fx.rand.range(-0.06, 0.06)];
  const gone = (t: number): number => 1 - ease.in(clamp01((t - exitAt) / EXIT));
  const settled = (t: number): number => ease.smooth(clamp01((t - standAt) / 0.3));
  // How far the joint has come up from the heap (0 lying, 1 standing; a little more while it swings past).
  const rise = (j: Joint, t: number): number => ease.outBack(clamp01((t - (T0 + KEY[j] * gap)) / W));
  const pos = (j: Joint, t: number): Vec2 => {
    const q = rise(j, t);
    const h = HEAP[j];
    const st = STAND[j];
    const hx = (h[0] * fx.p.heap + jitter[j][0]) * size;
    const hy = (h[1] + jitter[j][1]) * size;
    const g = gone(t);
    const sw = sway * settled(t);
    // Once standing, the figure hangs and swings a little: heads and hands most, feet least.
    const swing = 0.045 * st[1] * Math.sin(t * 5.2 + st[0]) + (j === 'handR' || j === 'handL' ? 0.07 * Math.sin(t * 6.1 + st[0] * 4) : 0);
    return [(lerp(hx, st[0] * size, q) + sw * swing * size) * g, (lerp(hy, st[1] * size, q) + sw * 0.02 * Math.sin(t * 7 + st[0]) * st[1] * size) * g];
  };
  // The controller: it rises as the figure does and tilts back level, then sways a little.
  const lift = (t: number): number => ease.smooth(clamp01((t - T0) / (4 * gap + W)));
  const arm = 0.85 * fx.p.crossSize * size;
  const ctrl = (t: number): Vec2 => [0, (size * (2.3 + 0.85 * lift(t)) + 0.04 * sway * settled(t) * Math.sin(t * 7)) * gone(t)];
  const tilt = (t: number): number =>
    fx.p.crossAngle * (1 - ease.smooth(clamp01((t - 0.05) / (standAt - 0.05)))) + 0.07 * sway * settled(t) * Math.sin(t * 3.4);
  const tie = (at: number, t: number): Vec2 => {
    const c = ctrl(t);
    const a = tilt(t);
    const x = at * arm * ARM;
    return [c[0] + x * Math.cos(a), c[1] + x * Math.sin(a)];
  };
  const unrecoloured = !fx.recoloured();
  const wood: Role = fx.recoloured('cross') ? 'accent' : 'gold';
  const tablePaint: Role = fx.recoloured('table') ? 'secondary' : 'gold';
  const dustPaint: Role = fx.recoloured('dust') ? 'secondary' : 'gold';

  // The table the heap lies on.
  fx.shape(disc, {
    name: 'table', dur: DURATION, space: 'ground', pos: [0, 0],
    size: [(u) => 1.28 * (0.8 + 0.4 * fx.p.heap) * size * gone(u * DURATION) * (0.85 + 0.15 * ease.out(clamp01(u * DURATION / 0.2))), (u) => 1.28 * 0.34 * size * gone(u * DURATION)],
    color: tablePaint, color2: unrecoloured ? tablePaint : 'accent', glow: 0, alpha: flat ? 1 : 0.5,
    p: { radius: 0.72, bloom: 0 },
  });

  // The figure: a torso, shoulders, two arms and two legs that bend at the elbows and knees, pins at the joints and a head.
  const limb = (name: string, ids: readonly Joint[], width: number, paint: readonly Role[]): void => {
    fx.ribbon({
      name, dur: DURATION,
      path: (s, u) => {
        const t = u * DURATION;
        const seg = ids.length - 1;
        const f = Math.min(seg - 1e-6, s * seg);
        const i = Math.floor(f);
        const a = pos(ids[i] ?? 'hip', t);
        const b = pos(ids[i + 1] ?? 'hip', t);
        return [lerp(a[0], b[0], f - i), lerp(a[1], b[1], f - i)];
      },
      width: (u) => width * fx.p.limb * size * gone(u * DURATION), taper: () => 1, color: paint, alpha: (u) => (u * DURATION < DURATION - 0.1 ? 1 : 0), glow: 0.4, segments: 8,
    });
  };
  limb('figure', ['neck', 'hip'], 0.26, ['primary']);
  limb('figure', ['shR', 'shL'], 0.16, ['secondary']);
  limb('figure', ['shR', 'elbR', 'handR'], 0.15, ['secondary', 'primary']);
  limb('figure', ['shL', 'elbL', 'handL'], 0.15, ['secondary', 'primary']);
  limb('figure', ['hip', 'kneeR', 'footR'], 0.17, ['primary', 'secondary']);
  limb('figure', ['hip', 'kneeL', 'footL'], 0.17, ['primary', 'secondary']);
  const pin = (j: Joint, r: number, c0: Role, c1: Role): void => {
    fx.shape(disc, {
      name: 'figure', dur: DURATION, pos: (u) => pos(j, u * DURATION), size: (u) => 1.2 * r * size * gone(u * DURATION),
      color: c0, color2: c1, glow: 0.4, p: { radius: 0.7, bloom: 0.3 },
    });
  };
  for (const j of ['hip', 'elbR', 'elbL', 'kneeR', 'kneeL', 'handR', 'handL'] as const) pin(j, j === 'hip' ? 0.15 : 0.1, 'secondary', 'core');
  pin('head', 0.27, 'accent', 'core');

  // The strings: each is let down from the controller in turn, slack at first and pulled tight as its joint comes up.
  STRINGS.slice(0, Math.round(fx.p.strings)).forEach((st) => {
    const start = T0 + st.key * gap - 0.1;
    fx.ribbon({
      name: 'strings', dur: DURATION,
      path: (s, u) => {
        const t = u * DURATION;
        const a = tie(st.at, t);
        const b = pos(st.joint, t);
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const len = Math.max(1e-3, Math.hypot(dx, dy));
        const sag = slack * 0.22 * len * Math.sin(Math.PI * s) * (1 - clamp01((t - start - 0.1) / W));
        return [a[0] + dx * s - (dy / len) * sag, a[1] + dy * s + (dx / len) * sag];
      },
      head: (u) => clamp01((u * DURATION - start) / 0.1),
      tail: 0,
      width: (u) => 0.055 * fx.p.stringWidth * gone(u * DURATION), taper: () => 1, color: 'core',
      alpha: (u) => (u * DURATION < DURATION - 0.1 ? 0.95 : 0), glow: 0.5, segments: 12,
    });
  });

  // The wooden cross in the performer's hand.
  fx.shape(controllerCross, {
    name: 'cross', dur: DURATION,
    pos: (u) => ctrl(u * DURATION), size: (u) => (arm / ARM) * gone(u * DURATION) * ease.out(clamp01(u * DURATION / 0.18)),
    rot: (u) => tilt(u * DURATION),
    color: wood, color2: 'core', color3: 'accent', glow: 0.7, p: { arm: ARM, stem: 0.5, bar: 0.075 },
  });

  // A little dust where the feet touch down, and a light as the figure stands.
  if (!calm) {
    fx.sprites({
      name: 'dust', at: T0 + 3 * gap + 0.7 * W, sprite: 'puff', count: Math.round(8 * n), emit: 0.05, life: [0.25, 0.42],
      from: { shape: 'box', w: 0.8 * size, h: 0.04, at: [0, 0.05] }, dir: Math.PI / 2, spread: 2.6, speed: [0.4, 1.2], gravity: 3, drag: 3,
      size: [0.05, 0.11], sizeOver: fall(0.15), rot: [0, 6.28], color: [dustPaint, 'accent', 'core'],
      alphaOver: pix ? undefined : keys([0, 0.9], [0.7, 0.6], [1, 0]), glow: 0.2,
    });
  }
  fx.light({ name: 'light', at: standAt, dur: 0.5, pos: [0, 1.1 * size], color: 'primary', intensity: keys([0, 0], [0.2, 0.8], [1, 0]), radius: 3 * size });
  fx.sound('rise', { at: 0.05, volume: 0.45 });
  fx.sound('hit', { at: T0 + 3 * gap + 0.7 * W, volume: 0.35, pitch: 1.2 });
}

export default defineEffect({
  id: 'ambient.puppetry',
  title: 'Puppetry and marionettes',
  category: 'ambient',
  use: 'A marionette is brought to life: a wooden cross tilts and lifts, its strings pull tight in turn and a jointed figure unfolds from a heap on the table into a standing pose. Play it on the spot the figure stands.',
  find: {
    en: ['marionette', 'puppet', 'puppetry', 'strings', 'puppeteer', 'wooden doll', 'string puppet', 'come to life', 'animate doll'],
    zh: ['木偶', '提线木偶', '操纵', '牵线', '傀儡', '布偶'],
  },
  events: ['spawn', 'respawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.3,
  center: [0, 1.75],
  extentMax: 4.8,
  source: 'puppetry/controller-cross-lift',
  params: {
    crossAngle: { default: 0.45, min: 0, max: 0.9, about: 'How far the cross tilts in the performer\'s hand at the start, in radians, before it levels; 0 keeps it level.' },
    strings: { default: 5, min: 2, max: 7, about: 'How many strings are let down: the head, then each hand, each knee and each shoulder. Rounded to a whole number.' },
    liftSpeed: { default: 1, min: 0.7, max: 1.8, about: 'How fast the strings rise in turn and the figure is pulled up; more is quicker and snappier.' },
    figureSize: { default: 1, min: 0.7, max: 1.4, about: 'Size of the figure, the table and the height the cross is held at.' },
    crossSize: { default: 1, min: 0.6, max: 1.4, about: 'Width of the wooden cross, as a share of the usual width.' },
    sway: { default: 1, min: 0, max: 1.5, about: 'How much the figure and the cross swing on the strings once standing; 0 holds them still.' },
    slack: { default: 1, min: 0, max: 1.5, about: 'How much the strings sag before they are pulled tight; 0 keeps them straight.' },
    stringWidth: { default: 1, min: 0.6, max: 2, about: 'Thickness of the strings, as a share of the usual thin line.' },
    heap: { default: 1, min: 0.5, max: 1.5, about: 'How spread out the heap on the table is before it is lifted.' },
    limb: { default: 1, min: 0.6, max: 1.6, about: 'Thickness of the body, arms and legs, as a share of the usual.' },
  },
  variants: {
    ghost: {
      about: 'A pale spirit puppet: slow, loose strings and a floaty sway over a bare floor, with no table.',
      colors: ['#9fe8ff', '#5a7fb0', '#d6f6ff', '#ffffff'], opacity: 0.85, params: { sway: 1.5, slack: 1.5, liftSpeed: 0.7 }, parts: { table: { off: true } },
    },
    jester: {
      about: 'A bright jester: a hard tilt, all seven strings and a quick bouncing lift in red, blue and gold.',
      colors: ['#e8334a', '#2f6fe0', '#ffd23f', '#fff5d6'], params: { crossAngle: 0.85, strings: 7, liftSpeed: 1.5, sway: 1.5 },
    },
    mini: {
      about: 'A small finger-puppet figure with a narrow cross and a few strings.',
      params: { figureSize: 0.7, crossSize: 0.7, strings: 3, stringWidth: 0.7, limb: 0.8 },
    },
    tangled: {
      about: 'A puppet in a spill of loose string: a wide heap, long sagging lines and a slow, reluctant lift.',
      params: { crossAngle: 0.9, slack: 1.5, heap: 1.5, liftSpeed: 0.7, strings: 4, stringWidth: 1.5 },
    },
    stiff: {
      about: 'A wooden soldier: straight taut strings, a quick lift and no swing, and thick limbs.',
      colors: ['#c58a3c', '#7a4a1c', '#ffd070', '#fff1c8'], params: { crossAngle: 0.1, sway: 0, slack: 0, liftSpeed: 1.8, limb: 1.5 }, parts: { dust: { off: true } },
    },
  },
  build(fx) {
    puppet(fx, false);
  },
  reduced(fx) {
    puppet(fx, true);
  },
});
