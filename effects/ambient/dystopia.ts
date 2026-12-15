import { defineEffect, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { domeLens, sweepWedge } from '../../shapes/ambient-dome-sweep.ts';

type Params = 'sweepRate' | 'wedgeWidth' | 'range' | 'sweepArc' | 'fade' | 'lensTint' | 'blindSpots' | 'stones' | 'dust';

// One loop. Every sweep is a whole number of there-and-back swings in it, so the loop closes; 3 s is a whole number of
// drawings at 12 and 15 a second.
const PERIOD = 3;
const MAX_SPOTS = 4;

/** Both versions share one builder; `calm` is the reduced-motion one: a narrower, slower swing and no drifting dust. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.range;
  const quad = R + 0.3;
  const sweeps = Math.max(1, Math.round(fx.p.sweepRate));
  const amp = fx.p.sweepArc * (calm ? 0.6 : 1);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const spots = Math.max(0, Math.min(MAX_SPOTS, Math.round(fx.p.blindSpots)));
  const away = R * 0.42;
  const pillarR = 0.1 + 0.03 * R;
  // Pillars stand spread across the swing, none at its very ends.
  const angle = (i: number): number => (spots <= 1 ? 0.15 * amp : amp * (-0.7 + (1.4 * i) / (spots - 1)));
  const wherePillar = (i: number): [number, number] => {
    const d = away * (1 + 0.25 * Math.sin(i * 2.1));
    return [d * Math.cos(angle(i)), d * Math.sin(angle(i))];
  };
  const shut = keys([0, 1], [0.6, 0.0001]);

  // ---- the range: a thin arc along the far edge of everything the beam can sweep
  const reachA = amp + fx.p.wedgeWidth;
  fx.ribbon({
    name: 'range', path: (sp, u) => {
      const th = (sp - 0.5) * 2 * reachA;
      // A slow shimmer runs along it, so the line is alive and not a ruled mark.
      const rr = R * (1 + 0.014 * Math.sin(sp * 28 - TAU * 2 * u));
      return [rr * Math.cos(th), rr * Math.sin(th)];
    },
    width: 0.03 * (0.5 + 0.5 * chunk), taper: () => 1, color: 'accent', alpha: flat ? 1 : 0.5, glow: 0.4, segments: 40,
    close: { size: shut, alpha: shut },
  });

  // ---- the wedge, its afterimage and the stones it lights. The quad runs a little behind the dome, where a wide swing
  // can reach, and out past the beam's range.
  const behind = 0.45 * R + 0.15;
  const hx = (R + 0.15 + behind) / 2;
  const cx = (R + 0.15 - behind) / 2;
  fx.shape(sweepWedge, {
    name: 'wedge', size: [hx, R + 0.15], pos: [cx, 0], color: 'primary', color2: 'core', color3: 'secondary', glow: 0.45,
    p: {
      radius: R, half: fx.p.wedgeWidth, amp, phase: ramp(0, sweeps), fade: fx.p.fade / (PERIOD / sweeps), tint: fx.p.lensTint,
      stones: flat ? fx.p.stones * 0.7 : fx.p.stones, count: spots,
      a0: angle(0), a1: angle(1), a2: angle(2), a3: angle(3), solid: flat ? 1 : 0, ox: cx,
    },
    close: { size: shut, p: { fit: shut } },
  });

  // ---- pillars: what the beam cannot see behind
  for (let i = 0; i < spots; i += 1) {
    const [x, y] = wherePillar(i);
    fx.shape(disc, {
      name: 'pillars', pos: [x, y], size: pillarR / 0.7, color: 'secondary', color2: 'accent', glow: 0.2,
      p: { radius: 0.7, bloom: 0 }, close: { size: shut },
    });
  }

  // ---- the dome, its lens turning with the beam
  const domeR = 0.28 + 0.06 * R;
  fx.shape(domeLens, {
    name: 'dome', size: domeR / 0.8, color: 'accent', color2: 'core', color3: 'secondary', glow: 0.3,
    p: { radius: 0.8, theta: (u) => -amp * Math.cos(TAU * sweeps * u), pupil: 1 },
    close: { size: shut },
  });

  // ---- dust hanging in the plaza air
  if (!calm) {
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * fx.intensity, life: [0.8, 1.5], from: { shape: 'disc', r: R * 0.5, at: [R * 0.5, 0] },
      speed: [0.03, 0.14], drag: 0.5, size: [0.03, 0.06], sizeOver: keys([0, 0.3], [0.25, 1], [0.75, 1], [1, 0]),
      color: ['core', 'accent'], glow: 0.5, close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  fx.sound('sweep', { loop: true, volume: 0.25, pitch: 0.6 });
}

export default defineEffect({
  id: 'ambient.dystopia',
  title: 'Surveillance dome sweep',
  category: 'ambient',
  use: 'A ceiling camera dome watches a plaza: its lens turns back and forth under a pale wedge of light that hangs and fades behind it. Play it at the dome and stop it when the watch ends.',
  find: {
    en: [
      'surveillance', 'security camera', 'cctv', 'searchlight', 'spotlight sweep', 'scanner', 'watchtower', 'dystopia',
      'panopticon', 'camera dome', 'detection cone', 'vision cone',
    ],
    zh: ['监控', '监控摄像头', '探照灯', '扫描', '视野锥', '反乌托邦', '监视'],
  },
  events: ['ui.target'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.6,
  attack: 0.5,
  extent: 2.6,
  center: [1.1, 0],
  // The wedge reaches 3.2 units at the longest range, and at the widest swing it covers the half-plane.
  extentMax: 3.6,
  source: 'dystopia/dome-lens-sweep',
  params: {
    sweepRate: { default: 1, min: 1, max: 3, about: 'Back-and-forth sweeps every 3 seconds; rounded to a whole number.' },
    wedgeWidth: { default: 0.35, min: 0.12, max: 0.6, about: 'Half the angle of the wedge of light, in radians; 0.6 is a broad fan, 0.12 a narrow beam.' },
    range: { default: 2.4, min: 1.5, max: 3.2, about: 'How far the beam reaches across the plaza, in units.' },
    sweepArc: { default: 1, min: 0.5, max: 1.4, about: 'Half of the angle the lens swings through, in radians; 1.4 sweeps almost the whole half plane.' },
    fade: { default: 1.6, min: 0.4, max: 3, about: 'Seconds the pale afterimage hangs before it has faded to a third; 3 leaves it hanging.' },
    lensTint: { default: 0.35, min: 0, max: 1, about: 'How far the afterimage turns from the main colour toward the accent colour; 0 keeps it the main colour.' },
    blindSpots: { default: 2, min: 0, max: 4, about: 'Pillars the dome cannot see behind, each casting a shadow in the wedge; 0 for none. Rounded to a whole number.' },
    stones: { default: 0.6, min: 0, max: 1, about: 'How strongly the joints of the paving stones show in the light; 0 for none.' },
    dust: { default: 5, min: 0, max: 12, about: 'Specks of dust drifting in the air each second; 0 for none.' },
  },
  variants: {
    amber: {
      about: 'A warm amber watch light with a long hanging afterimage, for a calm curfew patrol.',
      colors: ['#ffb23a', '#c96a1a', '#ff7a3a', '#fff3d0'], params: { fade: 2.6 },
    },
    alert: {
      about: 'A red alarm sweep: fast, narrow and quick to fade, with no pillars to hide behind.',
      colors: ['#ff3a3a', '#7a0f1a', '#ffb23a', '#ffe9e0'], params: { sweepRate: 3, wedgeWidth: 0.2, fade: 0.6, blindSpots: 0 }, pitch: 1.3,
    },
    maze: {
      about: 'A plaza full of pillars and visible paving, where the beam keeps being cut into slivers.',
      params: { blindSpots: 4, stones: 1, range: 3, wedgeWidth: 0.28 },
    },
    faint: {
      about: 'A thin, barely-there beam over bare ground, a distant camera that leaves a long ghost.',
      params: { wedgeWidth: 0.14, fade: 3, dust: 0, stones: 0, blindSpots: 0, lensTint: 0 }, parts: { range: { off: true } }, volume: 0.5,
    },
    wide: {
      about: 'A broad fan swept across nearly the whole half plane by a close, big dome.',
      params: { wedgeWidth: 0.55, sweepArc: 1.4, range: 2.8, blindSpots: 1, lensTint: 0.7 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
