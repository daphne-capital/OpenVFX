import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx, Pen, RngLike, SimIo, Vec2 } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { beamWedge } from '../../shapes/shadow-beam.ts';

type Param =
  | 'beamWidth' | 'reach' | 'sweepArc' | 'sweeps' | 'tilt' | 'hotCore' | 'dust' | 'flare' | 'linger' | 'drift' | 'sink' | 'lamp';

/** One sweep of the flashlight takes this long. 3 s is a whole number of frames at 12 and 15 drawings a second. */
const PERIOD = 3;
/** Seconds the light takes to go out after stop(). */
const RELEASE = 0.6;
const TAU = Math.PI * 2;

/** A speck of dust hanging in the stairwell. `lit` is 1 while the cone is on it and drains away once it has passed. */
interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Random phase that keeps neighbouring specks from drifting in step. */
  ph: number;
  /** Own size, in units. */
  s: number;
  lit: number;
}

interface Dust {
  motes: Mote[];
}

/** Where the cone points at layer time u (0..1 over one period): the tilt, swung `sweeps` times to either side, starting at one end of the swing. */
function aimAt(u: number, tilt: number, arc: number, sweeps: number): number {
  return tilt + arc * Math.cos(TAU * sweeps * u);
}

/** An angle brought into -PI..PI. */
function wrapAngle(a: number): number {
  const w = (a + Math.PI) % TAU;
  return (w < 0 ? w + TAU : w) - Math.PI;
}

