import { clamp01, defineEffect, ease, fade, fall, ramp, type Fx, type Vec2 } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';
import { twistedCord } from '../../shapes/light-rope-pulse.ts';

type Params = 'span' | 'sag' | 'thickness' | 'turns' | 'travel' | 'tail' | 'flare';
const duration = 1.6;

function send(fx: Fx<Params>, calm: boolean) {
  const { span, sag, thickness, turns, travel, tail, flare } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const half = span / 2;
  const box = half + 0.45;
  const life = fade(0.1, 0.15);
  const land = duration * (0.1 + travel);
  const shine = fade(0.11, 0.15);
  const charge = (u: number) => shine(clamp01(u / 0.95));
  const progress = (u: number) => clamp01((u - 0.1) / travel);
  const front = (u: number) => {
    const t = progress(u);
    const s = 0.6 * t + 0.4 * ease.smooth(t);
    return calm ? 0.44 + 0.12 * s : s;
  };
  const onRope = (s: number): Vec2 => {
    const x = 2 * s - 1;
    return [k * half * x, k * sag * (x * x - 0.5)];
  };
  const pos = (u: number) => onRope(front(u));
  const phase = fx.rand.next() * 6.28;
  fx.shape(twistedCord, {
    name: 'rope', dur: duration * 0.96, size: box * k,
    alpha: fx.look.solid ? 1 : life,
    color: 'primary', color2: 'secondary', color3: 'accent',
    p: {
      span: half / box, drop: sag / box, turns, phase,
      radius: u => thickness * life(u) / (2 * box),
    },
  });

  // Measure both filaments back from the moving bead so their tips never outrun it.
  for (const inner of [false, true]) {
    const reach = tail * (inner ? 0.62 : 1);
    fx.ribbon({
      name: 'wake', dur: duration, segments: 28, alpha: charge,
      path: (s, u) => onRope(front(u) - (1 - s) * Math.min(front(u), reach)),
      width: u => k * thickness * (inner ? 0.54 : 1.45) * charge(u),
      taper: s => Math.sqrt(s), color: inner ? ['primary', 'core'] : ['secondary', 'accent'],
      glow: 0.85,
    });
  }
  const size = (u: number) => k * flare * charge(u) * (1 + 0.3 * Math.pow(progress(u), 8));
  if (fx.look.edge > 0.2) {
    fx.shape(glow, {
      name: 'pulse', dur: duration, pos, size: u => 1.55 * size(u),
      color: 'accent', color2: 'primary', alpha: u => 0.8 * charge(u), glow: 1,
    });
  }
  fx.shape(burst, {
    name: 'pulse', dur: duration, pos, size, alpha: charge, color: 'accent', color2: 'core',
    glow: 0.95, rot: u => 0.1 + (calm ? 0 : 0.55 * progress(u)),
    p: { spikes: 4, sharp: 2.8, inner: 0.25, jitter: 0 },
  });
  fx.shape(disc, {
    name: 'pulse', dur: duration, pos, size: u => size(u) * 0.64, alpha: charge,
    color: 'primary', color2: 'core', glow: 0.8, p: { hole: -0.15, radius: 0.5, bloom: 0.35 },
  });
  fx.shape(ring, {
    name: 'arrival', at: land, dur: duration * 0.95 - land, pos: pos(1),
    size: ramp(0.4 * flare * k, (calm ? 0.84 : 1.45) * flare * k, ease.outCubic),
    color: 'accent', color2: 'primary', glow: 0.75, alpha: fall(0.2, ease.out),
    p: { radius: 0.54, width: ramp(0.16, 0.01), bloom: 0.3 },
  });
  fx.sound('sweep', { at: 0.13, volume: 0.42, pitch: 1.2 });
  fx.sound('sparkle', { at: land, volume: 0.5 });
}

export default defineEffect({
  id: 'light.rope-pulse',
  title: 'Light pulse along a rope',
  category: 'light',
  use: 'Place midway across a hanging rope to send a spark from the left end to the right.',
  find: {
    en: ['light pulse traveling along rope', 'spark runs down a cord', 'glowing tether signal'],
    zh: ['光脉冲沿绳索移动', '绳索闪光', '沿绳传播的光点'],
  },
  events: ['charge.release', 'spell.cast'],
  timing: 'once',
  duration,
  extent: 3.6,
  extentMax: 4.8,
  kind: 'pathpulse',
  objects: ['rope'],
  elemental: true,
  params: {
    span: { default: 5.4, min: 3.4, max: 7, about: 'Distance between the ends of the rope.' },
    sag: { default: 1.25, min: 0.1, max: 2, about: 'How far the middle hangs below the ends.' },
    thickness: { default: 0.42, min: 0.21, max: 0.54, about: 'Diameter of the twisted cord.' },
    turns: { default: 16, min: 8, max: 24, about: 'Number of twists across the rope.' },
    travel: { default: 0.68, min: 0.42, max: 0.74, about: 'Fraction of the play spent crossing the rope.' },
    tail: { default: 0.33, min: 0.15, max: 0.65, about: 'Fraction of the rope lit behind the bead.' },
    flare: { default: 0.75, min: 0.42, max: 0.87, about: 'Radius of the glint and its arrival flash.' },
  },
  variants: {
    flash: {
      about: 'A quick golden flash lights most of the rope as a switch trips.',
      colors: ['#ff9d32', '#a03b20', '#fff57d'], speed: 1.65,
      params: { tail: 0.65, flare: 0.85, travel: 0.46 },
    },
    tightrope: {
      about: 'A small spark skims along a taut, thin wire between platforms.',
      params: { span: 6, sag: 0.12, thickness: 0.22, flare: 0.46, tail: 0.18 },
    },
    hawser: {
      about: 'A slow blue pulse follows the deep bend of a heavy mooring line.',
      params: { sag: 1.94, thickness: 0.48, turns: 10 }, speed: 0.73,
      colors: ['#549dec', '#333b83', '#52fff4'],
    },
    meterCrawl: {
      about: 'A slow luminous pulse crawls steadily along a flat gauge bar.',
      params: { span: 6.4, sag: 0.1, thickness: 0.34, turns: 24, travel: 0.74, tail: 0.42, flare: 0.54 },
      speed: 0.55,
      colors: ['#2dd4bf', '#134e4a', '#ccfbf1'],
    },
  },
  build: fx => send(fx, false),
  reduced: fx => send(fx, true),
});
