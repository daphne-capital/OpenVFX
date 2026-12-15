import { bump, clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { capStrip } from '../../shapes/ambient-strip-cap.ts';

type Param = 'dots' | 'gap' | 'snapSpeed' | 'sparks' | 'sparkReach' | 'flashSize' | 'paperWidth' | 'dotSize' | 'curl';

/** Seconds from the start to the first snap. */
const LEAD = 0.05;
/** How long the paper stays still after the last spark has gone, then curls, in seconds. */
const WAIT = 0.12;
const CURL = 0.38;

/** The paper's grey wisp: a puff's own painted colour turned greyer and darker by `t`. */
const greyed = (p: Particle, t: number): void => {
  const l = 0.2126 * p.rgb[0] + 0.7152 * p.rgb[1] + 0.0722 * p.rgb[2];
  const k = 1 - 0.5 * t;
  p.rgb[0] = (p.rgb[0] + (l - p.rgb[0]) * 0.6 * t) * k;
  p.rgb[1] = (p.rgb[1] + (l - p.rgb[1]) * 0.6 * t) * k;
  p.rgb[2] = (p.rgb[2] + (l - p.rgb[2]) * 0.6 * t) * k;
};

/**
 * A strip of caps. Every dot goes off in turn along the row: a flash, a loose ring of white sparks and a scorch, then
 * the paper curls away. `calm` is the reduced-motion version: the same row burning dot by dot, with softer flashes,
 * fewer sparks that stay close, and a paper that lies still instead of curling.
 */
function strip(fx: Fx<Param>, calm: boolean): void {
  const n = Math.round(fx.p.dots);
  const gap = fx.p.gap;
  const dt = 1 / fx.p.snapSpeed;
  const k = Math.sqrt(fx.intensity);
  const reach = calm ? 0.6 * fx.p.sparkReach : fx.p.sparkReach;
  const half = (n * gap) / 2 + 0.16;
  const lastSnap = LEAD + (n - 1) * dt;
  const curlAt = lastSnap + WAIT + 0.16;
  const total = curlAt + CURL;
  const at = (i: number): number => LEAD + i * dt;
  const x = (i: number): number => (i + 0.5 - n / 2) * gap;

  // The paper: a band laid along the row. It curls up at both ends and shrinks to nothing once the sparks have gone.
  const w = fx.p.paperWidth;
  const curl = calm ? 0 : fx.p.curl;
  const L = half * 2;
  const along = (s: number, u: number): [number, number] => {
    const t = clamp01((u * total - curlAt) / CURL);
    const e = ease.inCubic(t);
    const sx = (s - 0.5) * 2; // -1 at the tail end, 1 at the head end
    const bend = Math.abs(sx);
    return [sx * half * (1 - 0.35 * e * curl * bend), curl * e * 0.9 * bend * bend * half * 0.5];
  };
  const across = (share: number) => (u: number): number => {
    const t = (u * total - curlAt) / CURL;
    const open = ease.outCubic(clamp01((u * total) / 0.06));
    return w * share * open * (1 - ease.inCubic(clamp01(t)));
  };
  fx.ribbon({ name: 'paper', dur: total, color: 'secondary', path: along, width: across(1), taper: () => 1, segments: 12, alpha: 1, glow: 0 });
  // A printed stripe along one edge of the paper, in the accent colour.
  fx.ribbon({ name: 'paper', dur: total, color: 'accent', path: (s, u) => { const [px, py] = along(s, u); return [px, py + 0.3 * across(1)(u)]; }, width: across(0.3), taper: () => 1, segments: 12, alpha: 1, glow: 0 });

  // The row of dots: each shows its powder until the front reaches it, then a hot spot, then a scorch. The scorch
  // shrinks away with the paper.
  const rowEnd = curlAt + CURL * 0.55;
  fx.shape(capStrip, {
    name: 'dots', dur: rowEnd, size: [half, Math.max(0.3, w * 0.9)], color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: keys([0, 1], [curlAt / rowEnd, 1], [1, 0]), glow: calm ? 0.3 : 0.6,
    p: {
      count: n, gap, dot: fx.p.dotSize, scorch: 1, hot: Math.max(0.5, 0.09 / dt),
      front: (u) => (u * rowEnd - LEAD) / dt + 0.0001,
    },
  });

  // Each dot: a flash that is over in a few frames, with a small starburst of its own.
  const F = fx.p.flashSize;
  for (let i = 0; i < n; i++) {
    const t = at(i);
    fx.shape(glow, {
      name: 'flash', at: t, dur: calm ? 0.16 : 0.09, pos: [x(i), 0], size: ramp(0.18 * F * k, 0.4 * F * k, ease.outExpo),
      color: 'core', color2: 'accent', alpha: calm ? keys([0, 0], [0.3, 0.8], [1, 0]) : fall(0.2), glow: 1, p: { power: 1.4 },
    });
    if (!calm) {
      fx.shape(burst, {
        name: 'flash', at: t, dur: 0.07, pos: [x(i), 0], size: ramp(0.08 * F * k, 0.24 * F * k, ease.outExpo), rot: fx.rand.angle(),
        color: 'accent', color2: 'core', alpha: fall(0.3), glow: 0.9, p: { spikes: 6, sharp: 1.4, inner: 0.3, jitter: 0.5 },
      });
    }
    fx.sound('pop', { at: t, volume: 0.35, pitch: 1.3 + 0.5 * fx.rand.next() });
  }

  // The sparks: tiny, white, jumping out of each dot in a loose ring, gone almost at once.
  const per = fx.p.sparks * fx.intensity;
  for (let i = 0; i < n; i++) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: at(i), count: per, emit: 0.015, life: [0.12, calm ? 0.34 : 0.26],
      from: { shape: 'ring', r: 0.05, at: [x(i), 0] }, spread: 0.7,
      speed: [1.1 * reach, 3.2 * reach], drag: calm ? 3 : 5, gravity: 3,
      size: [0.03, 0.055], aspect: [1.6, 2.8], sizeOver: fall(0.3), alphaOver: fall(0.5),
      color: ['core', 'core', 'accent', 'accent', 'primary'], glow: 1,
    });
  }

  // A thin grey wisp from the row once it has burnt.
  if (!calm) {
    fx.sprites({
      name: 'smoke', sprite: 'puff', at: LEAD, count: n * 1.3, emit: (n - 1) * dt + 0.1, life: [0.35, 0.55],
      from: { shape: 'line', from: [x(0), 0], to: [x(n - 1), 0] }, dir: Math.PI / 2, spread: 0.7, speed: [0.25, 0.6], drag: 1.5,
      gravity: -0.5, size: [0.06, 0.1], sizeOver: ramp(0.7, 1.5), rot: [0, 6.28], color: 'secondary', alpha: 0.5,
      alphaOver: bump(0.3), glow: 0, each: (p) => greyed(p, ease.smooth(clamp01(p.u / 0.4))),
    });
  }

  fx.light({
    name: 'flash', dur: lastSnap + 0.15, color: 'primary', radius: 1.2 + half,
    intensity: (u) => 0.7 + 0.5 * Math.sin(u * total * 90) * 0.5 + 0.3 * (1 - u),
  });
  fx.feel({ shake: calm ? 0 : 0.05 });
}

