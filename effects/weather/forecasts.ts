import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { radarArm, radarEchoes, radarGrid } from '../../shapes/weather-radar.ts';

type Param = 'range' | 'sweeps' | 'beam' | 'wake' | 'echoes' | 'echoSize' | 'decay' | 'rings' | 'ghost';

/** Seconds of one loop: a whole number of drawings in the stepped themes, and every sweep count divides it. */
const PERIOD = 3;
const RELEASE = 0.5;
/** The shapes draw their circle at this share of their quad, leaving room for the glow. */
const FIT = 0.92;

/** The radar display. `calm` is the reduced-motion version: one slow turn per loop, whatever `sweeps` says. */
function display(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.range;
  const quad = R / FIT;
  const turn = calm ? 1 : Math.round(fx.p.sweeps);
  const shut = { size: keys([0, 1], [0.8, 0]) };
  const cells = Math.round(fx.p.echoes);

  // The range grid: rings and cross-hairs in the second colour, the rim in the main one.
  fx.shape(radarGrid, {
    name: 'grid', size: quad, color: 'secondary', color2: 'primary', glow: 0.3, close: shut,
    p: { radius: FIT, rings: Math.round(fx.p.rings), rim: 1, line: 0.04 / quad },
  });

  // The rain cells, in three weights (second, main and third colour), lit as the arm crosses them. One layer holds
  // eight cells; a bigger count goes in a second layer.
  for (let first = 0; first < cells; first += 8) {
    fx.shape(radarEchoes, {
      name: 'echoes', size: quad, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.8, close: shut,
      p: { radius: FIT, cells: Math.min(8, cells - first), first, size: (0.34 * fx.p.echoSize) / quad, decay: fx.p.decay, ghost: fx.p.ghost, turn },
    });
  }

  // The arm and its wake, over the cells.
  fx.shape(radarArm, {
    name: 'arm', size: quad, color: 'core', color2: 'secondary', glow: 0.9, close: shut,
    p: { radius: FIT, width: (0.06 * fx.p.beam) / quad, trail: calm ? 0.8 : 0.5 + 0.9 * fx.p.wake, turn, wake: 1 },
  });

  // The hub the arm turns on.
  fx.shape(glow, { name: 'hub', size: 0.45, color: 'primary', color2: 'core', glow: 1, alpha: 0.7, close: shut, p: { radius: 1, power: 1.4 } });
  fx.shape(disc, { name: 'hub', size: 0.1, color: 'core', color2: 'core', glow: 1, close: shut, p: { radius: 0.6, hole: 0, bloom: 0 } });

  fx.sound('sweep', { loop: true, volume: 0.25, pitch: 1.2 });
  fx.sound('pop', { when: 'stop', volume: 0.3 });
}

export default defineEffect({
  id: 'weather.forecasts',
  title: 'Weather radar sweep',
  category: 'weather',
  use: 'A forecast screen, weather map or radar display: an arm turns round a centre, lights the rain cells it crosses and leaves them as fading ghosts. Place it at the centre of the display.',
  find: {
    en: ['radar', 'weather radar', 'sweep', 'rain cells', 'forecast', 'weather map', 'storm tracker', 'radar scan'],
    zh: ['雷达', '气象雷达', '扫描', '降雨云团', '天气预报', '天气图', '风暴追踪'],
  },
  events: [],
  source: 'forecasts/sweep-arm-wake',
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2,
  // At range 3 the quad reaches 3 / 0.92 units.
  extentMax: 3.3,
  params: {
    range: { default: 1.8, min: 0.9, max: 3, about: 'Radius of the radar display in units.' },
    sweeps: { default: 1, min: 1, max: 3, about: 'Times the arm goes round each 3 s loop: 1 is a slow scan, 3 a fast one. Rounded to a whole number, so the loop has no jump.' },
    beam: { default: 1, min: 0.5, max: 2.5, about: 'Thickness of the bright arm: 0.5 a hairline, 2.5 a wide beam.' },
    wake: { default: 1, min: 0.2, max: 1.6, about: 'How far the glow trails behind the arm; 1.6 is a long comet tail, 0.2 a short one.' },
    echoes: { default: 7, min: 3, max: 12, about: 'How many rain cells sit on the display. Rounded to a whole number.' },
    echoSize: { default: 1, min: 0.5, max: 1.8, about: 'Size of the rain cells: 0.5 small showers, 1.8 broad fronts.' },
    decay: { default: 1, min: 0.3, max: 3, about: 'How fast a lit cell fades back to its ghost: 0.3 holds the glow most of a turn, 3 drops it quickly.' },
    rings: { default: 3, min: 1, max: 6, about: 'Range rings counting the rim: 1 is the rim alone with the cross-hairs, 6 is a finely ruled screen. Rounded to a whole number.' },
    ghost: { default: 0.2, min: 0.1, max: 0.5, about: 'How bright a cell stays between sweeps: 0.1 nearly gone, 0.5 half strength.' },
  },
  variants: {
    classic: {
      about: 'A green phosphor screen from an old air-traffic radar, with a fine arm and a long wake.',
      colors: ['#3dff7a', '#0b8a3c', '#d6ffe3'], params: { beam: 0.6, wake: 1.5, echoes: 5, decay: 0.6 },
    },
    storm: {
      about: 'A violent storm front: many large heavy cells in warning colours that glow long after the arm has passed.',
      colors: ['#ff5a2a', '#ffc21f', '#7a1fff'], params: { echoes: 12, echoSize: 1.5, decay: 0.4, ghost: 0.35 },
    },
    fastScan: {
      about: 'A fast scan, the arm going round three times a loop with a short wake and cells that drop to their ghosts quickly.',
      params: { sweeps: 3, wake: 0.5, decay: 2.5, beam: 0.8 }, speed: 1.1,
    },
    mini: {
      about: 'A small corner mini-map: a compact display with a few small cells and a simple grid.',
      params: { range: 1, echoes: 3, echoSize: 0.6, rings: 2, wake: 0.6 }, volume: 0.5,
    },
    clearSky: {
      about: 'A calm, nearly clear sky in cool blue: a few faint cells, a wide soft beam and a lightly ruled grid.',
      colors: ['#7ad7ff', '#3d7bff', '#ffffff'], params: { echoes: 3, echoSize: 0.7, beam: 1.8, wake: 1.4, ghost: 0.1, rings: 5 },
    },
  },
  build(fx) {
    display(fx, false);
  },
  reduced(fx) {
    display(fx, true);
  },
});
