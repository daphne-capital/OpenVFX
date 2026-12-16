import { defineEffect, ease, keys, pulse } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { birchPole, folkDancers } from '../../shapes/ambient-nordic-folk.ts';

/** One dance, in seconds: the ribbons wind round the pole for half of it and unwind for the other half. */
const PERIOD = 6;
const TAU = Math.PI * 2;
// Half the width of the wound column, in units.
const COLUMN = 0.11;
// Hops each dancer makes in a period, a whole number so the loop closes.
const HOPS = 12;
// The ribbons are painted in the colours of the dancers' dresses: primary, secondary and accent in turn.
const DRESS: readonly Role[] = ['primary', 'secondary', 'accent'];

const PARAMS = {
  ribbons: { default: 6, min: 3, max: 8, about: 'Dancers, each holding one ribbon. Rounded to a whole number.' },
  poleHeight: { default: 3, min: 2, max: 4.5, about: 'Height of the pole, so the length of the ribbons, in units.' },
  circle: { default: 1.4, min: 0.9, max: 2, about: 'Radius of the ring the dancers walk, in units.' },
  turns: { default: 2, min: 1, max: 4, about: 'Times the dancers circle the pole in one dance: the wind speed. Rounded to a whole number.' },
  wrap: { default: 0.7, min: 0.3, max: 0.9, about: 'How far down the pole the ribbons wind at the tightest moment, as a share of its height.' },
  tightness: { default: 1, min: 0.5, max: 2, about: 'How tight the ribbons twist round the pole: low is a loose spiral, high a close stripe.' },
  ribbonWidth: { default: 1, min: 0.5, max: 1.8, about: 'Width of the ribbons, as a share of the usual width.' },
  dancerSize: { default: 1.4, min: 0.8, max: 2, about: 'Size of the dancers, as a share of the usual size.' },
  blossoms: { default: 8, min: 0, max: 24, about: 'Flower petals that fall from the wreath each second; 0 for none.' },
} as const;

