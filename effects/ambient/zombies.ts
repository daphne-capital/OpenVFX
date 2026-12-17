import { defineEffect, ease, keys, ramp, Rng, TAU } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';

type Param = 'crowd' | 'drift' | 'lurchRate' | 'lurch' | 'lanes' | 'reach' | 'figure' | 'lamp' | 'mist' | 'sway';

/** The sim's step, in seconds: drawing moves each figure on by the part of a step since the last one. */
const STEP = 1 / 60;
/** Height of the lamp above the ground line, in units. */
const LAMP_Y = 1.5;
/** How far from the lamp, in street lengths, a figure is still lit by it. */
const LIT = 0.6;
/** The tones of the crowd's clothes: mostly the deep colour, some in the other main colours. */
const CLOTHES: readonly Role[] = ['secondary', 'secondary', 'accent', 'secondary', 'primary', 'accent'];

interface Walker {
  lane: number; x: number; k: number; ph: number; vx: number; hop: number; born: number; rand: number;
}
interface State { rng: Rng; walkers: Walker[]; made: boolean; t: number; stopT: number }

/**
 * The slow tide. `calm` is the reduced-motion version: the same crowd drifting to the same lamp, without the lurch,
 * the sway or the mist.
 */
function tide(fx: Fx<Param>, calm: boolean): void {
  const { reach, drift, lurchRate, figure, lamp, lanes: laneCount } = fx.p;
  const lurch = calm ? 0 : fx.p.lurch;
  const sway = calm ? 0 : fx.p.sway;
  const lanes = Math.max(1, Math.round(laneCount));
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);
  const lampX = reach * 0.98;
  // Lane 0 is the nearest and lowest; farther lanes stand higher and smaller. The lanes keep to one height whatever
  // their number, so more lanes are closer together.
  const laneY = (l: number): number => (lanes === 1 ? 0 : -0.45 + (0.95 * l) / (lanes - 1));
  const laneScale = (l: number): number => (lanes === 1 ? 1 : 1 - (0.32 * l) / (lanes - 1));

  // ---- the porch light at the far end of the street: a lamp, its halo and the pool of light on the ground.
  const flicker = keys([0, 1], [0.25, 0.93], [0.5, 1], [0.75, 0.95], [1, 1]);
  if (soft) {
    fx.shape(glow, {
      name: 'porch', pos: [lampX, LAMP_Y], size: 1.8 * lamp, color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => 0.85 * flicker(u), p: { power: 1.5 },
    });
  } else {
    fx.shape(ring, {
      name: 'porch', pos: [lampX, LAMP_Y], size: 0.9 * lamp, color: 'primary', color2: 'core', glow: 0, alpha: 1,
      p: { radius: 0.8, width: 0.22, bloom: 0 },
    });
  }
  fx.shape(disc, {
    name: 'porch', pos: [lampX, LAMP_Y], size: 0.3 * lamp, color: 'core', color2: 'core', glow: 1,
    alpha: (u) => flicker(u), p: { radius: 0.8, bloom: 0.6 },
  });
  fx.shape(soft ? glow : ring, {
    name: 'pool', pos: [lampX - 0.4 * lamp, laneY(0) - 0.05], size: [2.4 * lamp, 0.7 * lamp], color: 'accent', color2: 'primary', glow: soft ? 1 : 0,
    alpha: soft ? (u) => 0.55 * flicker(u) : 1,
    p: soft ? { power: 1.6 } : { radius: 0.85, width: 0.12, bloom: 0 },
  });

  // ---- the crowd: figures walk toward the lamp, each lurching on its own beat. A lane lurches half a beat after the
  // lane in front of it, so the lurches run across the crowd like a slow tide. Two sims run the same simulation from
  // the same seed, each drawing its own part: the figures and the light the lamp throws on their near sides.
  const seed = fx.rand.int(0x7fffffff);
  const count = fx.p.crowd * k;
  const beatOf = (w: Walker, t: number): number => t * lurchRate + w.ph;
  // Speed as a multiple of the walking pace: lurch 0 glides, lurch 1 stands and then bursts forward. The mean is 1.
  const burst = (beat: number): number => 4 * Math.max(0, Math.sin(TAU * beat)) ** 2;
  const speedAt = (w: Walker, t: number): number => w.k * drift * (1 - lurch + lurch * burst(beatOf(w, t)));
  const spawn = (rng: Rng, lane: number, x: number, born: number): Walker => ({
    lane, x, k: rng.range(0.85, 1.15), ph: lane * 0.5 + rng.range(-0.12, 0.12), vx: 0, hop: 0, born, rand: rng.next(),
  });
  const init = (): State => ({ rng: new Rng(seed), walkers: [], made: false, t: 0, stopT: -1 });
  const step = (s: State, dt: number, t: number, io: SimIo): void => {
    s.t = t + dt;
    const rng = s.rng;
    if (io.stopped && s.stopT < 0) s.stopT = t;
    if (!s.made) {
      s.made = true;
      const n = Math.min(80, Math.round(count * io.density));
      for (let i = 0; i < n; i += 1) s.walkers.push(spawn(rng, i % lanes, rng.range(-reach, reach * 0.9), -10));
    }
    for (let i = s.walkers.length - 1; i >= 0; i -= 1) {
      const w = s.walkers[i]!;
      const v = speedAt(w, t);
      w.vx = v;
      w.x += v * dt;
      w.hop = lurch > 0 ? 0.5 * Math.min(1, burst(beatOf(w, t)) / 2) : 0;
      if (w.x > reach) {
        // It has reached the light: another comes in at the dark end, unless the effect is stopped.
        if (io.stopped) s.walkers.splice(i, 1);
        else s.walkers[i] = spawn(rng, w.lane, -reach - rng.range(0, 0.6), t);
      }
    }
  };

  const present = (w: Walker, t: number): number => {
    const comeIn = ease.smooth(Math.min(1, (w.x + reach) / 1.2));
    const goOut = ease.smooth(Math.min(1, (reach - w.x) / 0.9));
    return Math.max(0, Math.min(comeIn, goOut, ease.smooth(Math.min(1, (t - w.born) / 0.3))));
  };
  const ground = (io: SimIo): number => (io.floor ? io.floor.y : 0);
  // Far lanes first, so the near figures stand in front.
  const inOrder = (s: State): Walker[] => [...s.walkers].sort((a, b) => b.lane - a.lane);

  const drawCrowd = (s: State, pen: Pen, lt: number, io: SimIo): void => {
    const since = Math.max(0, Math.min(STEP, lt - s.t));
    const t = s.t;
    for (const w of inOrder(s)) {
      const here = present(w, t);
      const sc = laneScale(w.lane) * figure * here;
      const x = w.x + w.vx * since;
      const base = ground(io) + laneY(w.lane) + w.hop * io.gravity * 0.12 * figure * laneScale(w.lane);
      const lean = lurch > 0 ? Math.min(0.3, 0.05 * (w.vx / Math.max(0.1, drift))) : 0;
      const sideways = sway * 0.05 * Math.sin(TAU * (beatOf(w, t) * 0.5)) * figure;
      const tilt = Math.PI / 2 - lean - sideways * 2;
      if (sc > 0) {
        pen.mark({ x, y: base + 0.36 * sc, size: 0.17 * sc, aspect: 2.1, rot: tilt, sprite: 'mote', color: CLOTHES[Math.floor(w.rand * CLOTHES.length)]!, alpha: 1, glow: soft ? 0.8 : 0, rand: w.rand });
        pen.mark({ x: x + sideways * sc + lean * 0.4 * sc, y: base + 0.86 * sc, size: 0.12 * sc, sprite: 'mote', color: 'primary', alpha: 1, glow: soft ? 0.9 : 0, rand: w.rand });
        if (!pixel) pen.mark({ x: x + 0.07 * sc, y: base + 0.88 * sc, size: 0.035 * sc, sprite: 'mote', color: 'core', alpha: 1, glow: soft ? 1 : 0, rand: w.rand });
      }
    }
  };
  // The lamp lights the side of each figure that faces it: the nearer the lamp, the more of it.
  const drawRims = (s: State, pen: Pen, lt: number, io: SimIo): void => {
    const since = Math.max(0, Math.min(STEP, lt - s.t));
    const t = s.t;
    for (const w of inOrder(s)) {
      const here = present(w, t);
      const x = w.x + w.vx * since;
      const lit = Math.max(0, Math.min(1, 1 - (lampX - x) / (LIT * 2 * reach))) * here;
      const sc = laneScale(w.lane) * figure;
      const base = ground(io) + laneY(w.lane) + w.hop * io.gravity * 0.12 * sc;
      if (lit > 0.05) {
        const size = 0.09 * sc * (soft ? 1 : lit);
        const alpha = soft ? 0.9 * lit : 1;
        pen.mark({ x: x + 0.13 * sc, y: base + 0.42 * sc, size, aspect: 2.6, rot: Math.PI / 2, sprite: 'mote', color: 'accent', alpha, glow: soft ? 1 : 0, rand: w.rand });
        pen.mark({ x: x + 0.1 * sc, y: base + 0.86 * sc, size: size * 0.8, sprite: 'mote', color: 'accent', alpha, glow: soft ? 1 : 0, rand: w.rand });
      }
    }
  };
  fx.sim<State>({ name: 'crowd', init, step: (s, dt, t, _rng, io) => step(s, dt, t, io), draw: (s, pen, lt, io) => drawCrowd(s, pen, lt, io) });
  fx.sim<State>({ name: 'rim', init, step: (s, dt, t, _rng, io) => step(s, dt, t, io), draw: (s, pen, lt, io) => drawRims(s, pen, lt, io) });

  // ---- ground mist the crowd walks through, drifting the way they go.
  if (fx.p.mist >= 1) {
    fx.sprites({
      name: 'mist', sprite: 'puff', rate: fx.p.mist * k, life: [1.5, 3], from: { shape: 'box', w: reach * 2, h: 0.3, at: [0, laneY(0) + 0.2] },
      dir: 0, spread: 0.4, speed: [0.1, 0.4], gravity: -0.05, drag: 0.5, size: [0.35, 0.6], sizeOver: ramp(0.7, 1.3),
      alphaOver: keys([0, 0], [0.3, 0.45], [1, 0]), color: ['secondary', 'primary'], glow: 0.1, close: { size: keys([0, 1], [0.4, 0]) },
    });
  }
  fx.light({ name: 'porch', pos: [lampX, LAMP_Y], color: 'primary', radius: 3 * lamp, intensity: (u) => 0.9 * flicker(u), dur: 3 });
  fx.sound('rise', { volume: 0.25, loop: true });
}