export default defineEffect({
  id: 'ambient.explosions',
  title: 'Strip cap snap',
  category: 'ambient',
  use: 'A paper strip of caps crackles along its row of powder dots: a toy cap gun, a firecracker string or a tiny chain of pops. Play it at the strip, laid along x.',
  find: {
    en: ['strip cap', 'cap gun', 'paper caps', 'crackle', 'snap', 'firecracker', 'pop chain', 'gunpowder dots', 'sparks'],
    zh: ['火药纸', '纸炮', '炮仗', '噼啪', '小爆竹', '火花'],
  },
  events: ['explode.small', 'barrel.explode'],
  source: 'explosions/strip-cap-snap',
  timing: 'once',
  duration: 1.2,
  extent: 1.5,
  // Nine dots at the widest gap and the fastest sparks fill the same frame as the plain strip: most of the reach is the strip.
  extentMax: 2.4,
  elemental: true,
  params: {
    dots: { default: 7, min: 3, max: 9, about: 'How many powder dots the strip has, each one a snap.' },
    gap: { default: 0.3, min: 0.16, max: 0.42, about: 'Space between neighbouring dots in units: a tight row or a long, loose one.' },
    snapSpeed: { default: 32, min: 20, max: 60, about: 'How many dots snap each second as the crackle runs along the strip: slow and countable or one fast zip.' },
    sparks: { default: 5, min: 2, max: 10, about: 'How many white sparks each dot throws out.' },
    sparkReach: { default: 1, min: 0.5, max: 1.6, about: 'How fast and so how far the sparks jump out of each dot.' },
    flashSize: { default: 1, min: 0.5, max: 1.6, about: 'Size of the bright flash at each snap.' },
    paperWidth: { default: 0.3, min: 0.18, max: 0.5, about: 'Width of the paper strip in units.' },
    dotSize: { default: 0.065, min: 0.04, max: 0.09, about: 'Size of each gunpowder dot in units.' },
    curl: { default: 1, min: 0, max: 1.5, about: 'How far the burnt paper curls up at its ends before it is gone; 0 leaves it flat.' },
  },
  variants: {
    machineGun: {
      about: 'A long strip that snaps all at once as a fast stuttering burst of tiny pops.',
      params: { dots: 9, gap: 0.2, snapSpeed: 58, sparks: 3, sparkReach: 0.8, flashSize: 0.7 },
    },
    slow: {
      about: 'A slow, countable crackle: big sparks and flashes, one dot at a time.',
      params: { snapSpeed: 20, gap: 0.38, dots: 5, sparks: 8, sparkReach: 1.3, flashSize: 1.4 }, speed: 0.8,
    },
    toxic: {
      about: 'Green caps with a sickly glow, fewer but larger sparks and a heavier curl.',
      colors: { primary: '#8dff3a', secondary: '#2f6f2a', accent: '#e6ff9a', core: '#f2ffd9' },
      params: { sparks: 4, flashSize: 1.3, curl: 1.5 },
    },
    festival: {
      about: 'A festive strip: red paper, gold sparks and a crowd of tiny flashes.',
      colors: ['#ff3b30', '#ffd23f', '#fff7d6'], params: { sparks: 8, dots: 9, flashSize: 1.2 },
    },
  },
  build(fx) {
    strip(fx, false);
  },
  reduced(fx) {
    strip(fx, true);
  },
});
