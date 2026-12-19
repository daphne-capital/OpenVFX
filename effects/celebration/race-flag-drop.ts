import { clamp01, defineEffect, ease, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { raceSilk, raceSprinter } from '../../shapes/race-flag-drop.ts';

type Controls = 'reach' | 'span' | 'hoist' | 'bands' | 'flutter' | 'drop' | 'sweep' | 'runners' | 'wake';
const smooth = (t: number) => ease.smooth(clamp01(t));

function build(fx: Fx<Controls>) {
  const { reach, span, hoist, bands, flutter, drop, sweep, runners, wake } = fx.p as Record<Controls, number>;
  const phase = fx.rand.range(0, TAU);
  const calm = fx.reduced;
  const field = Math.round(runners);
  const k = Math.sqrt(fx.intensity);
  const size = (field > 1 ? 0.72 : field ? 0.82 : 1) * k;
  const rise = field ? 0.49 * k : 0;
  const show = (u: number) => smooth(u / 0.105) * smooth((0.92 - u) / 0.18);
  const scale = (u: number) => size * show(u);
  const start = drop - 0.285;
  const release = (u: number) => smooth((u - start) / 0.285);
  const angle = (u: number) => {
    const after = Math.max(0, u - drop);
    if (calm) return 0.54 + 0.32 * (1 - smooth((u - start) / 0.45));
    const anticipation = 0.12 * smooth(u / start) * (1 - release(u));
    return 1.79 + anticipation - sweep * release(u) - 0.14 * Math.sin(30 * after) * Math.exp(-11 * after);
  };
  // The hoist is fixed to the staff; the fly keeps some of its upward bend until after the stop.
  const point = (u: number, r: number, offset = 0): Vec2 => {
    const a = angle(u);
    const c = Math.cos(a), s = Math.sin(a);
    return [scale(u) * (r * c + offset * s), rise + scale(u) * (r * s - offset * c)];
  };
  const lag = (u: number) => (calm ? 0 : 0.27 * Math.sin(Math.PI * release(u - 0.066)));
  const box = Math.hypot(span * 0.56, hoist * 0.5 + flutter + 0.29) + 0.04;
  const wave = (u: number) => phase + (calm ? 2.2 : 13.5) * u;
  const go = drop * fx.duration;
  fx.signal('go', go);
  fx.sound('whoosh', { at: start * fx.duration, pitch: 1.18, volume: 0.58 });
  fx.sound('hit', { at: go, volume: 0.32, pitch: 1.42 });

  // Each stroke is a short history of a different point on the pole.
  for (let i = 0; i < 3; i++) {
    const r = reach + 0.055 - i * 0.32;
    fx.ribbon({ name: 'swoosh', segments: 24, glow: 0.28, alpha: u => smooth((drop + 0.21 - u) / 0.085),
      path: (s, u) => {
        const a = angle(Math.max(0, u - (1 - s) * (0.24 - i * 0.036)));
        return [r * scale(u) * Math.cos(a), rise + r * scale(u) * Math.sin(a)];
      },
      width: u => wake * scale(u) * (1 - 0.21 * i) * smooth((u - start) / 0.17) * smooth((drop + 0.21 - u) / 0.19),
      taper: s => Math.sin(Math.PI * s) ** 0.65,
      color: i === 1 ? ['primary', 'accent', 'core'] : ['secondary', 'primary', 'accent'],
    });
  }
  fx.shape(raceSilk, {
    name: 'flag', pos: u => point(u, reach - hoist * 0.5, span * 0.5), size: u => box * scale(u),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { angle, span: span / box, hoist: hoist / box, phase: wave, ripple: flutter * (calm ? 0.22 : 1) / box,
      bands: Math.round(bands), lag: u => lag(u) / box },
  });
  fx.ribbon({ name: 'staff', segments: 3, alpha: show, path: (s, u) => point(u, -0.29 + (reach + 0.37) * s),
    taper: () => 1, width: u => 0.15 * scale(u), color: ['secondary', 'primary', 'core'], glow: 0 });
  fx.ribbon({ name: 'staff', segments: 3, alpha: show, path: (s, u) => point(u, -0.33 + 0.58 * s),
    taper: () => 1, width: u => 0.188 * scale(u), color: ['accent', 'secondary', 'accent'], glow: 0 });
  for (const r of [-0.31, reach - hoist, reach + 0.07]) {
    fx.shape(disc, { name: 'staff', pos: u => point(u, r), size: u => (r < reach ? 0.11 : 0.16) * scale(u),
      p: { hole: -0.1, bloom: 0 }, color: 'accent', color2: 'core', glow: 0.08 });
  }

  // Stagger the lanes and release the pack on the same beat as the flag's stop.
  for (let i = 0; i < field; i++) {
    const delay = fx.rand.range(0, 0.028);
    const travel = (u: number) => clamp01((u - drop - delay) / (0.99 - drop));
    const push = (u: number) => smooth(travel(u) / 0.29);
    const stride = (u: number) => 0.9 + travel(u) * (calm ? 2.1 : 14.2 + i * 1.18) + i * 1.65 * push(u);
    const lane = i - (field - 1) / 2;
    const advance = (t: number) => t * (1.55 - 0.55 * t) * smooth(t / 0.18);
    const x = (u: number) => k * (-0.06 - lane * 0.66 + (calm ? 0.4 : 2.54 - i * 0.15) * advance(travel(u)));
    const y = k * (-1.34 - lane * 0.34);
    fx.shape(raceSprinter, { name: 'runners', pos: u => [x(u), y + 0.06 * k * push(u) * Math.sin(stride(u)) ** 2],
      size: u => 0.61 * k * show(u), color: i % 2 ? 'accent' : 'primary', color2: 'secondary', color3: 'core',
      glow: 0, p: { stride, push } });
  }
}

export default defineEffect({
  id: 'celebration.race-flag-drop', title: 'Striped race flag drop', category: 'celebration',
  use: 'Place at the starting line and launch the race on the go signal as the striped flag swings down.',
  find: {
    en: ['striped race flag swings down', 'starter flag drop', 'wave racing flag', 'start line signal', 'race start sweeping flag'],
    zh: ['条纹赛旗向下挥动', '发令旗落下', '挥旗起跑', '赛车起跑信号'],
  },
  events: ['level.start'], timing: 'once', duration: 1.5, center: [1, 0.1], extent: 2.55, extentMax: 3.18,
  kind: 'sweep', objects: ['staff', 'flag', 'runners'],
  params: {
    reach: { default: 2.06, min: 1.72, max: 2.32, about: 'Length from the hand to the top of the flag.' },
    span: { default: 1.66, min: 1.22, max: 1.94, about: 'Length of the cloth out to its checked edge.' },
    hoist: { default: 1.13, min: 0.82, max: 1.38, about: 'Height of the cloth along the staff.' },
    bands: { default: 3, min: 2, max: 5, about: 'Number of contrasting bias stripes across the silk.' },
    flutter: { default: 0.115, min: 0.04, max: 0.19, about: 'Depth of the travelling folds at the free edge.' },
    drop: { default: 0.48, min: 0.39, max: 0.58, about: 'Fraction of the play when the starter gives the signal.' },
    sweep: { default: 1.69, min: 1.36, max: 1.98, about: 'Downward arc of the pole in radians.' },
    runners: { default: 1, min: 0, max: 3, about: 'Athletes springing from the line on the signal, 0 for none.' },
    wake: { default: 0.125, min: 0.07, max: 0.22, about: 'Width of the curved speed marks behind the pole.' },
  },
  variants: {
    sprintStart: { about: 'Three runners surge to the right as the starter drops a striped flag.',
      params: { runners: 3, drop: 0.4, sweep: 1.46, bands: 2 }, colors: ['#ff643e', '#3a56b5', '#ffdc43', '#fff5db'] },
    quickGreen: { about: 'A short green flag snaps down for a quick restart.',
      params: { reach: 1.8, span: 1.25, hoist: 0.86, bands: 2, drop: 0.41 }, speed: 1.26, colors: ['#41f794', '#07634d', '#e2ffba'] },
    grandPrix: { about: 'A wide flag with fine stripes sweeps through a long arc for the main event.',
      params: { runners: 0, sweep: 1.94, reach: 2.27, span: 1.92, hoist: 1.33, bands: 5, flutter: 0.16, wake: 0.2 },
      colors: ['#fff3e3', '#303552', '#ef393d'], speed: 0.86 },
  },
  build, reduced: build,
});