function beam(fx: Fx<Param>): void {
  const R = fx.p.reach;
  const half = fx.p.beamWidth;
  const arc = fx.p.sweepArc;
  const sweeps = Math.max(1, Math.round(fx.p.sweeps));
  const tilt = fx.p.tilt;
  const hot = fx.p.hotCore;
  const n = fx.intensity;
  // Soft-light themes get pools of glow and a translucent outer cone; flat themes draw it solid.
  const soft = fx.look.edge > 0.2;
  const aim = (u: number): number => aimAt(u, tilt, arc, sweeps);
  const shut = (e: number): number => 1 - ease.smooth(Math.min(1, e / 0.8));
  const shutting = { size: shut };

  // ---- the cone: a solid wedge of light from the lamp, swinging to and fro. Painted lamp to far end in core, primary
  // and secondary, with a hotter wedge down its middle. It is one shape on a quad a little bigger than the beam's own box, turned about the lamp, so a game's stretch moves it exactly as it moves the rest.
  fx.shape(beamWedge, {
    name: 'beam',
    pos: (u: number): Vec2 => {
      const a = aim(u);
      return [0.5 * R * Math.cos(a), 0.5 * R * Math.sin(a)];
    },
    size: [0.8 * R, 1.6 * R * Math.tan(half)], rot: aim, color: 'core', color2: 'primary', color3: 'secondary',
    alpha: soft ? 0.85 : 1, glow: 0.8, p: { hot, haze: 0.5 }, close: shutting,
  });

  // The bright patch where the cone lands on the wall: a disc as wide as the cone's far end.
  fx.shape(disc, {
    name: 'spot',
    pos: (u: number): Vec2 => {
      const a = aim(u);
      return [0.96 * R * Math.cos(a), 0.96 * R * Math.sin(a)];
    },
    size: (0.96 * R * Math.min(Math.tan(half), 0.3) * 0.6) / 0.8, color: 'accent', color2: 'core', alpha: soft ? 0.7 : 1, glow: 0.7,
    p: { radius: 0.8, hole: -1, bloom: 0.5 }, close: shutting,
  });

  // ---- the lamp itself, with a soft halo in light themes
  const L = fx.p.lamp;
  if (soft) {
    fx.shape(glow, {
      name: 'lamp', size: 1.5 * L, color: 'primary', color2: 'core', alpha: 0.45, glow: 1, p: { power: 1.6 }, close: shutting,
    });
  }
  fx.shape(disc, {
    name: 'lamp', size: 0.32 * L, color: 'primary', color2: 'core', glow: 1, p: { radius: 0.85, hole: -1, bloom: 0.6 }, close: shutting,
  });
  // The click of the switch: one ring of light as the lamp comes on.
  fx.shape(ring, {
    name: 'lamp', loop: false, dur: 0.35, size: 1.8 * L, color: 'core', color2: 'primary', glow: 0.8,
    alpha: keys([0, 1], [1, 0]), p: { radius: (u: number) => 0.2 + 0.7 * ease.outCubic(u), width: (u: number) => 0.18 * (1 - u) + 0.02 },
  });

  // ---- the dust: specks hanging in the dark that blaze up while the cone is over them and drain to dark once it has
  // moved on.
  const motes = Math.min(360, Math.round(fx.p.dust * n));
  const linger = fx.p.linger;
  const flare = fx.p.flare;
  const drift = fx.p.drift;
  const sink = fx.p.sink;
  const angA = tilt - arc - half;
  const angB = tilt + arc + half;
  const clampQuarter = (a: number): number => Math.max(-Math.PI / 2, Math.min(Math.PI / 2, a));
  const x0 = Math.min(-0.6, R * Math.cos(angA), R * Math.cos(angB));
  const x1 = R * 1.02;
  const y0 = Math.min(-0.6, R * Math.sin(clampQuarter(angA)));
  const y1 = Math.max(0.6, R * Math.sin(clampQuarter(angB)));
  const chunk = Math.sqrt(fx.look.chunk);
  fx.sim<Dust>({
    name: 'dust',
    init(rng: RngLike): Dust {
      const list: Mote[] = [];
      for (let i = 0; i < motes; i++) {
        list.push({
          x: rng.range(x0, x1), y: rng.range(y0, y1), vx: 0, vy: 0, ph: rng.range(0, TAU), s: rng.range(0.05, 0.09), lit: 0,
        });
      }
      return { motes: list };
    },
    step(state: Dust, dt: number, t: number, _rng: RngLike, io: SimIo): void {
      const a = aim((((t % PERIOD) + PERIOD) % PERIOD) / PERIOD);
      for (const m of state.motes) {
        // Air currents sway each speck on its own beat; its weight sinks it at `sink` units a second (times the game's
        // gravity), and the game's wind pushes it along x.
        const ax = io.wind + drift * 1.6 * Math.sin(t * 0.9 + m.ph) - 1.5 * m.vx;
        const ay = -sink * 1.5 * io.gravity + drift * 1.2 * Math.cos(t * 0.7 + m.ph * 1.7) - 1.5 * m.vy;
        m.vx += ax * dt;
        m.vy += ay * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x < x0) m.x += x1 - x0;
        else if (m.x > x1) m.x -= x1 - x0;
        if (m.y < y0) m.y += y1 - y0;
        else if (m.y > y1) m.y -= y1 - y0;
        if (io.floor && m.y < io.floor.y) {
          m.y = io.floor.y;
          m.vy = -m.vy * io.floor.bounce;
          m.vx *= 1 - io.floor.friction;
        }
        const r = Math.hypot(m.x, m.y);
        const inside = r <= R && r > 0.1 && Math.abs(wrapAngle(Math.atan2(m.y, m.x) - a)) <= half;
        m.lit = inside ? Math.min(1, m.lit + dt / 0.05) : Math.max(0, m.lit - dt / linger);
      }
    },
    draw(state: Dust, pen: Pen, _t: number, io: SimIo): void {
      const shown = Math.ceil(state.motes.length * Math.min(1, io.density));
      for (const m of state.motes.slice(0, shown)) {
        const k = m.lit;
        if (soft && k > 0.05) {
          pen.mark({ x: m.x, y: m.y, size: m.s * (2.2 + 3 * flare * k), sprite: 'glow', color: 'primary', alpha: 0.5 * k, glow: 1 });
        }
        // Resting dust is a dull, small speck; in the cone it blazes up bigger and white-hot, then cools through the
        // accent colour as it drains.
        const color = k > 0.66 ? 'core' : k > 0.2 ? 'accent' : 'secondary';
        const size = m.s * chunk * (k > 0.05 ? 0.9 + flare * 0.8 * k : soft ? 1 : 0.7);
        pen.mark({ x: m.x, y: m.y, size, sprite: 'mote', color, alpha: k > 0.05 ? 1 : soft ? 0.4 : 1, glow: 0.6 + 0.4 * k });
      }
    },
  });

  fx.light({ name: 'light', pos: [0.4 * R, 0], color: 'primary', intensity: (u: number) => 0.75 + 0.15 * Math.cos(TAU * sweeps * u), radius: 1.3 * R, close: { alpha: shut } });
  fx.sound('sweep', { loop: true, volume: 0.5 });
}

