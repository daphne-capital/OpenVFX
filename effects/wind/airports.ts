import { defineEffect, keys } from '../../core/index.ts';
import type { Curve, Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { runwayLights } from '../../shapes/wind-runway.ts';

type Params = 'pulses' | 'spacing' | 'glow' | 'length' | 'width' | 'lampSize' | 'idle' | 'horizon';

/** One run of the pulse down the runway. 2 s is a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const PERIOD = 2;
const RELEASE = 0.6;
/** Half-width of the runway at the near edge, as a share of the quad's half-size. */
const NEAR_HALF = 0.8;
/** Where the lamps stop being drawn, in the shape's depth units (the near edge is 1). */
const FAR = 10;

const WHERE = {
  centerline: 0, edges: 1, threshold: 2, runway: 3,
} as const;

/** Both versions share one builder; `calm` is the reduced-motion one: a single pulse, a steadier lamp. */
function make(fx: Fx<Params>, calm: boolean): void {
  const quad = fx.p.width / 2 / NEAR_HALF;
  const pulses = calm ? 1 : Math.round(fx.p.pulses);
  const plen = fx.p.length;
  const idle = calm ? Math.max(fx.p.idle, 0.5) : fx.p.idle;
  const hy = fx.p.horizon;
  const soft = fx.look.edge > 0.2;
  // The whole runway narrows to nothing over the release, and the lamps shrink to nothing with it.
  const closing: { p: Record<string, Curve>; size: Curve } = {
    p: { hw: keys([0, 1], [0.9, 0]), lamp: keys([0, 1], [0.5, 0]) },
    size: keys([0, 1], [0.85, 1], [0.95, 0]),
  };
  const common = {
    hy, hw: NEAR_HALF, spacing: fx.p.spacing, glow: fx.p.glow, base: idle, plen, pulses,
    dfar: FAR + 2.5 * plen, dnear: 1 - 2.5 * plen,
  };
  const lampLayer = (name: string, mode: number, color: 'primary' | 'accent', color2: 'core' | 'accent', color3: 'secondary' | 'accent', size: number) => {
    fx.shape(runwayLights, {
      name, size: quad, color, color2, color3, glow: 0.8,
      p: { ...common, mode, lamp: 0.16 * fx.p.lampSize * size, phase: (u: number): number => u },
      close: closing,
    });
  };

  // ---- The ground: a dark strip a little wider than the edge lights, with its dashed marking.
  fx.shape(runwayLights, {
    name: 'runway', size: quad, color: 'secondary', color2: 'accent', color3: 'secondary', glow: 0.3,
    p: { ...common, mode: WHERE.runway, lamp: 0.16, phase: 0 },
    close: closing,
  });
  // A glow at the horizon, brightest as a pulse sets off from the far threshold.
  if (soft) {
    fx.shape(glow, {
      name: 'haze', pos: [0, hy * quad], size: [quad * 0.95, quad * 0.35], color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => {
        let flare = 0;
        for (let i = 0; i < pulses; i += 1) {
          const ph = (u + i / pulses) % 1;
          flare = Math.max(flare, Math.exp(-((ph * 7) ** 2)));
        }
        return 0.18 + 0.3 * flare;
      },
      p: { power: 1.8 }, close: { alpha: keys([0, 1], [0.7, 0]) },
    });
  }
  // The edge rows, steady and a little gentler; the threshold bar flashes as each pulse sets off; the centreline
  // lamps carry the pulse itself.
  lampLayer('edges', WHERE.edges, 'accent', 'accent', 'accent', 1);
  lampLayer('threshold', WHERE.threshold, 'primary', 'core', 'secondary', 1);
  lampLayer('centerline', WHERE.centerline, 'primary', 'core', 'secondary', 1);

  fx.sound('sweep', { volume: 0.3 });
}

export default defineEffect({
  id: 'wind.airports',
  title: 'Runway centreline pulse',
  category: 'wind',
  use: 'An airfield at night: a pulse of light runs down the centreline lamps of a runway toward the viewer, then starts again at the far end. Play it as a backdrop or a marker for landing, take-off or arrival.',
  find: {
    en: ['runway', 'airport', 'airfield', 'landing lights', 'centerline lights', 'approach lights', 'landing strip', 'air travel', 'taxiway', 'night landing'],
    zh: ['跑道', '机场', '跑道灯', '降落', '起飞', '航站', '进近灯'],
  },
  events: ['objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 1.5,
  extentMax: 2.3,
  params: {
    pulses: { default: 1, min: 1, max: 3, about: 'Pulses of light running down the runway at once, rounded to a whole number; 3 is a fast chase.' },
    spacing: { default: 0.9, min: 0.5, max: 1.6, about: 'Distance between two lamps along the runway; 0.5 crowds them, 1.6 spreads them thin.' },
    glow: { default: 1, min: 0.4, max: 2, about: 'Radius of the halo round a lit lamp; 2 floods the runway with light.' },
    length: { default: 1.2, min: 0.5, max: 3, about: 'How long a pulse is, so how many lamps are bright at once; 0.5 is one lamp, 3 a long wave.' },
    width: { default: 2.4, min: 1.6, max: 3.6, about: 'Width of the runway at the near edge, in units; the whole scene grows with it.' },
    lampSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of every lamp; 1.6 makes big bold lights.' },
    idle: { default: 0.3, min: 0, max: 0.8, about: 'How bright a lamp stays between pulses; 0 leaves them dim.' },
    horizon: { default: 0.55, min: 0.2, max: 0.8, about: 'Height of the horizon in the picture; 0.8 looks along the runway from low down, 0.2 from high above.' },
  },
  variants: {
    amber: {
      about: 'Warm amber lamps along a taxiway, closer together and a little smaller.',
      colors: ['#ffb43c', '#8a4a10', '#ff7a1a', '#fff0c8'], params: { spacing: 0.6, lampSize: 0.8, width: 2 },
    },
    fog: {
      about: 'Low visibility: fat halos and long pulses smeared into a glowing haze.',
      params: { glow: 2, length: 2.6, idle: 0.1, lampSize: 1.2 },
    },
    chase: {
      about: 'Three quick pulses chasing each other down short, bright pulses of lamps.',
      params: { pulses: 3, length: 0.6, spacing: 0.7 }, speed: 1,
    },
    grand: {
      about: 'A wide runway seen from low down, with big lamps spaced far apart.',
      params: { width: 3.4, horizon: 0.75, spacing: 1.4, lampSize: 1.4, length: 1.8 },
    },
    cold: {
      about: 'Icy blue-white lamps on a pale blue runway, steady and sharp.',
      colors: ['#a8e0ff', '#2a5f9c', '#cfeeff', '#ffffff'], params: { idle: 0.5, glow: 0.7 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