function compose(fx: Fx<keyof typeof PARAMS>, calm: boolean): void {
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const N = Math.round(fx.p.ribbons);
  const H = fx.p.poleHeight;
  const rho = fx.p.circle;
  const turns = calm ? 0 : Math.round(fx.p.turns);
  const hops = calm ? 0 : HOPS;
  const wrap = fx.p.wrap;
  const ds = fx.p.dancerSize;
  const phase0 = fx.rand.angle();
  // Radians the twist takes per unit of height: a turn every 0.3 units at tightness 1.
  const K = (TAU * fx.p.tightness) / 0.3;
  const top: Vec2 = [0, H - 0.12];
  // 0 at the start of the dance (the ribbons hang loose), 1 half way (wound tightest), 0 again at the end.
  const wind = calm ? (u: number): number => 0.55 + 0.06 * Math.sin(TAU * u) : pulse(1);
  const spin = (u: number): number => TAU * turns * u;

  /** Where dancer i holds her ribbon: the shoulder, as the dancers shape draws her. */
  const hand = (i: number, u: number): Vec2 => {
    const a = TAU * (i / N + turns * u) + phase0;
    const z = Math.sin(a);
    const hop = hops > 0 ? 0.07 * Math.abs(Math.sin(TAU * (u * hops + i * 0.37))) : 0;
    return [rho * Math.cos(a), -0.08 * rho * z + hop + 0.35 * (1 + 0.18 * z) * ds];
  };
  /** Ribbon i: from the pole top, wound down the pole in a spiral, then slack out to the dancer's hand. */
  const path = (i: number) => (s: number, u: number): Vec2 => {
    const f = wrap * wind(u);
    const depth = f * (top[1] - 0.5);
    const share = 0.04 + 0.6 * f;
    const phase = spin(u) + (TAU * i) / N + phase0;
    const helix = (t: number): Vec2 => [COLUMN * Math.sin(phase + K * depth * t), top[1] - depth * t];
    if (s <= share) return helix(s / share);
    const a = helix(1);
    const b = hand(i, u);
    const t = (s - share) / (1 - share);
    const c: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.22 * Math.abs(b[0] - a[0]) - 0.1];
    const k = 1 - t;
    return [k * k * a[0] + 2 * k * t * c[0] + t * t * b[0], k * k * a[1] + 2 * k * t * c[1] + t * t * b[1]];
  };

  // The pole's quad: enough margin below the ground and above the wreath so the halo never clips its border.
  const poleHw = 0.8;
  const poleBot = -0.25;
  const poleTop = H + 0.56;
  const poleHalf = (poleTop - poleBot) / 2;
  const poleCy = (poleTop + poleBot) / 2;
  const closeShape = { size: (u: number): number => (u >= 0.72 ? 0 : 1 - ease.in(u / 0.72)) };
  const closeRibbonCurve = (u: number): number => (u >= 0.42 ? 0 : 1 - ease.in(u / 0.42));
  const closeRibbon = { size: closeRibbonCurve, alpha: closeRibbonCurve };

  // ---- the meadow and the dancers
  const danTop = 0.8 * ds + 0.2;
  const danQy = (danTop + 0.5) / 2;
  const danCy = (danTop - 0.5) / 2;
  const danP = { n: N, turns, hops, rho, size: ds, phase: phase0, qx: rho + 0.7, qy: danQy, cy: danCy };
  const danSize: [number, number] = [rho + 0.7, danQy];
  fx.shape(folkDancers, {
    name: 'grass', pos: [0, danCy], size: danSize, color: 'good', color2: 'secondary', glow: 0, close: closeShape,
    p: { ...danP, part: 1 },
  });

  // ---- the pole, its wreath and the ribbons, behind the dancers' hands
  fx.shape(birchPole, {
    name: 'pole', pos: [0, poleCy], size: [poleHw, poleHalf],
    color: fx.recoloured('pole', true) ? 'primary' : 'core', color2: 'secondary', glow: 0.4, close: closeShape,
    p: { part: 0, hw: poleHw, hh: poleHalf, cy: poleCy, h: H },
  });
  for (let i = 0; i < N; i += 1) {
    const role = DRESS[i % DRESS.length] ?? 'primary';
    fx.ribbon({
      name: 'ribbons', path: path(i), head: 1, tail: 0, width: 0.09 * fx.p.ribbonWidth * Math.max(1, chunk * 0.8), taper: () => 1,
      color: role, alpha: 1, glow: 0.4, segments: 36, close: closeRibbon,
    });
  }
  fx.shape(folkDancers, {
    name: 'dancers', pos: [0, danCy], size: danSize, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.5, close: closeShape,
    p: { ...danP, part: 0 },
  });
  fx.shape(birchPole, {
    name: 'wreath', pos: [0, poleCy], size: [poleHw, poleHalf], color: 'good', color2: 'accent', color3: 'core', glow: 0.5, close: closeShape,
    p: { part: 1, hw: poleHw, hh: poleHalf, cy: poleCy, h: H },
  });

  // ---- petals drift down from the wreath: they fall by gravity, so a game's gravity and wind reach them
  fx.sprites({
    name: 'blossoms', sprite: 'mote', rate: fx.p.blossoms * n * (calm ? 0.4 : 1), life: [1.5, 3],
    from: { shape: 'disc', r: 0.4, at: [0, H] },
    speed: [0.12, 0.42], gravity: 0.45, drag: 0.5, size: [0.055, 0.095],
    sizeOver: flat ? keys([0, 0.5], [0.3, 1], [0.8, 1], [1, 0]) : keys([0, 0.6], [0.2, 1], [1, 0.4]),
    alphaOver: flat ? undefined : (u) => Math.min(Math.min(1, u / 0.15), Math.min(1, (1 - u) / 0.3)),
    wobble: { amp: calm ? 0.03 : 0.08, freq: 1.2 },
    color: ['accent', 'core', 'primary'], glow: 0.8, close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.sound('whoosh', { loop: true, volume: 0.2 });
}

export default defineEffect({
  id: 'ambient.nordic-folk',
  title: 'Midsummer pole dance',
  category: 'ambient',
  kind: 'strips',
  objects: ['grass', 'pole', 'dancers', 'wreath'],
  use: 'A midsummer festival, a village green or a folk dance scene: dancers circle a birch pole while their ribbons wind round it and unwind again. Play it at the foot of the pole and stop it when the festival ends.',
  find: {
    en: ['maypole', 'midsummer pole', 'ribbon dance', 'folk dance', 'birch pole', 'festival', 'village festival', 'nordic folk', 'ribbon column', 'spring festival'],
    zh: ['五月柱', '仲夏节', '丝带舞', '民间舞蹈', '桦木杆', '节日', '北欧民俗'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.6,
  extent: 2.2,
  center: [0, 1.4],
  extentMax: 3.7,
  source: 'nordic-folk/ribbon-column-winds',
  params: PARAMS,
  variants: {
    rainbow: {
      about: 'A rainbow of ribbons: eight dancers in red, blue, yellow and white.',
      colors: ['#ff4d6d', '#4dc3ff', '#ffd84d', '#ffffff'], params: { ribbons: 8, ribbonWidth: 1.2 },
    },
    yule: {
      about: 'A winter feast: red and green ribbons round a taller pole, with soft falling petals.',
      colors: ['#d6283a', '#1f7a3d', '#fff4dc'], params: { poleHeight: 3.8, blossoms: 14, ribbons: 4 },
    },
    grand: {
      about: 'A great festival: a tall pole, a wide ring of dancers and ribbons that wind three times as fast.',
      params: { poleHeight: 4.2, circle: 2, ribbons: 8, turns: 3, wrap: 0.85 },
    },
    slow: {
      about: 'A slow, old-fashioned dance: one turn of the ring, a loose spiral of ribbon and a few petals.',
      speed: 0.6, params: { turns: 1, tightness: 0.6, blossoms: 3 },
    },
    tiny: {
      about: 'A small pole and three dancers, for the corner of a village scene.',
      scale: 0.6, params: { ribbons: 3, poleHeight: 2.4, circle: 1, blossoms: 4 },
    },
  },
  build(fx) {
    compose(fx, false);
  },
  reduced(fx) {
    compose(fx, true);
  },
});
