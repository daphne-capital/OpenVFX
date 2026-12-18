import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Pen, RngLike, SimIo } from '../../core/index.ts';
import { rainbowBow, sprinklerHead } from '../../shapes/ambient-sprinkler.ts';

type Params = 'sweep' | 'spin' | 'power' | 'lift' | 'flow' | 'mist' | 'drop' | 'spread' | 'bowShine' | 'slats';

const DEG = Math.PI / 180;
// Gravity on the spray, units per second squared, before the game's own `gravity`.
const G = 9;
// How far a point one unit away from the viewer is drawn higher on the screen (a side view of a lawn).
const DEPTH = 0.35;
// A sweep takes this many seconds per turn of the head: the period of the effect.
const PERIOD = 6;
// Drops are dropped after this long even when nothing stops them (a game with no gravity).
const MAX_AGE = 1.6;

interface Drop {
  x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; kind: number; r: number;
}
interface State { drops: Drop[]; acc: number }

/** Both versions share one builder; `calm` is the reduced-motion one: the head sweeps once, slowly, with no glints. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const solid = flat ? 1 : 0;
  const k = calm ? 1 : Math.round(fx.p.spin);
  const half = (fx.p.sweep * DEG) / 2;
  const lift = fx.p.lift * DEG;
  // The head sweeps back and forth about the direction straight away from the viewer; sin(2 pi k u) keeps whole
  // sweeps in one period, so the head, the bow and the spray repeat together.
  const phi = (u: number): number => Math.PI / 2 + half * Math.sin(TAU * k * u);
  // How far the jets land from the head, and the bow's place and size on the fence behind.
  const reach = (fx.p.power * fx.p.power * Math.sin(2 * lift)) / G;
  const slide = 0.8 * reach * Math.sin(Math.min(half, Math.PI / 2));
  const bowR = 0.5 * reach;
  const bowW = 0.32 * bowR + 0.1;
  const halfH = (bowR + bowW / 2) / 1.6;
  const halfW = 0.8 * reach + bowR + bowW / 2 + 0.2;
  const fenceY = DEPTH * reach * 0.9;
  const lean = Math.sin(lift) + DEPTH * Math.cos(lift);

  const leave = (p: Record<string, (u: number) => number>) => ({
    p, ...(flat ? { size: keys([0, 1], [0.75, 1], [0.9, 0]) } : { alpha: ramp(1, 0) }),
  });

  // ---- The bow: an arch of faint colour on the fence, slid along by the turning head and fading at its far end.
  const across = (u: number): number => Math.cos(phi(u));
  const edge = (u: number): number => {
    const n = Math.abs(across(u)) / Math.max(Math.sin(Math.min(half, Math.PI / 2)), 1e-3);
    const t = Math.min(1, Math.max(0, (n - 0.65) / 0.3));
    return 1 - t * t * (3 - 2 * t);
  };
  fx.shape(rainbowBow, {
    name: 'bow', size: [halfW, halfH], pos: [0, fenceY + 0.75 * halfH], color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.5,
    close: leave({ amt: keys([0, 1], [0.7, 0]) }),
    p: {
      cx: (u) => (0.8 * reach * across(u)) / halfH, r: bowR / halfH, w: bowW / halfH, y0: -0.75,
      slats: fx.p.slats, solid, amt: (u) => fx.p.bowShine * edge(u),
    },
  });

  // ---- The mist: a haze hangs over the lawn where the spray comes down.
  fx.sprites({
    name: 'mist', sprite: flat ? 'puff' : 'glow', rate: fx.p.mist * fx.intensity, life: [1, 1.5], from: { shape: 'box', w: 1.7 * reach, h: 0.5, at: [0, 0.35] },
    dir: Math.PI / 2, spread: 1, speed: [0.05, 0.25], gravity: -0.12, size: [0.22, 0.5], sizeOver: fade(0.3, 0.6),
    alpha: 0.5, alphaOver: fade(0.25, 0.6), color: ['core', 'secondary'], glow: 0.4, close: { size: keys([0, 1], [0.5, 0]) },
  });

  // ---- The head, turning to aim the jets.
  fx.shape(sprinklerHead, {
    name: 'head', pos: [0, 0.22], size: 0.46, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.3,
    rot: (u) => Math.atan2(lean + DEPTH * Math.cos(lift) * (Math.sin(phi(u)) - 1), Math.cos(lift) * Math.cos(phi(u))),
    close: leave({}), p: { solid },
  });

  // ---- The spray: drops thrown off the nozzle in arcs that land on the grass and splash. The head's turn is
  // sampled at each drop's birth, so the sheet of drops is the sweep drawn in water.
  const speed = fx.p.power;
  const spread = fx.p.spread * DEG;
  // Flat styles draw every small mark larger, so they get fewer drops to keep the arcs readable.
  const rate = fx.p.flow * (flat ? 0.5 : 1);
  const size = 0.06 * fx.p.drop * (flat ? 0.75 : 1);
  const glints = !calm;
  fx.sim<State>({
    name: 'spray',
    init: () => ({ drops: [], acc: 0 }),
    step(s: State, dt: number, t: number, rng: RngLike, io: SimIo): void {
      const ground = io.floor ? io.floor.y : 0;
      if (!io.stopped) {
        s.acc += rate * io.density * io.intensity * dt;
        while (s.acc >= 1) {
          s.acc -= 1;
          const az = phi(t / PERIOD) + rng.range(-spread, spread);
          const el = lift + rng.range(-5, 5) * DEG;
          const v = speed * rng.range(0.9, 1.1);
          s.drops.push({
            x: 0, y: ground + 0.22, z: 0, vx: v * Math.cos(el) * Math.cos(az), vy: v * Math.sin(el), vz: v * Math.cos(el) * Math.sin(az),
            age: 0, kind: 0, r: rng.next(),
          });
        }
      }
      const live: Drop[] = [];
      for (const d of s.drops) {
        d.vy -= G * io.gravity * dt;
        d.vx += io.wind * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        d.age += dt;
        const landed = d.y <= ground && d.vy < 0;
        if (d.age <= (d.kind === 0 ? MAX_AGE : 0.4) && !landed) live.push(d);
        // A drop that lands splashes into two small ones that hop and are gone.
        if (landed && d.kind === 0 && d.age <= MAX_AGE) {
          for (let i = 0; i < 2; i += 1) {
            live.push({
              x: d.x, y: ground, z: d.z, vx: d.vx * 0.25 + rng.range(-0.8, 0.8), vy: -d.vy * rng.range(0.15, 0.3), vz: rng.range(-0.3, 0.3),
              age: 0, kind: 1, r: rng.next(),
            });
          }
        }
      }
      s.drops = live.length > 1400 ? live.slice(live.length - 1400) : live;
    },
    draw(s: State, pen: Pen): void {
      for (const d of s.drops) {
        const near = 1 / (1 + 0.07 * d.z);
        const grow = d.kind === 0 ? 1 : 0.55 * (1 - d.age / 0.4);
        const role = d.r < 0.45 ? 'core' : d.r < 0.85 ? 'primary' : 'accent';
        if (glints && d.kind === 0 && d.r > 0.94) {
          pen.mark({ x: d.x, y: d.y + DEPTH * d.z, size: size * 2.2 * near, sprite: 'flare', color: 'core', glow: 1, rand: d.r });
        } else {
          // A drop is a short streak along its way, so the sheet of drops reads as arcs of water.
          pen.mark({
            x: d.x, y: d.y + DEPTH * d.z, size: size * near * (0.8 + 0.5 * d.r) * grow, sprite: 'mote', color: role, glow: 0.8, rand: d.r,
            aspect: d.kind === 0 ? 2 : 1, rot: Math.atan2(d.vy + DEPTH * d.vz, d.vx),
          });
        }
      }
    },
  });

  fx.sound('rain', { loop: true, volume: 0.25, pitch: 1.3 });
}

export default defineEffect({
  id: 'ambient.suburbs',
  title: 'Sprinkler with rainbow bow',
  category: 'ambient',
  kind: 'spray',
  objects: ['head'],
  use: 'A lawn sprinkler turns on a garden: it throws arcs of water that splash on the grass, mist hangs over them and a faint rainbow slides along the fence behind.',
  find: {
    en: ['sprinkler', 'lawn sprinkler', 'garden hose', 'rainbow', 'water spray', 'suburb lawn', 'morning mist', 'irrigation'],
    zh: ['草坪喷头', '洒水器', '彩虹', '喷水', '郊区花园', '晨雾'],
  },
  events: [],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.8,
  attack: 0.2,
  extent: 3.8,
  extentMax: 6.1,
  source: 'suburbs/dawn-sprinkler-bow',
  params: {
    sweep: { default: 150, min: 60, max: 300, about: 'Degrees the head turns through before it swings back: 60 a narrow fan, 300 nearly all round.' },
    spin: { default: 2, min: 1, max: 4, about: 'Sweeps the head makes every 6 s; rounded to a whole number. 1 is slow and calm, 4 is busy.' },
    power: { default: 5, min: 3.4, max: 6.2, about: 'How hard the water is thrown, in units a second: it sets how far the jets land and how large the bow is.' },
    lift: { default: 50, min: 30, max: 62, about: 'Degrees above the lawn the jets leave the nozzle: flatter throws far and low, steeper throws high.' },
    flow: { default: 100, min: 30, max: 160, about: 'Drops thrown a second: 30 a thin dribble, 160 a thick spray.' },
    mist: { default: 5, min: 0, max: 12, about: 'Puffs of mist a second over the lawn; 0 for none.' },
    drop: { default: 1, min: 0.6, max: 1.8, about: 'Size of the drops: 0.6 fine spray, 1.8 fat blobs.' },
    spread: { default: 3, min: 0, max: 12, about: 'Degrees the jets scatter sideways round the nozzle: 0 a sharp sheet, 12 a loose fan.' },
    bowShine: { default: 0.8, min: 0, max: 1, about: 'Strength of the rainbow bow on the fence; 0 for none.' },
    slats: { default: 0, min: 0, max: 24, about: 'Pickets the bow is seen through, a whole number across its width; 0 draws it whole.' },
  },
  variants: {
    rainbow: {
      about: 'A bold full-colour bow and bright jets, for a cheerful morning.',
      colors: ['#ff6a4a', '#ffd23f', '#3fb8ff', '#ffffff'], params: { bowShine: 1, mist: 9, sweep: 180 },
    },
    mistArc: {
      about: 'A rainbow arch sways gently over a bank of pale mist and fades at each turn.',
      colors: ['#ff563c', '#6770ff', '#c8ff5a', '#ecffff'],
      scale: 1.2, density: 2, params: { sweep: 64, spin: 1, power: 4.6, mist: 12, bowShine: 1 },
      parts: {
        head: { off: true }, spray: { off: true },
        mist: { size: 3.2, colors: ['#669ebe', '#526e96', '#97bccc', '#718e9f'] },
      },
    },
    fence: {
      about: 'The bow seen through the gaps of a picket fence, with a thinner jet, for a neighbour\'s garden.',
      params: { slats: 12, bowShine: 1, flow: 60, drop: 0.8 },
    },
    jet: {
      about: 'A hard, fast, narrow jet that turns quickly and throws far, for a farm or a sports field.',
      params: { power: 6, lift: 32, spin: 4, sweep: 90, spread: 0, mist: 2 }, pitch: 1.2,
    },
    dribble: {
      about: 'A slow, lazy sprinkler with fat drops and thick mist, for the last hour of the evening.',
      params: { spin: 1, flow: 40, drop: 1.6, mist: 11, power: 3.8, bowShine: 0.4 }, speed: 0.8,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
