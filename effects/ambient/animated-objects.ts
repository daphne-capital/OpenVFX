import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { teapot, teapotLid } from '../../shapes/ambient-teapot.ts';

/** Two seconds: two taps on the spot, then a few hops once round a tight circle. */
const PERIOD = 2;
const RELEASE = 0.5;
const TAU = Math.PI * 2;
// Where the hops start, as a share of the period, and where the last one lands.
const TAPS: readonly (readonly [number, number])[] = [[0.02, 0.11], [0.13, 0.22]];
const FIRST = 0.28;
const LAST = 0.96;

interface Span {
  a: number;
  b: number;
  /** Height of the hop, as a share of the full hop. */
  h: number;
  moves: boolean;
}

export default defineEffect({
  id: 'ambient.animated-objects',
  title: 'Dancing teapot',
  category: 'ambient',
  kind: 'jolt',
  objects: ['teapot', 'lid'],
  use: 'An everyday object has come alive: a teapot taps the table twice, lifts its lid and hops in a tight circle. Play it on the tabletop where the object sits and stop it when the object goes still.',
  find: {
    en: ['dancing teapot', 'living object', 'animated object', 'hopping teapot', 'enchanted teapot', 'walking furniture', 'steam', 'haunted kitchen', 'bouncing'],
    zh: ['茶壶', '活过来的物品', '跳舞的茶壶', '会动的物体', '蒸汽', '魔法厨房', '蹦跳'],
  },
  events: ['ambient.fireflies', 'buff.speed'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.4,
  center: [0, 0.55],
  // The largest teapot, hopping highest on the widest circle, with the lid lifted and its steam rising above.
  extentMax: 4.2,
  source: 'animated-objects/teapot-two-step',
  params: {
    hop: { default: 1, min: 0.3, max: 2, about: 'How high each hop goes; 2 is twice the usual height.' },
    hops: { default: 3, min: 2, max: 4, about: 'Hops it makes on its way round the circle, after the two taps. Rounded to a whole number.' },
    spin: { default: 1, min: -3, max: 3, about: 'Times it goes round the circle each period; negative goes the other way, 0 hops on the spot. Rounded to a whole number.' },
    circle: { default: 0.7, min: 0.3, max: 1.4, about: 'Radius of the circle it hops round, in units.' },
    size: { default: 1, min: 0.7, max: 1.4, about: 'Size of the teapot.' },
    squash: { default: 1, min: 0, max: 2, about: 'How much it squashes on landing and stretches in the air; 0 keeps it rigid.' },
    lid: { default: 1, min: 0, max: 2, about: 'How high the lid jumps and how hard it rattles; 0 keeps it on.' },
    steam: { default: 6, min: 0, max: 16, about: 'Puffs of steam let out from the spout at each landing; 0 for none.' },
  },
  variants: {
    kettle: {
      about: 'A copper kettle that hops low and fast and lets out a great deal of steam.',
      colors: ['#c8773a', '#6e3a18', '#ffcf7a', '#fff3d6'], params: { hop: 0.6, steam: 16, lid: 2, hops: 4 }, speed: 1.3,
    },
    lazy: {
      about: 'A sleepy teapot that barely lifts off the table, rocks on the spot and only leaks a little steam.',
      params: { hop: 0.4, spin: 0, hops: 2, squash: 0.4, steam: 2, lid: 0.5 }, speed: 0.7,
    },
    bouncy: {
      about: 'A rubbery teapot: tall hops, a big squash and stretch, two laps of the circle and a lid that flies.',
      params: { hop: 2, squash: 2, spin: 2, lid: 2, hops: 4 },
    },
    tiny: {
      about: 'A little cup-sized pot, quick and light, for a shelf of living crockery.',
      params: { size: 0.7, circle: 0.4, hops: 4, steam: 3 }, speed: 1.4,
    },
    walking: {
      about: 'A dark iron pot that walks in a low bobbing gait without steam, casting a wide shifting shadow across the floor.',
      colors: ['#7c614c', '#362922', '#c89a64', '#edd8ba'],
      params: { hop: 0.4, hops: 4, circle: 0.9, size: 0.95, squash: 0.55, lid: 0.35, steam: 0 },
      speed: 0.9,
      glow: 0,
      parts: {
        taps: { off: true },
        shadow: { size: 1.25, stretch: [1.45, 0.65], offset: [0.24, -0.05], alpha: 1.55 },
      },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;

    const size = fx.p.size;
    const S = size;
    const H = Math.max(2, Math.round(fx.p.hops));
    const laps = Math.round(fx.p.spin);
    const Rc = fx.p.circle;
    const ground = -0.7 * size;
    const hopTall = 0.7 * S * fx.p.hop;
    const sq = fx.p.squash;
    const theta0 = -Math.PI / 2;

    // ---- the timeline: two small taps on the spot, then H hops on its way round the circle
    const spans: Span[] = TAPS.map(([a, b]) => ({ a, b, h: 0.3, moves: false }));
    const w = (LAST - FIRST) / H;
    for (let k = 0; k < H; k += 1) spans.push({ a: FIRST + k * w, b: FIRST + (k + 1) * w, h: 1, moves: true });
    const within = (u: number, s: Span): number => Math.min(1, Math.max(0, (u - s.a) / (s.b - s.a)));
    // Height above the table, in units.
    const lift = (u: number): number => {
      let sum = 0;
      for (const s of spans) {
        const x = within(u, s);
        sum += s.h * 4 * x * (1 - x) * (x > 0 && x < 1 ? 1 : 0);
      }
      return hopTall * sum;
    };
    // How far round the circle it has got: 0 to 1 over the hops.
    const around = (u: number): number => {
      let sum = 0;
      for (const s of spans) if (s.moves) sum += ease.inOut(within(u, s));
      return sum / H;
    };
    const angle = (u: number): number => theta0 + TAU * laps * around(u);
    const flatPos = (u: number): [number, number] => {
      const t = angle(u);
      return [Rc * Math.cos(t), ground + 0.3 * Rc * Math.sin(t)];
    };
    // Stretched in the air, squashed as it lands (f > 0 stretches).
    const stretch = (u: number): number => {
      let f = 0;
      for (const s of spans) {
        const x = within(u, s);
        if (x > 0 && x < 1) {
          f += s.h * 0.1 * Math.sin(Math.PI * x);
          f -= 0.16 * Math.max(0, 1 - x / 0.14) + 0.16 * Math.max(0, (x - 0.86) / 0.14);
        }
      }
      return f * sq;
    };
    // The teapot's middle: its foot (at 0.68 of the quad below the middle) stays on the table and in the air.
    const centre = (u: number): [number, number] => {
      const [x, y] = flatPos(u);
      return [x, y + lift(u) + 0.68 * S * (1 + stretch(u))];
    };
    // A small lean as it goes up and comes down.
    const lean = (u: number): number => {
      let r = 0;
      for (const s of spans) {
        const x = within(u, s);
        if (x > 0 && x < 1) r += s.h * 0.12 * Math.sin(2 * Math.PI * x) * (s.moves ? 1 : 0.5);
      }
      return r;
    };

    // ---- the table: the shadow stays flat while the body bounces, smaller and fainter the higher it goes
    const shade = (u: number): number => 1 / (1 + lift(u) / (1.6 * S));
    fx.shape(disc, {
      name: 'shadow', space: 'ground', pos: (u) => flatPos(u), size: (u) => 0.72 * S * shade(u), color: 'dark', color2: 'dark', alpha: 0.42, glow: 0,
      p: { radius: 0.85, hole: -1, bloom: 0 }, close: { size: keys([0, 1], [0.8, 0]) },
    });

    // ---- the teapot
    fx.shape(teapot, {
      name: 'teapot', size: [(u) => S * (1 - 0.6 * stretch(u)), (u) => S * (1 + stretch(u))], pos: centre, rot: lean, color: 'primary', color2: 'accent', color3: 'secondary',
      glow: 0.3, p: { band: 1, shade: flat ? 0.8 : 1 }, close: { size: keys([0, 1], [0.8, 0]) },
    });

    // ---- the lid, which jumps off the rim at each tap and each take-off and lands with a clink
    const Ls = 0.44 * S;
    const lidLift = (u: number): number => {
      let sum = 0;
      for (const s of spans) {
        const x = within(u, s);
        // The lid lags the body: it leaves late and lands early.
        const y = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 0.1) / 0.7))));
        sum += (x > 0 && x < 1 ? 1 : 0) * (s.moves ? 0.4 : 1) * y * y;
      }
      return 0.38 * S * fx.p.lid * sum;
    };
    const lidTilt = (u: number): number => {
      let r = 0;
      for (const s of spans) {
        const x = within(u, s);
        if (x > 0 && x < 1) r += 0.3 * Math.sin(Math.PI * x * 5) * Math.sin(Math.PI * x) * (s.moves ? 0.4 : 1);
      }
      return r * fx.p.lid;
    };
    fx.shape(teapotLid, {
      name: 'lid', size: Ls, rot: (u) => lean(u) + lidTilt(u), color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.3,
      pos: (u) => {
        const [x, y] = centre(u);
        const top = y + 0.27 * S * (1 + stretch(u));
        return [x, top + 0.38 * Ls + lidLift(u)];
      },
      p: { shade: flat ? 0.8 : 1 }, close: { size: keys([0, 1], [0.8, 0]) },
    });

    // ---- each landing: a ring on the table and a puff of steam from the spout
    spans.forEach((s) => {
      const u = s.b;
      const [lx, ly] = flatPos(u);
      const at = u * PERIOD;
      if (flat) {
        fx.shape(solidRing, {
          name: 'taps', at, space: 'ground', pos: [lx, ly], size: 0.9 * S, color: 'accent', color2: 'core', glow: 0,
          p: { radius: (t: number) => 0.2 + 0.7 * Math.min(1, t / 0.1), width: (t: number) => (t < 0.1 ? 0.2 * chunk * (1 - t / 0.1) : 0) }, close: { size: ramp(1, 0) },
        });
      } else {
        fx.shape(ring, {
          name: 'taps', at, space: 'ground', pos: [lx, ly], size: 0.9 * S, color: 'accent', color2: 'core', alpha: keys([0, 0.8], [0.1, 0], [1, 0]), glow: 0.5,
          p: { radius: (t: number) => 0.2 + 0.7 * Math.min(1, t / 0.1), width: keys([0, 0.2], [0.1, 0.04], [1, 0.04]) }, close: { size: ramp(1, 0) },
        });
      }
      const tip: [number, number] = [lx + 0.88 * S, ly + 0.68 * S + 0.3 * S];
      fx.sprites({
        name: 'steam', at, sprite: 'puff', count: fx.p.steam * n * 0.4, emit: 0.05, life: [0.6, 1], from: { shape: 'disc', r: 0.06, at: tip },
        dir: Math.PI / 2, spread: 0.7, speed: [0.5, 1.1], gravity: -0.5, drag: 1.2, wobble: { amp: 0.08, freq: 1.4 }, size: [0.15, 0.25],
        sizeOver: pix ? keys([0, 0.5], [0.3, 1], [1, 0]) : ramp(0.5, 1.5, ease.out), alphaOver: pix || flat ? undefined : fade(0.1, 0.7), alpha: 0.75,
        color: ['core', 'primary'], glow: 0.35, close: { size: keys([0, 1], [0.4, 0]) },
      });
    });

    fx.sound('hit', { loop: true, pitch: 1.8, volume: 0.3 });
  },
});