export default defineEffect({
  id: 'ambient.zombies',
  title: 'Slow tide crowd',
  category: 'ambient',
  kind: 'flock',
  objects: ['porch'],
  use: 'A crowd of shambling figures drifts down a street toward a lamp, each lurching a half step after the one in front. Place it on the street; the lamp stands at its right-hand end.',
  find: {
    en: ['zombie', 'zombies', 'horde', 'crowd', 'shamble', 'undead', 'walking dead', 'apocalypse', 'mob', 'porch light'],
    zh: ['僵尸', '丧尸', '尸潮', '人群', '末日', '蹒跚'],
  },
  events: ['spawn.portal', 'objective'],
  timing: 'sustained',
  duration: 3,
  release: 0.6,
  extent: 4.9,
  extentMax: 9.6,
  elemental: true,
  params: {
    crowd: { default: 14, min: 6, max: 40, about: 'How many figures are in the street at once.' },
    drift: { default: 0.8, min: 0.3, max: 1.6, about: 'The crowd\'s average walking pace, in units a second.' },
    lurchRate: { default: 1, min: 0.5, max: 2.5, about: 'How many lurches each figure makes every second.' },
    lurch: { default: 0.8, min: 0, max: 1, about: 'How lurching the walk is: 0 glides at an even pace, 1 stands still between sudden forward bursts.' },
    lanes: { default: 4, min: 2, max: 6, about: 'How many ranks deep the crowd is; each rank lurches half a beat after the one in front.' },
    reach: { default: 3.2, min: 2.2, max: 6, about: 'Half the length of the street, in units: the lamp stands at its far end.' },
    figure: { default: 1.3, min: 0.7, max: 2, about: 'How big each figure is.' },
    lamp: { default: 1, min: 0.5, max: 2, about: 'How big and far-reaching the lamp\'s light is.' },
    mist: { default: 5, min: 0, max: 16, about: 'How much ground mist drifts along the street each second; 0 for none.' },
    sway: { default: 0.6, min: 0, max: 1, about: 'How much each figure\'s head sways as it lurches; 0 for none.' },
  },
  variants: {
    horde: { about: 'A packed horde: a dense, deep crowd lurching fast toward a big lamp.', params: { crowd: 36, lanes: 6, lurchRate: 1.8, lamp: 1.5 } },
    stragglers: { about: 'A few stragglers dragging along slowly and unevenly.', params: { crowd: 7, drift: 0.4, lurchRate: 0.6, lurch: 1, lanes: 2 } },
    toxic: { about: 'A sickly green crowd walking through thick green mist.', colors: ['#8dff3a', '#1f5f1f', '#e6ff9a'], params: { mist: 14, lamp: 0.8 } },
    sleepwalk: { about: 'A smooth, silent glide: no lurch and no sway, a calm tide toward a pale lamp.', colors: ['#9ec5ff', '#2c3f8c', '#eaf2ff'], params: { lurch: 0, sway: 0, drift: 0.6 } },
    afternoonShadows: {
      about: 'Elongated dark crowd silhouettes shifting slowly across a warm golden afternoon light patch.',
      colors: ['#f5b85b', '#2b2024', '#ffe2a6'],
      glow: 0.45,
      params: { crowd: 22, drift: 0.52, lurchRate: 0.65, lurch: 0.22, lanes: 4, reach: 2.8, figure: 1.85, lamp: 2, mist: 0, sway: 0.18 },
      parts: {
        porch: { off: true },
        pool: { colors: ['#f5982e', '#c96214', '#ffbe4f'], offset: [-1.7, 1.35], stretch: [2.1, 2.8], brightness: 1.05 },
        crowd: { colors: ['#2a1f26', '#181117', '#3b2b30'], stretch: [1.12, 1.32], blend: 'normal', brightness: 0.35 },
        rim: { colors: ['#ffad3b', '#d17118', '#ffd275'], stretch: [1.12, 1.32], brightness: 0.55 },
      },
    },
  },
  source: 'zombies/slow-tide-crowd',
  build(fx) {
    tide(fx, false);
  },
  reduced(fx) {
    tide(fx, true);
  },
});
