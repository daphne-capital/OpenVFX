import { defineEffect, ease, fall, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { sonarFront } from '../../shapes/water-sonar-ping.ts';

function ping(calm: boolean) {
  return function build(fx: Fx) {
    const { radius, width, spacing, refraction, bubbles, pitchHeight, bubbleSize } = fx.p as
      Record<'radius' | 'width' | 'spacing' | 'refraction' | 'bubbles' | 'pitchHeight' | 'bubbleSize', number>;
    const k = Math.sqrt(fx.intensity);
    const reach = radius * k;
    const phase = fx.rand.range(0, TAU);
    const soft = fx.look.edge > 0.2;
    const travel = calm ? (u: number) => 0.54 + 0.19 * ease.out(u) : (u: number) => 0.09 + 0.91 * ease.out(u);
    const decay = fall(0.54);
    const dim = fall(0.43);

    // Each successive pressure crest starts later and loses range and energy.
    for (let i = 0; i < 3; i++) {
      const strength = 1 - 0.18 * i;
      const delay = spacing * i;
      const span = reach * strength;
      fx.shape(sonarFront, {
        name: i === 0 ? 'wavefront' : 'echoes', at: delay, dur: 1.06 - delay * 0.52,
        size: u => span * travel(u), color: i === 0 ? 'primary' : i === 1 ? 'secondary' : 'accent',
        color2: i === 0 ? 'core' : 'primary', color3: i === 1 ? 'accent' : 'secondary',
        glow: 0.76 * strength, alpha: soft ? u => strength * dim(u) : 1,
        p: {
          phase: phase + 1.7 * i, drift: calm ? 0.25 : 2.5, ripple: refraction,
          width: u => width * (1.45 - u) * (0.3 + 0.7 * decay(u)), decay,
        },
      });
    }

    // A short wave packet crosses the source, tapering into a quiet line at either end.
    const envelope = keys([0, 0], [0.15, 1], [0.54, 0.88], [0.9, 0.25], [1, 0]);
    fx.ribbon({
      name: 'signal', dur: 0.84, segments: 100,
      path(s, u) {
        const x = 2 * s - 1;
        const wave = Math.sin(3.5 * TAU * x + phase + (calm ? 0 : 5 * u));
        const y = pitchHeight * wave * Math.exp(-6 * x * x) * envelope(u);
        return [reach * 0.53 * travel(u) * x, k * y];
      },
      taper: s => Math.sin(Math.PI * s) ** 0.55,
      width: u => k * width * 1.54 * envelope(u),
      color: ['secondary', 'accent', 'core', 'accent', 'secondary'], glow: 0.8,
    });
    fx.shape(disc, {
      name: 'source', dur: 0.46, size: u => k * 0.31 * (1 - u * u), color: 'core', color2: 'primary',
      p: { hole: -0.1, radius: 0.54, bloom: 0.9 }, glow: 0.75,
    });
    fx.sprites({
      name: 'bubbles', sprite: 'ring', count: Math.round(bubbles * fx.intensity),
      from: { shape: 'disc', r: reach * (0.35 + 0.004 * bubbles) }, emit: 0.35, life: [0.59, 0.89],
      speed: calm ? 0.06 : [0.12, 0.38], gravity: calm ? -0.42 : -3.2, drag: 0.8,
      wobble: { amp: calm ? 0.01 : 0.065, freq: 7 }, size: [bubbleSize * 0.62 * k, bubbleSize * k],
      sizeOver: keys([0, 0], [0.23, 1], [0.68, 0.84], [1, 0]),
      color: ['secondary', 'primary', 'core'], glow: 0.48,
    });
    fx.sound('hit', { pitch: 1.48, volume: 0.15 });
    fx.sound('heal', { pitch: 1.24, volume: 0.54 });
    fx.sound('heal', { at: spacing * 2, pitch: 1.18, volume: 0.2 });
  };
}

export default defineEffect({
  id: 'water.sonar-ping', title: 'Underwater sonar ping', category: 'water',
  use: 'Play at a submerged sound source when a sonar pulse reveals something nearby.',
  find: {
    en: ['underwater sound wave light ring', 'sonar ping', 'submerged acoustic pulse', 'echolocation rings', 'glowing underwater echo'],
    zh: ['水下声波光环', '声呐探测', '水下回声', '回声定位', '发光声波圈'],
  },
  events: ['spell.cast', 'water.splash'], kind: 'rings', objects: [], elemental: true,
  timing: 'once', duration: 1.34, extent: 2.4, extentMax: 3.2,
  params: {
    radius: { default: 2.55, min: 1.85, max: 3.35, about: 'Reach of the outgoing ping and its echoes.' },
    width: { default: 0.07, min: 0.042, max: 0.105, about: 'Thickness of the luminous crests and signal trace.' },
    spacing: { default: 0.15, min: 0.085, max: 0.23, about: 'Seconds between successive wavefronts.' },
    refraction: { default: 0.026, min: 0.005, max: 0.06, about: 'Amount the surrounding water bends each crest.' },
    bubbles: { default: 13, min: 5, max: 36, about: 'Number of bubbles released by the pulse.' },
    bubbleSize: { default: 0.164, min: 0.09, max: 0.21, about: 'Radius of the largest air bubbles.' },
    pitchHeight: { default: 0.32, min: 0.12, max: 0.55, about: 'Height of the sound trace across the source.' },
  },
  variants: {
    deepScan: { about: 'Slow, broad blue echoes probe a deep expanse.', colors: ['#21ddff', '#4165db', '#50ffc5'], speed: 0.76,
      params: { radius: 3.3, spacing: 0.22, bubbles: 10, refraction: 0.012 } },
    locator: { about: 'A compact green ping marks a nearby contact.', speed: 1.35, colors: ['#45ffad', '#00a397', '#b1ff54'],
      params: { radius: 1.88, width: 0.053, spacing: 0.1, pitchHeight: 0.19 }, parts: { bubbles: { off: true } } },
    whaleCall: { about: 'A rolling call sends a tall signal through a cloud of large bubbles.',
      params: { bubbles: 34, bubbleSize: 0.145, width: 0.093, refraction: 0.056, pitchHeight: 0.54 }, speed: 0.88 },
  },
  build: ping(false), reduced: ping(true),
});