export default defineEffect({
  id: 'shadow.darkness',
  title: 'Flashlight sweep',
  category: 'shadow',
  kind: 'lightcast',
  objects: [],
  use: 'Someone searches a dark place with a torch: a patrol, a stairwell, a stealth level. Play it at the lamp and stop it when the search ends; dust hangs in the air and blazes up wherever the cone crosses it.',
  find: {
    en: ['flashlight', 'torch', 'searchlight', 'beam sweep', 'dark room', 'dust motes', 'torchlight', 'headlamp', 'stealth', 'search beam'],
    zh: ['手电筒', '探照灯', '光束扫射', '黑暗', '灰尘', '火把', '潜行'],
  },
  events: ['ambient.dust', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 5.2,
  center: [1.8, 0],
  // At reach 8 with the widest cone the quad that holds the wedge, turned about the lamp, reaches corner to corner
  // 12.5 units from it (measured with every parameter at its top).
  extentMax: 12.6,
  source: 'darkness/flashlight-sweep',
  params: {
    beamWidth: { default: 0.3, min: 0.12, max: 0.5, about: 'Half the angle of the cone, in radians: 0.12 a narrow pencil of light, 0.5 a wide floodlight.' },
    reach: { default: 4.5, min: 2.5, max: 8, about: 'How far the cone reaches, in units: the length of the white wedge.' },
    sweepArc: { default: 0.8, min: 0.2, max: 1, about: 'How far the lamp swings to either side, in radians: 0.2 a small nod, 1 nearly side to side.' },
    sweeps: { default: 1, min: 1, max: 3, about: 'How many times the lamp swings to and fro in one three-second period; rounded to a whole number so the loop joins up.' },
    tilt: { default: 0, min: -0.4, max: 0.4, about: 'Where the sweep is centred, in radians: negative aims it down at the floor, positive up the stairs.' },
    hotCore: { default: 0.4, min: 0.15, max: 0.85, about: 'Width of the white-hot centre of the cone, as a share of the whole cone.' },
    dust: { default: 70, min: 12, max: 160, about: 'How many specks of dust hang in the air; more is a thicker, dirtier room.' },
    flare: { default: 1, min: 0.4, max: 2.2, about: 'How big a speck blazes up while the cone is on it.' },
    linger: { default: 0.35, min: 0.08, max: 1.2, about: 'Seconds a speck takes to go dark after the cone has passed: short and it snaps out, long and the sweep leaves a glowing wake.' },
    drift: { default: 0.35, min: 0.05, max: 1.2, about: 'How much the air sways the specks about.' },
    sink: { default: 0.25, min: 0.05, max: 1, about: 'Units a second the dust settles downward (the game\'s gravity scales it): small and it hangs, large and it rains down.' },
    lamp: { default: 1, min: 0.5, max: 2, about: 'Size of the lamp head and its glow.' },
  },
  variants: {
    redHalo: {
      about: 'A pale flashlight beam sweeps past, leaving a red halo of glowing dust.',
      colors: ['#ff1326', '#650219', '#ff1022'],
      params: { beamWidth: 0.22, reach: 4, sweepArc: 0.63, hotCore: 0.6, dust: 150, flare: 1.75, linger: 1.15, lamp: 1.3 },
      parts: {
        beam: { colors: ['#ffffef', '#ffcbca', '#ffffff'] },
        spot: { size: 1.85, delay: 0.085, colors: ['#ff0014', '#900014', '#ff0b15', '#fc0010'] },
        dust: { size: 1.15 },
      },
    },
    searchlight: {
      about: 'A long, narrow searchlight that sweeps slowly across a wide arc over a thin haze of dust.',
      params: { reach: 7.5, beamWidth: 0.15, sweepArc: 1, dust: 40, hotCore: 0.6 },
    },
    lantern: {
      about: 'A warm lantern: a short, wide amber cone, thick floating dust and a long glowing wake.',
      colors: ['#ffb347', '#ff7a2b', '#ffe29a'], params: { reach: 3, beamWidth: 0.5, sweepArc: 0.35, dust: 130, linger: 1 },
    },
    nightVision: {
      about: 'Night-vision green: a phosphor cone with big, slow-fading specks.',
      colors: ['#58ff7d', '#1aa84a', '#d2ffd6'], params: { flare: 1.6, linger: 1.1, dust: 110, hotCore: 0.25 },
    },
    panic: {
      about: 'A frantic search: the lamp whips to and fro three times a period over a heavy cloud of dust.',
      colors: ['#7aa8ff', '#ff4d5e', '#ffffff'], params: { sweeps: 3, sweepArc: 1, dust: 150, drift: 1, linger: 0.12 },
    },
  },
  build(fx) {
    beam(fx);
  },
});
